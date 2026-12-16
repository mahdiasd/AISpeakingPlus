package ir.aispeaking.billing

import android.content.Context

object MarketBillingDriverFactory {
    fun create(context: Context): MarketBillingDriver = BazaarBillingDriver(context)
}
