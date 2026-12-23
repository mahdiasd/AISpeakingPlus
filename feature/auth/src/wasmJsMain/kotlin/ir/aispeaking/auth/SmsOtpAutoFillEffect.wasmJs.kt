package ir.aispeaking.auth

import androidx.compose.runtime.Composable

@Composable
actual fun SmsOtpAutoFillEffect(
    enabled: Boolean,
    otpLength: Int,
    onOtpReceived: (String) -> Unit
) {
    // No-op on WasmJs web target
}
