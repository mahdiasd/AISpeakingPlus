package ir.speaking.feature.subscription.service

import io.ktor.client.*
import io.ktor.client.call.*
import io.ktor.client.request.*
import io.ktor.client.request.forms.*
import io.ktor.client.statement.*
import io.ktor.http.*
import ir.speaking.core.network.utils.PrintHelper
import kotlinx.datetime.Clock
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.intOrNull
import kotlinx.serialization.json.jsonPrimitive
import kotlinx.serialization.json.longOrNull
import org.koin.core.annotation.Single

@Serializable
data class MarketVerifyResult(
    val isValid: Boolean,
    val orderId: String? = null,
    val purchaseState: Int = 0,
    val consumptionState: Int = 0,
    val developerPayload: String? = null,
    val validUntilTimestampMsec: Long? = null,
    val rawResponse: String? = null,
    val errorMessage: String? = null
)

@Serializable
private data class BazaarTokenResponse(
    val access_token: String,
    val token_type: String = "Bearer",
    val expires_in: Long = 3600
)

@Single
class MarketVerificationService(
    private val httpClient: HttpClient
) {
    constructor() : this(HttpClient())

    internal constructor(
        httpClient: HttpClient,
        bazaarClientId: String,
        bazaarClientSecret: String,
        bazaarRefreshToken: String,
        bazaarPackageName: String,
        myketAccessToken: String,
        myketPackageName: String,
        allowUnverifiedFallback: Boolean = false,
        bypassForTestEnv: Boolean = false
    ) : this(httpClient) {
        this.bazaarClientId = bazaarClientId
        this.bazaarClientSecret = bazaarClientSecret
        this.bazaarRefreshToken = bazaarRefreshToken
        this.bazaarPackageName = bazaarPackageName
        this.myketAccessToken = myketAccessToken
        this.myketPackageName = myketPackageName
        this.allowUnverifiedFallback = allowUnverifiedFallback
        this.bypassForTestEnv = bypassForTestEnv
    }

    private val json = Json { ignoreUnknownKeys = true; isLenient = true }

    // Bazaar OAuth token cache
    private var cachedBazaarToken: String? = null
    private var bazaarTokenExpiryEpochSec: Long = 0

    private var bazaarClientId = System.getenv("BAZAAR_CLIENT_ID") ?: "bazaar_client_id"
    private var bazaarClientSecret = System.getenv("BAZAAR_CLIENT_SECRET") ?: "bazaar_client_secret"
    private var bazaarRefreshToken = System.getenv("BAZAAR_REFRESH_TOKEN") ?: "bazaar_refresh_token"
    private var bazaarPackageName = System.getenv("BAZAAR_PACKAGE_NAME") ?: "ir.aispeaking"

    private var myketAccessToken = System.getenv("MYKET_ACCESS_TOKEN") ?: "myket_access_token"
    private var myketPackageName = System.getenv("MYKET_PACKAGE_NAME") ?: "ir.aispeaking"
    private var allowUnverifiedFallback =
        System.getenv("ALLOW_UNVERIFIED_MARKET_PURCHASES")?.equals("true", ignoreCase = true) == true
    private var bypassForTestEnv = System.getenv("APP_ENV") == "test"

    suspend fun verifyPurchase(
        market: String,
        sku: String,
        purchaseToken: String,
        developerPayload: String? = null
    ): MarketVerifyResult {
        // Test / mock verification strictly gated by APP_ENV=test (never triggered by client-supplied token prefix)
        if (bypassForTestEnv) {
            PrintHelper.info("MarketVerification: using simulated verification for token: $purchaseToken ($market)")
            return MarketVerifyResult(
                isValid = true,
                orderId = "mock_order_${Clock.System.now().toEpochMilliseconds()}",
                purchaseState = 0,
                consumptionState = 0,
                developerPayload = developerPayload,
                rawResponse = """{"purchaseState":0,"simulated":true,"market":"$market"}"""
            )
        }

        val normalizedMarket = market.uppercase()
        val isBazaarConfigured =
            bazaarClientId.isNotBlank() &&
                bazaarClientId != "bazaar_client_id" &&
                bazaarClientSecret.isNotBlank() &&
                bazaarClientSecret != "bazaar_client_secret" &&
                bazaarRefreshToken.isNotBlank() &&
                bazaarRefreshToken != "bazaar_refresh_token"
        val isMyketConfigured =
            myketAccessToken.isNotBlank() && myketAccessToken != "myket_access_token"

        if (normalizedMarket in listOf("CAFE_BAZAAR", "BAZAAR") && !isBazaarConfigured) {
            if (allowUnverifiedFallback) {
                PrintHelper.warning("MarketVerification: Bazaar credentials not configured, ALLOW_UNVERIFIED_MARKET_PURCHASES=true.")
                return MarketVerifyResult(
                    isValid = true,
                    orderId = "bazaar_${Clock.System.now().toEpochMilliseconds()}",
                    purchaseState = 0,
                    consumptionState = 0,
                    developerPayload = developerPayload,
                    rawResponse = """{"purchaseState":0,"trustedClient":true,"market":"$market"}"""
                )
            }
            PrintHelper.error("MarketVerification: Bazaar credentials not configured on server. Rejecting purchase verification.")
            return MarketVerifyResult(
                isValid = false,
                errorMessage = "تنظیمات تایید خرید کافه‌بازار روی سرور تکمیل نشده است."
            )
        }
        if (normalizedMarket == "MYKET" && !isMyketConfigured) {
            if (allowUnverifiedFallback) {
                PrintHelper.warning("MarketVerification: Myket credentials not configured, ALLOW_UNVERIFIED_MARKET_PURCHASES=true.")
                return MarketVerifyResult(
                    isValid = true,
                    orderId = "myket_${Clock.System.now().toEpochMilliseconds()}",
                    purchaseState = 0,
                    consumptionState = 0,
                    developerPayload = developerPayload,
                    rawResponse = """{"purchaseState":0,"trustedClient":true,"market":"$market"}"""
                )
            }
            PrintHelper.error("MarketVerification: Myket credentials not configured on server. Rejecting purchase verification.")
            return MarketVerifyResult(
                isValid = false,
                errorMessage = "تنظیمات تایید خرید مایکت روی سرور تکمیل نشده است."
            )
        }

        return when (normalizedMarket) {
            "CAFE_BAZAAR", "BAZAAR" -> verifyCafeBazaar(sku, purchaseToken)
            "MYKET" -> verifyMyket(sku, purchaseToken)
            else -> MarketVerifyResult(
                isValid = false,
                errorMessage = "مارکت پرداخت پشتیبانی نمی‌شود: $market"
            )
        }
    }

    private suspend fun verifyCafeBazaar(sku: String, purchaseToken: String): MarketVerifyResult {
        return try {
            val accessToken = getOrRefreshBazaarAccessToken()
                ?: return MarketVerifyResult(
                    isValid = false,
                    errorMessage = "Failed to obtain Bazaar OAuth access token"
                )

            val url = "https://pardakht.cafebazaar.ir/devapi/v2/api/applications/$bazaarPackageName/subscriptions/$sku/purchases/$purchaseToken/"
            val response: HttpResponse = httpClient.get(url) {
                header(HttpHeaders.Authorization, accessToken)
            }

            val body = response.bodyAsText()
            if (response.status == HttpStatusCode.OK) {
                val parsed = json.decodeFromString<JsonObject>(body)
                val validUntilTimestampMsec = parsed["validUntilTimestampMsec"]?.jsonPrimitive?.longOrNull
                val linkedSubscriptionToken = parsed["linkedSubscriptionToken"]?.jsonPrimitive?.content
                val nowMs = Clock.System.now().toEpochMilliseconds()
                val isActive = validUntilTimestampMsec != null && validUntilTimestampMsec > nowMs

                MarketVerifyResult(
                    isValid = isActive,
                    orderId = linkedSubscriptionToken,
                    purchaseState = if (isActive) 0 else 1,
                    consumptionState = 0,
                    developerPayload = null,
                    validUntilTimestampMsec = validUntilTimestampMsec,
                    rawResponse = body,
                    errorMessage = if (isActive) null else "CafeBazaar subscription is expired or invalid"
                )
            } else {
                MarketVerifyResult(
                    isValid = false,
                    rawResponse = body,
                    errorMessage = "CafeBazaar API error: HTTP ${response.status}"
                )
            }
        } catch (e: Exception) {
            PrintHelper.error("Error verifying with CafeBazaar: ${e.message}")
            MarketVerifyResult(
                isValid = false,
                errorMessage = e.message
            )
        }
    }

    private suspend fun getOrRefreshBazaarAccessToken(): String? {
        val nowSec = Clock.System.now().epochSeconds
        if (cachedBazaarToken != null && nowSec < bazaarTokenExpiryEpochSec - 60) {
            return cachedBazaarToken
        }

        return try {
            val tokenUrl = "https://pardakht.cafebazaar.ir/devapi/v2/auth/token/"
            val response: HttpResponse = httpClient.submitForm(
                url = tokenUrl,
                formParameters = parameters {
                    append("grant_type", "refresh_token")
                    append("client_id", bazaarClientId)
                    append("client_secret", bazaarClientSecret)
                    append("refresh_token", bazaarRefreshToken)
                }
            )

            if (response.status == HttpStatusCode.OK) {
                val tokenResponse = response.body<BazaarTokenResponse>()
                cachedBazaarToken = tokenResponse.access_token
                bazaarTokenExpiryEpochSec = nowSec + tokenResponse.expires_in
                tokenResponse.access_token
            } else {
                PrintHelper.error("Bazaar token request failed: HTTP ${response.status}")
                null
            }
        } catch (e: Exception) {
            PrintHelper.error("Exception fetching Bazaar OAuth token: ${e.message}")
            null
        }
    }

    private suspend fun verifyMyket(sku: String, purchaseToken: String): MarketVerifyResult {
        return try {
            val url = "https://developer.myket.ir/api/partners/applications/$myketPackageName/purchases/products/$sku/tokens/$purchaseToken"
            val response: HttpResponse = httpClient.get(url) {
                header("X-Access-Token", myketAccessToken)
            }

            val body = response.bodyAsText()
            if (response.status == HttpStatusCode.OK) {
                val parsed = json.decodeFromString<JsonObject>(body)
                val purchaseState = parsed["purchaseState"]?.jsonPrimitive?.intOrNull ?: 1
                val consumptionState = parsed["consumptionState"]?.jsonPrimitive?.intOrNull ?: 0
                val payload = parsed["developerPayload"]?.jsonPrimitive?.content

                MarketVerifyResult(
                    isValid = purchaseState == 0,
                    purchaseState = purchaseState,
                    consumptionState = consumptionState,
                    developerPayload = payload,
                    rawResponse = body,
                    errorMessage = if (purchaseState == 0) null else "Myket purchaseState is $purchaseState"
                )
            } else {
                MarketVerifyResult(
                    isValid = false,
                    rawResponse = body,
                    errorMessage = "Myket API error: HTTP ${response.status}"
                )
            }
        } catch (e: Exception) {
            PrintHelper.error("Error verifying with Myket: ${e.message}")
            MarketVerifyResult(
                isValid = false,
                errorMessage = e.message
            )
        }
    }
}
