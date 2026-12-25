package ir.speaking.feature.ota.routing

import io.ktor.http.*
import io.ktor.openapi.*
import io.ktor.server.application.*
import io.ktor.server.routing.*
import io.ktor.server.routing.openapi.*
import io.ktor.utils.io.*
import ir.speaking.core.redis.di.RedisClientHolder
import ir.speaking.core.response.FailureResponse
import ir.speaking.core.response.SuccessResponse
import ir.speaking.core.response.failureRespond
import ir.speaking.core.response.successRespond
import ir.speaking.feature.ota.dto.OtaCheckResponseDto
import ir.speaking.feature.ota.repository.OtaReleaseRepository
import ir.speaking.feature.ota.service.OtaReleaseService
import org.koin.ktor.ext.get

@OptIn(ExperimentalKtorApi::class)
fun Application.otaRouting() {
    val otaServiceProvider: () -> OtaReleaseService = {
        runCatching { get<OtaReleaseService>() }
            .getOrElse { OtaReleaseService(OtaReleaseRepository(), RedisClientHolder(null)) }
    }

    routing {
        get("/api/v2/ota/latest") {
            val channel = call.request.queryParameters["channel"]?.trim().orEmpty()
            val nativeVersionCode = call.request.queryParameters["nativeVersionCode"]?.toIntOrNull()
            val currentBundleVersion = call.request.queryParameters["currentBundleVersion"]

            if (channel.isBlank()) {
                call.failureRespond(HttpStatusCode.BadRequest, "پارامتر channel الزامی است")
                return@get
            }
            if (nativeVersionCode == null || nativeVersionCode < 1) {
                call.failureRespond(HttpStatusCode.BadRequest, "پارامتر nativeVersionCode باید عددی مثبت باشد")
                return@get
            }

            val result = try {
                otaServiceProvider().checkLatest(
                    channel = channel,
                    nativeVersionCode = nativeVersionCode,
                    currentBundleVersion = currentBundleVersion
                )
            } catch (e: IllegalArgumentException) {
                call.failureRespond(HttpStatusCode.BadRequest, e.message ?: "پارامترهای ورودی نامعتبر است")
                return@get
            }

            call.successRespond(result, message = "وضعیت بروزرسانی زنده دریافت شد")
        }.describe {
            tag("OTA")
            summary = "Check Latest OTA Bundle"
            description = "Checks for the latest compatible active OTA web bundle for the given Capacitor Android channel and native versionCode"
            parameters {
                query("channel") {
                    description = "Distribution channel (cafebazaar or myket)"
                    required = true
                }
                query("nativeVersionCode") {
                    description = "Android native versionCode"
                    required = true
                }
                query("currentBundleVersion") {
                    description = "Currently active OTA bundle version (optional)"
                    required = false
                }
            }
            responses {
                HttpStatusCode.OK {
                    description = "OTA check result"
                    schema = jsonSchema<SuccessResponse<OtaCheckResponseDto>>()
                }
                HttpStatusCode.BadRequest {
                    description = "Invalid channel or nativeVersionCode"
                    schema = jsonSchema<FailureResponse>()
                }
            }
        }
    }
}
