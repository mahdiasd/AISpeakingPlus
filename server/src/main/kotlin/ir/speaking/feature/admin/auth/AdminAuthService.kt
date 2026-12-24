package ir.speaking.feature.admin.auth

import at.favre.lib.crypto.bcrypt.BCrypt
import ir.speaking.feature.admin.db.AdminUserTable
import ir.speaking.feature.admin.model.AdminInfoDto
import ir.speaking.feature.admin.model.AdminLoginRequest
import kotlinx.coroutines.Dispatchers
import org.jetbrains.exposed.sql.selectAll
import org.jetbrains.exposed.sql.transactions.experimental.newSuspendedTransaction
import java.util.UUID
import java.util.concurrent.ConcurrentHashMap

class AdminAuthService {

    companion object {
        private const val MAX_FAILED_PER_ACCOUNT = 5
        private const val MAX_FAILED_PER_USERNAME = 10
        private const val MAX_FAILED_PER_IP = 15
        private const val WINDOW_MILLIS = 15L * 60L * 1000L
    }

    private val failedAttempts = ConcurrentHashMap<String, MutableList<Long>>()

    fun isRateLimited(clientIp: String, username: String): Boolean {
        val now = System.currentTimeMillis()
        val normalizedUser = username.trim().lowercase()
        val accountKey = "acc:$clientIp:$normalizedUser"
        val userKey = "user:$normalizedUser"
        val ipKey = "ip:$clientIp"
        return countRecent(accountKey, now) >= MAX_FAILED_PER_ACCOUNT ||
            countRecent(userKey, now) >= MAX_FAILED_PER_USERNAME ||
            countRecent(ipKey, now) >= MAX_FAILED_PER_IP
    }

    fun recordFailedAttempt(clientIp: String, username: String) {
        val now = System.currentTimeMillis()
        val normalizedUser = username.trim().lowercase()
        addAttempt("acc:$clientIp:$normalizedUser", now)
        addAttempt("user:$normalizedUser", now)
        addAttempt("ip:$clientIp", now)
    }

    fun clearFailedAttempts(clientIp: String, username: String) {
        val normalizedUser = username.trim().lowercase()
        failedAttempts.remove("acc:$clientIp:$normalizedUser")
        failedAttempts.remove("user:$normalizedUser")
    }

    private fun countRecent(key: String, now: Long): Int {
        val list = failedAttempts[key] ?: return 0
        synchronized(list) {
            list.removeAll { now - it > WINDOW_MILLIS }
            if (list.isEmpty()) {
                failedAttempts.remove(key)
                return 0
            }
            return list.size
        }
    }

    private fun addAttempt(key: String, now: Long) {
        val list = failedAttempts.computeIfAbsent(key) { mutableListOf() }
        synchronized(list) {
            list.removeAll { now - it > WINDOW_MILLIS }
            list.add(now)
        }
    }

    data class AuthenticatedAdmin(
        val id: UUID,
        val username: String,
        val fullName: String,
        val role: String
    )

    suspend fun login(request: AdminLoginRequest): AuthenticatedAdmin? = newSuspendedTransaction(Dispatchers.IO) {
        val inputUser = request.username.trim().lowercase()
        val row = AdminUserTable
            .selectAll()
            .where { AdminUserTable.username eq inputUser }
            .firstOrNull() ?: return@newSuspendedTransaction null

        val isActive = row[AdminUserTable.isActive]
        if (!isActive) return@newSuspendedTransaction null

        val storedHash = row[AdminUserTable.passwordHash]
        val verifyResult = BCrypt.verifyer().verify(request.password.toCharArray(), storedHash.toCharArray())
        if (!verifyResult.verified) return@newSuspendedTransaction null

        AuthenticatedAdmin(
            id = row[AdminUserTable.id].value,
            username = row[AdminUserTable.username],
            fullName = row[AdminUserTable.fullName],
            role = row[AdminUserTable.role]
        )
    }

    suspend fun getProfile(adminId: UUID): AdminInfoDto? = newSuspendedTransaction(Dispatchers.IO) {
        val row = AdminUserTable
            .selectAll()
            .where { AdminUserTable.id eq adminId }
            .singleOrNull() ?: return@newSuspendedTransaction null

        AdminInfoDto(
            id = row[AdminUserTable.id].value.toString(),
            username = row[AdminUserTable.username],
            fullName = row[AdminUserTable.fullName],
            role = row[AdminUserTable.role]
        )
    }
}
