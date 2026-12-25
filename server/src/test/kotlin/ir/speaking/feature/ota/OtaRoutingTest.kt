package ir.speaking.feature.ota

import io.ktor.client.request.*
import io.ktor.client.statement.*
import io.ktor.http.*
import io.ktor.server.testing.*
import ir.speaking.core.testModule
import ir.speaking.feature.admin.db.AdminAuditTable
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.booleanOrNull
import kotlinx.serialization.json.intOrNull
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import org.jetbrains.exposed.sql.selectAll
import org.jetbrains.exposed.sql.transactions.transaction
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNotNull
import kotlin.test.assertTrue

class OtaRoutingTest {

    private val json = Json { ignoreUnknownKeys = true; isLenient = true }
    private val validChecksum = "b".repeat(64)

    @Test
    fun testAdminAuthValidationPublishCheckRollbackAndOpenApi() = testApplication {
        application {
            testModule(dropTables = true)
        }

        // 1. Unauthenticated admin access must return 401
        assertEquals(HttpStatusCode.Unauthorized, client.get("/api/admin/ota/releases").status)
        assertEquals(HttpStatusCode.Unauthorized, client.post("/api/admin/ota/releases").status)
        assertEquals(HttpStatusCode.Unauthorized, client.post("/api/admin/ota/releases/1/activate").status)
        assertEquals(HttpStatusCode.Unauthorized, client.post("/api/admin/ota/releases/1/deactivate").status)

        // 2. Login as seeded SuperAdmin
        val loginRes = client.post("/api/admin/auth/login") {
            contentType(ContentType.Application.Json)
            setBody("""{"username":"admin@aispeaking.ir","password":"Admin@123456!"}""")
        }
        assertEquals(HttpStatusCode.OK, loginRes.status)
        val token = json.parseToJsonElement(loginRes.bodyAsText())
            .jsonObject["data"]?.jsonObject?.get("token")?.jsonPrimitive?.content
        assertNotNull(token)

        // 3. Invalid publish payload returns 400
        val badUrlRes = client.post("/api/admin/ota/releases") {
            header(HttpHeaders.Authorization, "Bearer $token")
            contentType(ContentType.Application.Json)
            setBody(
                """{"channel":"cafebazaar","version":"2.0.2","url":"http://insecure/bundle.zip","checksum":"$validChecksum","sizeBytes":1024,"minNativeVersionCode":12}"""
            )
        }
        assertEquals(HttpStatusCode.BadRequest, badUrlRes.status)

        // 4. Invalid public check returns 400
        assertEquals(HttpStatusCode.BadRequest, client.get("/api/v2/ota/latest?channel=web&nativeVersionCode=12").status)
        assertEquals(HttpStatusCode.BadRequest, client.get("/api/v2/ota/latest?channel=cafebazaar&nativeVersionCode=0").status)

        // 5. Publish a valid release for cafebazaar
        val publishRes = client.post("/api/admin/ota/releases") {
            header(HttpHeaders.Authorization, "Bearer $token")
            contentType(ContentType.Application.Json)
            setBody(
                """{"channel":"cafebazaar","version":"2.0.2","url":"https://aispeaking.ir/ota/cafebazaar/2.0.2.zip","checksum":"$validChecksum","sizeBytes":204800,"minNativeVersionCode":12,"mandatory":true,"releaseNotes":"رفع باگ فوری"}"""
            )
        }
        assertEquals(HttpStatusCode.OK, publishRes.status)
        val releaseId = json.parseToJsonElement(publishRes.bodyAsText())
            .jsonObject["data"]?.jsonObject?.get("id")?.jsonPrimitive?.intOrNull
        assertNotNull(releaseId)

        // 6. Matching client receives updateAvailable=true
        val checkMatch = client.get("/api/v2/ota/latest?channel=cafebazaar&nativeVersionCode=12&currentBundleVersion=2.0.1")
        assertEquals(HttpStatusCode.OK, checkMatch.status)
        val matchData = json.parseToJsonElement(checkMatch.bodyAsText()).jsonObject["data"]?.jsonObject
        assertEquals(true, matchData?.get("updateAvailable")?.jsonPrimitive?.booleanOrNull)
        assertEquals("2.0.2", matchData?.get("release")?.jsonObject?.get("version")?.jsonPrimitive?.content)
        assertEquals(true, matchData?.get("release")?.jsonObject?.get("mandatory")?.jsonPrimitive?.booleanOrNull)

        // 7. Other channel & older native version receive updateAvailable=false
        val checkMyket = client.get("/api/v2/ota/latest?channel=myket&nativeVersionCode=12&currentBundleVersion=2.0.1")
        assertEquals(false, json.parseToJsonElement(checkMyket.bodyAsText()).jsonObject["data"]?.jsonObject?.get("updateAvailable")?.jsonPrimitive?.booleanOrNull)

        val checkOldNative = client.get("/api/v2/ota/latest?channel=cafebazaar&nativeVersionCode=11&currentBundleVersion=2.0.1")
        assertEquals(false, json.parseToJsonElement(checkOldNative.bodyAsText()).jsonObject["data"]?.jsonObject?.get("updateAvailable")?.jsonPrimitive?.booleanOrNull)

        // 8. Deactivate -> no update returned, then re-activate -> update returned
        val deactivateRes = client.post("/api/admin/ota/releases/$releaseId/deactivate") {
            header(HttpHeaders.Authorization, "Bearer $token")
        }
        assertEquals(HttpStatusCode.OK, deactivateRes.status)
        val afterDeactivate = client.get("/api/v2/ota/latest?channel=cafebazaar&nativeVersionCode=12&currentBundleVersion=2.0.1")
        assertEquals(false, json.parseToJsonElement(afterDeactivate.bodyAsText()).jsonObject["data"]?.jsonObject?.get("updateAvailable")?.jsonPrimitive?.booleanOrNull)

        val activateRes = client.post("/api/admin/ota/releases/$releaseId/activate") {
            header(HttpHeaders.Authorization, "Bearer $token")
        }
        assertEquals(HttpStatusCode.OK, activateRes.status)
        val afterActivate = client.get("/api/v2/ota/latest?channel=cafebazaar&nativeVersionCode=12&currentBundleVersion=2.0.1")
        assertEquals(true, json.parseToJsonElement(afterActivate.bodyAsText()).jsonObject["data"]?.jsonObject?.get("updateAvailable")?.jsonPrimitive?.booleanOrNull)

        // 9. Audit log contains all three OTA actions
        val auditActions = transaction {
            AdminAuditTable.selectAll().map { it[AdminAuditTable.action] }
        }
        assertTrue(auditActions.contains("OTA_RELEASE_PUBLISH"))
        assertTrue(auditActions.contains("OTA_RELEASE_DEACTIVATE"))
        assertTrue(auditActions.contains("OTA_RELEASE_ACTIVATE"))

        // 10. OpenAPI 3.0.3 schema includes OTA endpoints
        val openApiRes = client.get("/openapi.json")
        assertEquals(HttpStatusCode.OK, openApiRes.status)
        val openApiText = openApiRes.bodyAsText()
        assertTrue(openApiText.contains("\"/api/v2/ota/latest\""))
        assertTrue(openApiText.contains("\"/api/admin/ota/releases\""))
    }
}
