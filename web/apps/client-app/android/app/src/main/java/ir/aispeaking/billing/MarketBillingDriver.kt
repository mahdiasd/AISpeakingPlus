package ir.aispeaking.billing

import androidx.activity.ComponentActivity

sealed class BillingOutcome {
    data class Success(
        val purchaseToken: String,
        val orderId: String?,
        val sku: String,
        val developerPayload: String?,
        val market: String,
    ) : BillingOutcome()

    data class Cancelled(val message: String) : BillingOutcome()

    data class Error(val errorCode: Int, val message: String) : BillingOutcome()
}

data class ActiveMarketSubscription(
    val purchaseToken: String,
    val orderId: String?,
    val sku: String,
    val developerPayload: String?,
    val market: String,
)

interface MarketBillingDriver {
    val market: String

    suspend fun checkAvailability(): Boolean

    suspend fun getActiveSubscriptions(): List<ActiveMarketSubscription> = emptyList()

    suspend fun purchase(
        activity: ComponentActivity,
        sku: String,
        payload: String?,
        dynamicPriceToken: String?,
    ): BillingOutcome

    suspend fun consume(purchaseToken: String): Boolean

    fun disconnect()
}
