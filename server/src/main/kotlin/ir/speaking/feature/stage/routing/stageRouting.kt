package ir.speaking.feature.stage.routing

import io.ktor.http.*
import io.ktor.openapi.*
import io.ktor.server.application.*
import io.ktor.server.auth.*
import io.ktor.server.auth.jwt.*
import io.ktor.server.request.*
import io.ktor.server.response.*
import io.ktor.server.routing.*
import io.ktor.server.routing.openapi.*
import io.ktor.utils.io.*
import ir.speaking.core.response.FailureResponse
import ir.speaking.core.response.SuccessResponse
import ir.speaking.core.response.failureRespond
import ir.speaking.core.response.successRespond
import ir.speaking.core.utils.MyConstant
import ir.speaking.feature.stage.dto.HintRequest
import ir.speaking.feature.stage.dto.HintResponse
import ir.speaking.feature.stage.dto.HomeStagesResponse
import ir.speaking.feature.stage.dto.StageCatalogResponse
import ir.speaking.feature.stage.dto.StageDetailResponse
import ir.speaking.feature.stage.repository.StageRepository
import ir.speaking.feature.subscription.interceptor.enforceNotSuspended
import ir.speaking.feature.subscription.interceptor.enforceStageAccess
import kotlinx.serialization.Serializable
import kotlinx.serialization.encodeToString
import org.koin.ktor.ext.inject
import java.util.*

@Serializable
data class StageErrorResponse(
    val status: Int,
    val message: String,
    val code: String
)

@OptIn(ExperimentalKtorApi::class)
fun Application.stageRouting() {
    val stageRepository by inject<StageRepository>()
    val stageChatService by inject<ir.speaking.feature.stage.service.StageChatService>()

    routing {
        route("/api/v2/stages") {
            // Optional auth for catalog: allows guest or authenticated user
            authenticate(MyConstant.USER_JWT_NAME, optional = true) {
                get {
                    val principal = call.principal<JWTPrincipal>()
                    val uidString = principal?.payload?.getClaim("uid")?.asString()
                    val userId = uidString?.let { try { UUID.fromString(it) } catch (_: Exception) { null } }

                    if (!call.enforceNotSuspended(userId)) return@get

                    val page = call.request.queryParameters["page"]?.toIntOrNull() ?: 1
                    val pageSize = call.request.queryParameters["pageSize"]?.toIntOrNull() ?: 40
                    val (catalog, pagingMeta) = stageRepository.getStageCatalog(
                        userId = userId,
                        page = page,
                        pageSize = pageSize
                    )
                    call.successRespond(
                        data = catalog,
                        pagingMeta = pagingMeta,
                        message = "Stages retrieved successfully"
                    )
                }.describe {
                    tag("Stages")
                    summary = "List Stages"
                    description = "Get paginated story stages catalog with lock status, user progress, and aggregate curriculum totals"
                    parameters {
                        query("page") {
                            description = "Page number (default 1, min 1)"
                            required = false
                        }
                        query("pageSize") {
                            description = "Stages per page (default 40, clamped 1..100)"
                            required = false
                        }
                    }
                    responses {
                        HttpStatusCode.OK {
                            description = "Stages catalog retrieved successfully"
                            schema = jsonSchema<SuccessResponse<StageCatalogResponse>>()
                        }
                        HttpStatusCode.Unauthorized {
                            description = "Authentication required"
                            schema = jsonSchema<FailureResponse>()
                        }
                        HttpStatusCode.Forbidden {
                            description = "Account suspended"
                            schema = jsonSchema<FailureResponse>()
                        }
                        HttpStatusCode.InternalServerError {
                            description = "Internal server error"
                            schema = jsonSchema<FailureResponse>()
                        }
                    }
                }

                get("/home") {
                    val principal = call.principal<JWTPrincipal>()
                    val uidString = principal?.payload?.getClaim("uid")?.asString()
                    val userId = uidString?.let { try { UUID.fromString(it) } catch (_: Exception) { null } }

                    if (!call.enforceNotSuspended(userId)) return@get

                    val lookahead = call.request.queryParameters["lookahead"]?.toIntOrNull() ?: 2
                    val homeStages = stageRepository.getHomeStages(userId, lookahead)
                    call.successRespond(homeStages, message = "Home stages retrieved successfully")
                }.describe {
                    tag("Stages")
                    summary = "Get Home Stages"
                    description = "Get active stage plus upcoming lookahead stages and aggregate HUD progress counters"
                    parameters {
                        query("lookahead") {
                            description = "Number of upcoming stages to include after the active stage (default 2, clamped 0..10)"
                            required = false
                        }
                    }
                    responses {
                        HttpStatusCode.OK {
                            description = "Home stages retrieved successfully"
                            schema = jsonSchema<SuccessResponse<HomeStagesResponse>>()
                        }
                        HttpStatusCode.Forbidden {
                            description = "Account suspended"
                            schema = jsonSchema<FailureResponse>()
                        }
                        HttpStatusCode.InternalServerError {
                            description = "Internal server error"
                            schema = jsonSchema<FailureResponse>()
                        }
                    }
                }

                get("/{stageId}") {
                    val stageId = call.parameters["stageId"]
                    if (stageId.isNullOrBlank()) {
                        call.failureRespond(HttpStatusCode.BadRequest, "Stage ID is required")
                        return@get
                    }

                    val principal = call.principal<JWTPrincipal>()
                    val uidString = principal?.payload?.getClaim("uid")?.asString()
                    val userId = uidString?.let { try { UUID.fromString(it) } catch (_: Exception) { null } }

                    val stage = stageRepository.getStageDetail(stageId, userId)
                    if (!call.enforceStageAccess(stage, userId)) return@get

                    call.successRespond(stage!!, message = "Stage details retrieved")
                }.describe {
                    tag("Stages")
                    summary = "Get Stage Detail"
                    description = "Get stage details including objectives, characters, and conversation limits"
                    parameters {
                        path("stageId") {
                            description = "Unique stage identifier (e.g. stage-01-tehran-departure)"
                            required = true
                        }
                    }
                    responses {
                        HttpStatusCode.OK {
                            description = "Stage details retrieved successfully"
                            schema = jsonSchema<SuccessResponse<StageDetailResponse>>()
                        }
                        HttpStatusCode.BadRequest {
                            description = "Missing or invalid stage ID"
                            schema = jsonSchema<FailureResponse>()
                        }
                        HttpStatusCode.Unauthorized {
                            description = "Authentication required for this stage"
                            schema = jsonSchema<StageErrorResponse>()
                        }
                        HttpStatusCode.PaymentRequired {
                            description = "Subscription required for this stage"
                            schema = jsonSchema<StageErrorResponse>()
                        }
                        HttpStatusCode.NotFound {
                            description = "Stage not found"
                            schema = jsonSchema<FailureResponse>()
                        }
                        HttpStatusCode.InternalServerError {
                            description = "Internal server error"
                            schema = jsonSchema<FailureResponse>()
                        }
                    }
                }

                post("/{stageId}/hint") {
                    val stageId = call.parameters["stageId"]
                    if (stageId.isNullOrBlank()) {
                        call.failureRespond(HttpStatusCode.BadRequest, "Stage ID is required")
                        return@post
                    }

                    val principal = call.principal<JWTPrincipal>()
                    val uidString = principal?.payload?.getClaim("uid")?.asString()
                    val userId = uidString?.let { try { UUID.fromString(it) } catch (_: Exception) { null } }

                    val stage = stageRepository.getStageDetail(stageId, userId)
                    if (!call.enforceStageAccess(stage, userId)) return@post

                    val request = try {
                        call.receiveNullable<HintRequest>()
                    } catch (e: Exception) {
                        null
                    }

                    val hint = stageChatService.generateHint(
                        stageId = stageId,
                        userId = userId,
                        messages = request?.messages ?: emptyList(),
                        userLevel = request?.userLevel
                    )

                    call.successRespond(hint, message = "Hint generated successfully")
                }.describe {
                    tag("Stages")
                    summary = "Get Stage Hint"
                    description = "Generate conversational English suggestion and Persian explanation based on stage history"
                    parameters {
                        path("stageId") {
                            description = "Unique stage identifier"
                            required = true
                        }
                    }
                    requestBody {
                        description = "Conversation message history (optional)"
                        required = false
                        schema = jsonSchema<HintRequest>()
                    }
                    responses {
                        HttpStatusCode.OK {
                            description = "Hint generated successfully"
                            schema = jsonSchema<SuccessResponse<HintResponse>>()
                        }
                        HttpStatusCode.BadRequest {
                            description = "Invalid stage ID"
                            schema = jsonSchema<FailureResponse>()
                        }
                        HttpStatusCode.Unauthorized {
                            description = "Authentication required"
                            schema = jsonSchema<FailureResponse>()
                        }
                        HttpStatusCode.NotFound {
                            description = "Stage not found"
                            schema = jsonSchema<FailureResponse>()
                        }
                        HttpStatusCode.InternalServerError {
                            description = "Internal server error"
                            schema = jsonSchema<FailureResponse>()
                        }
                    }
                }

                post("/{stageId}/chat") {
                    val stageId = call.parameters["stageId"]
                    if (stageId.isNullOrBlank()) {
                        call.failureRespond(HttpStatusCode.BadRequest, "Stage ID is required")
                        return@post
                    }

                    val principal = call.principal<JWTPrincipal>()
                    val uidString = principal?.payload?.getClaim("uid")?.asString()
                    val userId = uidString?.let { try { UUID.fromString(it) } catch (_: Exception) { null } }

                    val stage = stageRepository.getStageDetail(stageId, userId)
                    if (!call.enforceStageAccess(stage, userId)) return@post

                    val request = try {
                        call.receive<ir.speaking.feature.stage.dto.StageChatRequest>()
                    } catch (_: Exception) {
                        ir.speaking.feature.stage.dto.StageChatRequest()
                    }

                    val response = stageChatService.processChatTurn(stageId, userId, request)
                    call.successRespond(response, message = "Chat turn processed successfully")
                }.describe {
                    tag("Stages")
                    summary = "Stage Chat Turn"
                    description = "Process interactive chat turn with AI character, including TTS voice synthesis and grammar feedback"
                    parameters {
                        path("stageId") {
                            description = "Unique stage identifier"
                            required = true
                        }
                    }
                    requestBody {
                        description = "Chat payload with optional user message and dialogue history"
                        required = false
                        schema = jsonSchema<ir.speaking.feature.stage.dto.StageChatRequest>()
                    }
                    responses {
                        HttpStatusCode.OK {
                            description = "Chat turn processed successfully"
                            schema = jsonSchema<SuccessResponse<ir.speaking.feature.stage.dto.StageChatResponse>>()
                        }
                    }
                }

                post("/{stageId}/chat/stream") {
                    val stageId = call.parameters["stageId"]
                    if (stageId.isNullOrBlank()) {
                        call.failureRespond(HttpStatusCode.BadRequest, "Stage ID is required")
                        return@post
                    }

                    val principal = call.principal<JWTPrincipal>()
                    val uidString = principal?.payload?.getClaim("uid")?.asString()
                    val userId = uidString?.let { try { UUID.fromString(it) } catch (_: Exception) { null } }

                    val stage = stageRepository.getStageDetail(stageId, userId)
                    if (!call.enforceStageAccess(stage, userId)) return@post

                    val request = try {
                        call.receive<ir.speaking.feature.stage.dto.StageChatRequest>()
                    } catch (_: Exception) {
                        ir.speaking.feature.stage.dto.StageChatRequest()
                    }

                    val sseJson = kotlinx.serialization.json.Json { ignoreUnknownKeys = true }

                    call.response.cacheControl(CacheControl.NoCache(null))
                    call.response.header(HttpHeaders.Connection, "keep-alive")
                    call.response.header("X-Accel-Buffering", "no")
                    call.respondTextWriter(contentType = ContentType.Text.EventStream) {
                        try {
                            write(": keep-alive\n\n")
                            flush()
                        } catch (_: Exception) {
                            return@respondTextWriter
                        }

                        try {
                            val finalResponse = stageChatService.processChatTurnStream(
                                stageId = stageId,
                                userId = userId,
                                request = request,
                                onChunk = { delta ->
                                    val chunkObj = ir.speaking.feature.stage.dto.StageChatStreamServerEvent(
                                        type = "chunk",
                                        delta = delta
                                    )
                                    val chunkJson = sseJson.encodeToString(chunkObj)
                                    write("data: $chunkJson\n\n")
                                    flush()
                                },
                                onTextDone = { textResp ->
                                    val textDoneObj = ir.speaking.feature.stage.dto.StageChatStreamServerEvent(
                                        type = "text_done",
                                        payload = ir.speaking.feature.stage.dto.StageChatStreamDonePayload(
                                            message = textResp.message,
                                            translatedMessage = textResp.translatedMessage,
                                            hasGrammarError = textResp.hasGrammarError,
                                            correctedSentence = textResp.correctedSentence,
                                            grammarFeedbackFa = textResp.grammarFeedbackFa,
                                            objectiveCompleted = textResp.objectiveCompleted,
                                            audioUrl = null
                                        )
                                    )
                                    val textDoneJson = sseJson.encodeToString(textDoneObj)
                                    write("data: $textDoneJson\n\n")
                                    flush()
                                }
                            )

                            val doneObj = ir.speaking.feature.stage.dto.StageChatStreamServerEvent(
                                type = "done",
                                payload = ir.speaking.feature.stage.dto.StageChatStreamDonePayload(
                                    message = finalResponse.message,
                                    translatedMessage = finalResponse.translatedMessage,
                                    hasGrammarError = finalResponse.hasGrammarError,
                                    correctedSentence = finalResponse.correctedSentence,
                                    grammarFeedbackFa = finalResponse.grammarFeedbackFa,
                                    objectiveCompleted = finalResponse.objectiveCompleted,
                                    audioUrl = finalResponse.audioUrl
                                )
                            )
                            val doneJson = sseJson.encodeToString(doneObj)
                            write("data: $doneJson\n\n")
                            flush()
                        } catch (e: kotlinx.coroutines.CancellationException) {
                            // Client cancelled or disconnected cleanly - must rethrow for coroutine cancellation
                            throw e
                        } catch (e: Exception) {
                            try {
                                val errorMsg = (e as? ir.speaking.core.exeptions.AppException)?.message
                                    ?: e.message
                                    ?: "خطا در ارتباط با هوش مصنوعی"
                                val errorObj = ir.speaking.feature.stage.dto.StageChatStreamServerEvent(
                                    type = "error",
                                    message = errorMsg
                                )
                                val errorJson = sseJson.encodeToString(errorObj)
                                write("data: $errorJson\n\n")
                                flush()
                            } catch (_: Exception) {
                                // Channel might already be closed by client
                            }
                        }
                    }
                }
            }
        }
    }
}
