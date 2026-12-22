package ir.speaking.feature.leitner.reminder

import com.google.firebase.FirebaseApp
import com.google.firebase.messaging.AndroidConfig
import com.google.firebase.messaging.AndroidNotification
import com.google.firebase.messaging.FirebaseMessaging
import com.google.firebase.messaging.FirebaseMessagingException
import com.google.firebase.messaging.Message
import com.google.firebase.messaging.MessagingErrorCode
import com.google.firebase.messaging.Notification
import com.google.firebase.messaging.WebpushConfig
import com.google.firebase.messaging.WebpushNotification
import ir.speaking.core.utils.suspendTransaction
import ir.speaking.feature.admin.notification.service.AdminNotificationService
import ir.speaking.feature.leitner.db.UserLeitnerSettingsTable
import ir.speaking.feature.notification.db.DeviceTokensTable
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.delay
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch
import org.jetbrains.exposed.sql.SqlExpressionBuilder.eq
import org.jetbrains.exposed.sql.SqlExpressionBuilder.isNull
import org.jetbrains.exposed.sql.SqlExpressionBuilder.neq
import org.jetbrains.exposed.sql.and
import org.jetbrains.exposed.sql.deleteWhere
import org.jetbrains.exposed.sql.or
import org.jetbrains.exposed.sql.selectAll
import org.jetbrains.exposed.sql.update
import org.slf4j.LoggerFactory
import java.time.LocalDate
import java.time.LocalTime
import java.time.ZoneId
import java.time.ZonedDateTime
import java.util.UUID

/** One user's due reminder, resolved in the user's own timezone. */
internal data class DueReminder(val userId: UUID, val localDate: String)

/** Pure decision logic, kept separate so it can be unit-tested without a database. */
internal object LeitnerReminderClock {
    /** Pushes that are late by more than this are dropped (server was down, etc.). */
    const val CATCH_UP_WINDOW_MINUTES = 5

    fun parseTime(raw: String): LocalTime? {
        val parts = raw.trim().split(":")
        if (parts.size != 2) return null
        val hour = parts[0].toIntOrNull() ?: return null
        val minute = parts[1].toIntOrNull() ?: return null
        if (hour !in 0..23 || minute !in 0..59) return null
        return LocalTime.of(hour, minute)
    }

    fun resolveZone(raw: String?): ZoneId =
        runCatching { ZoneId.of(raw?.trim().orEmpty()) }.getOrDefault(DEFAULT_ZONE)

    /**
     * `true` when [reminderTime] (local to [zone]) has been reached at [nowUtc]
     * and is at most [CATCH_UP_WINDOW_MINUTES] in the past.
     */
    fun isDue(reminderTime: String, zone: ZoneId, nowUtc: ZonedDateTime): Boolean {
        val target = parseTime(reminderTime) ?: return false
        val local = nowUtc.withZoneSameInstant(zone)
        val nowMinutes = local.hour * 60 + local.minute
        val targetMinutes = target.hour * 60 + target.minute
        val elapsed = nowMinutes - targetMinutes
        return elapsed in 0..CATCH_UP_WINDOW_MINUTES
    }

    fun localDate(zone: ZoneId, nowUtc: ZonedDateTime): LocalDate =
        nowUtc.withZoneSameInstant(zone).toLocalDate()

    val DEFAULT_ZONE: ZoneId = ZoneId.of("Asia/Tehran")
}

/**
 * Sends the daily Leitner study reminder as an FCM push at the exact minute the user chose.
 *
 * - Ticks once per minute, aligned to the minute boundary.
 * - Each user is "claimed" for the local date with a conditional UPDATE before sending,
 *   so restarts or a second instance never produce duplicates.
 * - Tokens FCM reports as invalid are deleted.
 */
class LeitnerReminderScheduler(
    private val firebase: AdminNotificationService = AdminNotificationService(),
) {
    private val logger = LoggerFactory.getLogger(LeitnerReminderScheduler::class.java)
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)
    private var job: Job? = null

    fun start() {
        if (job?.isActive == true) return
        job = scope.launch {
            while (isActive) {
                val now = System.currentTimeMillis()
                delay(60_000 - (now % 60_000) + 250)
                try {
                    tick(ZonedDateTime.now(ZoneId.of("UTC")))
                } catch (e: Exception) {
                    logger.error("Leitner reminder tick failed", e)
                }
            }
        }
        logger.info("Leitner reminder scheduler started")
    }

    fun stop() {
        job?.cancel()
    }

    internal suspend fun tick(nowUtc: ZonedDateTime) {
        if (FirebaseApp.getApps().isEmpty()) {
            logger.warn("Firebase not initialised; skipping reminder tick")
            return
        }
        val candidates = suspendTransaction {
            UserLeitnerSettingsTable.selectAll()
                .where { UserLeitnerSettingsTable.reminderEnabled eq true }
                .map {
                    Triple(
                        it[UserLeitnerSettingsTable.userId].value,
                        it[UserLeitnerSettingsTable.reminderTime],
                        it[UserLeitnerSettingsTable.timezone],
                    )
                }
        }
        for ((userId, time, tz) in candidates) {
            val zone = LeitnerReminderClock.resolveZone(tz)
            if (!LeitnerReminderClock.isDue(time, zone, nowUtc)) continue
            val today = LeitnerReminderClock.localDate(zone, nowUtc).toString()
            if (!claim(userId, today)) continue
            sendToUser(userId)
        }
    }

    /** Atomically marks [today] as sent; `false` if another tick/instance already did. */
    private suspend fun claim(userId: UUID, today: String): Boolean = suspendTransaction {
        UserLeitnerSettingsTable.update({
            (UserLeitnerSettingsTable.userId eq userId) and
                (UserLeitnerSettingsTable.lastReminderSentDate.isNull() or
                    (UserLeitnerSettingsTable.lastReminderSentDate neq today))
        }) {
            it[lastReminderSentDate] = today
        } == 1
    }

    private suspend fun sendToUser(userId: UUID) {
        val tokens = suspendTransaction {
            DeviceTokensTable.selectAll()
                .where { DeviceTokensTable.userId eq userId }
                .map { it[DeviceTokensTable.token] }
        }
        if (tokens.isEmpty()) {
            logger.info("No device tokens for reminder user=$userId")
            return
        }
        for (token in tokens) {
            try {
                FirebaseMessaging.getInstance().send(buildMessage(token))
            } catch (e: FirebaseMessagingException) {
                // INVALID_ARGUMENT can also mean a malformed message, so only prune it for
                // legacy raw Web Push endpoints (https URLs), which are never valid FCM tokens.
                val code = e.messagingErrorCode
                if (code == MessagingErrorCode.UNREGISTERED ||
                    code == MessagingErrorCode.SENDER_ID_MISMATCH ||
                    code == MessagingErrorCode.THIRD_PARTY_AUTH_ERROR ||
                    (code == MessagingErrorCode.INVALID_ARGUMENT && token.startsWith("https://"))
                ) {
                    suspendTransaction { DeviceTokensTable.deleteWhere { DeviceTokensTable.token eq token } }
                    logger.info("Removed invalid FCM token for user=$userId (code=$code)")
                } else {
                    logger.warn("FCM reminder send failed user=$userId: ${e.message}")
                }
            } catch (e: Exception) {
                logger.warn("FCM reminder send failed user=$userId: ${e.message}")
            }
        }
    }

    private fun buildMessage(token: String): Message {
        val data = mapOf(
            "type" to "leitner_reminder",
            "title" to TITLE,
            "body" to BODY,
            "screen" to "leitner",
            "tag" to TAG,
        )
        return Message.builder()
            .setToken(token)
            .setNotification(Notification.builder().setTitle(TITLE).setBody(BODY).build())
            .putAllData(data)
            .setAndroidConfig(
                AndroidConfig.builder()
                    .setPriority(AndroidConfig.Priority.HIGH)
                    .setTtl(60L * 60 * 1000)
                    .setNotification(
                        AndroidNotification.builder().setChannelId("aispeaking_general_channel").build(),
                    )
                    .build(),
            )
            .setWebpushConfig(
                WebpushConfig.builder()
                    .putHeader("Urgency", "high")
                    .putHeader("TTL", "3600")
                    .setNotification(
                        WebpushNotification.builder()
                            .setTitle(TITLE)
                            .setBody(BODY)
                            .setIcon("/app/android-chrome-192x192.png?v=2")
                            .setBadge("/app/favicon-32x32.png?v=2")
                            .setTag(TAG)
                            .setLanguage("fa")
                            .build(),
                    )
                    .build(),
            )
            .build()
    }

    private companion object {
        const val TITLE = "یادآور جعبه لایتنر"
        const val BODY = "وقت مرور فلش‌کارت‌های امروزه! همین الان مرورت رو شروع کن."
        const val TAG = "leitner-daily-reminder"
    }
}
