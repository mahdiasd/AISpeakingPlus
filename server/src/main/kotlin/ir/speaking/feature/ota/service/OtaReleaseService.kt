package ir.speaking.feature.ota.service

import ir.speaking.core.redis.di.RedisClientHolder
import ir.speaking.feature.ota.dto.CreateOtaReleaseRequest
import ir.speaking.feature.ota.dto.OtaCheckResponseDto
import ir.speaking.feature.ota.dto.OtaReleaseAdminDto
import ir.speaking.feature.ota.dto.OtaReleasePublicDto
import ir.speaking.feature.ota.repository.OtaReleaseRepository
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.Json
import org.koin.core.annotation.Single
import org.redisson.api.RBucket
import org.redisson.api.RedissonClient
import org.slf4j.LoggerFactory
import java.time.Duration

@Single
open class OtaReleaseService(
    private val repository: OtaReleaseRepository,
    redisClientHolder: RedisClientHolder
) {
    constructor(
        repository: OtaReleaseRepository = OtaReleaseRepository(),
        redissonClient: RedissonClient? = null
    ) : this(repository, RedisClientHolder(redissonClient))

    private val logger = LoggerFactory.getLogger(OtaReleaseService::class.java)
    private val redissonClient: RedissonClient? = redisClientHolder.client
    private val json = Json {
        ignoreUnknownKeys = true
        isLenient = true
        encodeDefaults = true
    }

    companion object {
        val ALLOWED_CHANNELS: Set<String> = setOf("cafebazaar", "myket")
        private val SHA256_REGEX = Regex("^[0-9a-fA-F]{64}$")
        private const val REDIS_KEY_PREFIX = "ota:active:"
        private const val CACHE_TTL_MINUTES = 5L
    }

    open suspend fun checkLatest(
        channel: String,
        nativeVersionCode: Int,
        currentBundleVersion: String? = null
    ): OtaCheckResponseDto {
        val normalizedChannel = normalizeAndValidateChannel(channel)
        require(nativeVersionCode >= 1) { "nativeVersionCode باید بزرگ‌تر از صفر باشد" }

        val activeReleases = getActiveReleases(normalizedChannel)
        val latestCompatible = activeReleases
            .filter { release ->
                nativeVersionCode >= release.minNativeVersionCode &&
                    (release.maxNativeVersionCode == null || nativeVersionCode <= release.maxNativeVersionCode)
            }
            .maxByOrNull { it.id }

        if (latestCompatible == null) {
            return OtaCheckResponseDto(updateAvailable = false, release = null)
        }

        val normalizedCurrent = currentBundleVersion?.trim().orEmpty()
        if (normalizedCurrent.isNotEmpty() && normalizedCurrent == latestCompatible.version) {
            return OtaCheckResponseDto(updateAvailable = false, release = null)
        }

        return OtaCheckResponseDto(
            updateAvailable = true,
            release = latestCompatible.toPublicDto()
        )
    }

    open suspend fun publishRelease(req: CreateOtaReleaseRequest): OtaReleaseAdminDto {
        val normalizedChannel = normalizeAndValidateChannel(req.channel)
        val trimmedVersion = req.version.trim()
        val trimmedUrl = req.url.trim()
        val trimmedChecksum = req.checksum.trim().lowercase()
        val trimmedNotes = req.releaseNotes?.trim()?.takeIf { it.isNotEmpty() }

        require(trimmedVersion.isNotBlank()) { "نسخه باندل نمی‌تواند خالی باشد" }
        require(trimmedVersion.length <= 64) { "طول نسخه باندل نمی‌تواند بیش از ۶۴ کاراکتر باشد" }
        require(trimmedUrl.startsWith("https://")) { "آدرس دانلود باندل باید با https:// شروع شود" }
        require(SHA256_REGEX.matches(trimmedChecksum)) { "هش SHA-256 باید دقیقاً ۶۴ کاراکتر هگزادسیمال باشد" }
        require(req.sizeBytes > 0) { "حجم فایل باندل باید بزرگ‌تر از صفر باشد" }
        require(req.minNativeVersionCode >= 1) { "minNativeVersionCode باید بزرگ‌تر از صفر باشد" }
        if (req.maxNativeVersionCode != null) {
            require(req.maxNativeVersionCode >= req.minNativeVersionCode) {
                "maxNativeVersionCode نمی‌تواند کوچک‌تر از minNativeVersionCode باشد"
            }
        }

        val normalizedReq = req.copy(
            channel = normalizedChannel,
            version = trimmedVersion,
            url = trimmedUrl,
            checksum = trimmedChecksum,
            releaseNotes = trimmedNotes
        )

        val saved = repository.create(normalizedReq)
        invalidateCache(normalizedChannel)
        return saved
    }

    open suspend fun listReleases(channel: String? = null): List<OtaReleaseAdminDto> {
        val normalizedChannel = channel?.trim()?.lowercase()?.takeIf { it.isNotBlank() }
        if (normalizedChannel != null) {
            normalizeAndValidateChannel(normalizedChannel)
        }
        return repository.findAll(normalizedChannel)
    }

    open suspend fun activateRelease(id: Int): OtaReleaseAdminDto? {
        val updated = repository.setActive(id, active = true) ?: return null
        invalidateCache(updated.channel)
        return updated
    }

    open suspend fun deactivateRelease(id: Int): OtaReleaseAdminDto? {
        val updated = repository.setActive(id, active = false) ?: return null
        invalidateCache(updated.channel)
        return updated
    }

    open suspend fun invalidateCache(channel: String) {
        val client = redissonClient ?: return
        val normalizedChannel = channel.trim().lowercase()
        withContext(Dispatchers.IO) {
            try {
                val bucket: RBucket<String> = client.getBucket(REDIS_KEY_PREFIX + normalizedChannel)
                bucket.delete()
            } catch (e: Exception) {
                logger.warn("Redis cache delete error for OTA channel '$normalizedChannel': ${e.message}")
            }
        }
    }

    private suspend fun getActiveReleases(channel: String): List<OtaReleaseAdminDto> {
        readFromCache(channel)?.let { return it }
        val fromDb = repository.findActiveByChannel(channel)
        writeToCache(channel, fromDb)
        return fromDb
    }

    private fun normalizeAndValidateChannel(channel: String): String {
        val normalized = channel.trim().lowercase()
        require(normalized in ALLOWED_CHANNELS) {
            "کانال نامعتبر است. مقادیر مجاز: ${ALLOWED_CHANNELS.joinToString(", ")}"
        }
        return normalized
    }

    private fun OtaReleaseAdminDto.toPublicDto(): OtaReleasePublicDto = OtaReleasePublicDto(
        id = id,
        channel = channel,
        version = version,
        url = url,
        checksum = checksum,
        sizeBytes = sizeBytes,
        mandatory = mandatory,
        minNativeVersionCode = minNativeVersionCode,
        maxNativeVersionCode = maxNativeVersionCode,
        releaseNotes = releaseNotes
    )

    private suspend fun readFromCache(channel: String): List<OtaReleaseAdminDto>? {
        val client = redissonClient ?: return null
        return withContext(Dispatchers.IO) {
            try {
                val bucket: RBucket<String> = client.getBucket(REDIS_KEY_PREFIX + channel)
                val cachedJson = bucket.get()
                if (!cachedJson.isNullOrBlank()) {
                    json.decodeFromString<List<OtaReleaseAdminDto>>(cachedJson)
                } else {
                    null
                }
            } catch (e: Exception) {
                logger.warn("Redis cache read error for OTA channel '$channel': ${e.message}")
                null
            }
        }
    }

    private suspend fun writeToCache(channel: String, releases: List<OtaReleaseAdminDto>) {
        val client = redissonClient ?: return
        withContext(Dispatchers.IO) {
            try {
                val bucket: RBucket<String> = client.getBucket(REDIS_KEY_PREFIX + channel)
                bucket.set(json.encodeToString(releases), Duration.ofMinutes(CACHE_TTL_MINUTES))
            } catch (e: Exception) {
                logger.warn("Redis cache write error for OTA channel '$channel': ${e.message}")
            }
        }
    }
}
