package ir.aispeaking.billing

import android.content.Context
import androidx.activity.ComponentActivity
import ir.cafebazaar.poolakey.Connection
import ir.cafebazaar.poolakey.Payment
import ir.cafebazaar.poolakey.config.PaymentConfiguration
import ir.cafebazaar.poolakey.config.SecurityCheck
import ir.cafebazaar.poolakey.entity.PurchaseState
import ir.cafebazaar.poolakey.request.PurchaseRequest
import kotlinx.coroutines.CompletableDeferred
import kotlinx.coroutines.suspendCancellableCoroutine
import kotlin.coroutines.resume

class BazaarBillingDriver(
    context: Context,
    rsaPublicKey: String? = null,
) : MarketBillingDriver {

    override val market: String = "CAFE_BAZAAR"

    private val paymentConfig = PaymentConfiguration(
        localSecurityCheck = if (!rsaPublicKey.isNullOrBlank()) {
            SecurityCheck.Enable(rsaPublicKey = rsaPublicKey)
        } else {
            SecurityCheck.Disable
        },
    )

    private val payment = Payment(context = context.applicationContext, config = paymentConfig)
    private var connection: Connection? = null
    private var isConnected = false

    private suspend fun startConnection(): Boolean {
        if (isConnected) return true
        val deferred = CompletableDeferred<Boolean>()
        connection = payment.connect {
            connectionSucceed {
                isConnected = true
                if (!deferred.isCompleted) deferred.complete(true)
            }
            connectionFailed {
                isConnected = false
                if (!deferred.isCompleted) deferred.complete(false)
            }
            disconnected {
                isConnected = false
            }
        }
        return deferred.await()
    }

    override suspend fun checkAvailability(): Boolean = startConnection()

    override suspend fun getActiveSubscriptions(): List<ActiveMarketSubscription> {
        if (!isConnected) {
            val connected = startConnection()
            if (!connected) return emptyList()
        }

        return suspendCancellableCoroutine { continuation ->
            payment.getSubscribedProducts {
                querySucceed { purchases ->
                    if (continuation.isActive) {
                        val active = purchases
                            .filter { it.purchaseState == PurchaseState.PURCHASED && it.purchaseToken.isNotBlank() }
                            .map {
                                ActiveMarketSubscription(
                                    purchaseToken = it.purchaseToken,
                                    orderId = it.orderId,
                                    sku = it.productId,
                                    developerPayload = it.payload,
                                    market = market,
                                )
                            }
                        continuation.resume(active)
                    }
                }
                queryFailed { _ ->
                    if (continuation.isActive) {
                        continuation.resume(emptyList())
                    }
                }
            }
        }
    }

    override suspend fun purchase(
        activity: ComponentActivity,
        sku: String,
        payload: String?,
        dynamicPriceToken: String?,
    ): BillingOutcome {
        if (!isConnected) {
            val connected = startConnection()
            if (!connected) {
                return BillingOutcome.Error(
                    errorCode = -1,
                    message = "اتصال به سرویس پرداخت کافه بازار برقرار نشد. لطفاً نصب بودن کافه بازار را بررسی نمایید.",
                )
            }
        }

        return suspendCancellableCoroutine { continuation ->
            val request = PurchaseRequest(
                productId = sku,
                payload = payload ?: "",
                dynamicPriceToken = dynamicPriceToken,
            )

            payment.subscribeProduct(
                registry = activity.activityResultRegistry,
                request = request,
            ) {
                purchaseFlowBegan {}
                failedToBeginFlow { throwable ->
                    if (continuation.isActive) {
                        continuation.resume(
                            BillingOutcome.Error(
                                errorCode = -3,
                                message = throwable.message ?: "خطا در شروع فرآیند خرید کافه بازار",
                            ),
                        )
                    }
                }
                purchaseSucceed { purchaseEntity ->
                    if (continuation.isActive) {
                        continuation.resume(
                            BillingOutcome.Success(
                                purchaseToken = purchaseEntity.purchaseToken,
                                orderId = purchaseEntity.orderId,
                                sku = purchaseEntity.productId,
                                developerPayload = purchaseEntity.payload,
                                market = market,
                            ),
                        )
                    }
                }
                purchaseCanceled {
                    if (continuation.isActive) {
                        continuation.resume(
                            BillingOutcome.Cancelled("پرداخت توسط شما لغو شد."),
                        )
                    }
                }
                purchaseFailed { throwable ->
                    if (continuation.isActive) {
                        continuation.resume(
                            BillingOutcome.Error(
                                errorCode = -4,
                                message = throwable.message ?: "پرداخت در کافه بازار ناموفق بود",
                            ),
                        )
                    }
                }
            }
        }
    }

    override suspend fun consume(purchaseToken: String): Boolean {
        // CafeBazaar plans (30_day, 90_day, 180_day) are native subscriptions and must not be consumed.
        return true
    }

    override fun disconnect() {
        try {
            connection?.disconnect()
        } catch (_: Exception) {
        }
        connection = null
        isConnected = false
    }
}
