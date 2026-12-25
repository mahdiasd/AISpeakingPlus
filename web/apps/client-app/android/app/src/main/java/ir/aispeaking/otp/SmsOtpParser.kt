package ir.aispeaking.otp

object SmsOtpParser {
    private val BIDI_AND_INVISIBLE_REGEX = Regex("[\\u200C\\u200D\\u200E\\u200F\\u202A-\\u202E\\u2066-\\u2069\\uFEFF]")
    private val WEB_OTP_HASH_REGEX = Regex("#(\\d{4,6})")
    private val FALLBACK_DIGITS_REGEX = Regex("(?<!\\d)(\\d{4,6})(?!\\d)")

    fun normalizeDigits(input: String): String {
        val sb = StringBuilder(input.length)
        for (ch in input) {
            when (ch) {
                in '\u06F0'..'\u06F9' -> sb.append((ch - '\u06F0' + '0'.code).toChar())
                in '\u0660'..'\u0669' -> sb.append((ch - '\u0660' + '0'.code).toChar())
                else -> sb.append(ch)
            }
        }
        return sb.toString()
    }

    fun extractOtpCode(message: String?, expectedLength: Int = 5): String? {
        if (message.isNullOrBlank()) return null
        val cleaned = normalizeDigits(message).replace(BIDI_AND_INVISIBLE_REGEX, "")

        WEB_OTP_HASH_REGEX.find(cleaned)?.groupValues?.getOrNull(1)?.let { return it }

        if (expectedLength in 4..8) {
            val exactRegex = Regex("(?<!\\d)(\\d{$expectedLength})(?!\\d)")
            exactRegex.find(cleaned)?.groupValues?.getOrNull(1)?.let { return it }
        }

        return FALLBACK_DIGITS_REGEX.find(cleaned)?.groupValues?.getOrNull(1)
    }
}
