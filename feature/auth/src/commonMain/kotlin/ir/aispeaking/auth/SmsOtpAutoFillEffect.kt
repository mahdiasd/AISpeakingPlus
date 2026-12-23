package ir.aispeaking.auth

import androidx.compose.runtime.Composable

internal fun extractOtpCodeFromSms(message: String, otpLength: Int = 5): String? {
    val normalized = buildString(message.length) {
        for (ch in message) {
            when (ch) {
                in '۰'..'۹' -> append((ch.code - '۰'.code + '0'.code).toChar())
                in '٠'..'٩' -> append((ch.code - '٠'.code + '0'.code).toChar())
                else -> append(ch)
            }
        }
    }
    val regex = Regex("(?<!\\d)(\\d{$otpLength})(?!\\d)")
    return regex.find(normalized)?.groupValues?.getOrNull(1)
}

@Composable
expect fun SmsOtpAutoFillEffect(
    enabled: Boolean,
    otpLength: Int = 5,
    onOtpReceived: (String) -> Unit
)
