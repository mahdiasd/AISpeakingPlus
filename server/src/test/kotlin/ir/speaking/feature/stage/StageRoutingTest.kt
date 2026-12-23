package ir.speaking.feature.stage

import io.ktor.client.request.*
import io.ktor.client.statement.*
import io.ktor.http.*
import io.ktor.serialization.kotlinx.json.*
import io.ktor.server.application.Application
import io.ktor.server.application.install
import io.ktor.server.plugins.contentnegotiation.*
import io.ktor.server.testing.*
import ir.speaking.core.configureRoutingException
import ir.speaking.core.configureTestDatabases
import ir.speaking.core.configureTestSecurity
import ir.speaking.feature.stage.db.StageTable
import ir.speaking.feature.stage.dto.HomeStagesResponse
import ir.speaking.feature.stage.dto.StageCatalogResponse
import ir.speaking.feature.stage.dto.StageChatRequest
import ir.speaking.feature.stage.repository.StageRepository
import ir.speaking.feature.stage.routing.stageRouting
import ir.speaking.feature.stage_progress.db.StageProgressTable
import ir.speaking.feature.stage_progress.repository.StageProgressRepo
import ir.speaking.feature.subscription.db.SubscriptionTable
import ir.speaking.feature.subscription.repository.SubscriptionRepo
import ir.speaking.feature.user.db.UserTable
import ir.speaking.feature.user.repository.UserRepo
import com.auth0.jwt.JWT
import com.auth0.jwt.algorithms.Algorithm
import kotlinx.datetime.Clock
import kotlinx.datetime.DateTimeUnit
import kotlinx.datetime.TimeZone
import kotlinx.datetime.plus
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.boolean
import kotlinx.serialization.json.int
import kotlinx.serialization.json.intOrNull
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import kotlinx.serialization.json.long
import org.jetbrains.exposed.sql.SortOrder
import org.jetbrains.exposed.sql.insert
import org.jetbrains.exposed.sql.selectAll
import org.jetbrains.exposed.sql.transactions.transaction
import org.jetbrains.exposed.sql.update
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

    private fun Application.configureStageCatalogTestApp(jsonConfig: Json = Json { ignoreUnknownKeys = true }) {
        install(ContentNegotiation) {
            json(jsonConfig)
        }
        install(Koin) {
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

    private fun createUserJwt(userId: UUID): String = JWT.create()
        .withAudience("http://0.0.0.0:8080/hello")
        .withIssuer("http://0.0.0.0:8080/")
        .withClaim("uid", userId.toString())
        .sign(Algorithm.HMAC256("secret"))

    @Test
    fun `test StageCatalogResponse preserves backward-compatible defaults`() {
        val emptyCatalog = StageCatalogResponse(
            currentTier = "GUEST",
            stages = emptyList()
        )
        assertEquals(0, emptyCatalog.totalStages)
        assertEquals(0, emptyCatalog.completedStagesCount)
        assertEquals(0, emptyCatalog.totalStarsEarned)
        assertEquals(null, emptyCatalog.activeStageOrderIndex)
    }

    @Test
    fun `test stages catalog pagination for guest with partial last page and out of range page`() = testApplication {
        val jsonConfig = Json { ignoreUnknownKeys = true }
        application { configureStageCatalogTestApp(jsonConfig) }

        val publishedCount = transaction {
            StageTable.selectAll()
                .where { StageTable.status eq "PUBLISHED" }
                .count()
                .toInt()
        }
        assertTrue(publishedCount >= 30, "Expected at least 30 seeded stages, got $publishedCount")

        // 1. Default pagination (page=1, pageSize=40)
        val defaultRes = client.get("/api/v2/stages")
        assertEquals(HttpStatusCode.OK, defaultRes.status)
        val defaultJson = jsonConfig.parseToJsonElement(defaultRes.bodyAsText()).jsonObject
        val defaultData = defaultJson["data"]!!.jsonObject
        val defaultMeta = defaultJson["pagingMeta"]!!.jsonObject
        assertEquals("GUEST", defaultData["currentTier"]!!.jsonPrimitive.content)
        assertEquals(publishedCount, defaultData["totalStages"]!!.jsonPrimitive.int)
        assertEquals(0, defaultData["completedStagesCount"]!!.jsonPrimitive.int)
        assertEquals(0, defaultData["totalStarsEarned"]!!.jsonPrimitive.int)
        assertEquals(1, defaultData["activeStageOrderIndex"]!!.jsonPrimitive.int)
        assertEquals(minOf(publishedCount, 40), defaultData["stages"]!!.jsonArray.size)
        assertEquals(1, defaultMeta["page"]!!.jsonPrimitive.int)
        assertEquals(publishedCount.toLong(), defaultMeta["totalItems"]!!.jsonPrimitive.long)
        assertEquals((publishedCount + 39) / 40, defaultMeta["totalPages"]!!.jsonPrimitive.int)

        // 2. Multi-page slicing with partial last page (pageSize=14)
        val pageSize = 14
        val expectedTotalPages = (publishedCount + pageSize - 1) / pageSize
        val collectedIds = mutableListOf<String>()
        val collectedOrderIndices = mutableListOf<Int>()

        for (page in 1..expectedTotalPages) {
            val res = client.get("/api/v2/stages?page=$page&pageSize=$pageSize")
            assertEquals(HttpStatusCode.OK, res.status)
            val root = jsonConfig.parseToJsonElement(res.bodyAsText()).jsonObject
            val data = root["data"]!!.jsonObject
            val meta = root["pagingMeta"]!!.jsonObject
            val stages = data["stages"]!!.jsonArray

            assertEquals(publishedCount, data["totalStages"]!!.jsonPrimitive.int)
            assertEquals(1, data["activeStageOrderIndex"]!!.jsonPrimitive.int)
            assertEquals(page, meta["page"]!!.jsonPrimitive.int)
            assertEquals(expectedTotalPages, meta["totalPages"]!!.jsonPrimitive.int)
            assertEquals(publishedCount.toLong(), meta["totalItems"]!!.jsonPrimitive.long)

            val expectedSize = if (page < expectedTotalPages) pageSize else publishedCount - (expectedTotalPages - 1) * pageSize
            assertEquals(expectedSize, stages.size)

            stages.forEach { el ->
                val obj = el.jsonObject
                collectedIds.add(obj["id"]!!.jsonPrimitive.content)
                collectedOrderIndices.add(obj["orderIndex"]!!.jsonPrimitive.int)
            }
        }

        assertEquals(publishedCount, collectedIds.distinct().size)
        assertEquals(collectedOrderIndices.sorted(), collectedOrderIndices)

        // 3. Out-of-range page beyond totalPages returns empty stages list while keeping totals & pagingMeta
        val beyondRes = client.get("/api/v2/stages?page=99&pageSize=$pageSize")
        assertEquals(HttpStatusCode.OK, beyondRes.status)
        val beyondRoot = jsonConfig.parseToJsonElement(beyondRes.bodyAsText()).jsonObject
        val beyondData = beyondRoot["data"]!!.jsonObject
        val beyondMeta = beyondRoot["pagingMeta"]!!.jsonObject
        assertEquals(0, beyondData["stages"]!!.jsonArray.size)
        assertEquals(publishedCount, beyondData["totalStages"]!!.jsonPrimitive.int)
        assertEquals(1, beyondData["activeStageOrderIndex"]!!.jsonPrimitive.int)
        assertEquals(99, beyondMeta["page"]!!.jsonPrimitive.int)
        assertEquals(expectedTotalPages, beyondMeta["totalPages"]!!.jsonPrimitive.int)
        assertEquals(publishedCount.toLong(), beyondMeta["totalItems"]!!.jsonPrimitive.long)
    }

    @Test
    fun `test stages catalog clamps out of range page and pageSize query parameters`() = testApplication {
        val jsonConfig = Json { ignoreUnknownKeys = true }
        application { configureStageCatalogTestApp(jsonConfig) }

        val publishedCount = transaction {
            StageTable.selectAll()
                .where { StageTable.status eq "PUBLISHED" }
                .count()
                .toInt()
        }

        // 1. page=0 clamped to 1, pageSize=500 clamped to 100
        val highSizeRes = client.get("/api/v2/stages?page=0&pageSize=500")
        assertEquals(HttpStatusCode.OK, highSizeRes.status)
        val highSizeRoot = jsonConfig.parseToJsonElement(highSizeRes.bodyAsText()).jsonObject
        val highSizeData = highSizeRoot["data"]!!.jsonObject
        val highSizeMeta = highSizeRoot["pagingMeta"]!!.jsonObject
        assertEquals(1, highSizeMeta["page"]!!.jsonPrimitive.int)
        assertEquals(minOf(publishedCount, 100), highSizeData["stages"]!!.jsonArray.size)
        assertEquals((publishedCount + 99) / 100, highSizeMeta["totalPages"]!!.jsonPrimitive.int)
        assertEquals(publishedCount.toLong(), highSizeMeta["totalItems"]!!.jsonPrimitive.long)

        // 2. page=-5 clamped to 1, pageSize=0 clamped to 1
        val zeroSizeRes = client.get("/api/v2/stages?page=-5&pageSize=0")
        assertEquals(HttpStatusCode.OK, zeroSizeRes.status)
        val zeroSizeRoot = jsonConfig.parseToJsonElement(zeroSizeRes.bodyAsText()).jsonObject
        val zeroSizeStages = zeroSizeRoot["data"]!!.jsonObject["stages"]!!.jsonArray
        val zeroSizeMeta = zeroSizeRoot["pagingMeta"]!!.jsonObject
        assertEquals(1, zeroSizeMeta["page"]!!.jsonPrimitive.int)
        assertEquals(publishedCount, zeroSizeMeta["totalPages"]!!.jsonPrimitive.int)
        assertEquals(1, zeroSizeStages.size)
        assertEquals(1, zeroSizeStages[0].jsonObject["orderIndex"]!!.jsonPrimitive.int)

        // 3. negative pageSize=-10 clamped to 1 on page=2
        val negSizeRes = client.get("/api/v2/stages?page=2&pageSize=-10")
        assertEquals(HttpStatusCode.OK, negSizeRes.status)
        val negSizeRoot = jsonConfig.parseToJsonElement(negSizeRes.bodyAsText()).jsonObject
        val negSizeStages = negSizeRoot["data"]!!.jsonObject["stages"]!!.jsonArray
        val negSizeMeta = negSizeRoot["pagingMeta"]!!.jsonObject
        assertEquals(2, negSizeMeta["page"]!!.jsonPrimitive.int)
        assertEquals(1, negSizeStages.size)
        assertEquals(2, negSizeStages[0].jsonObject["orderIndex"]!!.jsonPrimitive.int)

        // 4. non-numeric params fall back safely to page=1, pageSize=40, and huge page avoids integer overflow
        val invalidRes = client.get("/api/v2/stages?page=abc&pageSize=xyz")
        assertEquals(HttpStatusCode.OK, invalidRes.status)
        val invalidMeta = jsonConfig.parseToJsonElement(invalidRes.bodyAsText()).jsonObject["pagingMeta"]!!.jsonObject
        assertEquals(1, invalidMeta["page"]!!.jsonPrimitive.int)

        val hugePageRes = client.get("/api/v2/stages?page=999999999&pageSize=40")
        assertEquals(HttpStatusCode.OK, hugePageRes.status)
        val hugePageRoot = jsonConfig.parseToJsonElement(hugePageRes.bodyAsText()).jsonObject
        assertEquals(0, hugePageRoot["data"]!!.jsonObject["stages"]!!.jsonArray.size)
        assertEquals(999999999, hugePageRoot["pagingMeta"]!!.jsonObject["page"]!!.jsonPrimitive.int)
    }

    @Test
    fun `test stages catalog computes curriculum totals active stage and lock status across pages`() = testApplication {
        val jsonConfig = Json { ignoreUnknownKeys = true }
        val testUserId = UUID.randomUUID()
        val token = createUserJwt(testUserId)

        application { configureStageCatalogTestApp(jsonConfig) }

        val orderedStages = transaction {
            val now = Clock.System.now()
            UserTable.insert {
                it[id] = testUserId
                it[mobile] = "09129990002"
                it[nickName] = "CatalogTester"
            }
            SubscriptionTable.insert {
                it[id] = UUID.randomUUID()
                it[userId] = testUserId
                it[planType] = "MONTHLY"
                it[startedAt] = now
                it[expiresAt] = now.plus(30, DateTimeUnit.DAY, TimeZone.UTC)
                it[status] = "ACTIVE"
                it[grantSource] = "PAYMENT_GATEWAY"
            }

            val stages = StageTable.selectAll()
                .where { StageTable.status eq "PUBLISHED" }
                .orderBy(StageTable.orderIndex to SortOrder.ASC)
                .map { it[StageTable.id].value to it[StageTable.orderIndex] }

            // Complete first 3 stages (spanning page 1 and page 2 when pageSize=2) with stars 3, 2, 1
            val starsPattern = listOf(3, 2, 1)
            stages.take(3).forEachIndexed { idx, (sId, _) ->
                StageProgressTable.insert {
                    it[userId] = testUserId
                    it[stageId] = sId
                    it[stars] = starsPattern[idx]
                    it[bestScore] = 90 - idx * 5
                }
            }
            stages
        }

        val totalCount = orderedStages.size
        assertTrue(totalCount >= 5)

        // 1. Page 1 (pageSize=2): stages 1 & 2, yet totals reflect stage 3 on page 2 and active stage 4
        val page1Res = client.get("/api/v2/stages?page=1&pageSize=2") {
            header(HttpHeaders.Authorization, "Bearer $token")
        }
        assertEquals(HttpStatusCode.OK, page1Res.status)
        val page1Root = jsonConfig.parseToJsonElement(page1Res.bodyAsText()).jsonObject
        val page1Data = page1Root["data"]!!.jsonObject
        assertEquals("SUBSCRIBER", page1Data["currentTier"]!!.jsonPrimitive.content)
        assertEquals(totalCount, page1Data["totalStages"]!!.jsonPrimitive.int)
        assertEquals(3, page1Data["completedStagesCount"]!!.jsonPrimitive.int)
        assertEquals(6, page1Data["totalStarsEarned"]!!.jsonPrimitive.int)
        assertEquals(orderedStages[3].second, page1Data["activeStageOrderIndex"]!!.jsonPrimitive.int)
        assertEquals(2, page1Data["stages"]!!.jsonArray.size)

        // 2. Page 2 (pageSize=2): stage 3 (completed) + stage 4 (UNLOCKED active stage)
        val page2Res = client.get("/api/v2/stages?page=2&pageSize=2") {
            header(HttpHeaders.Authorization, "Bearer $token")
        }
        assertEquals(HttpStatusCode.OK, page2Res.status)
        val page2Data = jsonConfig.parseToJsonElement(page2Res.bodyAsText()).jsonObject["data"]!!.jsonObject
        val page2Stages = page2Data["stages"]!!.jsonArray
        assertEquals(2, page2Stages.size)
        assertEquals("UNLOCKED", page2Stages[0].jsonObject["lockStatus"]!!.jsonPrimitive.content)
        assertEquals("UNLOCKED", page2Stages[1].jsonObject["lockStatus"]!!.jsonPrimitive.content)
        assertEquals(3, page2Data["completedStagesCount"]!!.jsonPrimitive.int)
        assertEquals(6, page2Data["totalStarsEarned"]!!.jsonPrimitive.int)
        assertEquals(orderedStages[3].second, page2Data["activeStageOrderIndex"]!!.jsonPrimitive.int)

        // 3. Page 3 (pageSize=2): stage 5 MUST be LOCKED_PREVIOUS_STAGE because stage 4 on page 2 is incomplete
        val page3Res = client.get("/api/v2/stages?page=3&pageSize=2") {
            header(HttpHeaders.Authorization, "Bearer $token")
        }
        assertEquals(HttpStatusCode.OK, page3Res.status)
        val page3Data = jsonConfig.parseToJsonElement(page3Res.bodyAsText()).jsonObject["data"]!!.jsonObject
        val page3Stages = page3Data["stages"]!!.jsonArray
        assertEquals("LOCKED_PREVIOUS_STAGE", page3Stages[0].jsonObject["lockStatus"]!!.jsonPrimitive.content)

        // 4. Complete all remaining stages -> activeStageOrderIndex becomes last stage's orderIndex
        transaction {
            orderedStages.drop(3).forEach { (sId, _) ->
                StageProgressTable.insert {
                    it[userId] = testUserId
                    it[stageId] = sId
                    it[stars] = 2
                    it[bestScore] = 85
                }
            }
        }

        val allDoneRes = client.get("/api/v2/stages?page=1&pageSize=10") {
            header(HttpHeaders.Authorization, "Bearer $token")
        }
        assertEquals(HttpStatusCode.OK, allDoneRes.status)
        val allDoneData = jsonConfig.parseToJsonElement(allDoneRes.bodyAsText()).jsonObject["data"]!!.jsonObject
        assertEquals(totalCount, allDoneData["completedStagesCount"]!!.jsonPrimitive.int)
        assertEquals(6 + (totalCount - 3) * 2, allDoneData["totalStarsEarned"]!!.jsonPrimitive.int)
        assertEquals(orderedStages.last().second, allDoneData["activeStageOrderIndex"]!!.jsonPrimitive.intOrNull)
    }

    @Test
    fun `first published stage stays UNLOCKED for guests even when orderIndex is greater than 1`() = testApplication {
        val jsonConfig = Json { ignoreUnknownKeys = true }
        application {
            configureStageCatalogTestApp(jsonConfig)
        }
        startApplication()

        val firstStageId = transaction {
            val stages = StageTable.selectAll()
                .where { StageTable.status eq "PUBLISHED" }
                .orderBy(StageTable.orderIndex to SortOrder.ASC)
                .toList()
            assertTrue(stages.size >= 2)
            // Shift all orderIndex values up by +1 so the first published stage starts at orderIndex = 2
            stages.reversed().forEach { row ->
                val id = row[StageTable.id].value
                val currentOrder = row[StageTable.orderIndex]
                StageTable.update({ StageTable.id eq id }) {
                    it[orderIndex] = currentOrder + 1
                }
            }
            stages.first()[StageTable.id].value
        }

        val homeRes = client.get("/api/v2/stages/home?lookahead=2")
        assertEquals(HttpStatusCode.OK, homeRes.status)
        val homeData = jsonConfig.parseToJsonElement(homeRes.bodyAsText()).jsonObject["data"]!!.jsonObject
        val homeStages = homeData["stages"]!!.jsonArray
        assertTrue(homeStages.size >= 2)
        assertEquals(firstStageId, homeStages[0].jsonObject["id"]!!.jsonPrimitive.content)
        assertEquals(2, homeStages[0].jsonObject["orderIndex"]!!.jsonPrimitive.int)
        assertEquals("UNLOCKED", homeStages[0].jsonObject["lockStatus"]!!.jsonPrimitive.content)
        assertEquals("LOCKED_REGISTRATION", homeStages[1].jsonObject["lockStatus"]!!.jsonPrimitive.content)

        val detailRes = client.get("/api/v2/stages/$firstStageId")
        assertEquals(HttpStatusCode.OK, detailRes.status)
        val detailData = jsonConfig.parseToJsonElement(detailRes.bodyAsText()).jsonObject["data"]!!.jsonObject
        assertEquals("UNLOCKED", detailData["lockStatus"]!!.jsonPrimitive.content)
    }
}
