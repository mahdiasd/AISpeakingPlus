package ir.aispeaking.auth

import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNull

class SmsOtpAutoFillParserTest {

    @Test
    fun extractsOtpFromStandardSmsIrTemplate() {
        val message = "کد ورود به AISpeaking:\n48219\nsEkR5IGvUNM"
        assertEquals("48219", extractOtpCodeFromSms(message, otpLength = 5))
    }

    @Test
    fun extractsAndNormalizesPersianDigits() {
        val message = "کد ورود به AISpeaking:\n۴۸۲۱۹\nsEkR5IGvUNM"
        assertEquals("48219", extractOtpCodeFromSms(message, otpLength = 5))
    }

    @Test
    fun returnsNullWhenNoFiveDigitCodePresent() {
        assertNull(extractOtpCodeFromSms("کد ورود موجود نیست 123 123456", otpLength = 5))
    }
}
