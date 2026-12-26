package ir.speaking.feature.config.routing

import io.ktor.http.*
import io.ktor.openapi.*
import io.ktor.server.application.*
import io.ktor.server.auth.*
import io.ktor.server.auth.jwt.*
import io.ktor.server.request.*
import io.ktor.server.routing.*
import io.ktor.server.routing.openapi.*
import io.ktor.utils.io.*
import ir.speaking.core.response.SuccessResponse
import ir.speaking.core.response.successRespond
import ir.speaking.core.utils.MyConstant
import ir.speaking.core.utils.getUserUid
import ir.speaking.feature.config.dto.ConfigRequestDto
import ir.speaking.feature.config.dto.ConfigResponseDto
import ir.speaking.feature.config.service.AppConfigService
import ir.speaking.feature.notification.service.DeviceTokenService
import ir.speaking.feature.user.service.UserActivityTracker
import kotlinx.serialization.json.Json
import org.koin.ktor.ext.inject
import java.util.UUID

@OptIn(ExperimentalKtorApi::class)
fun Application.configRouting() {
    val deviceTokenService by inject<DeviceTokenService>()
    val appConfigService by inject<AppConfigService>()
    val json = Json { ignoreUnknownKeys = true; isLenient = true }

    routing {
        suspend fun handleConfig(call: RoutingCall) {
            val req = try {
                val text = call.receiveText()
                if (text.isNotBlank()) {
                    json.decodeFromString<ConfigRequestDto>(text)
                } else null
            } catch (_: Exception) {
                null
            }

            var userId: UUID? = null
            try {
                val authHeader = call.request.headers[HttpHeaders.Authorization]
                if (!authHeader.isNullOrBlank() && authHeader.startsWith("Bearer ")) {
                    userId = call.getUserUid()
                }
            } catch (_: Exception) {}

            if (userId != null) {
                UserActivityTracker.touch(userId)
            }

            val fcmToken = req?.firebaseToken?.trim()?.takeIf { it.isNotBlank() }
            if (fcmToken != null) {
                try {
                    deviceTokenService.registerOrUpdateToken(
                        token = fcmToken,
                        userId = userId,
                        platform = "android",
                        topic = "AISpeakingPublic",
                        deviceName = req.deviceName,
                        appVersion = req.appVersion ?: req.versionCode?.toString()
                    )
                } catch (_: Exception) {}
            }

            val updateConfig = appConfigService.getUpdateResponseDto()
            val countryHeader = call.request.headers["ar-real-country"]?.trim()
            val isNonIranIp = !countryHeader.isNullOrBlank() && !countryHeader.equals("IR", ignoreCase = true)

            val response = ConfigResponseDto(
                update = updateConfig,
                welcomeMessage = null,
                tokenAlive = true,
                isNonIranIp = isNonIranIp
            )

            call.successRespond(response, message = "تنظیمات با موفقیت دریافت شد")
        }

        // V1 Compatibility Route (Called by legacy clients on Splash)
        route("/api/v1/config") {
            post {
                handleConfig(call)
            }.describe {
                tag("App Config")
                summary = "Get App Config & Force Update (v1)"
                description = "Returns application update requirements and server configuration for legacy and mobile clients"
                requestBody {
                    description = "Optional device info and push token"
                    required = false
                    schema = jsonSchema<ConfigRequestDto>()
                }
                responses {
                    HttpStatusCode.OK {
                        description = "Configuration data"
                        schema = jsonSchema<SuccessResponse<ConfigResponseDto>>()
                    }
                }
            }

            get {
                handleConfig(call)
            }.describe {
                tag("App Config")
                summary = "Get App Config (v1 GET)"
                description = "Returns application update requirements and server configuration"
                responses {
                    HttpStatusCode.OK {
                        description = "Configuration data"
                        schema = jsonSchema<SuccessResponse<ConfigResponseDto>>()
                    }
                }
            }
        }

        // V2 Route (For modern clients)
        route("/api/v2/config") {
            post {
                handleConfig(call)
            }.describe {
                tag("App Config")
                summary = "Get App Config & Force Update (v2)"
                description = "Returns application update requirements and server configuration for V2 clients"
                requestBody {
                    description = "Optional device info and push token"
                    required = false
                    schema = jsonSchema<ConfigRequestDto>()
                }
                responses {
                    HttpStatusCode.OK {
                        description = "Configuration data"
                        schema = jsonSchema<SuccessResponse<ConfigResponseDto>>()
                    }
                }
            }

            get {
                handleConfig(call)
            }.describe {
                tag("App Config")
                summary = "Get App Config (v2 GET)"
                description = "Returns application update requirements and server configuration"
                responses {
                    HttpStatusCode.OK {
                        description = "Configuration data"
                        schema = jsonSchema<SuccessResponse<ConfigResponseDto>>()
                    }
                }
            }
        }
    }
}
