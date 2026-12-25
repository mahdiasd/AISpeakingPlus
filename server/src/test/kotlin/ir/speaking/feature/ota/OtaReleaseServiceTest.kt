package ir.speaking.feature.ota

import ir.speaking.feature.ota.dto.CreateOtaReleaseRequest
import ir.speaking.feature.ota.dto.OtaReleaseAdminDto
import ir.speaking.feature.ota.repository.OtaReleaseRepository
import ir.speaking.feature.ota.service.OtaReleaseService
import kotlinx.coroutines.runBlocking
import org.redisson.api.RedissonClient
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFailsWith
import kotlin.test.assertFalse
import kotlin.test.assertNotNull
import kotlin.test.assertNull
import kotlin.test.assertTrue

class OtaReleaseServiceTest {

    private class FakeOtaReleaseRepository : OtaReleaseRepository() {
        val rows = mutableListOf<OtaReleaseAdminDto>()
        private var nextId = 1

        override suspend fun findActiveByChannel(channel: String): List<OtaReleaseAdminDto> {
            return rows
                .filter { it.channel == channel.trim().lowercase() && it.isActive }
                .sortedByDescending { it.id }
        }

        override suspend fun findAll(channel: String?): List<OtaReleaseAdminDto> {
            val normalized = channel?.trim()?.lowercase()?.takeIf { it.isNotBlank() }
            return rows
                .filter { normalized == null || it.channel == normalized }
                .sortedByDescending { it.id }
        }

        override suspend fun findById(id: Int): OtaReleaseAdminDto? = rows.firstOrNull { it.id == id }

        override suspend fun create(req: CreateOtaReleaseRequest): OtaReleaseAdminDto {
            val created = OtaReleaseAdminDto(
                id = nextId++,
                channel = req.channel,
                version = req.version,
                url = req.url,
                checksum = req.checksum,
                sizeBytes = req.sizeBytes,
                minNativeVersionCode = req.minNativeVersionCode,
                maxNativeVersionCode = req.maxNativeVersionCode,
                mandatory = req.mandatory,
                releaseNotes = req.releaseNotes,
                isActive = req.activateImmediately,
                createdAt = "2026-12-25T17:00:00Z",
                updatedAt = "2026-12-25T17:00:00Z"
            )
            rows.add(created)
            return created
        }

        override suspend fun setActive(id: Int, active: Boolean): OtaReleaseAdminDto? {
            val idx = rows.indexOfFirst { it.id == id }
            if (idx < 0) return null
            val updated = rows[idx].copy(isActive = active, updatedAt = "2026-12-25T17:05:00Z")
            rows[idx] = updated
            return updated
        }
    }

    private val validChecksum = "a".repeat(64)

    @Test
    fun testPublishValidationRejectsInvalidInputs() = runBlocking {
        val service = OtaReleaseService(FakeOtaReleaseRepository(), null as RedissonClient?)

        assertFailsWith<IllegalArgumentException> {
            service.publishRelease(
                CreateOtaReleaseRequest(
                    channel = "web",
                    version = "2.0.2",
                    url = "https://aispeaking.ir/ota/web/2.0.2.zip",
                    checksum = validChecksum,
                    sizeBytes = 1000,
                    minNativeVersionCode = 12
                )
            )
        }

        assertFailsWith<IllegalArgumentException> {
            service.publishRelease(
                CreateOtaReleaseRequest(
                    channel = "cafebazaar",
                    version = "2.0.2",
                    url = "http://aispeaking.ir/ota/cafebazaar/2.0.2.zip",
                    checksum = validChecksum,
                    sizeBytes = 1000,
                    minNativeVersionCode = 12
                )
            )
        }

        assertFailsWith<IllegalArgumentException> {
            service.publishRelease(
                CreateOtaReleaseRequest(
                    channel = "cafebazaar",
                    version = "2.0.2",
                    url = "https://aispeaking.ir/ota/cafebazaar/2.0.2.zip",
                    checksum = "not-a-sha256",
                    sizeBytes = 1000,
                    minNativeVersionCode = 12
                )
            )
        }

        assertFailsWith<IllegalArgumentException> {
            service.publishRelease(
                CreateOtaReleaseRequest(
                    channel = "cafebazaar",
                    version = "2.0.2",
                    url = "https://aispeaking.ir/ota/cafebazaar/2.0.2.zip",
                    checksum = validChecksum,
                    sizeBytes = 1000,
                    minNativeVersionCode = 12,
                    maxNativeVersionCode = 11
                )
            )
        }
    }

    @Test
    fun testChannelIsolationAndNativeVersionBoundsAndSameVersion() = runBlocking {
        val service = OtaReleaseService(FakeOtaReleaseRepository(), null as RedissonClient?)

        service.publishRelease(
            CreateOtaReleaseRequest(
                channel = "cafebazaar",
                version = "2.0.2",
                url = "https://aispeaking.ir/ota/cafebazaar/2.0.2.zip",
                checksum = validChecksum.uppercase(),
                sizeBytes = 500_000,
                minNativeVersionCode = 12,
                maxNativeVersionCode = 15,
                mandatory = false,
                releaseNotes = "بهبود سرعت چت"
            )
        )

        val match = service.checkLatest("cafebazaar", nativeVersionCode = 12, currentBundleVersion = "2.0.1")
        assertTrue(match.updateAvailable)
        assertNotNull(match.release)
        assertEquals("2.0.2", match.release?.version)
        assertEquals(validChecksum, match.release?.checksum)

        val otherChannel = service.checkLatest("myket", nativeVersionCode = 12, currentBundleVersion = "2.0.1")
        assertFalse(otherChannel.updateAvailable)
        assertNull(otherChannel.release)

        val tooOldNative = service.checkLatest("cafebazaar", nativeVersionCode = 11, currentBundleVersion = "2.0.1")
        assertFalse(tooOldNative.updateAvailable)

        val tooNewNative = service.checkLatest("cafebazaar", nativeVersionCode = 16, currentBundleVersion = "2.0.1")
        assertFalse(tooNewNative.updateAvailable)

        val sameVersion = service.checkLatest("cafebazaar", nativeVersionCode = 12, currentBundleVersion = "2.0.2")
        assertFalse(sameVersion.updateAvailable)
    }
}
