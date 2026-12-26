package ir.aispeaking.billing

import androidx.activity.ComponentActivity
import com.getcapacitor.JSArray
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.launch

@CapacitorPlugin(name = "MarketBilling")
class MarketBillingPlugin : Plugin() {

    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Main.immediate)
    private var driver: MarketBillingDriver? = null

    private fun getOrCreateDriver(): MarketBillingDriver {
        val existing = driver
        if (existing != null) return existing
        val created = MarketBillingDriverFactory.create(context)
        driver = created
        return created
    }

    @PluginMethod
    fun checkAvailability(call: PluginCall) {
        val currentDriver = getOrCreateDriver()
        scope.launch {
            val available = try {
                currentDriver.checkAvailability()
            } catch (_: Exception) {
                false
            }
            call.resolve(
                JSObject().apply {
                    put("available", available)
                    put("market", currentDriver.market)
                },
            )
        }
    }

    @PluginMethod
    fun getActiveSubscriptions(call: PluginCall) {
        val currentDriver = getOrCreateDriver()
        scope.launch {
            val items = try {
                currentDriver.getActiveSubscriptions()
            } catch (_: Exception) {
                emptyList()
            }
            val array = JSArray()
            for (sub in items) {
                array.put(
                    JSObject().apply {
                        put("purchaseToken", sub.purchaseToken)
                        put("orderId", sub.orderId)
                        put("sku", sub.sku)
                        put("developerPayload", sub.developerPayload)
                        put("market", sub.market)
                    },
                )
            }
            call.resolve(
                JSObject().apply {
                    put("subscriptions", array)
                },
            )
        }
    }

    @PluginMethod
    fun purchase(call: PluginCall) {
        val sku = call.getString("sku")?.trim().orEmpty()
        if (sku.isEmpty()) {
            call.reject("شناسه محصول (sku) ارسال نشده است.")
            return
        }
        val payload = call.getString("payload")
        val dynamicPriceToken = call.getString("dynamicPriceToken")
        val activity = activity as? ComponentActivity
        if (activity == null) {
            call.resolve(
                JSObject().apply {
                    put("status", "error")
                    put("errorCode", -2)
                    put("message", "اکتیویتی فعال جهت نمایش درگاه پرداخت یافت نشد.")
                },
            )
            return
        }

        val currentDriver = getOrCreateDriver()
        scope.launch {
            val outcome = try {
                currentDriver.purchase(
                    activity = activity,
                    sku = sku,
                    payload = payload,
                    dynamicPriceToken = dynamicPriceToken,
                )
            } catch (e: Exception) {
                BillingOutcome.Error(
                    errorCode = -99,
                    message = e.message ?: "خطای غیرمنتظره در فرآیند پرداخت",
                )
            }

            val result = JSObject()
            when (outcome) {
                is BillingOutcome.Success -> {
                    result.put("status", "success")
                    result.put("purchaseToken", outcome.purchaseToken)
                    result.put("orderId", outcome.orderId)
                    result.put("sku", outcome.sku)
                    result.put("developerPayload", outcome.developerPayload)
                    result.put("market", outcome.market)
                }
                is BillingOutcome.Cancelled -> {
                    result.put("status", "cancelled")
                    result.put("message", outcome.message)
                }
                is BillingOutcome.Error -> {
                    result.put("status", "error")
                    result.put("errorCode", outcome.errorCode)
                    result.put("message", outcome.message)
                }
            }
            call.resolve(result)
        }
    }

    @PluginMethod
    fun consume(call: PluginCall) {
        val purchaseToken = call.getString("purchaseToken")?.trim().orEmpty()
        if (purchaseToken.isEmpty()) {
            call.resolve(
                JSObject().apply {
                    put("consumed", false)
                    put("message", "توکن خرید ارسال نشده است.")
                },
            )
            return
        }

        val currentDriver = getOrCreateDriver()
        scope.launch {
            val consumed = try {
                currentDriver.consume(purchaseToken)
            } catch (_: Exception) {
                false
            }
            call.resolve(
                JSObject().apply {
                    put("consumed", consumed)
                },
            )
        }
    }

    override fun handleOnDestroy() {
        driver?.disconnect()
        driver = null
        scope.cancel()
        super.handleOnDestroy()
    }
}
