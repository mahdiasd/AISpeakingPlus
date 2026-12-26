package ir.speaking.feature.subscription

import io.ktor.client.plugins.contentnegotiation.*
import io.ktor.http.*
import io.ktor.serialization.kotlinx.json.*
import io.ktor.server.application.*
import io.ktor.server.response.*
import io.ktor.server.routing.*
import io.ktor.server.testing.*
import ir.speaking.feature.subscription.service.MarketVerificationService
import kotlinx.serialization.json.Json
import org.junit.jupiter.api.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertTrue

class MarketVerificationServiceTest {

    @Test
    fun `cafebazaar verify uses subscription endpoint and returns valid when validUntilTimestampMsec is in the future`() = testApplication {
        var capturedValidatePath: String? = null
        var capturedAuthHeader: String? = null
        val futureMs = System.currentTimeMillis() + 30L * 24 * 60 * 60 * 1000

        externalServices {
            hosts("https://pardakht.cafebazaar.ir") {
                routing {
                    post("/devapi/v2/auth/token/") {
                        call.respondText(
                            text = """{"access_token":"bazaar-acc-token","token_type":"Bearer","expires_in":3600}""",
                            contentType = ContentType.Application.Json,
                            status = HttpStatusCode.OK
                        )
                    }
                    get("/devapi/v2/api/applications/{pkg}/subscriptions/{sku}/purchases/{token}/") {
                        capturedValidatePath = call.request.local.uri
                        capturedAuthHeader = call.request.headers[HttpHeaders.Authorization]
                        call.respondText(
                            text = """{"kind":"androidpublisher#subscriptionPurchase","initiationTimestampMsec":1700000000000,"validUntilTimestampMsec":$futureMs,"autoRenewing":true,"linkedSubscriptionToken":"sub-link-123"}""",
                            contentType = ContentType.Application.Json,
                            status = HttpStatusCode.OK
                        )
                    }
                }
            }
        }

        val httpClient = createClient {
            install(ContentNegotiation) { json(Json { ignoreUnknownKeys = true }) }
        }
        val service = MarketVerificationService(
            httpClient = httpClient,
            bazaarClientId = "real-client-id",
            bazaarClientSecret = "real-client-secret",
            bazaarRefreshToken = "real-refresh-token",
            bazaarPackageName = "ir.aispeaking",
            myketAccessToken = "real-myket-token",
            myketPackageName = "ir.aispeaking"
        )

        val result = service.verifyPurchase("CAFE_BAZAAR", "30_day", "real-purchase-token")

        assertTrue(result.isValid)
        assertEquals("sub-link-123", result.orderId)
        assertEquals(futureMs, result.validUntilTimestampMsec)
        assertEquals(
            "/devapi/v2/api/applications/ir.aispeaking/subscriptions/30_day/purchases/real-purchase-token/",
            capturedValidatePath
        )
        assertEquals("bazaar-acc-token", capturedAuthHeader)
    }

    @Test
    fun `cafebazaar verify fails closed on HTTP 404 or expired validUntilTimestampMsec`() = testApplication {
        val pastMs = System.currentTimeMillis() - 86_400_000L
        externalServices {
            hosts("https://pardakht.cafebazaar.ir") {
                routing {
                    post("/devapi/v2/auth/token/") {
                        call.respondText(
                            text = """{"access_token":"acc","token_type":"Bearer","expires_in":3600}""",
                            contentType = ContentType.Application.Json,
                            status = HttpStatusCode.OK
                        )
                    }
                    get("/devapi/v2/api/applications/{pkg}/subscriptions/{sku}/purchases/fake-token/") {
                        call.respondText(
                            text = """{"error":"not_found"}""",
                            contentType = ContentType.Application.Json,
                            status = HttpStatusCode.NotFound
                        )
                    }
                    get("/devapi/v2/api/applications/{pkg}/subscriptions/{sku}/purchases/expired-token/") {
                        call.respondText(
                            text = """{"kind":"androidpublisher#subscriptionPurchase","initiationTimestampMsec":1700000000000,"validUntilTimestampMsec":$pastMs,"autoRenewing":false,"linkedSubscriptionToken":"sub-old"}""",
                            contentType = ContentType.Application.Json,
                            status = HttpStatusCode.OK
                        )
                    }
                }
            }
        }

        val httpClient = createClient {
            install(ContentNegotiation) { json(Json { ignoreUnknownKeys = true }) }
        }
        val service = MarketVerificationService(
            httpClient = httpClient,
            bazaarClientId = "real-id",
            bazaarClientSecret = "real-secret",
            bazaarRefreshToken = "real-refresh",
            bazaarPackageName = "ir.aispeaking",
            myketAccessToken = "real-myket",
            myketPackageName = "ir.aispeaking"
        )

        assertFalse(service.verifyPurchase("CAFE_BAZAAR", "30_day", "fake-token").isValid)
        assertFalse(service.verifyPurchase("CAFE_BAZAAR", "30_day", "expired-token").isValid)
    }

    @Test
    fun `myket verify uses GET tokens endpoint with X-Access-Token and returns valid when purchaseState is 0`() = testApplication {
        var capturedPath: String? = null
        var capturedAccessToken: String? = null

        externalServices {
            hosts("https://developer.myket.ir") {
                routing {
                    get("/api/partners/applications/{pkg}/purchases/products/{sku}/tokens/{token}") {
                        capturedPath = call.request.local.uri
                        capturedAccessToken = call.request.headers["X-Access-Token"]
                        call.respondText(
                            text = """{"purchaseState":0,"consumptionState":1,"developerPayload":"payload"}""",
                            contentType = ContentType.Application.Json,
                            status = HttpStatusCode.OK
                        )
                    }
                }
            }
        }

        val httpClient = createClient {
            install(ContentNegotiation) { json(Json { ignoreUnknownKeys = true }) }
        }
        val service = MarketVerificationService(
            httpClient = httpClient,
            bazaarClientId = "real-id",
            bazaarClientSecret = "real-secret",
            bazaarRefreshToken = "real-refresh",
            bazaarPackageName = "ir.aispeaking",
            myketAccessToken = "real-myket-token",
            myketPackageName = "ir.aispeaking"
        )

        val result = service.verifyPurchase("MYKET", "90_day", "myket-tok-123")

        assertTrue(result.isValid)
        assertEquals(
            "/api/partners/applications/ir.aispeaking/purchases/products/90_day/tokens/myket-tok-123",
            capturedPath
        )
        assertEquals("real-myket-token", capturedAccessToken)
    }

    @Test
    fun `myket verify fails closed on HTTP 401`() = testApplication {
        externalServices {
            hosts("https://developer.myket.ir") {
                routing {
                    get("/api/partners/applications/{pkg}/purchases/products/{sku}/tokens/{token}") {
                        call.respondText(
                            text = """{"error":"unauthorized"}""",
                            contentType = ContentType.Application.Json,
                            status = HttpStatusCode.Unauthorized
                        )
                    }
                }
            }
        }

        val httpClient = createClient {
            install(ContentNegotiation) { json(Json { ignoreUnknownKeys = true }) }
        }
        val service = MarketVerificationService(
            httpClient = httpClient,
            bazaarClientId = "real-id",
            bazaarClientSecret = "real-secret",
            bazaarRefreshToken = "real-refresh",
            bazaarPackageName = "ir.aispeaking",
            myketAccessToken = "real-myket-token",
            myketPackageName = "ir.aispeaking"
        )

        assertFalse(service.verifyPurchase("MYKET", "90_day", "bad-tok").isValid)
    }

    @Test
    fun `unconfigured credentials fail closed by default`() = testApplication {
        val httpClient = createClient {
            install(ContentNegotiation) { json(Json { ignoreUnknownKeys = true }) }
        }
        val service = MarketVerificationService(
            httpClient = httpClient,
            bazaarClientId = "bazaar_client_id",
            bazaarClientSecret = "bazaar_client_secret",
            bazaarRefreshToken = "bazaar_refresh_token",
            bazaarPackageName = "ir.aispeaking",
            myketAccessToken = "myket_access_token",
            myketPackageName = "ir.aispeaking",
            allowUnverifiedFallback = false
        )

        assertFalse(service.verifyPurchase("CAFE_BAZAAR", "30_day", "any-real-token").isValid)
        assertFalse(service.verifyPurchase("MYKET", "90_day", "any-real-token").isValid)
    }

    @Test
    fun `test_mock_token prefix does not bypass verification when bypassForTestEnv is false`() = testApplication {
        val httpClient = createClient {
            install(ContentNegotiation) { json(Json { ignoreUnknownKeys = true }) }
        }
        val service = MarketVerificationService(
            httpClient = httpClient,
            bazaarClientId = "bazaar_client_id",
            bazaarClientSecret = "bazaar_client_secret",
            bazaarRefreshToken = "bazaar_refresh_token",
            bazaarPackageName = "ir.aispeaking",
            myketAccessToken = "myket_access_token",
            myketPackageName = "ir.aispeaking",
            allowUnverifiedFallback = false,
            bypassForTestEnv = false
        )

        assertFalse(service.verifyPurchase("CAFE_BAZAAR", "30_day", "test_mock_token_exploit").isValid)
    }

    @Test
    fun `v2 SKUs verify cleanly on both CafeBazaar and Myket`() = testApplication {
        val futureMs = System.currentTimeMillis() + 30L * 24 * 60 * 60 * 1000
        externalServices {
            hosts("https://pardakht.cafebazaar.ir") {
                routing {
                    post("/devapi/v2/auth/token/") {
                        call.respondText(
                            text = """{"access_token":"bazaar-acc-v2","token_type":"Bearer","expires_in":3600}""",
                            contentType = ContentType.Application.Json,
                            status = HttpStatusCode.OK
                        )
                    }
                    get("/devapi/v2/api/applications/{pkg}/subscriptions/sub_1m_v2/purchases/tok-v2/") {
                        call.respondText(
                            text = """{"kind":"androidpublisher#subscriptionPurchase","validUntilTimestampMsec":$futureMs,"linkedSubscriptionToken":"sub-v2-1"}""",
                            contentType = ContentType.Application.Json,
                            status = HttpStatusCode.OK
                        )
                    }
                }
            }
            hosts("https://developer.myket.ir") {
                routing {
                    get("/api/partners/applications/{pkg}/purchases/products/sub_3m_v2/tokens/myket-v2") {
                        call.respondText(
                            text = """{"purchaseState":0,"consumptionState":0}""",
                            contentType = ContentType.Application.Json,
                            status = HttpStatusCode.OK
                        )
                    }
                }
            }
        }

        val httpClient = createClient {
            install(ContentNegotiation) { json(Json { ignoreUnknownKeys = true }) }
        }
        val service = MarketVerificationService(
            httpClient = httpClient,
            bazaarClientId = "real-id",
            bazaarClientSecret = "real-secret",
            bazaarRefreshToken = "real-refresh",
            bazaarPackageName = "ir.aispeaking",
            myketAccessToken = "real-myket-token",
            myketPackageName = "ir.aispeaking"
        )

        assertTrue(service.verifyPurchase("CAFE_BAZAAR", "sub_1m_v2", "tok-v2").isValid)
        assertTrue(service.verifyPurchase("MYKET", "sub_3m_v2", "myket-v2").isValid)
    }
}
