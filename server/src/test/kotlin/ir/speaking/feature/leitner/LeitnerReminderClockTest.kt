package ir.speaking.feature.leitner

import ir.speaking.feature.leitner.reminder.LeitnerReminderClock
import java.time.ZoneId
import java.time.ZonedDateTime
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertTrue

class LeitnerReminderClockTest {
    private val tehran = ZoneId.of("Asia/Tehran")
    private val utc = ZoneId.of("UTC")

    @Test
    fun dueExactlyAtLocalTime() {
        // 16:30 UTC == 20:00 Tehran (UTC+3:30)
        val now = ZonedDateTime.of(2026, 12, 13, 16, 30, 5, 0, utc)
        assertTrue(LeitnerReminderClock.isDue("20:00", tehran, now))
    }

    @Test
    fun notDueBeforeOrLongAfter() {
        assertFalse(LeitnerReminderClock.isDue("20:00", tehran, ZonedDateTime.of(2026, 12, 13, 16, 29, 0, 0, utc)))
        assertFalse(LeitnerReminderClock.isDue("20:00", tehran, ZonedDateTime.of(2026, 12, 13, 16, 40, 0, 0, utc)))
    }

    @Test
    fun invalidInputsAreSafe() {
        assertEquals(null, LeitnerReminderClock.parseTime("25:00"))
        assertEquals(null, LeitnerReminderClock.parseTime("abc"))
        assertEquals(LeitnerReminderClock.DEFAULT_ZONE, LeitnerReminderClock.resolveZone("Not/AZone"))
    }
}
