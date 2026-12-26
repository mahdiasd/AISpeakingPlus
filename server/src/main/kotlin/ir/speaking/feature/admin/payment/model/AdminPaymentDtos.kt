package ir.speaking.feature.admin.payment.model

import kotlinx.serialization.Serializable

@Serializable
data class AdminPaymentItemDto(
    val id: String,
    val userId: String,
    val userMobile: String,
    val userNickName: String,
    val market: String,
    val sku: String,
    val planTitleFa: String,
    val orderId: String? = null,
    val purchaseToken: String,
    val amountPaidTomans: Long,
    val promoCode: String? = null,
    val bonusDays: Int = 0,
    val status: String,
    val createdAt: String,
    val updatedAt: String
)

@Serializable
data class AdminPaymentMarketBreakdownDto(
    val market: String,
    val verifiedCount: Long,
    val verifiedRevenueTomans: Long
)

@Serializable
data class AdminPaymentDailyStatDto(
    val date: String,
    val verifiedCount: Long,
    val verifiedRevenueTomans: Long
)

@Serializable
data class AdminPaymentSummaryDto(
    val todayRevenueTomans: Long,
    val todayCount: Long,
    val last30DaysRevenueTomans: Long,
    val last30DaysCount: Long,
    val totalVerifiedRevenueTomans: Long,
    val totalVerifiedCount: Long,
    val totalPendingCount: Long,
    val totalFailedCount: Long,
    val byMarket: List<AdminPaymentMarketBreakdownDto>,
    val dailyTrend: List<AdminPaymentDailyStatDto>
)
