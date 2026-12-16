package ir.speaking.feature.admin.auth

import at.favre.lib.crypto.bcrypt.BCrypt
import ir.speaking.core.network.utils.PrintHelper
import ir.speaking.feature.admin.db.AdminUserTable
import kotlinx.coroutines.Dispatchers
import org.jetbrains.exposed.sql.insert
import org.jetbrains.exposed.sql.selectAll
import org.jetbrains.exposed.sql.transactions.experimental.newSuspendedTransaction

import java.security.SecureRandom

object AdminBootstrapper {

    private const val RANDOM_PASSWORD_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%^&*"

    private fun generateRandomPassword(length: Int = 20): String {
        val random = SecureRandom()
        return buildString(length) {
            repeat(length) {
                append(RANDOM_PASSWORD_CHARS[random.nextInt(RANDOM_PASSWORD_CHARS.length)])
            }
        }
    }

    fun seedIfEmpty() {
        val existingCount = AdminUserTable.selectAll().count()
        if (existingCount == 0L) {
            val email = System.getenv("ADMIN_INITIAL_EMAIL")
                ?.trim()
                ?.lowercase()
                ?.takeIf { it.isNotBlank() }
                ?: "admin@aispeaking.ir"
            val envPassword = System.getenv("ADMIN_INITIAL_PASSWORD")?.takeIf { it.isNotBlank() }
            val password = envPassword ?: generateRandomPassword()
            val passwordHash = BCrypt.withDefaults().hashToString(12, password.toCharArray())

            AdminUserTable.insert {
                it[username] = email
                it[AdminUserTable.passwordHash] = passwordHash
                it[fullName] = "Super Admin"
                it[role] = "ROLE_SUPER_ADMIN"
                it[isActive] = true
            }

            if (envPassword == null) {
                PrintHelper.warning(
                    "ADMIN_INITIAL_PASSWORD not set! Generated one-time SuperAdmin ($email) password: $password"
                )
            } else {
                PrintHelper.info("Initial SuperAdmin created: $email")
            }
        }
    }

    suspend fun bootstrapSuperAdminIfEmpty() = newSuspendedTransaction(Dispatchers.IO) {
        seedIfEmpty()
    }
}
