package ir.aispeaking.otp

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class SmsOtpParserTest {

    @Test
    fun extractsAsciiCodeFromPersianSmsWithAndroidHash() {
        val message = "کد ورود شما به AI Speaking: 48291\nsEkR5IGvUNM"
        assertEquals("48291", SmsOtpParser.extractOtpCode(message, 5))
    }

    @Test
    fun extractsPersianDigitsWithBidiMarks() {
        val message = "کد تایید شما: \u200F۸۷۷۹۹\u200E است."
        assertEquals("87799", SmsOtpParser.extractOtpCode(message, 5))
    }

    @Test
    fun prefersWebOtpHashFormat() {
        val message = "کد ورود: 123456\n@aispeaking.ir #54321"
        assertEquals("54321", SmsOtpParser.extractOtpCode(message, 5))
    }

    @Test
    fun extractsArabicIndicDigits() {
        val message = "OTP code is ١٢٣٤٥"
        assertEquals("12345", SmsOtpParser.extractOtpCode(message, 5))
    }

    @Test
    fun returnsNullWhenNoCodePresent() {
        assertNull(SmsOtpParser.extractOtpCode("سلام خوش آمدید", 5))
        assertNull(SmsOtpParser.extractOtpCode(null, 5))
    }
}
