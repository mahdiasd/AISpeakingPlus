package ir.speaking.core

import com.auth0.jwt.JWT
import com.auth0.jwt.algorithms.Algorithm
import io.ktor.http.*
import io.ktor.server.application.*
import io.ktor.server.auth.*
import io.ktor.server.auth.jwt.*
import io.ktor.server.request.*
import io.ktor.server.routing.*
import ir.speaking.core.network.utils.PrintHelper
import ir.speaking.core.response.failureRespond
import ir.speaking.core.utils.MyConstant
import ir.speaking.feature.admin.auth.AdminPrincipal
import ir.speaking.feature.admin.db.AdminUserTable
import ir.speaking.feature.user.db.UserTable
import ir.speaking.feature.user.service.AuthService
import ir.speaking.feature.user.service.UserActivityTracker
import java.util.*
import java.util.concurrent.TimeUnit
import io.ktor.util.AttributeKey
import kotlinx.coroutines.Dispatchers
import org.jetbrains.exposed.sql.and
import org.jetbrains.exposed.sql.selectAll
import org.jetbrains.exposed.sql.transactions.experimental.newSuspendedTransaction

val SuspendedUserAttributeKey = AttributeKey<Boolean>("SuspendedUser")
val ExpiredTokenAttributeKey = AttributeKey<Boolean>("ExpiredToken")

private fun resolveJwtSecret(config: io.ktor.server.config.ApplicationConfig?): String {
    return System.getenv("JWT_SECRET")
        ?.takeIf { it.isNotBlank() }
        ?: config?.propertyOrNull("jwt.secret")?.getString()
        ?: "secret"
}

fun Application.configureSecurity() {
    val jwtSecret = resolveJwtSecret(environment.config)
    if (jwtSecret == "secret") {
        if (System.getenv("APP_ENV")?.equals("production", ignoreCase = true) == true) {
            throw IllegalStateException("JWT_SECRET must be configured in production")
        }
        PrintHelper.warning("SECURITY WARNING: JWT_SECRET is not configured and is using the default fallback secret.")
    }
    val issuer = environment.config.property("jwt.issuer").getString()
    val jwtAudience = environment.config.property("jwt.audience").getString()
    val jwtRealm = environment.config.property("jwt.realm").getString()

    authentication {
        jwt(MyConstant.ADMIN_JWT_NAME) {
            realm = "admin-$jwtRealm"
            authHeader { call ->
                val isWebSocketOrStt = call.request.headers[HttpHeaders.Upgrade]?.equals("websocket", ignoreCase = true) == true ||
                    call.request.path().startsWith("/api/admin/stt/")
                val authHeader = call.request.parseAuthorizationHeader()
                    ?: if (isWebSocketOrStt) {
                        call.request.queryParameters["token"]?.let { token ->
                            io.ktor.http.auth.HttpAuthHeader.Single("Bearer", token)
                        }
                    } else {
                        null
                    }

                if (authHeader is io.ktor.http.auth.HttpAuthHeader.Single &&
                    authHeader.authScheme.equals("Bearer", ignoreCase = true)
                ) {
                    try {
                        val decoded = JWT.decode(authHeader.blob)
                        val expiresAt = decoded.expiresAt
                        if (expiresAt != null && expiresAt.before(Date())) {
                            call.attributes.put(ExpiredTokenAttributeKey, true)
                            return@authHeader null
                        }
                    } catch (_: Exception) {
                        return@authHeader null
                    }
                }
                authHeader
            }
            verifier(
                JWT
                    .require(Algorithm.HMAC256("admin-$jwtSecret"))
                    .withAudience("admin-$jwtAudience")
                    .withIssuer("admin-$issuer")
                    .build()
            )
            validate { credential ->
                val jti = credential.payload.id ?: credential.payload.getClaim("jti")?.asString()
                if (!jti.isNullOrBlank() && AuthService.isBlacklisted(jti)) {
                    return@validate null
                }

                val uid = credential.payload.getClaim("uid").asString()
                if (uid.isNullOrBlank()) return@validate null

                val adminId = try { UUID.fromString(uid) } catch (_: Exception) { return@validate null }
                val activeAdmin = try {
                    newSuspendedTransaction(Dispatchers.IO) {
                        AdminUserTable.selectAll()
                            .where { (AdminUserTable.id eq adminId) and (AdminUserTable.isActive eq true) }
                            .singleOrNull()
                            ?.let { row ->
                                AdminPrincipal(
                                    id = row[AdminUserTable.id].value,
                                    username = row[AdminUserTable.username],
                                    fullName = row[AdminUserTable.fullName],
                                    role = row[AdminUserTable.role]
                                )
                            }
                    }
                } catch (_: Exception) {
                    null
                }
                activeAdmin
            }

            challenge { _, _ ->
                if (call.attributes.getOrNull(ExpiredTokenAttributeKey) == true) {
                    call.failureRespond(HttpStatusCode.Unauthorized, "نشست کاری شما منقضی شده است. لطفاً دوباره وارد شوید.")
                } else {
                    call.failureRespond(HttpStatusCode.Unauthorized)
                }
            }
        }

        jwt(MyConstant.USER_JWT_NAME) {
            realm = jwtRealm
            authHeader { call ->
                val authHeader = call.request.parseAuthorizationHeader()
                    ?: call.request.queryParameters["token"]?.let { token ->
                        io.ktor.http.auth.HttpAuthHeader.Single("Bearer", token)
                    }

                if (authHeader is io.ktor.http.auth.HttpAuthHeader.Single &&
                    authHeader.authScheme.equals("Bearer", ignoreCase = true)
                ) {
                    val rawToken = authHeader.blob
                    try {
                        val decoded = JWT.decode(rawToken)
                        val expiresAt = decoded.expiresAt
                        if (expiresAt != null && expiresAt.before(Date())) {
                            call.attributes.put(ExpiredTokenAttributeKey, true)
                            return@authHeader null
                        }
                    } catch (_: Exception) {
                        return@authHeader null
                    }
                }
                authHeader
            }
            verifier(
                JWT
                    .require(Algorithm.HMAC256(jwtSecret))
                    .withAudience(jwtAudience)
                    .withIssuer(issuer)
                    .build()
            )
            validate { credential ->
                val jti = credential.payload.id ?: credential.payload.getClaim("jti")?.asString()
                if (!jti.isNullOrBlank() && ir.speaking.feature.user.service.AuthService.isBlacklisted(jti)) {
                    return@validate null
                }

                val uid = credential.payload.getClaim("uid")?.asString()
                if (!uid.isNullOrBlank()) {
                    val userId = try { UUID.fromString(uid) } catch (_: Exception) { null }
                    if (userId != null) {
                        val isSuspended = try {
                            newSuspendedTransaction(Dispatchers.IO) {
                                UserTable.selectAll()
                                    .where { (UserTable.id eq userId) and (UserTable.status eq "SUSPENDED") }
                                    .count() > 0
                            }
                        } catch (_: Exception) {
                            false
                        }
                        if (isSuspended) {
                            this.attributes.put(SuspendedUserAttributeKey, true)
                            null
                        } else {
                            UserActivityTracker.touch(userId)
                            JWTPrincipal(credential.payload)
                        }
                    } else {
                        JWTPrincipal(credential.payload)
                    }
                } else {
                    null
                }
            }

            challenge { _, _ ->
                if (call.attributes.getOrNull(SuspendedUserAttributeKey) == true) {
                    call.failureRespond(HttpStatusCode.Forbidden, "حساب کاربری شما تعلیق شده است.")
                } else if (call.attributes.getOrNull(ExpiredTokenAttributeKey) == true) {
                    call.failureRespond(HttpStatusCode.Unauthorized, "توکن شما منقضی شده است. لطفاً دوباره وارد شوید.")
                } else {
                    call.failureRespond(HttpStatusCode.Unauthorized)
                }
            }
        }
    }
}

fun generateToken(call: ApplicationCall, uid: String, adminToken: Boolean = false): String {
    val jwtSecret = resolveJwtSecret(call.application.environment.config)
    val issuer = call.application.environment.config.propertyOrNull("jwt.issuer")?.getString() ?: "http://0.0.0.0:8080/"
    val jwtAudience =
        call.application.environment.config.propertyOrNull("jwt.audience")?.getString() ?: "http://0.0.0.0:8080/hello"
    val expirationTime = Date(System.currentTimeMillis() + TimeUnit.DAYS.toMillis(30))

    val token = JWT.create()
        .withJWTId(UUID.randomUUID().toString())
        .withAudience(if (adminToken) "admin-$jwtAudience" else jwtAudience)
        .withIssuer(if (adminToken) "admin-$issuer" else issuer)
        .withClaim("uid", uid)
        .withExpiresAt(expirationTime)
        .sign(Algorithm.HMAC256(if (adminToken) "admin-$jwtSecret" else jwtSecret))

    return token
}

fun generateToken(routing: Route, uid: String, adminToken: Boolean = false): String {
    val jwtSecret = resolveJwtSecret(routing.environment.config)
    val issuer = routing.environment.config.propertyOrNull("jwt.issuer")?.getString() ?: "http://0.0.0.0:8080/"
    val jwtAudience =
        routing.environment.config.propertyOrNull("jwt.audience")?.getString() ?: "http://0.0.0.0:8080/hello"
    val expirationTime = Date(System.currentTimeMillis() + TimeUnit.DAYS.toMillis(30))

    val token = JWT.create()
        .withJWTId(UUID.randomUUID().toString())
        .withAudience(if (adminToken) "admin-$jwtAudience" else jwtAudience)
        .withIssuer(if (adminToken) "admin-$issuer" else issuer)
        .withClaim("uid", uid)
        .withExpiresAt(expirationTime)
        .sign(Algorithm.HMAC256(if (adminToken) "admin-$jwtSecret" else jwtSecret))

    return token
}

fun generateAdminToken(call: ApplicationCall, id: UUID, username: String, fullName: String, role: String): String {
    val jwtSecret = resolveJwtSecret(call.application.environment.config)
    val issuer = call.application.environment.config.propertyOrNull("jwt.issuer")?.getString() ?: "http://0.0.0.0:8080/"
    val jwtAudience =
        call.application.environment.config.propertyOrNull("jwt.audience")?.getString() ?: "http://0.0.0.0:8080/hello"
    val expirationTime = Date(System.currentTimeMillis() + TimeUnit.HOURS.toMillis(24))

    return JWT.create()
        .withJWTId(UUID.randomUUID().toString())
        .withAudience("admin-$jwtAudience")
        .withIssuer("admin-$issuer")
        .withClaim("uid", id.toString())
        .withClaim("username", username)
        .withClaim("fullName", fullName)
        .withClaim("role", role)
        .withExpiresAt(expirationTime)
        .sign(Algorithm.HMAC256("admin-$jwtSecret"))
}


