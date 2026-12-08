package ir.speaking.feature.tts.service

import com.sun.net.httpserver.HttpServer
import kotlinx.coroutines.runBlocking
import java.net.InetSocketAddress
import java.nio.file.Files
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNotNull
import kotlin.test.assertTrue

class EdgeTtsIntegrationTest {

    @Test
    fun `synthesizes via Edge-TTS when enabled and caches edge wav`() = runBlocking {
        val tempDir = Files.createTempDirectory("edge_tts_test_").toFile()
        val mockWav = WavUtils.samplesToWavBytes(FloatArray(2400) { 0.1f }, 24000)

        val server = HttpServer.create(InetSocketAddress("127.0.0.1", 0), 0)
        var requestCount = 0
        server.createContext("/v1/audio/speech") { exchange ->
            requestCount++
            exchange.responseHeaders.add("Content-Type", "audio/wav")
            exchange.sendResponseHeaders(200, mockWav.size.toLong())
            exchange.responseBody.use { it.write(mockWav) }
        }
        server.start()

        try {
            val port = server.address.port
            val service = TtsService(
                TtsConfig(
                    enabled = false,
                    modelDir = tempDir.absolutePath,
                    modelUrl = "",
                    autoDownload = false,
                    numThreads = 1,
                    defaultSid = 3,
                    defaultSpeed = 1.0f,
                    cacheDir = tempDir.absolutePath,
                    edgeTtsEnabled = true,
                    edgeTtsUrl = "http://127.0.0.1:$port",
                    edgeTtsTimeoutMs = 5_000L
                )
            )

            val first = service.synthesize("Hello from Edge TTS", sid = 3, speed = 1.0f)
            assertNotNull(first)
            assertTrue(first.filename.startsWith("edge_"))
            assertTrue(first.voiceName.contains("(Edge)"))
            assertEquals(24000, first.sampleRate)
            assertEquals(1, requestCount)

            // Second call with identical text/voice/speed should hit disk cache
            val second = service.synthesize("Hello from Edge TTS", sid = 3, speed = 1.0f)
            assertNotNull(second)
            assertEquals(first.filename, second.filename)
            assertEquals(1, requestCount)
        } finally {
            server.stop(0)
            tempDir.deleteRecursively()
        }
    }

    @Test
    fun `falls back gracefully when Edge-TTS returns error`() = runBlocking {
        val tempDir = Files.createTempDirectory("edge_tts_fallback_").toFile()
        val server = HttpServer.create(InetSocketAddress("127.0.0.1", 0), 0)
        server.createContext("/v1/audio/speech") { exchange ->
            exchange.sendResponseHeaders(500, -1)
            exchange.close()
        }
        server.start()

        try {
            val port = server.address.port
            val service = TtsService(
                TtsConfig(
                    enabled = false,
                    modelDir = tempDir.absolutePath,
                    modelUrl = "",
                    autoDownload = false,
                    numThreads = 1,
                    defaultSid = 3,
                    defaultSpeed = 1.0f,
                    cacheDir = tempDir.absolutePath,
                    edgeTtsEnabled = true,
                    edgeTtsUrl = "http://127.0.0.1:$port",
                    edgeTtsTimeoutMs = 3_000L
                )
            )

            val result = service.synthesize("Fallback check", sid = 3, speed = 1.0f)
            assertNotNull(result)
            assertTrue(result.filename.startsWith("kokoro_"))
        } finally {
            server.stop(0)
            tempDir.deleteRecursively()
        }
    }
}
