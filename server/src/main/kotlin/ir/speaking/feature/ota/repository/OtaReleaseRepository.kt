package ir.speaking.feature.ota.repository

import ir.speaking.core.utils.suspendTransaction
import ir.speaking.feature.ota.db.OtaReleasesTable
import ir.speaking.feature.ota.dto.CreateOtaReleaseRequest
import ir.speaking.feature.ota.dto.OtaReleaseAdminDto
import kotlinx.datetime.Clock
import org.jetbrains.exposed.sql.ResultRow
import org.jetbrains.exposed.sql.SortOrder
import org.jetbrains.exposed.sql.and
import org.jetbrains.exposed.sql.insert
import org.jetbrains.exposed.sql.selectAll
import org.jetbrains.exposed.sql.update
import org.koin.core.annotation.Single

@Single
open class OtaReleaseRepository {

    open suspend fun findActiveByChannel(channel: String): List<OtaReleaseAdminDto> = suspendTransaction {
        val normalizedChannel = channel.trim().lowercase()
        OtaReleasesTable
            .selectAll()
            .where { (OtaReleasesTable.channel eq normalizedChannel) and (OtaReleasesTable.isActive eq true) }
            .orderBy(OtaReleasesTable.createdAt to SortOrder.DESC, OtaReleasesTable.id to SortOrder.DESC)
            .map { it.toDto() }
    }

    open suspend fun findAll(channel: String? = null): List<OtaReleaseAdminDto> = suspendTransaction {
        val normalizedChannel = channel?.trim()?.lowercase()?.takeIf { it.isNotBlank() }
        val query = if (normalizedChannel != null) {
            OtaReleasesTable.selectAll().where { OtaReleasesTable.channel eq normalizedChannel }
        } else {
            OtaReleasesTable.selectAll()
        }
        query
            .orderBy(OtaReleasesTable.createdAt to SortOrder.DESC, OtaReleasesTable.id to SortOrder.DESC)
            .map { it.toDto() }
    }

    open suspend fun findById(id: Int): OtaReleaseAdminDto? = suspendTransaction {
        OtaReleasesTable
            .selectAll()
            .where { OtaReleasesTable.id eq id }
            .firstOrNull()
            ?.toDto()
    }

    open suspend fun create(req: CreateOtaReleaseRequest): OtaReleaseAdminDto = suspendTransaction {
        val now = Clock.System.now()
        val insertedId = OtaReleasesTable.insert {
            it[channel] = req.channel
            it[version] = req.version
            it[url] = req.url
            it[checksum] = req.checksum
            it[sizeBytes] = req.sizeBytes
            it[minNativeVersionCode] = req.minNativeVersionCode
            it[maxNativeVersionCode] = req.maxNativeVersionCode
            it[mandatory] = req.mandatory
            it[releaseNotes] = req.releaseNotes
            it[isActive] = req.activateImmediately
            it[createdAt] = now
            it[updatedAt] = now
        }[OtaReleasesTable.id]

        OtaReleasesTable
            .selectAll()
            .where { OtaReleasesTable.id eq insertedId }
            .first()
            .toDto()
    }

    open suspend fun setActive(id: Int, active: Boolean): OtaReleaseAdminDto? = suspendTransaction {
        val exists = OtaReleasesTable
            .selectAll()
            .where { OtaReleasesTable.id eq id }
            .firstOrNull() ?: return@suspendTransaction null

        OtaReleasesTable.update({ OtaReleasesTable.id eq id }) {
            it[isActive] = active
            it[updatedAt] = Clock.System.now()
        }

        OtaReleasesTable
            .selectAll()
            .where { OtaReleasesTable.id eq exists[OtaReleasesTable.id] }
            .first()
            .toDto()
    }

    private fun ResultRow.toDto(): OtaReleaseAdminDto = OtaReleaseAdminDto(
        id = this[OtaReleasesTable.id],
        channel = this[OtaReleasesTable.channel],
        version = this[OtaReleasesTable.version],
        url = this[OtaReleasesTable.url],
        checksum = this[OtaReleasesTable.checksum],
        sizeBytes = this[OtaReleasesTable.sizeBytes],
        minNativeVersionCode = this[OtaReleasesTable.minNativeVersionCode],
        maxNativeVersionCode = this[OtaReleasesTable.maxNativeVersionCode],
        mandatory = this[OtaReleasesTable.mandatory],
        releaseNotes = this[OtaReleasesTable.releaseNotes],
        isActive = this[OtaReleasesTable.isActive],
        createdAt = this[OtaReleasesTable.createdAt].toString(),
        updatedAt = this[OtaReleasesTable.updatedAt].toString()
    )
}
