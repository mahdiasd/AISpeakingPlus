package ir.speaking.core.network.api

import io.ktor.client.*
import io.ktor.client.call.*
import io.ktor.client.plugins.*
import io.ktor.client.request.*
import java.net.URI
import kotlinx.serialization.Serializable
import org.koin.core.annotation.Single

@Single
open class SmsApiService(
    private val httpClient: HttpClient,
) {

    private val apiKey: String = System.getenv("SMS_API_KEY")
        ?.takeIf { it.isNotBlank() } ?: "InIBEeagvNpmc1gpp53HqtZUpdEf9FCnCOH6G91O4ev31gsR"

    private val defaultTemplateId: Int = System.getenv("SMS_TEMPLATE_ID")
        ?.toIntOrNull() ?: 715365

    internal val defaultHashCode: String = System.getenv("SMS_HASH_CODE")
        ?.takeIf { it.isNotBlank() } ?: "sEkR5IGvUNM" // release hash matching AiSpeakingKtor

    private val configuredAllowedDomainsEnv: String? = System.getenv("SMS_WEB_OTP_ALLOWED_DOMAINS")
        ?.takeIf { it.isNotBlank() }

    private val allowedWebOtpDomains: Set<String> = configuredAllowedDomainsEnv
        ?.split(",")
        ?.map { it.trim().lowercase() }
        ?.filter { it.isNotBlank() }
        ?.toSet()
        ?: setOf("aispeaking.ir", "staging.aispeaking.ir", "www.aispeaking.ir")

    private val usingDefaultAllowedDomains: Boolean = configuredAllowedDomainsEnv == null

    private val hostRegex = Regex("^[a-z0-9.-]+$")

    fun resolveWebOtpHost(rawHostOrUrl: String?): String? {
        if (rawHostOrUrl.isNullOrBlank()) return null
        val trimmed = rawHostOrUrl.trim()
        val parsedHost = try {
            if (trimmed.contains("://")) {
                URI(trimmed).host
            } else {
                trimmed.substringBefore('/').substringBefore(':')
            }
        } catch (_: Exception) {
            null
        }?.lowercase()?.takeIf { it.isNotBlank() && hostRegex.matches(it) } ?: return null

        val isAllowed = parsedHost in allowedWebOtpDomains ||
            (usingDefaultAllowedDomains && parsedHost.endsWith(".aispeaking.ir"))
        return if (isAllowed) parsedHost else null
    }

    internal val MAX_PARAMETER_LENGTH = 25

    fun buildHashCode(otpCode: String, webOtpDomain: String?): String {
        val validHost = resolveWebOtpHost(webOtpDomain) ?: return defaultHashCode
        val candidate = "@$validHost #$otpCode"
        return if (candidate.length <= MAX_PARAMETER_LENGTH) candidate else defaultHashCode
    }

    open suspend fun sendMessage(
        mobile: String,
        otpCode: String,
        hashCode: String = defaultHashCode,
        templateId: Int = defaultTemplateId,
    ) = httpClient.post {
        url("https://api.sms.ir/v1/send/verify")
        header("x-api-key", apiKey)
        header("ACCEPT", "application/json")
        setBody(
            SmsRequest(
                mobile = mobile,
                templateId = templateId,
                parameters = listOf(
                    SmsParameter(
                        name = "OTP_CODE",
                        value = otpCode
                    ),
                    SmsParameter(
                        name = "HASH_CODE",
                        value = hashCode
                    )
                )
            )
        )
        expectSuccess = true
    }.body<SmsResponse>()

    fun generateOTP(length: Int = 5): String {
//        return "1234"
        return (0 until length)
            .map { kotlin.random.Random.nextInt(0, 10) }
            .joinToString("")
    }
}

@Serializable
data class SmsRequest(
    val mobile: String,
    val templateId: Int,
    val parameters: List<SmsParameter>
)

@Serializable
data class SmsParameter(
    val name: String,
    val value: String
)

@Serializable
data class SmsResponse(
    val status: Int,
    val message: String
)