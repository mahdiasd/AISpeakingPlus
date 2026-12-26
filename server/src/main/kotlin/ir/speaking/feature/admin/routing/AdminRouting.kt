package ir.speaking.feature.admin.routing

import io.ktor.server.application.*
import io.ktor.server.routing.*
import ir.speaking.core.redis.di.RedisClientHolder
import ir.speaking.feature.admin.audit.service.AuditLogService
import ir.speaking.feature.admin.auth.AdminAuthService
import ir.speaking.feature.admin.auth.routing.adminAuthRouting
import ir.speaking.feature.admin.dashboard.routing.adminDashboardRouting
import ir.speaking.feature.admin.dashboard.service.AdminDashboardService
import ir.speaking.feature.admin.media.routing.adminMediaRouting
import ir.speaking.feature.admin.notification.routing.adminNotificationRouting
import ir.speaking.feature.admin.notification.service.AdminNotificationService
import ir.speaking.feature.admin.payment.routing.adminPaymentRouting
import ir.speaking.feature.admin.payment.service.AdminPaymentService
import ir.speaking.feature.admin.promo.routing.adminPromoRouting
import ir.speaking.feature.admin.promo.service.AdminPromoService
import ir.speaking.feature.admin.stage.routing.adminStageRouting
import ir.speaking.feature.admin.stage.service.AdminStageService
import ir.speaking.feature.admin.subscription.routing.adminSubscriptionRouting
import ir.speaking.feature.admin.subscription.service.AdminSubscriptionService
import ir.speaking.feature.admin.user.routing.adminUserRouting
import ir.speaking.feature.admin.user.service.AdminUserService
import ir.speaking.feature.announcement.routing.adminAnnouncementRouting
import ir.speaking.feature.announcement.service.AnnouncementService
import ir.speaking.feature.config.repository.AppVersionConfigRepository
import ir.speaking.feature.config.routing.adminConfigRouting
import ir.speaking.feature.config.service.AppConfigService
import ir.speaking.feature.ota.repository.OtaReleaseRepository
import ir.speaking.feature.ota.routing.adminOtaRouting
import ir.speaking.feature.ota.service.OtaReleaseService
import org.koin.ktor.ext.get

fun Application.adminRouting() {
    val auditLogService = AuditLogService()
    val adminAuthService = AdminAuthService()
    val adminStageService = AdminStageService()
    val adminUserService = AdminUserService()
    val adminPaymentService = AdminPaymentService()
    val adminSubscriptionService = AdminSubscriptionService()
    val adminDashboardService = AdminDashboardService()
    val adminPromoService = AdminPromoService()
    val adminNotificationService = AdminNotificationService()
    val announcementService = AnnouncementService()
    val appConfigServiceProvider: () -> AppConfigService = {
        runCatching { get<AppConfigService>() }
            .getOrElse { AppConfigService(AppVersionConfigRepository(), RedisClientHolder(null)) }
    }
    val otaServiceProvider: () -> OtaReleaseService = {
        runCatching { get<OtaReleaseService>() }
            .getOrElse { OtaReleaseService(OtaReleaseRepository(), RedisClientHolder(null)) }
    }

    routing {
        adminAuthRouting(adminAuthService, auditLogService)
        adminStageRouting(adminStageService, auditLogService)
        adminUserRouting(adminUserService, auditLogService)
        adminPaymentRouting(adminPaymentService)
        adminSubscriptionRouting(adminSubscriptionService, auditLogService)
        adminDashboardRouting(adminDashboardService, auditLogService)
        adminPromoRouting(adminPromoService, auditLogService)
        adminNotificationRouting(adminNotificationService, auditLogService)
        adminAnnouncementRouting(announcementService, auditLogService)
        adminConfigRouting(appConfigServiceProvider, auditLogService)
        adminOtaRouting(otaServiceProvider, auditLogService)
        adminMediaRouting()
    }
}
