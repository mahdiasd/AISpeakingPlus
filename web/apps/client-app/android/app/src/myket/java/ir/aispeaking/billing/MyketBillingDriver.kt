package ir.aispeaking.billing

import android.app.Activity
import android.app.PendingIntent
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.ServiceConnection
import android.os.IBinder
import androidx.activity.ComponentActivity
import androidx.activity.result.ActivityResultLauncher
import androidx.activity.result.IntentSenderRequest
import androidx.activity.result.contract.ActivityResultContracts
import kotlinx.coroutines.CompletableDeferred
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.suspendCancellableCoroutine
import kotlinx.coroutines.withContext
import org.json.JSONObject
import java.util.UUID
import kotlin.coroutines.resume

class MyketBillingDriver(context: Context) : MarketBillingDriver {

    override val market: String = "MYKET"

    private val appContext = context.applicationContext
    private var billingService: IInAppBillingService? = null
    private var activeConnection: ServiceConnection? = null
    private var isConnected = false

    private suspend fun startConnection(): Boolean = withContext(Dispatchers.Main) {
        if (isConnected && billingService != null) return@withContext true

        val deferred = CompletableDeferred<Boolean>()
        val connection = object : ServiceConnection {
            override fun onServiceConnected(name: ComponentName?, service: IBinder?) {
                billingService = IInAppBillingService.Stub.asInterface(service)
                isConnected = true
                if (!deferred.isCompleted) deferred.complete(true)
            }

            override fun onServiceDisconnected(name: ComponentName?) {
                billingService = null
                isConnected = false
                if (!deferred.isCompleted) deferred.complete(false)
            }
        }
        activeConnection = connection

        try {
            val intent = Intent("ir.mservices.market.InAppBillingService.BIND").apply {
                setPackage("ir.mservices.market")
            }
            val bound = appContext.bindService(intent, connection, Context.BIND_AUTO_CREATE)
            if (!bound && !deferred.isCompleted) {
                deferred.complete(false)
            }
        } catch (_: Exception) {
            if (!deferred.isCompleted) deferred.complete(false)
        }

        deferred.await()
    }

    override suspend fun checkAvailability(): Boolean = startConnection()

    override suspend fun purchase(
        activity: ComponentActivity,
        sku: String,
        payload: String?,
        dynamicPriceToken: String?,
    ): BillingOutcome {
        if (!isConnected || billingService == null) {
            val connected = startConnection()
            if (!connected) {
                return BillingOutcome.Error(
                    errorCode = -1,
                    message = "اتصال به سرویس پرداخت مایکت برقرار نشد. لطفاً نصب بودن برنامه مایکت را بررسی نمایید.",
                )
            }
        }

        val buyBundle = withContext(Dispatchers.IO) {
            try {
                billingService?.getBuyIntent(
                    apiVersion = 3,
                    packageName = appContext.packageName,
                    sku = sku,
                    type = "inapp",
                    developerPayload = payload ?: "",
                )
            } catch (_: Exception) {
                null
            }
        } ?: return BillingOutcome.Error(
            errorCode = -3,
            message = "خطا در دریافت اطلاعات درگاه پرداخت از مایکت",
        )

        val responseCode = buyBundle.getInt("RESPONSE_CODE", -1)
        if (responseCode != 0) {
            val errorMsg = when (responseCode) {
                1 -> "خرید توسط کاربر لغو شد"
                3 -> "پرداخت در نسخه مایکت نصب‌شده روی این دستگاه پشتیبانی نمی‌شود"
                4 -> "محصول مورد نظر در مایکت یافت نشد یا غیرفعال است"
                7 -> "این محصول قبلاً خریداری شده است"
                else -> "خطای پرداخت مایکت (کد $responseCode)"
            }
            return if (responseCode == 1) {
                BillingOutcome.Cancelled(errorMsg)
            } else {
                BillingOutcome.Error(responseCode, errorMsg)
            }
        }

        @Suppress("DEPRECATION")
        val pendingIntent = buyBundle.getParcelable<PendingIntent>("BUY_INTENT")
            ?: return BillingOutcome.Error(-4, "شناسه اینتنت پرداخت از مایکت دریافت نشد")

        return suspendCancellableCoroutine { continuation ->
            val launcherKey = "myket_purchase_${UUID.randomUUID()}"
            var launcher: ActivityResultLauncher<IntentSenderRequest>? = null

            launcher = activity.activityResultRegistry.register(
                launcherKey,
                ActivityResultContracts.StartIntentSenderForResult(),
            ) { result ->
                launcher?.unregister()
                if (result.resultCode == Activity.RESULT_OK) {
                    val purchaseData = result.data?.getStringExtra("INAPP_PURCHASE_DATA")
                    if (purchaseData != null) {
                        try {
                            val parsed = JSONObject(purchaseData)
                            val token = parsed.optString("purchaseToken", "")
                            val orderId = parsed.optString("orderId", "").takeIf { it.isNotEmpty() }
                            val prodId = parsed.optString("productId", sku).ifEmpty { sku }
                            val devPayload = parsed.optString("developerPayload", "").takeIf { it.isNotEmpty() }

                            if (continuation.isActive) {
                                continuation.resume(
                                    BillingOutcome.Success(
                                        purchaseToken = token,
                                        orderId = orderId,
                                        sku = prodId,
                                        developerPayload = devPayload,
                                        market = market,
                                    ),
                                )
                            }
                        } catch (e: Exception) {
                            if (continuation.isActive) {
                                continuation.resume(
                                    BillingOutcome.Error(
                                        errorCode = -5,
                                        message = "خطا در تجزیه رسید پرداخت مایکت: ${e.message}",
                                    ),
                                )
                            }
                        }
                    } else if (continuation.isActive) {
                        continuation.resume(
                            BillingOutcome.Error(
                                errorCode = -6,
                                message = "رسید خرید از مایکت دریافت نشد",
                            ),
                        )
                    }
                } else if (continuation.isActive) {
                    continuation.resume(BillingOutcome.Cancelled("پرداخت توسط شما لغو شد."))
                }
            }

            try {
                launcher.launch(IntentSenderRequest.Builder(pendingIntent.intentSender).build())
            } catch (e: Exception) {
                launcher.unregister()
                if (continuation.isActive) {
                    continuation.resume(
                        BillingOutcome.Error(
                            errorCode = -7,
                            message = "خطا در باز کردن درگاه پرداخت مایکت: ${e.message}",
                        ),
                    )
                }
            }
        }
    }

    override suspend fun consume(purchaseToken: String): Boolean {
        if (!isConnected || billingService == null) {
            val connected = startConnection()
            if (!connected) return false
        }

        return withContext(Dispatchers.IO) {
            try {
                billingService?.consumePurchase(
                    apiVersion = 3,
                    packageName = appContext.packageName,
                    purchaseToken = purchaseToken,
                ) == 0
            } catch (_: Exception) {
                false
            }
        }
    }

    override fun disconnect() {
        try {
            val conn = activeConnection
            if (isConnected && conn != null) {
                appContext.unbindService(conn)
            }
        } catch (_: Exception) {
        }
        activeConnection = null
        billingService = null
        isConnected = false
    }
}
