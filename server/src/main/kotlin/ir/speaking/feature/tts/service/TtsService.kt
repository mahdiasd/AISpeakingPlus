package ir.speaking.feature.tts.service

import com.k2fsa.sherpa.onnx.OfflineTts
import com.k2fsa.sherpa.onnx.OfflineTtsConfig
import com.k2fsa.sherpa.onnx.OfflineTtsKokoroModelConfig
import com.k2fsa.sherpa.onnx.OfflineTtsModelConfig
import ir.speaking.feature.tts.model.KokoroVoices
import ir.speaking.feature.tts.model.TtsResult
import ir.speaking.feature.tts.model.TtsVoiceInfo
import ir.speaking.feature.tts.model.VoiceAccent
import ir.speaking.feature.tts.model.VoiceGender
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.delay
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.withContext
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import org.koin.core.annotation.Single
import org.slf4j.LoggerFactory
import java.io.File
import java.net.URI
import java.net.http.HttpClient
import java.net.http.HttpRequest
import java.net.http.HttpResponse
import java.nio.ByteBuffer
import java.nio.ByteOrder
import java.security.MessageDigest
import java.time.Duration
import java.util.concurrent.TimeUnit

@Single
class TtsService(
    private val config: TtsConfig
) {
    private val logger = LoggerFactory.getLogger(TtsService::class.java)
    private var offlineTts: OfflineTts? = null
    @Volatile
    private var lastKokoroUsedAtMs: Long = 0L
    private val mutex = Mutex()
    private val cacheDirectory: File = File(config.cacheDir)
    private val cleanupScope = CoroutineScope(Dispatchers.IO + SupervisorJob())
    private val edgeHttpClient: HttpClient by lazy {
        HttpClient.newBuilder()
            .version(HttpClient.Version.HTTP_1_1)
            .connectTimeout(Duration.ofMillis(config.edgeTtsTimeoutMs.coerceAtLeast(1000L)))
            .build()
    }

    val isAvailable: Boolean
        get() = config.edgeTtsEnabled || offlineTts != null || config.enabled

    init {
        if (!config.enabled) {
            logger.info("Kokoro TTS service is disabled via TTS_ENABLED=false")
        } else if (config.lazyLoad) {
            logger.info("Kokoro-82M TTS configured in lazy on-demand mode (idleUnloadMs=${config.idleUnloadMs})")
        } else {
            initializeEngine()
            if (offlineTts != null) {
                lastKokoroUsedAtMs = System.currentTimeMillis()
            }
        }
        if (!cacheDirectory.exists()) {
            cacheDirectory.mkdirs()
        }
        startScheduledCleanup()
    }

    private fun initializeEngine() {
        try {
            val modelDir = ensureModelAvailable()
            if (modelDir == null) {
                logger.warn("Kokoro TTS model could not be found or downloaded. Fallback speech will be used.")
                return
            }

            val modelFile = File(modelDir, "model.onnx")
            val voicesFile = File(modelDir, "voices.bin")
            val tokensFile = File(modelDir, "tokens.txt")
            val dataDir = File(modelDir, "espeak-ng-data")
            val lexiconUs = File(modelDir, "lexicon-us-en.txt")
            val lexiconGb = File(modelDir, "lexicon-gb-en.txt")

            val kokoroConfigBuilder = OfflineTtsKokoroModelConfig.builder()
                .setModel(modelFile.absolutePath)
                .setVoices(voicesFile.absolutePath)
                .setTokens(tokensFile.absolutePath)
                .setDataDir(dataDir.absolutePath)
                .setLengthScale(1.0f)

            if (lexiconUs.exists()) {
                val lexiconPaths = if (lexiconGb.exists()) {
                    "${lexiconUs.absolutePath},${lexiconGb.absolutePath}"
                } else {
                    lexiconUs.absolutePath
                }
                kokoroConfigBuilder.setLexicon(lexiconPaths)
            } else {
                kokoroConfigBuilder.setLang("en-us")
            }

            val kokoroConfig = kokoroConfigBuilder.build()

            val modelConfig = OfflineTtsModelConfig.builder()
                .setKokoro(kokoroConfig)
                .setNumThreads(config.numThreads)
                .setDebug(false)
                .setProvider("cpu")
                .build()

            val ttsConfig = OfflineTtsConfig.builder()
                .setModel(modelConfig)
                .setMaxNumSentences(1)
                .setSilenceScale(0.2f)
                .build()

            offlineTts = OfflineTts(ttsConfig)
            logger.info("Kokoro-82M TTS initialized successfully from: ${modelDir.absolutePath} with sampleRate: ${offlineTts?.sampleRate}Hz, speakers: ${offlineTts?.numSpeakers}")
        } catch (e: Throwable) {
            logger.error("Failed to initialize Kokoro-82M TTS engine: ${e.message}", e)
            offlineTts = null
        }
    }

    private fun ensureModelAvailable(): File? {
        val existing = findValidModelDir()
        if (existing != null) {
            return existing
        }

        if (!config.autoDownload) {
            logger.warn("Kokoro TTS model files not found and TTS_AUTO_DOWNLOAD is disabled.")
            return null
        }

        val targetDir = File(config.modelDir)
        logger.info("Kokoro-82M TTS model missing. Starting automatic self-bootstrap download to: ${targetDir.absolutePath}")

        val downloaded = downloadAndExtractModel(targetDir, config.modelUrl)
        if (downloaded) {
            val verified = findValidModelDir()
            if (verified != null) {
                logger.info("Kokoro-82M TTS model downloaded and verified successfully at: ${verified.absolutePath}")
                return verified
            }
        }

        logger.error("Automatic download of Kokoro-82M TTS model failed or extraction was incomplete.")
        return null
    }

    private fun findValidModelDir(): File? {
        val candidates = listOf(
            File(config.modelDir),
            File("models/kokoro-multi-lang-v1_0"),
            File("server/models/kokoro-multi-lang-v1_0"),
            File("../models/kokoro-multi-lang-v1_0"),
            File("models/kokoro-en-v0_19"),
            File("server/models/kokoro-en-v0_19"),
            File("../models/kokoro-en-v0_19"),
            File(System.getProperty("user.home"), "models/kokoro-multi-lang-v1_0"),
            File(System.getProperty("user.home"), "models/kokoro-en-v0_19"),
            File("/app/models/kokoro-multi-lang-v1_0"),
            File("/app/models/kokoro-en-v0_19")
        )
        return candidates.firstOrNull { isValidModelDir(it) }
    }

    private fun isValidModelDir(dir: File): Boolean {
        if (!dir.exists() || !dir.isDirectory) return false
        val modelFile = File(dir, "model.onnx")
        val voicesFile = File(dir, "voices.bin")
        val tokensFile = File(dir, "tokens.txt")
        val dataDir = File(dir, "espeak-ng-data")
        return modelFile.exists() && modelFile.length() > 50_000_000L &&
                voicesFile.exists() && tokensFile.exists() && dataDir.exists()
    }

    private fun downloadAndExtractModel(targetDir: File, urlString: String): Boolean {
        try {
            val parentDir = targetDir.parentFile ?: File(".")
            parentDir.mkdirs()
            val tempArchive = File(parentDir, "kokoro-en-v0_19.tar.bz2.download")

            logger.info("Connecting to model URL: $urlString")
            var currentUrl = java.net.URI(urlString).toURL()
            var connection = currentUrl.openConnection() as java.net.HttpURLConnection
            connection.instanceFollowRedirects = true
            connection.connectTimeout = 30000
            connection.readTimeout = 60000
            connection.setRequestProperty("User-Agent", "AISpeakingPlus-TTS/1.0")

            var redirects = 0
            while (redirects < 5) {
                val status = connection.responseCode
                if (status == java.net.HttpURLConnection.HTTP_MOVED_TEMP ||
                    status == java.net.HttpURLConnection.HTTP_MOVED_PERM ||
                    status == 307 || status == 308
                ) {
                    val newLocation = connection.getHeaderField("Location") ?: break
                    currentUrl = java.net.URI(newLocation).toURL()
                    connection.disconnect()
                    connection = currentUrl.openConnection() as java.net.HttpURLConnection
                    connection.connectTimeout = 30000
                    connection.readTimeout = 60000
                    connection.setRequestProperty("User-Agent", "AISpeakingPlus-TTS/1.0")
                    redirects++
                } else {
                    break
                }
            }

            val totalBytes = connection.contentLengthLong
            logger.info("Downloading Kokoro-82M archive (${if (totalBytes > 0) totalBytes / (1024 * 1024) else "?"} MB)...")

            connection.inputStream.use { input ->
                java.io.FileOutputStream(tempArchive).use { output ->
                    val buffer = ByteArray(64 * 1024)
                    var bytesRead: Int
                    var totalRead = 0L
                    var lastLogMb = 0L

                    while (input.read(buffer).also { bytesRead = it } != -1) {
                        output.write(buffer, 0, bytesRead)
                        totalRead += bytesRead
                        val mb = totalRead / (1024 * 1024)
                        if (mb - lastLogMb >= 50) {
                            lastLogMb = mb
                            logger.info("Kokoro download progress: $mb MB...")
                        }
                    }
                }
            }

            logger.info("Archive downloaded (${tempArchive.length() / (1024 * 1024)} MB). Extracting...")
            val pb = ProcessBuilder("tar", "-xjf", tempArchive.absolutePath, "-C", parentDir.absolutePath)
                .redirectErrorStream(true)
            val proc = pb.start()
            val exitCode = proc.waitFor()
            tempArchive.delete()

            if (exitCode != 0) {
                logger.error("tar extraction failed with exit code $exitCode")
                return false
            }

            return true
        } catch (e: Exception) {
            logger.error("Failed to auto-download Kokoro TTS model: ${e.message}", e)
            return false
        }
    }

    val isV1Model: Boolean
        get() = (offlineTts?.numSpeakers ?: 54) >= 50

    fun getVoices(): List<TtsVoiceInfo> =
        if (isV1Model) KokoroVoices.V1_ENGLISH else KokoroVoices.V0_ALL

    fun getVoiceInfo(voiceId: Int): TtsVoiceInfo =
        KokoroVoices.findById(voiceId, isV1 = isV1Model)

    fun getAudioFile(filename: String): File? {
        val sanitized = File(filename).name // Prevent directory traversal
        val candidates = listOf(
            File(cacheDirectory, sanitized),
            File("audio_cache", sanitized),
            File("server/audio_cache", sanitized),
            File("../audio_cache", sanitized),
            File("/app/audio_cache", sanitized)
        )
        return candidates.firstOrNull { it.exists() && it.isFile }
    }

    suspend fun synthesize(
        text: String,
        sid: Int = config.defaultSid,
        speed: Float = config.defaultSpeed
    ): TtsResult? = withContext(Dispatchers.IO) {
        val cleanText = text.trim()
        if (cleanText.isEmpty()) {
            return@withContext null
        }

        val maxSpeakers = offlineTts?.numSpeakers ?: if (isV1Model) 54 else 11
        val targetSid = if (sid in 0 until maxSpeakers) sid else config.defaultSid
        val targetSpeed = speed.coerceIn(0.5f, 2.0f)
        val voiceInfo = getVoiceInfo(targetSid)

        if (config.edgeTtsEnabled) {
            val edgeResult = synthesizeWithEdgeTts(cleanText, targetSid, targetSpeed, voiceInfo)
            if (edgeResult != null) {
                return@withContext edgeResult
            }
            logger.warn("Edge-TTS synthesis failed; falling back to Kokoro-82M.")
        }

        // Cache filename by MD5 hash
        val hashInput = "$cleanText|$targetSid|$targetSpeed"
        val hash = md5(hashInput)
        val filename = "kokoro_${hash}.wav"
        val cachedFile = File(cacheDirectory, filename)
        val audioUrl = "/api/v1/tts/audio/$filename"

        if (cachedFile.exists() && cachedFile.length() > 44) {
            val sampleRate = offlineTts?.sampleRate ?: 24000
            val pcmBytes = cachedFile.length() - 44
            val durationMs = if (pcmBytes > 0) (pcmBytes / (sampleRate * 2.0) * 1000).toLong() else 0L
            return@withContext TtsResult(
                filename = filename,
                audioUrl = audioUrl,
                durationMs = durationMs,
                sampleRate = sampleRate,
                voiceId = targetSid,
                voiceName = voiceInfo.name
            )
        }

        if (!config.enabled) {
            logger.info("Kokoro TTS engine is disabled; using fallback speech synthesis.")
            return@withContext fallbackSynthesize(cleanText, targetSid, targetSpeed, voiceInfo, filename, audioUrl, cachedFile)
        }

        try {
            val audio = mutex.withLock {
                if (offlineTts == null && config.enabled) {
                    initializeEngine()
                }
                val engine = offlineTts ?: return@withLock null
                lastKokoroUsedAtMs = System.currentTimeMillis()
                engine.generate(cleanText, targetSid, targetSpeed)
            } ?: run {
                logger.info("Kokoro TTS engine is not initialized; using fallback speech synthesis.")
                return@withContext fallbackSynthesize(cleanText, targetSid, targetSpeed, voiceInfo, filename, audioUrl, cachedFile)
            }

            val samples = audio.samples
            val sampleRate = audio.sampleRate
            val durationMs = if (sampleRate > 0) ((samples.size.toDouble() / sampleRate) * 1000).toLong() else 0L

            val wavBytes = WavUtils.samplesToWavBytes(samples, sampleRate)
            cachedFile.writeBytes(wavBytes)

            TtsResult(
                filename = filename,
                audioUrl = audioUrl,
                durationMs = durationMs,
                sampleRate = sampleRate,
                voiceId = targetSid,
                voiceName = voiceInfo.name,
                audioData = wavBytes
            )
        } catch (e: Throwable) {
            logger.error("Kokoro TTS synthesis error: ${e.message}", e)
            fallbackSynthesize(cleanText, targetSid, targetSpeed, voiceInfo, filename, audioUrl, cachedFile)
        }
    }

    private fun synthesizeWithEdgeTts(
        text: String,
        targetSid: Int,
        targetSpeed: Float,
        voiceInfo: TtsVoiceInfo
    ): TtsResult? {
        val edgeVoice = mapToEdgeVoice(voiceInfo)
        val modelName = if (voiceInfo.gender == VoiceGender.MALE) {
            config.edgeTtsMaleModel
        } else {
            config.edgeTtsFemaleModel
        }
        val voiceSuffix = if (modelName == "tts-1") "Edge" else modelName
        val hash = md5("$text|$modelName|$edgeVoice|$targetSpeed|edge")
        val filename = "edge_${hash}.wav"
        val cachedFile = File(cacheDirectory, filename)
        val audioUrl = "/api/v1/tts/audio/$filename"

        if (cachedFile.exists() && cachedFile.length() > 44) {
            val (sampleRate, durationMs) = parseWavMetadata(cachedFile.readBytes())
            return TtsResult(
                filename = filename,
                audioUrl = audioUrl,
                durationMs = durationMs,
                sampleRate = sampleRate,
                voiceId = targetSid,
                voiceName = "${voiceInfo.name} ($voiceSuffix)"
            )
        }

        return try {
            val payload = JsonObject(
                mapOf(
                    "model" to JsonPrimitive(modelName),
                    "input" to JsonPrimitive(text),
                    "voice" to JsonPrimitive(edgeVoice),
                    "response_format" to JsonPrimitive("wav"),
                    "speed" to JsonPrimitive(targetSpeed)
                )
            ).toString()

            val timeoutMs = config.edgeTtsTimeoutMs.coerceAtLeast(2000L)
            val requestBuilder = HttpRequest.newBuilder()
                .uri(URI.create("${config.edgeTtsUrl}/v1/audio/speech"))
                .timeout(Duration.ofMillis(timeoutMs))
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(payload, Charsets.UTF_8))

            if (config.edgeTtsApiKey.isNotBlank()) {
                requestBuilder.header("Authorization", "Bearer ${config.edgeTtsApiKey}")
            }

            val future = edgeHttpClient.sendAsync(requestBuilder.build(), HttpResponse.BodyHandlers.ofByteArray())
            val response = try {
                future.get(timeoutMs + 1000L, TimeUnit.MILLISECONDS)
            } catch (e: Throwable) {
                future.cancel(true)
                throw e
            }
            if (response.statusCode() !in 200..299) {
                logger.warn("Edge-TTS HTTP ${response.statusCode()} for voice=$edgeVoice")
                return null
            }

            val wavBytes = response.body()
            if (wavBytes.size <= 44 || !isWavHeader(wavBytes)) {
                logger.warn("Edge-TTS returned invalid WAV payload (${wavBytes.size} bytes)")
                return null
            }

            cachedFile.writeBytes(wavBytes)
            val (sampleRate, durationMs) = parseWavMetadata(wavBytes)
            TtsResult(
                filename = filename,
                audioUrl = audioUrl,
                durationMs = durationMs,
                sampleRate = sampleRate,
                voiceId = targetSid,
                voiceName = "${voiceInfo.name} ($voiceSuffix)",
                audioData = wavBytes
            )
        } catch (e: Throwable) {
            logger.warn("Edge-TTS request failed: ${e.message}")
            null
        }
    }

    private fun mapToEdgeVoice(voiceInfo: TtsVoiceInfo): String {
        val usFemale = listOf("en-US-AvaNeural", "en-US-EmmaNeural", "en-US-JennyNeural", "en-US-AriaNeural")
        val usMale = listOf("en-US-AndrewNeural", "en-US-BrianNeural", "en-US-GuyNeural", "en-US-ChristopherNeural")
        val gbFemale = listOf("en-GB-SoniaNeural", "en-GB-LibbyNeural", "en-GB-MaisieNeural")
        val gbMale = listOf("en-GB-RyanNeural", "en-GB-ThomasNeural")

        val pool = when (voiceInfo.accent) {
            VoiceAccent.AMERICAN -> if (voiceInfo.gender == VoiceGender.FEMALE) usFemale else usMale
            VoiceAccent.BRITISH -> if (voiceInfo.gender == VoiceGender.FEMALE) gbFemale else gbMale
        }
        return pool.getOrNull(kotlin.math.abs(voiceInfo.id) % pool.size) ?: config.edgeTtsDefaultVoice
    }

    private fun isWavHeader(bytes: ByteArray): Boolean =
        bytes.size > 44 &&
            bytes[0] == 'R'.code.toByte() &&
            bytes[1] == 'I'.code.toByte() &&
            bytes[2] == 'F'.code.toByte() &&
            bytes[3] == 'F'.code.toByte()

    private fun parseWavMetadata(wavBytes: ByteArray): Pair<Int, Long> {
        if (wavBytes.size <= 44) return 24000 to 0L
        val buffer = ByteBuffer.wrap(wavBytes, 0, 44).order(ByteOrder.LITTLE_ENDIAN)
        val sampleRate = buffer.getInt(24).takeIf { it in 8000..96000 } ?: 24000
        val byteRate = buffer.getInt(28).takeIf { it > 0 } ?: (sampleRate * 2)
        val dataBytes = (wavBytes.size - 44).coerceAtLeast(0)
        val durationMs = (dataBytes.toDouble() / byteRate * 1000.0).toLong()
        return sampleRate to durationMs
    }

    private fun fallbackSynthesize(
        text: String,
        targetSid: Int,
        targetSpeed: Float,
        voiceInfo: TtsVoiceInfo,
        filename: String,
        audioUrl: String,
        cachedFile: File
    ): TtsResult? {
        val isMac = System.getProperty("os.name", "").lowercase().contains("mac")
        if (isMac) {
            try {
                val macVoice = when (targetSid) {
                    0, 1, 4, 7, 8, 20, 21, 22, 23 -> "Flo"
                    2, 3, 5, 6, 9, 10 -> "Samantha"
                    11, 12, 13, 15 -> "Eddy"
                    14, 16, 17, 18, 19 -> "Fred"
                    24, 25, 26, 27 -> "Daniel"
                    else -> if (voiceInfo.gender == ir.speaking.feature.tts.model.VoiceGender.MALE) "Daniel" else "Samantha"
                }
                val rate = (175 * targetSpeed).toInt().coerceIn(100, 350)
                val tempWav = File.createTempFile("macos_say_", ".wav")
                try {
                    val process = ProcessBuilder(
                        "say",
                        "-v", macVoice,
                        "-r", rate.toString(),
                        text,
                        "-o", tempWav.absolutePath,
                        "--data-format=LEI16@24000"
                    ).start()
                    val finished = process.waitFor(10, java.util.concurrent.TimeUnit.SECONDS)
                    if (finished && process.exitValue() == 0 && tempWav.exists() && tempWav.length() > 44) {
                        tempWav.copyTo(cachedFile, overwrite = true)
                        val pcmBytes = cachedFile.length() - 44
                        val durationMs = if (pcmBytes > 0) (pcmBytes / (24000.0 * 2.0) * 1000).toLong() else 1000L
                        val audioBytes = cachedFile.readBytes()
                        return TtsResult(
                            filename = filename,
                            audioUrl = audioUrl,
                            durationMs = durationMs,
                            sampleRate = 24000,
                            voiceId = targetSid,
                            voiceName = voiceInfo.name,
                            audioData = audioBytes
                        )
                    }
                } finally {
                    tempWav.delete()
                }
            } catch (e: Throwable) {
                logger.error("macOS fallback speech synthesis failed: ${e.message}", e)
            }
        }

        // Generic fallback: Generate harmonic speech-like WAV
        try {
            val sampleRate = 24000
            val durationSeconds = (text.length * 0.06 / targetSpeed).coerceIn(0.8, 12.0)
            val totalSamples = (sampleRate * durationSeconds).toInt()
            val samples = FloatArray(totalSamples)
            val baseFreq = when (voiceInfo.gender) {
                ir.speaking.feature.tts.model.VoiceGender.FEMALE -> 240.0
                ir.speaking.feature.tts.model.VoiceGender.MALE -> 135.0
            }
            for (i in 0 until totalSamples) {
                val t = i.toDouble() / sampleRate
                val envelope = Math.sin(Math.PI * (i.toDouble() / totalSamples))
                val wave = (Math.sin(2.0 * Math.PI * baseFreq * t) * 0.5 +
                            Math.sin(2.0 * Math.PI * baseFreq * 2.0 * t) * 0.25 +
                            Math.sin(2.0 * Math.PI * baseFreq * 3.0 * t) * 0.125) * envelope
                samples[i] = wave.toFloat().coerceIn(-1.0f, 1.0f)
            }
            val wavBytes = WavUtils.samplesToWavBytes(samples, sampleRate)
            cachedFile.writeBytes(wavBytes)
            return TtsResult(
                filename = filename,
                audioUrl = audioUrl,
                durationMs = (durationSeconds * 1000).toLong(),
                sampleRate = sampleRate,
                voiceId = targetSid,
                voiceName = voiceInfo.name,
                audioData = wavBytes
            )
        } catch (e: Throwable) {
            logger.error("Tone fallback failed: ${e.message}", e)
            return null
        }
    }

    fun cleanOldCacheFiles(maxAgeMs: Long = 3600_000L): Int {
        var deletedCount = 0
        var freedBytes = 0L
        val now = System.currentTimeMillis()
        val dirs = listOf(cacheDirectory, File("audio_cache"), File("server/audio_cache"), File("/app/audio_cache"))
            .filter { it.exists() && it.isDirectory }
            .distinctBy { it.canonicalPath }

        for (dir in dirs) {
            val files = dir.listFiles { f -> f.isFile && f.name.endsWith(".wav") } ?: continue
            for (file in files) {
                if (now - file.lastModified() > maxAgeMs) {
                    val len = file.length()
                    if (file.delete()) {
                        deletedCount++
                        freedBytes += len
                    }
                }
            }
        }
        if (deletedCount > 0) {
            logger.info("TtsService: Cleaned $deletedCount expired audio cache files (${freedBytes / (1024 * 1024)} MB freed)")
        }
        return deletedCount
    }

    internal fun isKokoroLoaded(): Boolean = offlineTts != null

    suspend fun unloadKokoroIfIdle(nowMs: Long = System.currentTimeMillis()): Boolean {
        if (config.idleUnloadMs <= 0L) return false
        return mutex.withLock {
            val engine = offlineTts ?: return@withLock false
            if (nowMs - lastKokoroUsedAtMs >= config.idleUnloadMs) {
                try {
                    engine.release()
                } catch (e: Throwable) {
                    logger.warn("Error releasing Kokoro-82M native engine: ${e.message}")
                }
                offlineTts = null
                logger.info("Kokoro-82M TTS unloaded after ${config.idleUnloadMs}ms idle to reclaim native RAM")
                true
            } else {
                false
            }
        }
    }

    private fun startScheduledCleanup() {
        cleanupScope.launch {
            // Initial cleanup on startup
            try {
                cleanOldCacheFiles()
            } catch (e: Exception) {
                logger.warn("Initial audio cache cleanup error: ${e.message}")
            }

            // Periodic cleanup every hour
            while (isActive) {
                delay(3600_000L)
                try {
                    cleanOldCacheFiles()
                } catch (e: Exception) {
                    logger.warn("Scheduled audio cache cleanup error: ${e.message}")
                }
            }
        }

        if (config.enabled && config.idleUnloadMs > 0L) {
            val checkIntervalMs = minOf(60_000L, config.idleUnloadMs.coerceAtLeast(1_000L))
            cleanupScope.launch {
                while (isActive) {
                    delay(checkIntervalMs)
                    try {
                        unloadKokoroIfIdle()
                    } catch (e: Exception) {
                        logger.warn("Kokoro idle-unload check error: ${e.message}")
                    }
                }
            }
        }
    }

    private fun md5(input: String): String {
        val md = MessageDigest.getInstance("MD5")
        val digest = md.digest(input.toByteArray(Charsets.UTF_8))
        return digest.joinToString("") { "%02x".format(it) }
    }
}
