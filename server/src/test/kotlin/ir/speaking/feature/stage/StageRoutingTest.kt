package ir.speaking.feature.stage

import io.ktor.client.request.*
import io.ktor.client.statement.*
import io.ktor.http.*
import io.ktor.serialization.kotlinx.json.*
import io.ktor.server.application.install
import io.ktor.server.plugins.contentnegotiation.*
import io.ktor.server.testing.*
import ir.speaking.core.configureRoutingException
import ir.speaking.core.configureTestDatabases
import ir.speaking.core.configureTestSecurity
import ir.speaking.feature.stage.db.StageTable
import ir.speaking.feature.stage.dto.HomeStagesResponse
import ir.speaking.feature.stage.dto.StageChatRequest
import ir.speaking.feature.stage.repository.StageRepository
import ir.speaking.feature.stage.routing.stageRouting
import ir.speaking.feature.stage_progress.db.StageProgressTable
import ir.speaking.feature.stage_progress.repository.StageProgressRepo
import ir.speaking.feature.subscription.repository.SubscriptionRepo
import ir.speaking.feature.user.db.UserTable
import ir.speaking.feature.user.repository.UserRepo
import com.auth0.jwt.JWT
import com.auth0.jwt.algorithms.Algorithm
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.boolean
import kotlinx.serialization.json.int
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import org.jetbrains.exposed.sql.SortOrder
import org.jetbrains.exposed.sql.insert
import org.jetbrains.exposed.sql.selectAll
import org.jetbrains.exposed.sql.transactions.transaction
import java.util.UUID
import com.aallam.openai.api.chat.ChatMessage
import com.aallam.openai.api.chat.ChatResponseFormat
import ir.speaking.core.network.api.AiApiService
import ir.speaking.core.network.di.AiClientManager
import ir.speaking.feature.stage.dto.HintRequest
import ir.speaking.feature.stage.service.StageChatService
import ir.speaking.feature.tts.service.TtsConfig
import ir.speaking.feature.tts.service.TtsService
import org.junit.jupiter.api.Test
import org.koin.dsl.module
import org.koin.ktor.plugin.Koin
import kotlin.test.assertEquals
import kotlin.test.assertTrue

class StageRoutingTest {

    @Test
    fun `test guest access to stages catalog and stage 1`() = testApplication {
        application {
            this@application.install(ContentNegotiation) {
                json(Json { ignoreUnknownKeys = true })
            }
            this@application.install(Koin) {
                modules(
                    module {
                        single { StageRepository() }
                        single { StageProgressRepo() }
                        single { SubscriptionRepo() }
                        single { UserRepo(subscriptionRepo = get()) }
                        single {
                            TtsService(
                                TtsConfig.fromEnv().copy(
                                    enabled = false,
                                    cacheDir = System.getProperty("java.io.tmpdir")
                                )
                            )
                        }
                        single { AiApiService(AiClientManager()) }
                        single {
                            StageChatService(
                                stageRepository = get(),
                                ttsService = get(),
                                aiApiService = get(),
                                userRepo = get()
                            )
                        }
                    }
                )
            }
            configureTestSecurity()
            configureRoutingException()
            configureTestDatabases()
            stageRouting()
        }

        // 1. Unauthenticated GET /api/v2/stages
        val catalogResponse = client.get("/api/v2/stages")
        assertEquals(HttpStatusCode.OK, catalogResponse.status)
        val body = catalogResponse.bodyAsText()
        assertTrue(body.contains("GUEST"))
        assertTrue(body.contains("stage-01-inflight-london"))

        // 2. Unauthenticated GET /api/v2/stages/stage-02-border-control
        val stage2Response = client.get("/api/v2/stages/stage-02-border-control")
        assertEquals(HttpStatusCode.Unauthorized, stage2Response.status)
        val stage2Body = stage2Response.bodyAsText()
        assertTrue(stage2Body.contains("AUTH_REQUIRED"))
    }

    @Test
    fun `test stage hint adapts suggestion based on user CEFR level`() = testApplication {
        val jsonConfig = Json { ignoreUnknownKeys = true }
        val mockAiService = object : AiApiService(AiClientManager()) {
            override suspend fun requestRaw(
                messages: List<ChatMessage>,
                responseFormat: ChatResponseFormat
            ): Result<String> {
                return Result.success("""{"suggestion_en":"Can I have water please?","explanation_fa":"می‌توانید خیلی ساده آب درخواست کنید."}""")
            }
        }
        application {
            this@application.install(ContentNegotiation) {
                json(jsonConfig)
            }
            this@application.install(Koin) {
                modules(
                    module {
                        single { StageRepository() }
                        single { StageProgressRepo() }
                        single { SubscriptionRepo() }
                        single { UserRepo(subscriptionRepo = get()) }
                        single {
                            TtsService(
                                TtsConfig.fromEnv().copy(
                                    enabled = false,
                                    cacheDir = System.getProperty("java.io.tmpdir")
                                )
                            )
                        }
                        single<AiApiService> { mockAiService }
                        single {
                            StageChatService(
                                stageRepository = get(),
                                ttsService = get(),
                                aiApiService = get(),
                                userRepo = get()
                            )
                        }
                    }
                )
            }
            configureTestSecurity()
            configureRoutingException()
            configureTestDatabases()
            stageRouting()
        }

        val client = createClient {
            install(io.ktor.client.plugins.contentnegotiation.ContentNegotiation) {
                json(jsonConfig)
            }
        }

        // Request hint for stage 1 with A1 level
        val a1Response = client.post("/api/v2/stages/stage-01-inflight-london/hint") {
            contentType(ContentType.Application.Json)
            setBody(HintRequest(messages = emptyList(), userLevel = "A1"))
        }

        assertEquals(HttpStatusCode.OK, a1Response.status)
        val a1Body = a1Response.bodyAsText()
        val a1Json = jsonConfig.parseToJsonElement(a1Body).jsonObject
        val a1Data = a1Json["data"]?.jsonObject
        val a1Suggestion = a1Data?.get("suggestionEn")?.jsonPrimitive?.content.orEmpty()
        val a1Explanation = a1Data?.get("explanationFa")?.jsonPrimitive?.content.orEmpty()
        assertTrue(a1Suggestion.isNotBlank(), "A1 suggestion should not be blank")
        assertTrue(a1Explanation.isNotBlank(), "A1 explanation should not be blank")
    }

    @Test
    fun `test stage chat returns BadGateway on AI service failure without fallback`() = testApplication {
        val jsonConfig = Json { ignoreUnknownKeys = true }
        val failingAiService = object : AiApiService(AiClientManager()) {
            override suspend fun requestRaw(
                messages: List<ChatMessage>,
                responseFormat: ChatResponseFormat
            ): Result<String> {
                return Result.failure(java.net.ConnectException("Connection to AI model failed"))
            }
        }
        application {
            this@application.install(ContentNegotiation) {
                json(jsonConfig)
            }
            this@application.install(Koin) {
                modules(
                    module {
                        single { StageRepository() }
                        single { StageProgressRepo() }
                        single { SubscriptionRepo() }
                        single { UserRepo(subscriptionRepo = get()) }
                        single {
                            TtsService(
                                TtsConfig.fromEnv().copy(
                                    enabled = false,
                                    cacheDir = System.getProperty("java.io.tmpdir")
                                )
                            )
                        }
                        single<AiApiService> { failingAiService }
                        single {
                            StageChatService(
                                stageRepository = get(),
                                ttsService = get(),
                                aiApiService = get(),
                                userRepo = get()
                            )
                        }
                    }
                )
            }
            configureTestSecurity()
            configureRoutingException()
            configureTestDatabases()
            stageRouting()
        }

        val client = createClient {
            install(io.ktor.client.plugins.contentnegotiation.ContentNegotiation) {
                json(jsonConfig)
            }
        }

        val response = client.post("/api/v2/stages/stage-01-inflight-london/chat") {
            contentType(ContentType.Application.Json)
            setBody(StageChatRequest(message = "Hello, I am arriving in London for university"))
        }

        // On AI failure, the server MUST return 502 Bad Gateway and strictly MUST NOT return 200 with fake fallback
        assertEquals(HttpStatusCode.BadGateway, response.status)
        val body = response.bodyAsText()
        assertTrue(body.contains("خطا در برقراری ارتباط با هوش مصنوعی"))
    }

    @Test
    fun `test stage starter greeting returns BadGateway on AI service failure without fallback`() = testApplication {
        val jsonConfig = Json { ignoreUnknownKeys = true }
        val failingAiService = object : AiApiService(AiClientManager()) {
            override suspend fun requestRaw(
                messages: List<ChatMessage>,
                responseFormat: ChatResponseFormat
            ): Result<String> {
                return Result.failure(java.net.ConnectException("Connection to AI model failed"))
            }
        }
        application {
            this@application.install(ContentNegotiation) {
                json(jsonConfig)
            }
            this@application.install(Koin) {
                modules(
                    module {
                        single { StageRepository() }
                        single { StageProgressRepo() }
                        single { SubscriptionRepo() }
                        single { UserRepo(subscriptionRepo = get()) }
                        single {
                            TtsService(
                                TtsConfig.fromEnv().copy(
                                    enabled = false,
                                    cacheDir = System.getProperty("java.io.tmpdir")
                                )
                            )
                        }
                        single<AiApiService> { failingAiService }
                        single {
                            StageChatService(
                                stageRepository = get(),
                                ttsService = get(),
                                aiApiService = get(),
                                userRepo = get()
                            )
                        }
                    }
                )
            }
            configureTestSecurity()
            configureRoutingException()
            configureTestDatabases()
            stageRouting()
        }

        val client = createClient {
            install(io.ktor.client.plugins.contentnegotiation.ContentNegotiation) {
                json(jsonConfig)
            }
        }

        val response = client.post("/api/v2/stages/stage-01-inflight-london/chat") {
            contentType(ContentType.Application.Json)
            setBody(StageChatRequest(message = ""))
        }

        // On initial starter greeting AI failure, the server MUST return 502 Bad Gateway and NOT 200 with fake fallback
        assertEquals(HttpStatusCode.BadGateway, response.status)
        val body = response.bodyAsText()
        assertTrue(body.contains("خطا در برقراری ارتباط با هوش مصنوعی"))
    }

    @Test
    fun `test home stages endpoint for guest and lookahead clamping`() = testApplication {
        val jsonConfig = Json { ignoreUnknownKeys = true }
        application {
            this@application.install(ContentNegotiation) {
                json(jsonConfig)
            }
            this@application.install(Koin) {
                modules(
                    module {
                        single { StageRepository() }
                        single { StageProgressRepo() }
                        single { SubscriptionRepo() }
                        single { UserRepo(subscriptionRepo = get()) }
                        single {
                            TtsService(
                                TtsConfig.fromEnv().copy(
                                    enabled = false,
                                    cacheDir = System.getProperty("java.io.tmpdir")
                                )
                            )
                        }
                        single { AiApiService(AiClientManager()) }
                        single {
                            StageChatService(
                                stageRepository = get(),
                                ttsService = get(),
                                aiApiService = get(),
                                userRepo = get()
                            )
                        }
                    }
                )
            }
            configureTestSecurity()
            configureRoutingException()
            configureTestDatabases()
            stageRouting()
        }

        // 1. Default lookahead=2 for guest
        val defaultRes = client.get("/api/v2/stages/home")
        assertEquals(HttpStatusCode.OK, defaultRes.status)
        val defaultData = jsonConfig.parseToJsonElement(defaultRes.bodyAsText()).jsonObject["data"]!!.jsonObject
        assertEquals("GUEST", defaultData["currentTier"]!!.jsonPrimitive.content)
        assertEquals(0, defaultData["completedStagesCount"]!!.jsonPrimitive.int)
        assertEquals(0, defaultData["totalStarsEarned"]!!.jsonPrimitive.int)
        val totalStages = defaultData["totalStages"]!!.jsonPrimitive.int
        assertTrue(totalStages >= 4, "Expected at least 4 seeded published stages, got $totalStages")
        assertTrue(defaultData["hasMoreUpcoming"]!!.jsonPrimitive.boolean)
        val defaultStages = defaultData["stages"]!!.jsonArray
        assertEquals(3, defaultStages.size)
        assertEquals(1, defaultStages[0].jsonObject["orderIndex"]!!.jsonPrimitive.int)

        // 2. Negative lookahead clamped to 0 -> returns only active stage (1 item)
        val minRes = client.get("/api/v2/stages/home?lookahead=-5")
        assertEquals(HttpStatusCode.OK, minRes.status)
        val minData = jsonConfig.parseToJsonElement(minRes.bodyAsText()).jsonObject["data"]!!.jsonObject
        assertEquals(1, minData["stages"]!!.jsonArray.size)
        assertTrue(minData["hasMoreUpcoming"]!!.jsonPrimitive.boolean)

        // 3. Large lookahead clamped to 10 -> at most 11 items
        val maxRes = client.get("/api/v2/stages/home?lookahead=50")
        assertEquals(HttpStatusCode.OK, maxRes.status)
        val maxData = jsonConfig.parseToJsonElement(maxRes.bodyAsText()).jsonObject["data"]!!.jsonObject
        val expectedMaxSize = minOf(totalStages, 11)
        assertEquals(expectedMaxSize, maxData["stages"]!!.jsonArray.size)
        assertEquals(expectedMaxSize < totalStages, maxData["hasMoreUpcoming"]!!.jsonPrimitive.boolean)
    }

    @Test
    fun `test home stages endpoint for authenticated user with progress and end of curriculum`() = testApplication {
        val jsonConfig = Json { ignoreUnknownKeys = true }
        val testUserId = UUID.randomUUID()
        val token = JWT.create()
            .withAudience("http://0.0.0.0:8080/hello")
            .withIssuer("http://0.0.0.0:8080/")
            .withClaim("uid", testUserId.toString())
            .sign(Algorithm.HMAC256("secret"))

        application {
            this@application.install(ContentNegotiation) {
                json(jsonConfig)
            }
            this@application.install(Koin) {
                modules(
                    module {
                        single { StageRepository() }
                        single { StageProgressRepo() }
                        single { SubscriptionRepo() }
                        single { UserRepo(subscriptionRepo = get()) }
                        single {
                            TtsService(
                                TtsConfig.fromEnv().copy(
                                    enabled = false,
                                    cacheDir = System.getProperty("java.io.tmpdir")
                                )
                            )
                        }
                        single { AiApiService(AiClientManager()) }
                        single {
                            StageChatService(
                                stageRepository = get(),
                                ttsService = get(),
                                aiApiService = get(),
                                userRepo = get()
                            )
                        }
                    }
                )
            }
            configureTestSecurity()
            configureRoutingException()
            configureTestDatabases()
            stageRouting()
        }

        val allStageIds = transaction {
            UserTable.insert {
                it[id] = testUserId
                it[mobile] = "09120000001"
                it[nickName] = "HomeTester"
            }
            val stageIds = StageTable.selectAll()
                .where { StageTable.status eq "PUBLISHED" }
                .orderBy(StageTable.orderIndex to SortOrder.ASC)
                .map { it[StageTable.id].value }

            // Complete first 2 stages
            stageIds.take(2).forEach { sId ->
                StageProgressTable.insert {
                    it[userId] = testUserId
                    it[stageId] = sId
                    it[stars] = 3
                    it[bestScore] = 95
                }
            }
            stageIds
        }

        // 1. Mid-curriculum authenticated user: active stage should be 3rd stage
        val midRes = client.get("/api/v2/stages/home?lookahead=2") {
            header(HttpHeaders.Authorization, "Bearer $token")
        }
        assertEquals(HttpStatusCode.OK, midRes.status)
        val midData = jsonConfig.parseToJsonElement(midRes.bodyAsText()).jsonObject["data"]!!.jsonObject
        assertEquals("REGISTERED_FREE", midData["currentTier"]!!.jsonPrimitive.content)
        assertEquals(allStageIds.size, midData["totalStages"]!!.jsonPrimitive.int)
        assertEquals(2, midData["completedStagesCount"]!!.jsonPrimitive.int)
        assertEquals(6, midData["totalStarsEarned"]!!.jsonPrimitive.int)
        val midStages = midData["stages"]!!.jsonArray
        assertEquals(allStageIds[2], midStages[0].jsonObject["id"]!!.jsonPrimitive.content)
        assertEquals(minOf(3, allStageIds.size - 2), midStages.size)

        // 2. Complete all remaining stages -> end-of-curriculum: hasMoreUpcoming = false and returns last stage
        transaction {
            allStageIds.drop(2).forEach { sId ->
                StageProgressTable.insert {
                    it[userId] = testUserId
                    it[stageId] = sId
                    it[stars] = 2
                    it[bestScore] = 85
                }
            }
        }

        val endRes = client.get("/api/v2/stages/home?lookahead=2") {
            header(HttpHeaders.Authorization, "Bearer $token")
        }
        assertEquals(HttpStatusCode.OK, endRes.status)
        val endData = jsonConfig.parseToJsonElement(endRes.bodyAsText()).jsonObject["data"]!!.jsonObject
        assertEquals(allStageIds.size, endData["completedStagesCount"]!!.jsonPrimitive.int)
        assertEquals(2 * 3 + (allStageIds.size - 2) * 2, endData["totalStarsEarned"]!!.jsonPrimitive.int)
        assertEquals(false, endData["hasMoreUpcoming"]!!.jsonPrimitive.boolean)
        val endStages = endData["stages"]!!.jsonArray
        assertEquals(1, endStages.size)
        assertEquals(allStageIds.last(), endStages[0].jsonObject["id"]!!.jsonPrimitive.content)
    }
}
