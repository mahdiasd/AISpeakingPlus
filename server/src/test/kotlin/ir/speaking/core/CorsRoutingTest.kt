package ir.speaking.core

import io.ktor.client.request.*
import io.ktor.http.*
import io.ktor.server.response.*
import io.ktor.server.routing.*
import io.ktor.server.testing.*
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertTrue

class CorsRoutingTest {

    @Test
    fun `allows Capacitor https localhost origin on preflight and API requests`() = testApplication {
        application {
            configureCORS()
            routing {
                get("/api/v2/config") {
                    call.respond(HttpStatusCode.OK, "ok")
                }
            }
        }

        val preflight = client.options("/api/v2/config") {
            header(HttpHeaders.Origin, "https://localhost")
            header(HttpHeaders.AccessControlRequestMethod, "GET")
            header(HttpHeaders.AccessControlRequestHeaders, "Authorization, Content-Type")
        }
        assertEquals(HttpStatusCode.OK, preflight.status)
        val preflightOrigin = preflight.headers[HttpHeaders.AccessControlAllowOrigin]
        assertTrue(preflightOrigin == "*" || preflightOrigin == "https://localhost")

        val getResponse = client.get("/api/v2/config") {
            header(HttpHeaders.Origin, "https://localhost")
        }
        assertEquals(HttpStatusCode.OK, getResponse.status)
        val getOrigin = getResponse.headers[HttpHeaders.AccessControlAllowOrigin]
        assertTrue(getOrigin == "*" || getOrigin == "https://localhost")
    }
}
