package ir.speaking.feature.tts.service

import org.koin.core.annotation.Single

/**
 * Configuration for the offline TTS (Kokoro-82M) service.
 *
 * Environment variables:
 *  - TTS_ENABLED           Whether TTS is enabled (default true)
 *  - TTS_LAZY_LOAD         Load Kokoro-82M only on first fallback request (default true when EDGE_TTS_ENABLED=true)
 *  - TTS_IDLE_UNLOAD_MS    Unload idle Kokoro-82M engine after ms to free native RAM (default 300000; 0 disables)
 *  - TTS_MODEL_DIR         Directory containing Kokoro model (model.onnx, voices.bin, tokens.txt, espeak-ng-data)
 *  - TTS_NUM_THREADS       Number of inference threads (default 2)
 *  - TTS_DEFAULT_SID       Default speaker ID (default 0)
 *  - TTS_DEFAULT_SPEED     Default speaking speed (default 1.0)
 *  - TTS_CACHE_DIR         Directory where generated audio files are stored (default ./audio_cache)
 *  - EDGE_TTS_ENABLED      Whether OpenAI-compatible Edge-TTS is used as primary engine (default false)
 *  - EDGE_TTS_URL          Base URL of openai-edge-tts service (default http://edge-tts:5050)
 *  - EDGE_TTS_API_KEY      Optional Bearer API key for openai-edge-tts
 *  - EDGE_TTS_DEFAULT_VOICE Fallback Edge-TTS voice name (default en-US-AvaNeural)
 *  - EDGE_TTS_MALE_MODEL    Model/combo name sent for male voices (default tts-1)
 *  - EDGE_TTS_FEMALE_MODEL  Model/combo name sent for female voices (default tts-1)
 *  - EDGE_TTS_TIMEOUT_MS   HTTP request timeout in ms before falling back to Kokoro (default 12000)
 */
data class TtsConfig(
    val enabled: Boolean,
    val modelDir: String,
    val modelUrl: String,
    val autoDownload: Boolean,
    val numThreads: Int,
    val defaultSid: Int,
    val defaultSpeed: Float,
    val cacheDir: String,
    val edgeTtsEnabled: Boolean = false,
    val edgeTtsUrl: String = "http://edge-tts:5050",
    val edgeTtsApiKey: String = "",
    val edgeTtsDefaultVoice: String = "en-US-AvaNeural",
    val edgeTtsMaleModel: String = "tts-1",
    val edgeTtsFemaleModel: String = "tts-1",
    val edgeTtsTimeoutMs: Long = 12_000L,
    val lazyLoad: Boolean = false,
    val idleUnloadMs: Long = 300_000L
) {
    companion object {
        const val DEFAULT_MODEL_URL =
            "https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/kokoro-multi-lang-v1_0.tar.bz2"
        fun fromEnv(): TtsConfig {
            fun envBool(name: String, default: Boolean): Boolean =
                System.getenv(name)?.toBooleanStrictOrNull() ?: default

            fun envInt(name: String, default: Int): Int =
                System.getenv(name)?.toIntOrNull() ?: default

            fun envFloat(name: String, default: Float): Float =
                System.getenv(name)?.toFloatOrNull() ?: default

            val defaultModelDir = listOf(
                System.getenv("TTS_MODEL_DIR"),
                java.io.File("models/kokoro-multi-lang-v1_0").takeIf { it.exists() }?.absolutePath,
                java.io.File("../models/kokoro-multi-lang-v1_0").takeIf { it.exists() }?.absolutePath,
                java.io.File("server/models/kokoro-multi-lang-v1_0").takeIf { it.exists() }?.absolutePath,
                java.io.File("models/kokoro-en-v0_19").takeIf { it.exists() }?.absolutePath,
                java.io.File("../models/kokoro-en-v0_19").takeIf { it.exists() }?.absolutePath,
                java.io.File("server/models/kokoro-en-v0_19").takeIf { it.exists() }?.absolutePath,
                java.io.File(System.getProperty("user.home"), "models/kokoro-multi-lang-v1_0").takeIf { it.exists() }?.absolutePath,
                java.io.File(System.getProperty("user.home"), "models/kokoro-en-v0_19").takeIf { it.exists() }?.absolutePath,
                "/app/models/kokoro-multi-lang-v1_0",
                "/app/models/kokoro-en-v0_19"
            ).firstOrNull { it != null } ?: "models/kokoro-multi-lang-v1_0"

            val defaultCacheDir = listOf(
                System.getenv("TTS_CACHE_DIR"),
                java.io.File("audio_cache").absolutePath,
                "/app/audio_cache"
            ).firstOrNull { it != null } ?: java.io.File("audio_cache").absolutePath

            val edgeTtsEnabled = envBool("EDGE_TTS_ENABLED", false)

            return TtsConfig(
                enabled = envBool("TTS_ENABLED", true),
                modelDir = defaultModelDir,
                modelUrl = System.getenv("TTS_MODEL_URL") ?: DEFAULT_MODEL_URL,
                autoDownload = envBool("TTS_AUTO_DOWNLOAD", true),
                numThreads = envInt("TTS_NUM_THREADS", 2),
                defaultSid = envInt("TTS_DEFAULT_SID", 3),
                defaultSpeed = envFloat("TTS_DEFAULT_SPEED", 1.0f),
                cacheDir = defaultCacheDir,
                edgeTtsEnabled = edgeTtsEnabled,
                edgeTtsUrl = (System.getenv("EDGE_TTS_URL") ?: "http://edge-tts:5050").trimEnd('/'),
                edgeTtsApiKey = System.getenv("EDGE_TTS_API_KEY") ?: "",
                edgeTtsDefaultVoice = System.getenv("EDGE_TTS_DEFAULT_VOICE") ?: "en-US-AvaNeural",
                edgeTtsMaleModel = System.getenv("EDGE_TTS_MALE_MODEL")?.takeIf { it.isNotBlank() } ?: "tts-1",
                edgeTtsFemaleModel = System.getenv("EDGE_TTS_FEMALE_MODEL")?.takeIf { it.isNotBlank() } ?: "tts-1",
                edgeTtsTimeoutMs = System.getenv("EDGE_TTS_TIMEOUT_MS")?.toLongOrNull() ?: 12_000L,
                lazyLoad = envBool("TTS_LAZY_LOAD", edgeTtsEnabled),
                idleUnloadMs = System.getenv("TTS_IDLE_UNLOAD_MS")?.toLongOrNull() ?: 300_000L
            )
        }
    }
}

@Single
fun provideTtsConfig(): TtsConfig = TtsConfig.fromEnv()
