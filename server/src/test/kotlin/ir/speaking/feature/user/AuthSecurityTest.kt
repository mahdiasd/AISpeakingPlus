package ir.speaking.feature.user

import io.ktor.client.request.*
import io.ktor.client.statement.*
import io.ktor.http.*
import io.ktor.serialization.kotlinx.json.*
import io.ktor.server.application.install
import io.ktor.server.plugins.contentnegotiation.*
import io.ktor.server.testing.*
import ir.speaking.core.configureTestDatabases
import ir.speaking.core.configureTestSecurity
import ir.speaking.core.network.api.SmsApiService
import ir.speaking.core.network.api.SmsResponse
import ir.speaking.feature.user.repository.UserRepo
import ir.speaking.feature.user.routing.authRouting
import ir.speaking.feature.user.service.AuthService
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import org.junit.jupiter.api.Test
import org.koin.dsl.module
import org.koin.ktor.plugin.Koin
import kotlin.test.assertEquals
import kotlin.test.assertNotNull
import kotlin.test.assertTrue

class AuthSecurityTest {

    private class RecordingSmsApiService(
        private val failFirstDynamicCall: Boolean = false
    ) : SmsApiService(httpClient = io.ktor.client.HttpClient()) {
        data class Call(val mobile: String, val otpCode: String, val hashCode: String, val templateId: Int)
        val calls = mutableListOf<Call>()

        override suspend fun sendMessage(
            mobile: String,
            otpCode: String,
            hashCode: String,
            templateId: Int
        ): SmsResponse {
            calls.add(Call(mobile, otpCode, hashCode, templateId))
            if (failFirstDynamicCall && calls.size == 1 && hashCode != defaultHashCode) {
                throw RuntimeException("sms.ir rejected dynamic hash")
            }
            return SmsResponse(status = 1, message = "ok")
        }
    }

    @Test
    fun `test OTP send cooldown rejects duplicate requests within 60 seconds`() = testApplication {
        val authService = AuthService(UserRepo(), SmsApiService(httpClient = io.ktor.client.HttpClient()))
        authService.resetCachesForTesting()

        application {
            install(ContentNegotiation) {
                json(Json { ignoreUnknownKeys = true })
            }
            configureTestSecurity()
            configureTestDatabases()

            install(Koin) {
                modules(module {
                    single { UserRepo() }
                    single { SmsApiService(httpClient = io.ktor.client.HttpClient()) }
                    single { authService }
                })
            }
            authRouting()
        }

        val testMobile = "09121112233"

        // 1. First send OTP request -> 200 OK
        val res1 = client.post("/api/v2/auth/otp/send") {
            contentType(ContentType.Application.Json)
            setBody("""{"mobile": "$testMobile"}""")
        }
        assertEquals(HttpStatusCode.OK, res1.status)

        // 2. Second send OTP request immediately -> 429 Too Many Requests (Cooldown active)
        val res2 = client.post("/api/v2/auth/otp/send") {
            contentType(ContentType.Application.Json)
            setBody("""{"mobile": "$testMobile"}""")
        }
        assertEquals(HttpStatusCode.TooManyRequests, res2.status)
        val body2 = res2.bodyAsText()
        assertTrue(body2.contains("۶۰ ثانیه") || body2.contains("صبر کنید"), "Should mention 60s cooldown: $body2")
    }

    @Test
    fun `test OTP verify brute force locks mobile for 5 minutes after 5 failed attempts`() = testApplication {
        val authService = AuthService(UserRepo(), SmsApiService(httpClient = io.ktor.client.HttpClient()))
        authService.resetCachesForTesting()

        application {
            install(ContentNegotiation) {
                json(Json { ignoreUnknownKeys = true })
            }
            configureTestSecurity()
            configureTestDatabases()

            install(Koin) {
                modules(module {
                    single { UserRepo() }
                    single { SmsApiService(httpClient = io.ktor.client.HttpClient()) }
                    single { authService }
                })
            }
            authRouting()
        }

        val testMobile = "09123334455"

        // Send OTP first
        val sendRes = client.post("/api/v2/auth/otp/send") {
            contentType(ContentType.Application.Json)
            setBody("""{"mobile": "$testMobile"}""")
        }
        assertEquals(HttpStatusCode.OK, sendRes.status)

        // First 4 failed attempts -> 401 Unauthorized
        for (i in 1..4) {
            val attempt = client.post("/api/v2/auth/otp/verify") {
                contentType(ContentType.Application.Json)
                setBody("""{"mobile": "$testMobile", "otpCode": "0000$i"}""")
            }
            assertEquals(HttpStatusCode.Unauthorized, attempt.status, "Attempt $i should return 401")
        }

        // 5th failed attempt -> 429 Too Many Requests (Account blocked for 5 minutes)
        val attempt5 = client.post("/api/v2/auth/otp/verify") {
            contentType(ContentType.Application.Json)
            setBody("""{"mobile": "$testMobile", "otpCode": "00005"}""")
        }
        assertEquals(HttpStatusCode.TooManyRequests, attempt5.status)
        val body5 = attempt5.bodyAsText()
        assertTrue(body5.contains("مسدود"), "Should indicate account is blocked: $body5")
        assertTrue(body5.contains("۵"), "Should mention 5 failed attempts/minutes: $body5")

        // 6th attempt -> 429 Too Many Requests immediately because mobile is blocked
        val attempt6 = client.post("/api/v2/auth/otp/verify") {
            contentType(ContentType.Application.Json)
            setBody("""{"mobile": "$testMobile", "otpCode": "00006"}""")
        }
        assertEquals(HttpStatusCode.TooManyRequests, attempt6.status)

        // Also trying to send OTP while blocked should return 429
        val sendWhileBlocked = client.post("/api/v2/auth/otp/send") {
            contentType(ContentType.Application.Json)
            setBody("""{"mobile": "$testMobile"}""")
        }
        assertEquals(HttpStatusCode.TooManyRequests, sendWhileBlocked.status)
    }

    @Test
    fun `test OTP verify strips invisible BiDi characters and normalizes Persian digits`() = testApplication {
        val authService = AuthService(UserRepo(), SmsApiService(httpClient = io.ktor.client.HttpClient()))
        authService.resetCachesForTesting()

        application {
            install(ContentNegotiation) {
                json(Json { ignoreUnknownKeys = true })
            }
            configureTestSecurity()
            configureTestDatabases()

            install(Koin) {
                modules(module {
                    single { UserRepo() }
                    single { SmsApiService(httpClient = io.ktor.client.HttpClient()) }
                    single { authService }
                })
            }
            authRouting()
        }

        val testMobile = "09124445566"

        val sendRes = client.post("/api/v2/auth/otp/send") {
            contentType(ContentType.Application.Json)
            setBody("""{"mobile": "$testMobile"}""")
        }
        assertEquals(HttpStatusCode.OK, sendRes.status)

        val storedOtp = authService.getStoredOtpForTesting(testMobile)
        assertNotNull(storedOtp, "Stored OTP should exist")

        // Wrap OTP in invisible Unicode BiDi marks, spaces, and Persian numerals
        val persianOtp = storedOtp.map { '۰' + (it - '0') }.joinToString("")
        val pollutedOtp = "\u200E\u2066${persianOtp.substring(0, 2)} ${persianOtp.substring(2)}\u2069\u200F"

        val verifyRes = client.post("/api/v2/auth/otp/verify") {
            contentType(ContentType.Application.Json)
            setBody("""{"mobile": "$testMobile", "otpCode": "$pollutedOtp"}""")
        }
        assertEquals(HttpStatusCode.OK, verifyRes.status, "OTP with BiDi marks and Persian digits should succeed")
    }

    @Test
    fun `test logout blacklists JWT token and prevents subsequent access`() = testApplication {
        val userRepo = UserRepo()
        val authService = AuthService(userRepo, SmsApiService(httpClient = io.ktor.client.HttpClient()))
        authService.resetCachesForTesting()

        application {
            install(ContentNegotiation) {
                json(Json { ignoreUnknownKeys = true })
            }
            configureTestSecurity()
            configureTestDatabases()

            install(Koin) {
                modules(module {
                    single { userRepo }
                    single { SmsApiService(httpClient = io.ktor.client.HttpClient()) }
                    single { authService }
                })
            }
            authRouting()
        }

        // Login with bypass user
        val loginRes = client.post("/api/v2/auth/otp/verify") {
            contentType(ContentType.Application.Json)
            setBody("""{"mobile": "09152413498", "otpCode": "87799"}""")
        }
        assertEquals(HttpStatusCode.OK, loginRes.status)

        val json = Json { ignoreUnknownKeys = true }
        val loginBody = loginRes.bodyAsText()
        val token = json.parseToJsonElement(loginBody).jsonObject["data"]?.jsonObject?.get("token")?.jsonPrimitive?.content
        assertNotNull(token, "Token should be present")

        // 1. Authenticated call to /api/v2/auth/me succeeds with token
        val meRes1 = client.get("/api/v2/auth/me") {
            header(HttpHeaders.Authorization, "Bearer $token")
        }
        assertEquals(HttpStatusCode.OK, meRes1.status)

        // 2. Logout call invalidates the token
        val logoutRes = client.post("/api/v2/auth/logout") {
            header(HttpHeaders.Authorization, "Bearer $token")
        }
        assertEquals(HttpStatusCode.OK, logoutRes.status)

        // 3. Subsequent call to /api/v2/auth/me with the same token MUST return 401 Unauthorized
        val meRes2 = client.get("/api/v2/auth/me") {
            header(HttpHeaders.Authorization, "Bearer $token")
        }
        assertEquals(HttpStatusCode.Unauthorized, meRes2.status)
    }

    @Test
    fun `test OTP send uses default Android hash when no web domain header or origin is provided`() = testApplication {
        val recordingSms = RecordingSmsApiService()
        val authService = AuthService(UserRepo(), recordingSms)
        authService.resetCachesForTesting()

        application {
            install(ContentNegotiation) {
                json(Json { ignoreUnknownKeys = true })
            }
            configureTestSecurity()
            configureTestDatabases()
            install(Koin) {
                modules(module {
                    single { UserRepo() }
                    single<SmsApiService> { recordingSms }
                    single { authService }
                })
            }
            authRouting()
        }

        val mobile = "09125550001"
        val res = client.post("/api/v2/auth/otp/send") {
            contentType(ContentType.Application.Json)
            setBody("""{"mobile": "$mobile"}""")
        }
        assertEquals(HttpStatusCode.OK, res.status)
        assertEquals(1, recordingSms.calls.size)
        assertEquals("sEkR5IGvUNM", recordingSms.calls[0].hashCode)
    }

    @Test
    fun `test OTP send uses Web OTP hash format for trusted Origin header`() = testApplication {
        val recordingSms = RecordingSmsApiService()
        val authService = AuthService(UserRepo(), recordingSms)
        authService.resetCachesForTesting()

        application {
            install(ContentNegotiation) {
                json(Json { ignoreUnknownKeys = true })
            }
            configureTestSecurity()
            configureTestDatabases()
            install(Koin) {
                modules(module {
                    single { UserRepo() }
                    single<SmsApiService> { recordingSms }
                    single { authService }
                })
            }
            authRouting()
        }

        val mobile = "09125550002"
        val res = client.post("/api/v2/auth/otp/send") {
            contentType(ContentType.Application.Json)
            header(HttpHeaders.Origin, "https://aispeaking.ir")
            setBody("""{"mobile": "$mobile"}""")
        }
        assertEquals(HttpStatusCode.OK, res.status)
        val storedOtp = authService.getStoredOtpForTesting(mobile)
        assertNotNull(storedOtp)
        assertEquals(1, recordingSms.calls.size)
        assertEquals("@aispeaking.ir #$storedOtp", recordingSms.calls[0].hashCode)
    }

    @Test
    fun `test OTP send uses Web OTP hash format for X-Web-Otp-Domain header`() = testApplication {
        val recordingSms = RecordingSmsApiService()
        val authService = AuthService(UserRepo(), recordingSms)
        authService.resetCachesForTesting()

        application {
            install(ContentNegotiation) {
                json(Json { ignoreUnknownKeys = true })
            }
            configureTestSecurity()
            configureTestDatabases()
            install(Koin) {
                modules(module {
                    single { UserRepo() }
                    single<SmsApiService> { recordingSms }
                    single { authService }
                })
            }
            authRouting()
        }

        val mobile = "09125550003"
        val res = client.post("/api/v2/auth/otp/send") {
            contentType(ContentType.Application.Json)
            header("X-Web-Otp-Domain", "aispeaking.ir")
            setBody("""{"mobile": "$mobile"}""")
        }
        assertEquals(HttpStatusCode.OK, res.status)
        val storedOtp = authService.getStoredOtpForTesting(mobile)
        assertNotNull(storedOtp)
        assertEquals(1, recordingSms.calls.size)
        assertEquals("@aispeaking.ir #$storedOtp", recordingSms.calls[0].hashCode)
    }

    @Test
    fun `test OTP send falls back to default Android hash for localhost and untrusted origins`() = testApplication {
        val recordingSms = RecordingSmsApiService()
        val authService = AuthService(UserRepo(), recordingSms)
        authService.resetCachesForTesting()

        application {
            install(ContentNegotiation) {
                json(Json { ignoreUnknownKeys = true })
            }
            configureTestSecurity()
            configureTestDatabases()
            install(Koin) {
                modules(module {
                    single { UserRepo() }
                    single<SmsApiService> { recordingSms }
                    single { authService }
                })
            }
            authRouting()
        }

        val resLocal = client.post("/api/v2/auth/otp/send") {
            contentType(ContentType.Application.Json)
            header(HttpHeaders.Origin, "https://localhost")
            setBody("""{"mobile": "09125550004"}""")
        }
        assertEquals(HttpStatusCode.OK, resLocal.status)

        val resEvil = client.post("/api/v2/auth/otp/send") {
            contentType(ContentType.Application.Json)
            header(HttpHeaders.Origin, "https://evil.example")
            setBody("""{"mobile": "09125550005"}""")
        }
        assertEquals(HttpStatusCode.OK, resEvil.status)

        assertEquals(2, recordingSms.calls.size)
        assertEquals("sEkR5IGvUNM", recordingSms.calls[0].hashCode)
        assertEquals("sEkR5IGvUNM", recordingSms.calls[1].hashCode)
    }

    @Test
    fun `test OTP send retries with default Android hash when dynamic Web OTP hash fails`() = testApplication {
        val recordingSms = RecordingSmsApiService(failFirstDynamicCall = true)
        val authService = AuthService(UserRepo(), recordingSms)
        authService.resetCachesForTesting()

        application {
            install(ContentNegotiation) {
                json(Json { ignoreUnknownKeys = true })
            }
            configureTestSecurity()
            configureTestDatabases()
            install(Koin) {
                modules(module {
                    single { UserRepo() }
                    single<SmsApiService> { recordingSms }
                    single { authService }
                })
            }
            authRouting()
        }

        val mobile = "09125550006"
        val res = client.post("/api/v2/auth/otp/send") {
            contentType(ContentType.Application.Json)
            header("X-Web-Otp-Domain", "aispeaking.ir")
            setBody("""{"mobile": "$mobile"}""")
        }
        assertEquals(HttpStatusCode.OK, res.status)
        val storedOtp = authService.getStoredOtpForTesting(mobile)
        assertNotNull(storedOtp)
        assertEquals(2, recordingSms.calls.size)
        assertEquals("@aispeaking.ir #$storedOtp", recordingSms.calls[0].hashCode)
        assertEquals("sEkR5IGvUNM", recordingSms.calls[1].hashCode)

        val longDomainMobile = "09125550007"
        val resLong = client.post("/api/v2/auth/otp/send") {
            contentType(ContentType.Application.Json)
            header("X-Web-Otp-Domain", "staging.aispeaking.ir")
            setBody("""{"mobile": "$longDomainMobile"}""")
        }
        assertEquals(HttpStatusCode.OK, resLong.status)
        assertEquals(3, recordingSms.calls.size)
        assertEquals("sEkR5IGvUNM", recordingSms.calls[2].hashCode)
    }
}
