package ir.aispeaking

import android.Manifest
import android.content.pm.PackageManager
import android.os.Bundle
import android.webkit.PermissionRequest
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
import androidx.core.content.ContextCompat
import com.getcapacitor.BridgeActivity
import com.getcapacitor.BridgeWebChromeClient
import ir.aispeaking.billing.MarketBillingPlugin
import ir.aispeaking.otp.SmsOtpPlugin
import ir.aispeaking.telemetry.FirebaseTelemetryPlugin

class MainActivity : BridgeActivity() {

    private var pendingAudioPermissionRequest: PermissionRequest? = null

    private val recordAudioPermissionLauncher = registerForActivityResult(
        ActivityResultContracts.RequestPermission(),
    ) { granted ->
        val pending = pendingAudioPermissionRequest
        pendingAudioPermissionRequest = null
        if (pending != null) {
            runOnUiThread {
                if (granted) {
                    pending.grant(pending.resources)
                } else {
                    pending.deny()
                }
            }
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        registerPlugin(MarketBillingPlugin::class.java)
        registerPlugin(FirebaseTelemetryPlugin::class.java)
        registerPlugin(SmsOtpPlugin::class.java)
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()

        bridge?.webView?.webChromeClient = object : BridgeWebChromeClient(bridge) {
            override fun onPermissionRequest(request: PermissionRequest) {
                val wantsAudio = request.resources.contains(PermissionRequest.RESOURCE_AUDIO_CAPTURE)
                if (!wantsAudio) {
                    super.onPermissionRequest(request)
                    return
                }

                val hasRecordAudio = ContextCompat.checkSelfPermission(
                    this@MainActivity,
                    Manifest.permission.RECORD_AUDIO,
                ) == PackageManager.PERMISSION_GRANTED

                if (hasRecordAudio) {
                    runOnUiThread {
                        request.grant(request.resources)
                    }
                } else {
                    pendingAudioPermissionRequest?.deny()
                    pendingAudioPermissionRequest = request
                    recordAudioPermissionLauncher.launch(Manifest.permission.RECORD_AUDIO)
                }
            }
        }
    }

    override fun onDestroy() {
        pendingAudioPermissionRequest?.deny()
        pendingAudioPermissionRequest = null
        super.onDestroy()
    }
}
