package ir.speaking.feature.ota.routing

import io.ktor.http.*
import io.ktor.openapi.*
import io.ktor.server.application.*
import io.ktor.server.auth.*
import io.ktor.server.request.*
import io.ktor.server.routing.*
import io.ktor.server.routing.openapi.*
import io.ktor.utils.io.*
import ir.speaking.core.response.FailureResponse
import ir.speaking.core.response.SuccessResponse
import ir.speaking.core.response.failureRespond
import ir.speaking.core.response.successRespond
import ir.speaking.core.utils.MyConstant
import ir.speaking.feature.admin.audit.service.AuditLogService
import ir.speaking.feature.admin.auth.AdminPrincipal
import ir.speaking.feature.ota.dto.CreateOtaReleaseRequest
import ir.speaking.feature.ota.dto.OtaReleaseAdminDto
import ir.speaking.feature.ota.service.OtaReleaseService
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.put

@OptIn(ExperimentalKtorApi::class)
fun Route.adminOtaRouting(
    otaServiceProvider: () -> OtaReleaseService,
    auditLogService: AuditLogService
) {
    route("/api/admin/ota/releases") {
        authenticate(MyConstant.ADMIN_JWT_NAME) {
            get {
                val channel = call.request.queryParameters["channel"]
                val releases = try {
                    otaServiceProvider().listReleases(channel)
                } catch (e: IllegalArgumentException) {
                    call.failureRespond(HttpStatusCode.BadRequest, e.message ?: "کانال نامعتبر است")
                    return@get
                }
                call.successRespond(releases, message = "لیست نسخه‌های OTA دریافت شد")
            }.describe {
                tag("Admin OTA")
                summary = "List OTA Releases"
                description = "Lists published OTA releases, optionally filtered by channel (cafebazaar or myket)"
                parameters {
                    query("channel") {
                        description = "Optional channel filter (cafebazaar or myket)"
                        required = false
                    }
                }
                responses {
                    HttpStatusCode.OK {
                        description = "List of OTA releases"
                        schema = jsonSchema<SuccessResponse<List<OtaReleaseAdminDto>>>()
                    }
                    HttpStatusCode.BadRequest {
                        description = "Invalid channel filter"
                        schema = jsonSchema<FailureResponse>()
                    }
                    HttpStatusCode.Unauthorized {
                        description = "Admin authentication required"
                        schema = jsonSchema<FailureResponse>()
                    }
                }
            }

            post {
                val principal = call.principal<AdminPrincipal>()
                val req = try {
                    call.receive<CreateOtaReleaseRequest>()
                } catch (e: Exception) {
                    call.failureRespond(HttpStatusCode.BadRequest, "فرمت درخواست نامعتبر است: ${e.message}")
                    return@post
                }

                val created = try {
                    otaServiceProvider().publishRelease(req)
                } catch (e: IllegalArgumentException) {
                    call.failureRespond(HttpStatusCode.BadRequest, e.message ?: "داده‌های ورودی نامعتبر است")
                    return@post
                }

                auditLogService.log(
                    adminId = principal?.id,
                    action = "OTA_RELEASE_PUBLISH",
                    targetType = "OTA_RELEASE",
                    targetId = created.id.toString(),
                    detailsJson = buildJsonObject {
                        put("channel", created.channel)
                        put("version", created.version)
                        put("url", created.url)
                        put("checksum", created.checksum)
                        put("minNativeVersionCode", created.minNativeVersionCode)
                        put("mandatory", created.mandatory)
                        put("isActive", created.isActive)
                    }.toString()
                )

                call.successRespond(created, message = "نسخه OTA با موفقیت ثبت شد")
            }.describe {
                tag("Admin OTA")
                summary = "Publish OTA Release"
                description = "Validates and persists a new OTA bundle release and invalidates the channel Redis cache"
                requestBody {
                    description = "OTA release metadata payload"
                    required = true
                    schema = jsonSchema<CreateOtaReleaseRequest>()
                }
                responses {
                    HttpStatusCode.OK {
                        description = "Published OTA release"
                        schema = jsonSchema<SuccessResponse<OtaReleaseAdminDto>>()
                    }
                    HttpStatusCode.BadRequest {
                        description = "Invalid release metadata"
                        schema = jsonSchema<FailureResponse>()
                    }
                    HttpStatusCode.Unauthorized {
                        description = "Admin authentication required"
                        schema = jsonSchema<FailureResponse>()
                    }
                }
            }

            post("/{id}/activate") {
                val principal = call.principal<AdminPrincipal>()
                val id = call.parameters["id"]?.toIntOrNull()
                if (id == null || id < 1) {
                    call.failureRespond(HttpStatusCode.BadRequest, "شناسه نسخه نامعتبر است")
                    return@post
                }

                val updated = otaServiceProvider().activateRelease(id)
                if (updated == null) {
                    call.failureRespond(HttpStatusCode.NotFound, "نسخه OTA یافت نشد")
                    return@post
                }

                auditLogService.log(
                    adminId = principal?.id,
                    action = "OTA_RELEASE_ACTIVATE",
                    targetType = "OTA_RELEASE",
                    targetId = updated.id.toString(),
                    detailsJson = buildJsonObject {
                        put("channel", updated.channel)
                        put("version", updated.version)
                    }.toString()
                )

                call.successRespond(updated, message = "نسخه OTA فعال شد")
            }.describe {
                tag("Admin OTA")
                summary = "Activate OTA Release"
                description = "Activates an existing OTA release and invalidates the channel Redis cache immediately"
                parameters {
                    path("id") {
                        description = "OTA release ID"
                        required = true
                    }
                }
                responses {
                    HttpStatusCode.OK {
                        description = "Activated OTA release"
                        schema = jsonSchema<SuccessResponse<OtaReleaseAdminDto>>()
                    }
                    HttpStatusCode.NotFound {
                        description = "OTA release not found"
                        schema = jsonSchema<FailureResponse>()
                    }
                    HttpStatusCode.Unauthorized {
                        description = "Admin authentication required"
                        schema = jsonSchema<FailureResponse>()
                    }
                }
            }

            post("/{id}/deactivate") {
                val principal = call.principal<AdminPrincipal>()
                val id = call.parameters["id"]?.toIntOrNull()
                if (id == null || id < 1) {
                    call.failureRespond(HttpStatusCode.BadRequest, "شناسه نسخه نامعتبر است")
                    return@post
                }

                val updated = otaServiceProvider().deactivateRelease(id)
                if (updated == null) {
                    call.failureRespond(HttpStatusCode.NotFound, "نسخه OTA یافت نشد")
                    return@post
                }

                auditLogService.log(
                    adminId = principal?.id,
                    action = "OTA_RELEASE_DEACTIVATE",
                    targetType = "OTA_RELEASE",
                    targetId = updated.id.toString(),
                    detailsJson = buildJsonObject {
                        put("channel", updated.channel)
                        put("version", updated.version)
                    }.toString()
                )

                call.successRespond(updated, message = "نسخه OTA غیرفعال شد")
            }.describe {
                tag("Admin OTA")
                summary = "Deactivate OTA Release"
                description = "Deactivates an existing OTA release and invalidates the channel Redis cache immediately"
                parameters {
                    path("id") {
                        description = "OTA release ID"
                        required = true
                    }
                }
                responses {
                    HttpStatusCode.OK {
                        description = "Deactivated OTA release"
                        schema = jsonSchema<SuccessResponse<OtaReleaseAdminDto>>()
                    }
                    HttpStatusCode.NotFound {
                        description = "OTA release not found"
                        schema = jsonSchema<FailureResponse>()
                    }
                    HttpStatusCode.Unauthorized {
                        description = "Admin authentication required"
                        schema = jsonSchema<FailureResponse>()
                    }
                }
            }
        }
    }
}
