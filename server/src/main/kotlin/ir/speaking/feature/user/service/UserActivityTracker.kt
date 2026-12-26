package ir.speaking.feature.user.service

import ir.speaking.feature.user.db.UserTable
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.launch
import kotlinx.datetime.Clock
import org.jetbrains.exposed.sql.transactions.experimental.newSuspendedTransaction
import org.jetbrains.exposed.sql.update
import java.util.UUID
import java.util.concurrent.ConcurrentHashMap

object UserActivityTracker {
    private const val THROTTLE_MS = 5 * 60 * 1000L
    private const val MAX_CACHE_SIZE = 50_000

    private val lastTouchMs = ConcurrentHashMap<UUID, Long>()
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)

    fun touch(userId: UUID, force: Boolean = false) {
        val nowMs = System.currentTimeMillis()
        if (!force) {
            val previous = lastTouchMs[userId]
            if (previous != null && (nowMs - previous) < THROTTLE_MS) {
                return
            }
        }
        if (lastTouchMs.size > MAX_CACHE_SIZE) {
            val cutoff = nowMs - THROTTLE_MS
            lastTouchMs.entries.removeIf { it.value < cutoff }
        }
        lastTouchMs[userId] = nowMs

        scope.launch {
            runCatching {
                newSuspendedTransaction(Dispatchers.IO) {
                    UserTable.update(where = { UserTable.id eq userId }) {
                        it[lastActiveAt] = Clock.System.now()
                    }
                }
            }
        }
    }

    fun clearCache() {
        lastTouchMs.clear()
    }
}
