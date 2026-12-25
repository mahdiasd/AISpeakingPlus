package ir.aispeaking.telemetry

import android.os.Bundle
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import com.google.firebase.analytics.FirebaseAnalytics
import com.google.firebase.crashlytics.FirebaseCrashlytics

private class JsRuntimeException(
    message: String,
    private val jsStack: String?,
) : RuntimeException(message) {
    override fun toString(): String {
        val base = super.toString()
        return if (!jsStack.isNullOrBlank()) "$base\n$jsStack" else base
    }
}

@CapacitorPlugin(name = "FirebaseTelemetry")
class FirebaseTelemetryPlugin : Plugin() {

    private fun crashlytics(): FirebaseCrashlytics? = runCatching {
        FirebaseCrashlytics.getInstance()
    }.getOrNull()

    private fun analytics(): FirebaseAnalytics? = runCatching {
        FirebaseAnalytics.getInstance(context)
    }.getOrNull()

    @PluginMethod
    fun recordException(call: PluginCall) {
        val message = call.getString("message")?.trim().orEmpty().ifEmpty { "Unknown JS error" }
        val stack = call.getString("stack")?.take(MAX_STACK_LENGTH)
        val source = call.getString("source")?.take(64) ?: "js"
        val screenName = call.getString("screenName")?.take(64)
        val fatal = call.getBoolean("fatal") ?: false

        crashlytics()?.let { c ->
            runCatching {
                c.setCustomKey("error_source", source)
                c.setCustomKey("error_fatal", fatal)
                if (!screenName.isNullOrBlank()) {
                    c.setCustomKey("current_screen", screenName)
                }
                c.log("[$source] ${message.take(200)}")
                if (!stack.isNullOrBlank()) {
                    c.log(stack.take(500))
                }
                c.recordException(JsRuntimeException(message, stack))
            }
        }

        call.resolve()
    }

    @PluginMethod
    fun logScreenView(call: PluginCall) {
        val screenName = call.getString("screenName")?.trim().orEmpty()
        if (screenName.isEmpty()) {
            call.resolve()
            return
        }
        val screenPath = call.getString("screenPath")?.trim().orEmpty().ifEmpty { screenName }
        val screenClass = call.getString("screenClass")?.trim().orEmpty().ifEmpty { screenName }
        val platform = call.getString("platform")?.trim()
        val distributionChannel = call.getString("distributionChannel")?.trim()

        crashlytics()?.let { c ->
            runCatching {
                c.setCustomKey("current_screen", screenName.take(64))
                c.setCustomKey("current_path", screenPath.take(100))
                c.log("screen_view: $screenName ($screenPath)")
            }
        }

        analytics()?.let { a ->
            runCatching {
                val bundle = Bundle().apply {
                    putString(FirebaseAnalytics.Param.SCREEN_NAME, screenName.take(100))
                    putString(FirebaseAnalytics.Param.SCREEN_CLASS, screenClass.take(100))
                    putString("page_path", screenPath.take(100))
                    if (!platform.isNullOrBlank()) {
                        putString("platform", platform.take(40))
                    }
                    if (!distributionChannel.isNullOrBlank()) {
                        putString("distribution_channel", distributionChannel.take(40))
                    }
                }
                a.logEvent(FirebaseAnalytics.Event.SCREEN_VIEW, bundle)
            }
        }

        call.resolve()
    }

    @PluginMethod
    fun logEvent(call: PluginCall) {
        val name = call.getString("name")?.trim().orEmpty()
        if (name.isEmpty()) {
            call.resolve()
            return
        }
        val params = call.getObject("params")
        analytics()?.let { a ->
            runCatching {
                val bundle = params.toBundle()
                a.logEvent(name.take(40), bundle)
            }
        }
        call.resolve()
    }

    @PluginMethod
    fun logBreadcrumb(call: PluginCall) {
        val message = call.getString("message")?.trim().orEmpty()
        if (message.isNotEmpty()) {
            crashlytics()?.let { c ->
                runCatching { c.log(message.take(500)) }
            }
        }
        call.resolve()
    }

    @PluginMethod
    fun setCustomKey(call: PluginCall) {
        val key = call.getString("key")?.trim().orEmpty()
        val value = call.getString("value")
        if (key.isNotEmpty() && value != null) {
            crashlytics()?.let { c ->
                runCatching { c.setCustomKey(key.take(64), value.take(100)) }
            }
        }
        call.resolve()
    }

    @PluginMethod
    fun setUserProperty(call: PluginCall) {
        val name = call.getString("name")?.trim().orEmpty()
        if (name.isEmpty()) {
            call.resolve()
            return
        }
        val rawValue = call.getString("value")
        val value = if (rawValue == null || rawValue.isBlank()) null else rawValue.trim()
        analytics()?.let { a ->
            runCatching { a.setUserProperty(name.take(24), value?.take(36)) }
        }
        crashlytics()?.let { c ->
            runCatching { c.setCustomKey(name.take(64), value?.take(100) ?: "") }
        }
        call.resolve()
    }

    @PluginMethod
    fun setUserId(call: PluginCall) {
        val userId = call.getString("userId")?.trim().orEmpty()
        crashlytics()?.let { c ->
            runCatching { c.setUserId(userId) }
        }
        analytics()?.let { a ->
            runCatching { a.setUserId(userId.ifEmpty { null }) }
        }
        call.resolve()
    }

    private fun JSObject?.toBundle(): Bundle {
        val bundle = Bundle()
        if (this == null) return bundle
        val keys = keys()
        while (keys.hasNext()) {
            val rawKey = keys.next() ?: continue
            val key = rawKey.take(40)
            val value = opt(rawKey) ?: continue
            when (value) {
                is Boolean -> bundle.putBoolean(key, value)
                is Int -> bundle.putLong(key, value.toLong())
                is Long -> bundle.putLong(key, value)
                is Double -> bundle.putDouble(key, value)
                is Float -> bundle.putDouble(key, value.toDouble())
                is Number -> bundle.putDouble(key, value.toDouble())
                else -> bundle.putString(key, value.toString().take(100))
            }
        }
        return bundle
    }

    private companion object {
        const val MAX_STACK_LENGTH = 2000
    }
}
