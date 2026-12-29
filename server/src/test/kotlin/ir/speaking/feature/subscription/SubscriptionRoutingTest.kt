package ir.speaking.feature.subscription

import io.ktor.client.request.*
import io.ktor.client.statement.*
import io.ktor.http.*
import io.ktor.serialization.kotlinx.json.*
import io.ktor.server.application.install
import io.ktor.server.plugins.contentnegotiation.*
import io.ktor.server.response.respondText
import io.ktor.server.routing.get
import io.ktor.server.routing.post
import io.ktor.server.routing.routing
import io.ktor.server.testing.*
import ir.speaking.core.configureTestDatabases
import ir.speaking.core.configureTestSecurity
import ir.speaking.core.network.api.SmsApiService
import ir.speaking.feature.admin.promo.service.AdminPromoService
import ir.speaking.feature.stage.repository.StageRepository
import ir.speaking.feature.stage.routing.stageRouting
import ir.speaking.feature.subscription.db.MarketPaymentTable
import ir.speaking.feature.subscription.db.PromoCodeRedemptionTable
import ir.speaking.feature.subscription.db.PromoCodeTable
import ir.speaking.feature.subscription.repository.SubscriptionRepo
import ir.speaking.feature.subscription.routing.subscriptionRouting
import ir.speaking.feature.subscription.service.DynamicDiscountService
import ir.speaking.feature.subscription.service.ZarinPalService
import ir.speaking.feature.user.repository.UserRepo
import ir.speaking.feature.user.routing.authRouting
import ir.speaking.feature.user.service.AuthService
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import ir.speaking.feature.user.db.UserTable
import org.jetbrains.exposed.sql.and
import org.jetbrains.exposed.sql.insert
import org.jetbrains.exposed.sql.insertAndGetId
import org.jetbrains.exposed.sql.selectAll
import org.jetbrains.exposed.sql.transactions.transaction
import org.junit.jupiter.api.Test
import org.koin.dsl.module
import org.koin.ktor.plugin.Koin
import kotlin.test.assertEquals
import kotlin.test.assertNotNull
import kotlin.test.assertNull
import kotlin.test.assertTrue

class SubscriptionRoutingTest {

    private val json = Json {
        ignoreUnknownKeys = true
        prettyPrint = true
    }

    @Test
    fun `test subscription plans and stage 3 paywall barrier`() = testApplication {
        application {
            install(ContentNegotiation) {
                json(Json { ignoreUnknownKeys = true })
            }
            install(Koin) {
                modules(
                    module {
                        single { StageRepository() }
                        single { SubscriptionRepo() }
                        single { UserRepo(subscriptionRepo = get()) }
                        single { DynamicDiscountService() }
                        single { AdminPromoService() }
                        single { ZarinPalService() }
                    }
                )
            }
            configureTestSecurity()
            configureTestDatabases()
            stageRouting()
            subscriptionRouting()
        }

        // 1. GET subscription plans
        val plansResponse = client.get("/api/v2/subscriptions/plans")
        assertEquals(HttpStatusCode.OK, plansResponse.status)
        val plansBody = plansResponse.bodyAsText()
        assertTrue(plansBody.contains("1_MONTH") || plansBody.contains("MONTHLY"))
        assertTrue(plansBody.contains("3_MONTHS") || plansBody.contains("QUARTERLY"))

        // 1.1 Validate a valid promo code -> 200 with discount details
        val validPromo = client.post("/api/v2/subscriptions/validate-promo") {
            contentType(ContentType.Application.Json)
            setBody("""{"promoCode":"GOLD20","planId":"plan-3m"}""")
        }
        assertEquals(HttpStatusCode.OK, validPromo.status)
        val validPromoData = json.parseToJsonElement(validPromo.bodyAsText()).jsonObject["data"]?.jsonObject
        assertNotNull(validPromoData)
        assertEquals("20", validPromoData["discountPercent"]?.jsonPrimitive?.content)

        // 1.2 Validate an invalid promo code -> 400
        val invalidPromo = client.post("/api/v2/subscriptions/validate-promo") {
            contentType(ContentType.Application.Json)
            setBody("""{"promoCode":"INVALID_PROMO","planId":"plan-3m"}""")
        }
        assertEquals(HttpStatusCode.BadRequest, invalidPromo.status)

        // 2. Stage 3 unauthenticated or non-subscriber should return 401 or 402
        val stage3Response = client.get("/api/v2/stages/stage-03-baggage-claim")
        assertTrue(
            stage3Response.status == HttpStatusCode.Unauthorized ||
            stage3Response.status == HttpStatusCode.PaymentRequired
        )
    }

    @Test
    fun `test post subscription subscribe lifecycle`() = testApplication {
        application {
            install(ContentNegotiation) {
                json(json)
            }
            configureTestSecurity()
            configureTestDatabases()

            val smsMock = SmsApiService(httpClient = io.ktor.client.HttpClient())
            val subscriptionRepo = SubscriptionRepo()
            val userRepo = UserRepo(subscriptionRepo = subscriptionRepo)
            val authService = AuthService(userRepo, smsMock)
            val dynamicDiscountService = DynamicDiscountService()
            val adminPromoService = AdminPromoService()
            val zarinPalService = ZarinPalService()

            install(Koin) {
                modules(module {
                    single { userRepo }
                    single { subscriptionRepo }
                    single { smsMock }
                    single { authService }
                    single { dynamicDiscountService }
                    single { adminPromoService }
                    single { zarinPalService }
                })
            }

            authRouting()
            subscriptionRouting()
        }

        // 1. Unauthenticated POST /api/v2/subscriptions/subscribe -> 401
        val unauthRes = client.post("/api/v2/subscriptions/subscribe") {
            contentType(ContentType.Application.Json)
            setBody("""{"planId":"plan-3m"}""")
        }
        assertEquals(HttpStatusCode.Unauthorized, unauthRes.status)

        // 2. Obtain token via OTP login with bypass number 09152413498
        val verifyRes = client.post("/api/v2/auth/otp/verify") {
            contentType(ContentType.Application.Json)
            setBody("""{"mobile": "09152413498", "otpCode": "87799"}""")
        }
        assertEquals(HttpStatusCode.OK, verifyRes.status)
        val verifyBody = json.parseToJsonElement(verifyRes.bodyAsText()).jsonObject
        val token = verifyBody["data"]?.jsonObject?.get("token")?.jsonPrimitive?.content
        assertNotNull(token)

        // 3. Initial subscription status -> false
        val initialStatusRes = client.get("/api/v2/subscriptions/status") {
            header(HttpHeaders.Authorization, "Bearer $token")
        }
        assertEquals(HttpStatusCode.OK, initialStatusRes.status)
        val initialBody = json.parseToJsonElement(initialStatusRes.bodyAsText()).jsonObject
        val initialData = initialBody["data"]?.jsonObject
        assertNotNull(initialData)
        assertEquals("false", initialData["isSubscriber"]?.jsonPrimitive?.content)

        // 4. Authenticated POST /api/v2/subscriptions/subscribe with invalid planId -> 400
        val invalidPlanRes = client.post("/api/v2/subscriptions/subscribe") {
            header(HttpHeaders.Authorization, "Bearer $token")
            contentType(ContentType.Application.Json)
            setBody("""{"planId":"invalid-plan"}""")
        }
        assertEquals(HttpStatusCode.BadRequest, invalidPlanRes.status)

        // 4.1 Invalid promo code -> 400
        val invalidPromoRes = client.post("/api/v2/subscriptions/subscribe") {
            header(HttpHeaders.Authorization, "Bearer $token")
            contentType(ContentType.Application.Json)
            setBody("""{"planId":"plan-3m","promoCode":"INVALID_PROMO"}""")
        }
        assertEquals(HttpStatusCode.BadRequest, invalidPromoRes.status)

        // 4.2 Security check: Paid plan without 100% discount via /subscribe -> 402 PaymentRequired
        val paidWithoutPromoRes = client.post("/api/v2/subscriptions/subscribe") {
            header(HttpHeaders.Authorization, "Bearer $token")
            contentType(ContentType.Application.Json)
            setBody("""{"planId":"plan-3m","promoCode":"GOLD20"}""")
        }
        assertEquals(HttpStatusCode.PaymentRequired, paidWithoutPromoRes.status)

        // 5. Authenticated POST /api/v2/subscriptions/subscribe with 100% free promo (FREE100) -> 200
        val freeSubscribeRes = client.post("/api/v2/subscriptions/subscribe") {
            header(HttpHeaders.Authorization, "Bearer $token")
            contentType(ContentType.Application.Json)
            setBody("""{"planId":"plan-3m","promoCode":"FREE100"}""")
        }
        assertEquals(HttpStatusCode.OK, freeSubscribeRes.status)
        val subBody = json.parseToJsonElement(freeSubscribeRes.bodyAsText()).jsonObject
        val subData = subBody["data"]?.jsonObject
        assertNotNull(subData)
        assertEquals("true", subData["isSubscriber"]?.jsonPrimitive?.content)
        assertEquals("3_MONTHS", subData["planType"]?.jsonPrimitive?.content)
        val firstRemainingDays = subData["remainingDays"]?.jsonPrimitive?.content?.toInt() ?: 0
        assertTrue(firstRemainingDays >= 89)

        // 6. Direct Checkout creation -> 200 with payment URL and authority
        val directCheckoutRes = client.post("/api/v2/subscriptions/direct-checkout") {
            header(HttpHeaders.Authorization, "Bearer $token")
            contentType(ContentType.Application.Json)
            setBody("""{"planId":"plan-1m"}""")
        }
        assertEquals(HttpStatusCode.OK, directCheckoutRes.status)
        val checkoutData = json.parseToJsonElement(directCheckoutRes.bodyAsText()).jsonObject["data"]?.jsonObject
        assertNotNull(checkoutData)
        val paymentUrl = checkoutData["paymentUrl"]?.jsonPrimitive?.content
        assertNotNull(paymentUrl)
        assertTrue(paymentUrl.contains("http"))

        // Lookup authority stored in MarketPaymentTable
        val pendingAuthority = transaction {
            MarketPaymentTable.selectAll()
                .where { MarketPaymentTable.sku eq "plan-1m" }
                .firstOrNull()?.get(MarketPaymentTable.purchaseToken)
        }
        assertNotNull(pendingAuthority)

        // 6.1 Handle ZarinPal Callback -> redirect and verify (disable followRedirects to capture 302 Found)
        val noRedirectClient = createClient {
            followRedirects = false
        }
        val callbackRes = noRedirectClient.get("/api/v2/subscriptions/payment/callback?Authority=$pendingAuthority&Status=OK")
        assertEquals(HttpStatusCode.Found, callbackRes.status)
        val redirectLocation = callbackRes.headers[HttpHeaders.Location]
        assertNotNull(redirectLocation)
        assertTrue(redirectLocation.contains("/payment-result?"))
        assertTrue(!redirectLocation.contains("#payment-result"))
        assertTrue(redirectLocation.contains("payment_status=success"))
        assertTrue(redirectLocation.contains("market=ZARINPAL"))

        // 7. Verified cumulative subscription status -> true, extended by 30 days
        val finalStatusRes = client.get("/api/v2/subscriptions/status") {
            header(HttpHeaders.Authorization, "Bearer $token")
        }
        assertEquals(HttpStatusCode.OK, finalStatusRes.status)
        val finalBody = json.parseToJsonElement(finalStatusRes.bodyAsText()).jsonObject
        val finalData = finalBody["data"]?.jsonObject
        assertNotNull(finalData)
        assertEquals("true", finalData["isSubscriber"]?.jsonPrimitive?.content)
        val cumulativeDays = finalData["remainingDays"]?.jsonPrimitive?.content?.toInt() ?: 0
        assertTrue(cumulativeDays >= firstRemainingDays + 29)
    }

    @Test
    fun `test promo validation, free direct-checkout and callback redirect alignment`() = testApplication {
        application {
            install(ContentNegotiation) {
                json(json)
            }
            configureTestSecurity()
            configureTestDatabases()

            val smsMock = SmsApiService(httpClient = io.ktor.client.HttpClient())
            val subscriptionRepo = SubscriptionRepo()
            val userRepo = UserRepo(subscriptionRepo = subscriptionRepo)
            val authService = AuthService(userRepo, smsMock)
            val dynamicDiscountService = DynamicDiscountService()
            val adminPromoService = AdminPromoService()
            val zarinPalService = ZarinPalService()

            install(Koin) {
                modules(module {
                    single { userRepo }
                    single { subscriptionRepo }
                    single { smsMock }
                    single { authService }
                    single { dynamicDiscountService }
                    single { adminPromoService }
                    single { zarinPalService }
                })
            }

            authRouting()
            subscriptionRouting()
        }

        // Obtain token via bypass OTP login
        val verifyRes = client.post("/api/v2/auth/otp/verify") {
            contentType(ContentType.Application.Json)
            setBody("""{"mobile": "09152413498", "otpCode": "87799"}""")
        }
        assertEquals(HttpStatusCode.OK, verifyRes.status)
        val token = json.parseToJsonElement(verifyRes.bodyAsText()).jsonObject["data"]
            ?.jsonObject?.get("token")?.jsonPrimitive?.content
        assertNotNull(token)

        // Valid promo code -> 200 with 20% discount
        val validRes = client.post("/api/v2/subscriptions/validate-promo") {
            contentType(ContentType.Application.Json)
            setBody("""{"promoCode":"GOLD20","planId":"plan-3m"}""")
        }
        assertEquals(HttpStatusCode.OK, validRes.status)
        val validData = json.parseToJsonElement(validRes.bodyAsText()).jsonObject["data"]?.jsonObject
        assertNotNull(validData)
        assertEquals("20", validData["discountPercent"]?.jsonPrimitive?.content)

        // 100% promo direct checkout -> clean BrowserRouter /payment-result URL with market=PROMO
        val freeCheckoutRes = client.post("/api/v2/subscriptions/direct-checkout") {
            header(HttpHeaders.Authorization, "Bearer $token")
            contentType(ContentType.Application.Json)
            setBody("""{"planId":"plan-6m","promoCode":"FREE100"}""")
        }
        assertEquals(HttpStatusCode.OK, freeCheckoutRes.status)
        val freeData = json.parseToJsonElement(freeCheckoutRes.bodyAsText()).jsonObject["data"]?.jsonObject
        assertNotNull(freeData)
        val freeUrl = freeData["paymentUrl"]?.jsonPrimitive?.content
        assertNotNull(freeUrl)
        assertTrue(freeUrl.contains("/payment-result?"))
        assertTrue(freeUrl.contains("status=success"))
        assertTrue(freeUrl.contains("payment_status=success"))
        assertTrue(freeUrl.contains("plan=plan-6m"))
        assertTrue(freeUrl.contains("market=PROMO"))
        assertTrue(!freeUrl.contains("#"))

        // Unknown authority callback -> redirect to /payment-result with failure status (no hash)
        val noRedirectClient = createClient {
            followRedirects = false
        }
        val failCb = noRedirectClient.get("/api/v2/subscriptions/payment/callback?Authority=UNKNOWN-AUTHORITY-XYZ&Status=OK")
        assertEquals(HttpStatusCode.Found, failCb.status)
        val failLocation = failCb.headers[HttpHeaders.Location]
        assertNotNull(failLocation)
        assertTrue(failLocation.contains("/payment-result?"))
        assertTrue(failLocation.contains("status=failed"))
        assertTrue(failLocation.contains("market=ZARINPAL"))
        assertTrue(!failLocation.contains("#"))
    }

    @Test
    fun `test zarinpal response parsing for real success and error payloads`() {
        val successJson = """{"data":{"authority":"A000000000000000000000000000mmyjwdvq","fee":5500,"fee_type":"Merchant","code":100,"message":"Success"},"errors":[]}"""
        val errorJson = """{"data":[],"errors":{"message":"Terminal ip not valid. Request ip: 2.180.148.213","code":-10,"validations":[]}}"""
        
        val (parsedSuccessData, successError) = ir.speaking.feature.subscription.service.ZarinPalResponseParser.parse(successJson)
        assertNotNull(parsedSuccessData)
        assertEquals(100, parsedSuccessData.code)
        assertEquals("A000000000000000000000000000mmyjwdvq", parsedSuccessData.authority)
        assertEquals(null, successError)

        val (parsedErrorData, errorMsg) = ir.speaking.feature.subscription.service.ZarinPalResponseParser.parse(errorJson)
        assertEquals(null, parsedErrorData)
        assertNotNull(errorMsg)
        assertTrue(errorMsg.contains("Terminal ip not valid"))
    }

    @Test
    fun `test retry of failed market purchase token succeeds for same user and rejects different user`() = testApplication {
        application {
            configureTestDatabases()
        }
        startApplication()

        val (user1Id, user2Id) = transaction {
            val u1 = UserTable.insertAndGetId {
                it[mobile] = "09150000001"
            }
            val u2 = UserTable.insertAndGetId {
                it[mobile] = "09150000002"
            }
            u1.value to u2.value
        }

        val fakeClient = io.ktor.client.HttpClient()
        val verificationService = ir.speaking.feature.subscription.service.MarketVerificationService(
            httpClient = fakeClient,
            bazaarClientId = "real-id",
            bazaarClientSecret = "real-secret",
            bazaarRefreshToken = "real-refresh",
            bazaarPackageName = "ir.aispeaking",
            myketAccessToken = "real-myket",
            myketPackageName = "ir.aispeaking",
            bypassForTestEnv = true
        )
        val repo = SubscriptionRepo(marketVerificationService = verificationService)

        // Seed a FAILED transaction for user1
        val token = "retry-tok-${java.util.UUID.randomUUID()}"
        transaction {
            MarketPaymentTable.insertAndGetId {
                it[userId] = user1Id
                it[market] = "CAFE_BAZAAR"
                it[sku] = "sub_1m_v2"
                it[purchaseToken] = token
                it[amountPaidTomans] = 79_000L
                it[status] = "FAILED"
            }
        }

        // Different user must be rejected with clear CafeBazaar ownership message
        val otherUserResult = repo.verifyMarketPurchase(
            ir.speaking.feature.subscription.repository.VerifyMarketPurchaseParams(
                userId = user2Id,
                market = "CAFE_BAZAAR",
                planId = "plan-1m",
                sku = "sub_1m_v2",
                purchaseToken = token,
                amountPaidTomans = 79_000L
            )
        )
        assertEquals(false, otherUserResult.isSuccess)
        assertEquals("PURCHASE_OWNED_BY_OTHER_ACCOUNT", otherUserResult.errorCode)
        assertTrue(otherUserResult.errorMessage?.contains("کافه‌بازار") == true)

        // Same user retry must succeed and activate subscription
        val retryResult = repo.verifyMarketPurchase(
            ir.speaking.feature.subscription.repository.VerifyMarketPurchaseParams(
                userId = user1Id,
                market = "CAFE_BAZAAR",
                planId = "plan-1m",
                sku = "sub_1m_v2",
                purchaseToken = token,
                amountPaidTomans = 79_000L
            )
        )
        assertTrue(retryResult.isSuccess)
        assertEquals(true, retryResult.subscriptionInfo?.isSubscriber)
        assertEquals("1_MONTH", retryResult.subscriptionInfo?.planType)

        // Repeated call after VERIFIED remains idempotent
        val idempotentResult = repo.verifyMarketPurchase(
            ir.speaking.feature.subscription.repository.VerifyMarketPurchaseParams(
                userId = user1Id,
                market = "CAFE_BAZAAR",
                planId = "plan-1m",
                sku = "sub_1m_v2",
                purchaseToken = token,
                amountPaidTomans = 79_000L
            )
        )
        assertTrue(idempotentResult.isSuccess)
        assertEquals(retryResult.transactionId, idempotentResult.transactionId)

        // Fresh PENDING transaction for same user returns PURCHASE_VERIFICATION_IN_PROGRESS
        val pendingToken = "pending-tok-${java.util.UUID.randomUUID()}"
        transaction {
            MarketPaymentTable.insertAndGetId {
                it[userId] = user2Id
                it[market] = "CAFE_BAZAAR"
                it[sku] = "sub_1m_v2"
                it[purchaseToken] = pendingToken
                it[amountPaidTomans] = 79_000L
                it[status] = "PENDING"
            }
        }
        val inProgressResult = repo.verifyMarketPurchase(
            ir.speaking.feature.subscription.repository.VerifyMarketPurchaseParams(
                userId = user2Id,
                market = "CAFE_BAZAAR",
                planId = "plan-1m",
                sku = "sub_1m_v2",
                purchaseToken = pendingToken,
                amountPaidTomans = 79_000L
            )
        )
        assertEquals(false, inProgressResult.isSuccess)
        assertEquals("PURCHASE_VERIFICATION_IN_PROGRESS", inProgressResult.errorCode)
    }

    @Test
    fun `cafebazaar verification uses validUntilTimestampMsec from market response`() = testApplication {
        val sixtyDaysAheadMs = System.currentTimeMillis() + 60L * 24 * 60 * 60 * 1000
        externalServices {
            hosts("https://pardakht.cafebazaar.ir") {
                routing {
                    post("/devapi/v2/auth/token/") {
                        call.respondText(
                            text = """{"access_token":"bazaar-acc","token_type":"Bearer","expires_in":3600}""",
                            contentType = ContentType.Application.Json,
                            status = HttpStatusCode.OK
                        )
                    }
                    get("/devapi/v2/api/applications/{pkg}/subscriptions/sub_1m_v2/purchases/tok-60d/") {
                        call.respondText(
                            text = """{"kind":"androidpublisher#subscriptionPurchase","validUntilTimestampMsec":$sixtyDaysAheadMs,"linkedSubscriptionToken":"tok-60d"}""",
                            contentType = ContentType.Application.Json,
                            status = HttpStatusCode.OK
                        )
                    }
                }
            }
        }

        application {
            configureTestDatabases()
        }
        startApplication()

        val userId = transaction {
            UserTable.insertAndGetId {
                it[mobile] = "09150000099"
            }.value
        }
        val httpClient = createClient {
            install(io.ktor.client.plugins.contentnegotiation.ContentNegotiation) {
                json(Json { ignoreUnknownKeys = true })
            }
        }
        val verificationService = ir.speaking.feature.subscription.service.MarketVerificationService(
            httpClient = httpClient,
            bazaarClientId = "real-id",
            bazaarClientSecret = "real-secret",
            bazaarRefreshToken = "real-refresh",
            bazaarPackageName = "ir.aispeaking",
            myketAccessToken = "real-myket",
            myketPackageName = "ir.aispeaking"
        )
        val repo = SubscriptionRepo(marketVerificationService = verificationService)

        val result = repo.verifyMarketPurchase(
            ir.speaking.feature.subscription.repository.VerifyMarketPurchaseParams(
                userId = userId,
                market = "CAFE_BAZAAR",
                planId = "plan-1m",
                sku = "sub_1m_v2",
                purchaseToken = "tok-60d",
                amountPaidTomans = 79_000L
            )
        )

        assertTrue(result.isSuccess)
        assertTrue((result.subscriptionInfo?.remainingDays ?: 0) >= 59)
    }

    private fun seedDey98Promo() {
        transaction {
            if (PromoCodeTable.selectAll().where { PromoCodeTable.code eq "DEY_98" }.empty()) {
                PromoCodeTable.insert {
                    it[code] = "DEY_98"
                    it[title] = "CafeBazaar 98% Discount Test"
                    it[discountType] = "PERCENTAGE"
                    it[discountValue] = 98
                    it[applicablePlans] = "ALL"
                    it[isOncePerUser] = false
                    it[isActive] = true
                    it[isDeleted] = false
                }
            }
        }
    }

    private fun ApplicationTestBuilder.setupVerifyMarketTestApp() {
        application {
            install(ContentNegotiation) {
                json(json)
            }
            configureTestSecurity()
            configureTestDatabases()
            seedDey98Promo()

            val fakeClient = io.ktor.client.HttpClient()
            val verificationService = ir.speaking.feature.subscription.service.MarketVerificationService(
                httpClient = fakeClient,
                bazaarClientId = "test-id",
                bazaarClientSecret = "test-secret",
                bazaarRefreshToken = "test-refresh",
                bazaarPackageName = "ir.aispeaking",
                myketAccessToken = "test-myket",
                myketPackageName = "ir.aispeaking",
                bypassForTestEnv = true
            )
            val smsMock = SmsApiService(httpClient = fakeClient)
            val subscriptionRepo = SubscriptionRepo(marketVerificationService = verificationService)
            val userRepo = UserRepo(subscriptionRepo = subscriptionRepo)
            val authService = AuthService(userRepo, smsMock)
            val dynamicDiscountService = DynamicDiscountService()
            val adminPromoService = AdminPromoService()
            val zarinPalService = ZarinPalService()

            install(Koin) {
                modules(module {
                    single { userRepo }
                    single { subscriptionRepo }
                    single { smsMock }
                    single { authService }
                    single { dynamicDiscountService }
                    single { adminPromoService }
                    single { zarinPalService }
                })
            }

            authRouting()
            subscriptionRouting()
        }
    }

    private suspend fun ApplicationTestBuilder.loginTestUser(): Pair<String, java.util.UUID> {
        val verifyRes = client.post("/api/v2/auth/otp/verify") {
            contentType(ContentType.Application.Json)
            setBody("""{"mobile": "09152413498", "otpCode": "87799"}""")
        }
        assertEquals(HttpStatusCode.OK, verifyRes.status)
        val token = json.parseToJsonElement(verifyRes.bodyAsText()).jsonObject["data"]
            ?.jsonObject?.get("token")?.jsonPrimitive?.content
        assertNotNull(token)

        val userId = transaction {
            UserTable.selectAll()
                .where { UserTable.mobile eq "09152413498" }
                .first()[UserTable.id].value
        }
        return token to userId
    }

    @Test
    fun `cafebazaar verify recovers promo code DEY_98 from developerPayload when promoCode is null`() = testApplication {
        setupVerifyMarketTestApp()
        val (token, userId) = loginTestUser()
        val purchaseToken = "bazaar-dey98-${java.util.UUID.randomUUID()}"

        val initialRedemptionCount = transaction {
            val promoId = PromoCodeTable.selectAll()
                .where { PromoCodeTable.code eq "DEY_98" }
                .first()[PromoCodeTable.id].value
            PromoCodeRedemptionTable.selectAll()
                .where {
                    (PromoCodeRedemptionTable.promoCodeId eq promoId) and
                        (PromoCodeRedemptionTable.userId eq userId)
                }
                .count()
        }

        val response = client.post("/api/v2/subscriptions/verify-market-purchase") {
            header(HttpHeaders.Authorization, "Bearer $token")
            contentType(ContentType.Application.Json)
            setBody(
                """
                {
                  "market": "CAFE_BAZAAR",
                  "planId": "plan-1m",
                  "sku": "sub_1m_v2",
                  "purchaseToken": "$purchaseToken",
                  "developerPayload": "DEY_98",
                  "promoCode": null
                }
                """.trimIndent()
            )
        }
        assertEquals(HttpStatusCode.OK, response.status)

        val (txRow, redemptionCount) = transaction {
            val tx = MarketPaymentTable.selectAll()
                .where { MarketPaymentTable.purchaseToken eq purchaseToken }
                .firstOrNull()
            val promoId = PromoCodeTable.selectAll()
                .where { PromoCodeTable.code eq "DEY_98" }
                .first()[PromoCodeTable.id].value
            val count = PromoCodeRedemptionTable.selectAll()
                .where {
                    (PromoCodeRedemptionTable.promoCodeId eq promoId) and
                        (PromoCodeRedemptionTable.userId eq userId)
                }
                .count()
            tx to count
        }

        assertNotNull(txRow)
        assertEquals("VERIFIED", txRow[MarketPaymentTable.status])
        assertEquals("DEY_98", txRow[MarketPaymentTable.promoCode])
        assertEquals(1580L, txRow[MarketPaymentTable.amountPaidTomans])
        assertEquals(initialRedemptionCount + 1L, redemptionCount)
    }

    @Test
    fun `re-verifying already VERIFIED cafebazaar purchase token is idempotent and does not duplicate promo redemption`() = testApplication {
        setupVerifyMarketTestApp()
        val (token, userId) = loginTestUser()
        val purchaseToken = "bazaar-idempotent-${java.util.UUID.randomUUID()}"
        val requestBody = """
            {
              "market": "CAFE_BAZAAR",
              "planId": "plan-1m",
              "sku": "sub_1m_v2",
              "purchaseToken": "$purchaseToken",
              "developerPayload": "DEY_98",
              "promoCode": null
            }
        """.trimIndent()

        val initialCount = transaction {
            val promoId = PromoCodeTable.selectAll()
                .where { PromoCodeTable.code eq "DEY_98" }
                .first()[PromoCodeTable.id].value
            PromoCodeRedemptionTable.selectAll()
                .where {
                    (PromoCodeRedemptionTable.promoCodeId eq promoId) and
                        (PromoCodeRedemptionTable.userId eq userId)
                }
                .count()
        }

        val firstRes = client.post("/api/v2/subscriptions/verify-market-purchase") {
            header(HttpHeaders.Authorization, "Bearer $token")
            contentType(ContentType.Application.Json)
            setBody(requestBody)
        }
        assertEquals(HttpStatusCode.OK, firstRes.status)

        val secondRes = client.post("/api/v2/subscriptions/verify-market-purchase") {
            header(HttpHeaders.Authorization, "Bearer $token")
            contentType(ContentType.Application.Json)
            setBody(requestBody)
        }
        assertEquals(HttpStatusCode.OK, secondRes.status)

        val afterCount = transaction {
            val promoId = PromoCodeTable.selectAll()
                .where { PromoCodeTable.code eq "DEY_98" }
                .first()[PromoCodeTable.id].value
            PromoCodeRedemptionTable.selectAll()
                .where {
                    (PromoCodeRedemptionTable.promoCodeId eq promoId) and
                        (PromoCodeRedemptionTable.userId eq userId)
                }
                .count()
        }

        assertEquals(initialCount + 1L, afterCount)
    }

    @Test
    fun `retry on FAILED cafebazaar transaction without promoCode preserves previous promo code and discounted amount`() = testApplication {
        setupVerifyMarketTestApp()
        val (token, userId) = loginTestUser()
        val purchaseToken = "bazaar-retry-promo-${java.util.UUID.randomUUID()}"

        transaction {
            MarketPaymentTable.insertAndGetId {
                it[MarketPaymentTable.userId] = userId
                it[market] = "CAFE_BAZAAR"
                it[sku] = "sub_1m_v2"
                it[MarketPaymentTable.purchaseToken] = purchaseToken
                it[promoCode] = "DEY_98"
                it[amountPaidTomans] = 1580L
                it[status] = "FAILED"
            }
        }

        val retryRes = client.post("/api/v2/subscriptions/verify-market-purchase") {
            header(HttpHeaders.Authorization, "Bearer $token")
            contentType(ContentType.Application.Json)
            setBody(
                """
                {
                  "market": "CAFE_BAZAAR",
                  "planId": "plan-1m",
                  "sku": "sub_1m_v2",
                  "purchaseToken": "$purchaseToken",
                  "promoCode": null
                }
                """.trimIndent()
            )
        }
        assertEquals(HttpStatusCode.OK, retryRes.status)

        val retryData = json.parseToJsonElement(retryRes.bodyAsText()).jsonObject["data"]?.jsonObject
        assertNotNull(retryData)
        assertEquals("true", retryData["isSubscriber"]?.jsonPrimitive?.content)

        val txRow = transaction {
            MarketPaymentTable.selectAll()
                .where { MarketPaymentTable.purchaseToken eq purchaseToken }
                .firstOrNull()
        }
        assertNotNull(txRow)
        assertEquals("VERIFIED", txRow[MarketPaymentTable.status])
        assertEquals("DEY_98", txRow[MarketPaymentTable.promoCode])
        assertEquals(1580L, txRow[MarketPaymentTable.amountPaidTomans])
    }

    @Test
    fun `cafebazaar verify with non-promo developerPayload succeeds with null promoCode and base plan price`() = testApplication {
        setupVerifyMarketTestApp()
        val (token, _) = loginTestUser()
        val purchaseToken = "bazaar-nonpromo-${java.util.UUID.randomUUID()}"

        val response = client.post("/api/v2/subscriptions/verify-market-purchase") {
            header(HttpHeaders.Authorization, "Bearer $token")
            contentType(ContentType.Application.Json)
            setBody(
                """
                {
                  "market": "CAFE_BAZAAR",
                  "planId": "plan-1m",
                  "sku": "sub_1m_v2",
                  "purchaseToken": "$purchaseToken",
                  "developerPayload": "random-non-promo-payload",
                  "promoCode": null
                }
                """.trimIndent()
            )
        }
        assertEquals(HttpStatusCode.OK, response.status)

        val txRow = transaction {
            MarketPaymentTable.selectAll()
                .where { MarketPaymentTable.purchaseToken eq purchaseToken }
                .firstOrNull()
        }
        assertNotNull(txRow)
        assertEquals("VERIFIED", txRow[MarketPaymentTable.status])
        assertNull(txRow[MarketPaymentTable.promoCode])
        assertEquals(79_000L, txRow[MarketPaymentTable.amountPaidTomans])
    }

    @Test
    fun `cafebazaar verify with invalid non-promo string in both promoCode and developerPayload stores null promoCode and base price`() = testApplication {
        setupVerifyMarketTestApp()
        val (token, _) = loginTestUser()
        val purchaseToken = "bazaar-both-nonpromo-${java.util.UUID.randomUUID()}"

        val response = client.post("/api/v2/subscriptions/verify-market-purchase") {
            header(HttpHeaders.Authorization, "Bearer $token")
            contentType(ContentType.Application.Json)
            setBody(
                """
                {
                  "market": "CAFE_BAZAAR",
                  "planId": "plan-1m",
                  "sku": "sub_1m_v2",
                  "purchaseToken": "$purchaseToken",
                  "developerPayload": "NON_PROMO_XYZ",
                  "promoCode": "NON_PROMO_XYZ"
                }
                """.trimIndent()
            )
        }
        assertEquals(HttpStatusCode.OK, response.status)

        val txRow = transaction {
            MarketPaymentTable.selectAll()
                .where { MarketPaymentTable.purchaseToken eq purchaseToken }
                .firstOrNull()
        }
        assertNotNull(txRow)
        assertEquals("VERIFIED", txRow[MarketPaymentTable.status])
        assertNull(txRow[MarketPaymentTable.promoCode])
        assertEquals(79_000L, txRow[MarketPaymentTable.amountPaidTomans])
    }

    @Test
    fun `retry on FAILED cafebazaar transaction with null promoCode and developerPayload preserves promo and records redemption`() = testApplication {
        setupVerifyMarketTestApp()
        val (token, userId) = loginTestUser()
        val purchaseToken = "bazaar-retry-redemption-${java.util.UUID.randomUUID()}"

        val initialRedemptionCount = transaction {
            val promoId = PromoCodeTable.selectAll()
                .where { PromoCodeTable.code eq "DEY_98" }
                .first()[PromoCodeTable.id].value
            PromoCodeRedemptionTable.selectAll()
                .where {
                    (PromoCodeRedemptionTable.promoCodeId eq promoId) and
                        (PromoCodeRedemptionTable.userId eq userId)
                }
                .count()
        }

        transaction {
            MarketPaymentTable.insertAndGetId {
                it[MarketPaymentTable.userId] = userId
                it[market] = "CAFE_BAZAAR"
                it[sku] = "sub_1m_v2"
                it[MarketPaymentTable.purchaseToken] = purchaseToken
                it[promoCode] = "DEY_98"
                it[amountPaidTomans] = 1580L
                it[status] = "FAILED"
            }
        }

        val retryRes = client.post("/api/v2/subscriptions/verify-market-purchase") {
            header(HttpHeaders.Authorization, "Bearer $token")
            contentType(ContentType.Application.Json)
            setBody(
                """
                {
                  "market": "CAFE_BAZAAR",
                  "planId": "plan-1m",
                  "sku": "sub_1m_v2",
                  "purchaseToken": "$purchaseToken",
                  "developerPayload": null,
                  "promoCode": null
                }
                """.trimIndent()
            )
        }
        assertEquals(HttpStatusCode.OK, retryRes.status)

        val (txRow, afterRedemptionCount) = transaction {
            val tx = MarketPaymentTable.selectAll()
                .where { MarketPaymentTable.purchaseToken eq purchaseToken }
                .firstOrNull()
            val promoId = PromoCodeTable.selectAll()
                .where { PromoCodeTable.code eq "DEY_98" }
                .first()[PromoCodeTable.id].value
            val count = PromoCodeRedemptionTable.selectAll()
                .where {
                    (PromoCodeRedemptionTable.promoCodeId eq promoId) and
                        (PromoCodeRedemptionTable.userId eq userId)
                }
                .count()
            tx to count
        }

        assertNotNull(txRow)
        assertEquals("VERIFIED", txRow[MarketPaymentTable.status])
        assertEquals("DEY_98", txRow[MarketPaymentTable.promoCode])
        assertEquals(1580L, txRow[MarketPaymentTable.amountPaidTomans])
        assertEquals(initialRedemptionCount + 1L, afterRedemptionCount)
    }
}
