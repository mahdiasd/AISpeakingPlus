package ir.speaking.feature.ota.dto

import kotlinx.serialization.Serializable

@Serializable
data class OtaReleasePublicDto(
    val id: Int,
    val channel: String,
    val version: String,
    val url: String,
    val checksum: String,
    val sizeBytes: Long,
    val mandatory: Boolean,
    val minNativeVersionCode: Int,
    val maxNativeVersionCode: Int? = null,
    val releaseNotes: String? = null
)

@Serializable
data class OtaCheckResponseDto(
    val updateAvailable: Boolean,
    val release: OtaReleasePublicDto? = null
)

@Serializable
data class OtaReleaseAdminDto(
    val id: Int,
    val channel: String,
    val version: String,
    val url: String,
    val checksum: String,
    val sizeBytes: Long,
    val minNativeVersionCode: Int,
    val maxNativeVersionCode: Int? = null,
    val mandatory: Boolean,
    val releaseNotes: String? = null,
    val isActive: Boolean,
    val createdAt: String,
    val updatedAt: String
)

@Serializable
data class CreateOtaReleaseRequest(
    val channel: String,
    val version: String,
    val url: String,
    val checksum: String,
    val sizeBytes: Long,
    val minNativeVersionCode: Int,
    val maxNativeVersionCode: Int? = null,
    val mandatory: Boolean = false,
    val releaseNotes: String? = null,
    val activateImmediately: Boolean = true
)
