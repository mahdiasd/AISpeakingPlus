package ir.aispeaking.otp

import android.app.Activity
import android.content.ActivityNotFoundException
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import androidx.activity.result.ActivityResultLauncher
import androidx.activity.result.contract.ActivityResultContracts
import androidx.core.content.ContextCompat
import androidx.core.os.BundleCompat
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import com.google.android.gms.auth.api.phone.SmsRetriever
import com.google.android.gms.common.api.CommonStatusCodes
import com.google.android.gms.common.api.Status

@CapacitorPlugin(name = "SmsOtp")
class SmsOtpPlugin : Plugin() {

    private var consentLauncher: ActivityResultLauncher<Intent>? = null
    private var smsReceiver: BroadcastReceiver? = null
    private var expectedLength: Int = 5

    override fun load() {
        super.load()
        consentLauncher = bridge.registerForActivityResult(
            ActivityResultContracts.StartActivityForResult(),
        ) { result ->
            if (result.resultCode == Activity.RESULT_OK) {
                val message = result.data?.getStringExtra(SmsRetriever.EXTRA_SMS_MESSAGE)
                val code = SmsOtpParser.extractOtpCode(message, expectedLength)
                if (code != null) {
                    val payload = JSObject().apply {
                        put("code", code)
                        put("message", message ?: "")
                    }
                    notifyListeners("otpReceived", payload, true)
                }
            }
        }
    }

    @PluginMethod
    fun startListening(call: PluginCall) {
        val currentActivity = activity
        if (currentActivity == null) {
            call.reject("No active Activity available for SMS User Consent")
            return
        }

        expectedLength = call.getInt("length") ?: 5
        unregisterReceiver()

        val receiver = object : BroadcastReceiver() {
            override fun onReceive(context: Context?, intent: Intent?) {
                if (SmsRetriever.SMS_RETRIEVED_ACTION != intent?.action) return
                val extras = intent.extras ?: return
                val status = BundleCompat.getParcelable(
                    extras,
                    SmsRetriever.EXTRA_STATUS,
                    Status::class.java,
                ) ?: return

                when (status.statusCode) {
                    CommonStatusCodes.SUCCESS -> {
                        val consentIntent = BundleCompat.getParcelable(
                            extras,
                            SmsRetriever.EXTRA_CONSENT_INTENT,
                            Intent::class.java,
                        )
                        unregisterReceiver()
                        if (consentIntent != null) {
                            activity?.runOnUiThread {
                                try {
                                    consentLauncher?.launch(consentIntent)
                                } catch (_: ActivityNotFoundException) {
                                    // Consent UI unavailable on this device
                                } catch (_: SecurityException) {
                                    // Consent intent denied by system
                                }
                            }
                        }
                    }

                    CommonStatusCodes.TIMEOUT -> {
                        unregisterReceiver()
                        notifyListeners("otpTimeout", JSObject())
                    }
                }
            }
        }

        smsReceiver = receiver
        val intentFilter = IntentFilter(SmsRetriever.SMS_RETRIEVED_ACTION)
        ContextCompat.registerReceiver(
            context,
            receiver,
            intentFilter,
            SmsRetriever.SEND_PERMISSION,
            null,
            ContextCompat.RECEIVER_EXPORTED,
        )

        SmsRetriever.getClient(currentActivity)
            .startSmsUserConsent(null)
            .addOnSuccessListener {
                call.resolve(JSObject().apply { put("started", true) })
            }
            .addOnFailureListener { error ->
                unregisterReceiver()
                call.reject("Failed to start SMS User Consent", error)
            }
    }

    @PluginMethod
    fun stopListening(call: PluginCall) {
        unregisterReceiver()
        call.resolve()
    }

    override fun handleOnDestroy() {
        unregisterReceiver()
        super.handleOnDestroy()
    }

    private fun unregisterReceiver() {
        val receiver = smsReceiver ?: return
        smsReceiver = null
        try {
            context.unregisterReceiver(receiver)
        } catch (_: IllegalArgumentException) {
            // Receiver was already unregistered
        }
    }
}
