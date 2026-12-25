package ir.speaking.feature.ota.db

import org.jetbrains.exposed.sql.Table
import org.jetbrains.exposed.sql.kotlin.datetime.CurrentTimestamp
import org.jetbrains.exposed.sql.kotlin.datetime.timestamp

object OtaReleasesTable : Table("ota_releases") {
    val id = integer("id").autoIncrement()
    val channel = varchar("channel", 32)
    val version = varchar("version", 64)
    val url = text("url")
    val checksum = varchar("checksum", 64)
    val sizeBytes = long("size_bytes")
    val minNativeVersionCode = integer("min_native_version_code")
    val maxNativeVersionCode = integer("max_native_version_code").nullable()
    val mandatory = bool("mandatory").default(false)
    val releaseNotes = text("release_notes").nullable()
    val isActive = bool("is_active").default(true)
    val createdAt = timestamp("created_at").defaultExpression(CurrentTimestamp)
    val updatedAt = timestamp("updated_at").defaultExpression(CurrentTimestamp)

    override val primaryKey = PrimaryKey(id)

    init {
        uniqueIndex("uq_ota_releases_channel_version", channel, version)
        index("idx_ota_releases_channel_active_created", false, channel, isActive, createdAt)
    }
}
