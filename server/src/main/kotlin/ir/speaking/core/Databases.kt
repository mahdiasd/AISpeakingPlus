package ir.speaking.core

import com.zaxxer.hikari.HikariConfig
import com.zaxxer.hikari.HikariDataSource
import ir.speaking.core.network.utils.PrintHelper
import ir.speaking.feature.admin.db.AdminAuditTable
import ir.speaking.feature.admin.db.AdminUserTable
import ir.speaking.feature.stage.db.StageSeedData
import ir.speaking.feature.stage.db.StageTable
import ir.speaking.feature.stage_progress.db.StageProgressTable
import ir.speaking.feature.subscription.db.PromoCodeRedemptionTable
import ir.speaking.feature.subscription.db.MarketPaymentTable
import ir.speaking.feature.subscription.db.PromoCodeTable
import ir.speaking.feature.subscription.db.SubscriptionTable
import ir.speaking.feature.user.db.UserTable
import ir.speaking.feature.announcement.db.AnnouncementTable
import ir.speaking.feature.notification.db.DeviceTokensTable
import ir.speaking.feature.placement.db.PlacementQuestionsTable
import ir.speaking.feature.placement.db.PlacementSessionsTable
import ir.speaking.feature.placement.db.PlacementSeedData
import ir.speaking.feature.dictionary.db.LexiconTable
import ir.speaking.feature.leitner.db.UserFlashcardTable
import ir.speaking.feature.leitner.db.UserLeitnerSettingsTable
import ir.speaking.feature.config.db.AppVersionConfigTable
import ir.speaking.feature.config.service.AppConfigService
import ir.speaking.feature.ota.db.OtaReleasesTable
import org.jetbrains.exposed.sql.Database
import org.jetbrains.exposed.sql.SchemaUtils
import org.jetbrains.exposed.sql.Table
import org.jetbrains.exposed.sql.insert
import org.jetbrains.exposed.sql.selectAll
import org.jetbrains.exposed.sql.and
import org.jetbrains.exposed.sql.update
import org.jetbrains.exposed.sql.deleteWhere
import org.jetbrains.exposed.sql.SqlExpressionBuilder.eq
import org.jetbrains.exposed.sql.transactions.transaction

private val allTables = arrayOf<Table>(
    UserTable,
    StageTable,
    StageProgressTable,
    SubscriptionTable,
    AdminUserTable,
    AdminAuditTable,
    PromoCodeTable,
    PromoCodeRedemptionTable,
    MarketPaymentTable,
    AnnouncementTable,
    PlacementQuestionsTable,
    PlacementSessionsTable,
    DeviceTokensTable,
    LexiconTable,
    UserFlashcardTable,
    UserLeitnerSettingsTable,
    AppVersionConfigTable,
    OtaReleasesTable
)

fun createHikariDataSource(): HikariDataSource {
    val dbUrl = System.getenv("DATABASE_URL")
        ?: "jdbc:postgresql://localhost:5432/ai_speaking"
    val dbUser = System.getenv("DATABASE_USER") ?: "postgres"
    val dbPassword = System.getenv("DATABASE_PASSWORD") ?: ""

    val config = HikariConfig().apply {
        jdbcUrl = dbUrl
        username = dbUser
        password = dbPassword
        driverClassName = if (dbUrl.contains("h2")) "org.h2.Driver" else "org.postgresql.Driver"
        maximumPoolSize = System.getenv("DB_POOL_MAX_SIZE")?.toIntOrNull() ?: 15
        minimumIdle = System.getenv("DB_POOL_MIN_IDLE")?.toIntOrNull() ?: 3
        idleTimeout = 300000L
        maxLifetime = 1200000L
        connectionTimeout = 10000L
        leakDetectionThreshold = 30000L
        poolName = "AISpeakingHikariPool"

        if (!dbUrl.contains("h2")) {
            addDataSourceProperty("cachePrepStmts", "true")
            addDataSourceProperty("prepStmtCacheSize", "250")
            addDataSourceProperty("prepStmtCacheSqlLimit", "2048")
        }
    }
    return HikariDataSource(config)
}

fun configureDatabases() {
    try {
        val dataSource = createHikariDataSource()
        Database.connect(dataSource)

        transaction {
            if (allTables.isNotEmpty()) {
                SchemaUtils.createMissingTablesAndColumns(*allTables)
            }

            try {
                exec("ALTER TABLE stages ADD COLUMN IF NOT EXISTS target_objective_fa TEXT NOT NULL DEFAULT '';")
                exec("ALTER TABLE stages ADD COLUMN IF NOT EXISTS character_behavior TEXT;")
                exec("ALTER TABLE stages ADD COLUMN IF NOT EXISTS season_number INT NOT NULL DEFAULT 1;")
                exec("ALTER TABLE stages ADD COLUMN IF NOT EXISTS season_title_fa VARCHAR(255) NOT NULL DEFAULT 'فصل اول: روزهای آغازین در لندن';")
                exec("ALTER TABLE stages ADD COLUMN IF NOT EXISTS phase_number INT NOT NULL DEFAULT 1;")
                exec("ALTER TABLE stages ADD COLUMN IF NOT EXISTS phase_title_fa VARCHAR(255) NOT NULL DEFAULT 'ورود و استقرار اولیه';")
            } catch (e: Exception) {
                PrintHelper.warning("Stage table migration notice: ${e.message}")
            }

            try {
                exec("ALTER TABLE users ADD COLUMN IF NOT EXISTS last_active_at TIMESTAMP NULL;")
            } catch (e: Exception) {
                PrintHelper.warning("Users last_active_at column migration notice: ${e.message}")
            }
            try {
                exec("CREATE INDEX IF NOT EXISTS idx_users_last_active_at ON users (last_active_at DESC NULLS LAST);")
            } catch (e: Exception) {
                PrintHelper.warning("Users last_active_at index migration notice: ${e.message}")
            }

            seedOrSyncStages()
            PlacementSeedData.seedIfEmpty()
            seedSuperAdminIfEmpty()
            seedDefaultAppVersionConfigIfEmpty()
        }
    } catch (e: Exception) {
        PrintHelper.error(e.message.toString())
    }
}

fun seedDefaultAppVersionConfigIfEmpty() {
    if (AppVersionConfigTable.selectAll().where { AppVersionConfigTable.platform eq AppConfigService.DEFAULT_PLATFORM }.empty()) {
        AppVersionConfigTable.insert {
            it[platform] = AppConfigService.DEFAULT_PLATFORM
            it[lastVersion] = AppConfigService.DEFAULT_LAST_VERSION
            it[minVersion] = AppConfigService.DEFAULT_MIN_VERSION
            it[suggestVersion] = AppConfigService.DEFAULT_SUGGEST_VERSION
            it[link] = AppConfigService.DEFAULT_LINK
            it[message] = AppConfigService.DEFAULT_MESSAGE
        }
        PrintHelper.info("Default Android app version config seeded")
    }
}

fun seedSuperAdminIfEmpty() {
    ir.speaking.feature.admin.auth.AdminBootstrapper.seedIfEmpty()
}

fun seedStagesIfEmpty() {
    if (StageTable.selectAll().empty()) {
        seedOrSyncStages()
    }
}

fun seedOrSyncStages() {
    for (stage in StageSeedData.stages) {
        val existingById = StageTable.selectAll().where { StageTable.id eq stage.id }.firstOrNull()
        val existingByOrder = StageTable.selectAll().where { StageTable.orderIndex eq stage.orderIndex }.firstOrNull()
        val existing = existingById ?: existingByOrder
        if (existing == null) {
            StageTable.insert {
                it[id] = stage.id
                it[orderIndex] = stage.orderIndex
                it[seasonNumber] = stage.seasonNumber
                it[seasonTitleFa] = stage.seasonTitleFa
                it[phaseNumber] = stage.phaseNumber
                it[phaseTitleFa] = stage.phaseTitleFa
                it[title] = stage.title
                it[titleFa] = stage.titleFa
                it[briefing] = stage.briefing
                it[briefingFa] = stage.briefingFa
                it[targetObjective] = stage.targetObjective
                it[targetObjectiveFa] = stage.targetObjectiveFa
                it[characterBehavior] = stage.characterBehavior
                it[backgroundUrl] = stage.backgroundUrl
                it[characterName] = stage.characterName
                it[characterAvatarUrl] = stage.characterAvatarUrl
                it[characterGender] = stage.characterGender
                it[voiceId] = stage.voiceId
                it[initialSpeaker] = stage.initialSpeaker
                it[maxTurns] = stage.maxTurns
                it[status] = "PUBLISHED"
            }
        } else {
            val targetId = existing[StageTable.id]
            StageTable.update({ StageTable.id eq targetId }) {
                it[orderIndex] = stage.orderIndex
                it[seasonNumber] = stage.seasonNumber
                it[seasonTitleFa] = stage.seasonTitleFa
                it[phaseNumber] = stage.phaseNumber
                it[phaseTitleFa] = stage.phaseTitleFa
                it[title] = stage.title
                it[titleFa] = stage.titleFa
                it[briefing] = stage.briefing
                it[briefingFa] = stage.briefingFa
                it[targetObjective] = stage.targetObjective
                it[targetObjectiveFa] = stage.targetObjectiveFa
                it[voiceId] = stage.voiceId
                it[characterGender] = stage.characterGender
                it[characterName] = stage.characterName
                it[characterAvatarUrl] = stage.characterAvatarUrl
                it[characterBehavior] = stage.characterBehavior
                it[backgroundUrl] = stage.backgroundUrl
                it[initialSpeaker] = stage.initialSpeaker
                it[maxTurns] = stage.maxTurns
            }
        }
    }
}
