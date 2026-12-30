package ir.speaking.di

import ir.speaking.feature.admin.notification.service.AdminNotificationService
import org.koin.core.annotation.ComponentScan
import org.koin.core.annotation.Module
import org.koin.core.annotation.Single

@Module
@ComponentScan("ir.speaking")
class AppModule {
    @Single
    fun provideAdminNotificationService(): AdminNotificationService = AdminNotificationService()
}