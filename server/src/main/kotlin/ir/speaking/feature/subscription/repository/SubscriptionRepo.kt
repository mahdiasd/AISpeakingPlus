package ir.speaking.feature.subscription.repository

import ir.speaking.core.utils.suspendTransaction
import ir.speaking.feature.subscription.db.SubscriptionTable
import kotlinx.datetime.Clock
import kotlinx.datetime.DateTimeUnit
import kotlinx.datetime.Instant
import kotlinx.datetime.TimeZone
import kotlinx.datetime.plus
import org.jetbrains.exposed.sql.and
import org.jetbrains.exposed.sql.insertAndGetId
import org.jetbrains.exposed.sql.selectAll
import org.jetbrains.exposed.sql.update
import org.jetbrains.exposed.sql.SortOrder
import org.koin.core.annotation.Single
import java.util.*
import ir.speaking.feature.subscription.db.MarketPaymentTable
import ir.speaking.feature.subscription.service.MarketVerificationService

data class VerifyMarketPurchaseParams(
    val userId: UUID,
    val market: String,
    val planId: String,
    val sku: String,
    val purchaseToken: String,
    val orderId: String? = null,
    val developerPayload: String? = null,
    val promoCode: String? = null,
    val bonusDays: Int = 0,
    val amountPaidTomans: Long = 0L
)

data class UserSubscriptionInfo(
    val isSubscriber: Boolean,
    val planType: String? = null,
    val startedAt: String? = null,
    val expiresAt: String? = null,
    val remainingDays: Int = 0
)

data class VerifyMarketPurchaseResult(
    val isSuccess: Boolean,
    val subscriptionInfo: UserSubscriptionInfo? = null,
    val transactionId: String? = null,
    val errorCode: String? = null,
    val errorMessage: String? = null,
    val wasAlreadyVerified: Boolean = false,
    val resolvedPromoCode: String? = null
)

@Single
class SubscriptionRepo(
    private val marketVerificationService: MarketVerificationService
) {
    constructor() : this(MarketVerificationService())

    suspend fun hasActiveSubscription(userId: UUID): Boolean = suspendTransaction {
        val now = Clock.System.now()
        val activeRow = SubscriptionTable.selectAll()
            .where {
                (SubscriptionTable.userId eq userId) and
                (SubscriptionTable.status eq "ACTIVE") and
                (SubscriptionTable.expiresAt greater now)
            }
            .firstOrNull()

        activeRow != null
    }

    suspend fun getSubscriptionInfo(userId: UUID): UserSubscriptionInfo = suspendTransaction {
        val now = Clock.System.now()
        val activeRow = SubscriptionTable.selectAll()
            .where {
                (SubscriptionTable.userId eq userId) and
                (SubscriptionTable.status eq "ACTIVE") and
                (SubscriptionTable.expiresAt greater now)
            }
            .orderBy(
                SubscriptionTable.expiresAt to org.jetbrains.exposed.sql.SortOrder.DESC,
                SubscriptionTable.createdAt to org.jetbrains.exposed.sql.SortOrder.DESC
            )
            .firstOrNull()

        if (activeRow != null) {
            val startedAt = activeRow[SubscriptionTable.startedAt]
            val expiresAt = activeRow[SubscriptionTable.expiresAt]
            val remainingDays = maxOf(0, (expiresAt.epochSeconds - now.epochSeconds) / (24 * 3600)).toInt()
            UserSubscriptionInfo(
                isSubscriber = true,
                planType = activeRow[SubscriptionTable.planType],
                startedAt = startedAt.toString(),
                expiresAt = expiresAt.toString(),
                remainingDays = remainingDays
            )
        } else {
            UserSubscriptionInfo(isSubscriber = false)
        }
    }

    suspend fun activateSubscription(
        userId: UUID,
        planType: String,
        durationDays: Int,
        grantSource: String = "USER_PURCHASE",
        reason: String? = null,
        overrideExpiresAt: Instant? = null
    ): UserSubscriptionInfo = suspendTransaction {
        val now = Clock.System.now()
        val activeRow = SubscriptionTable.selectAll()
            .where {
                (SubscriptionTable.userId eq userId) and
                (SubscriptionTable.status eq "ACTIVE") and
                (SubscriptionTable.expiresAt greater now)
            }
            .orderBy(
                SubscriptionTable.expiresAt to org.jetbrains.exposed.sql.SortOrder.DESC,
                SubscriptionTable.createdAt to org.jetbrains.exposed.sql.SortOrder.DESC
            )
            .firstOrNull()

        val baseTime = if (activeRow != null) {
            activeRow[SubscriptionTable.expiresAt]
        } else {
            now
        }
        val effectiveStartedAt = activeRow?.get(SubscriptionTable.startedAt) ?: now

        val effectiveDays = if (durationDays <= 0) 30 else durationDays
        val newExpiresAt = if (overrideExpiresAt != null) {
            val baseMax = if (activeRow != null) {
                maxOf(activeRow[SubscriptionTable.expiresAt], overrideExpiresAt)
            } else {
                overrideExpiresAt
            }
            maxOf(baseMax, now)
        } else {
            baseTime.plus(effectiveDays, DateTimeUnit.DAY, TimeZone.UTC)
        }

        // Do NOT mark existing active subscription(s) as EXPIRED; insert cumulative renewal row with extended expiresAt
        SubscriptionTable.insertAndGetId {
            it[SubscriptionTable.userId] = userId
            it[SubscriptionTable.planType] = planType.uppercase()
            it[SubscriptionTable.startedAt] = effectiveStartedAt
            it[SubscriptionTable.expiresAt] = newExpiresAt
            it[SubscriptionTable.status] = "ACTIVE"
            it[SubscriptionTable.grantSource] = grantSource
            it[SubscriptionTable.grantReason] = reason
        }

        val remainingDays = maxOf(0, (newExpiresAt.epochSeconds - now.epochSeconds) / (24 * 3600)).toInt()
        UserSubscriptionInfo(
            isSubscriber = true,
            planType = planType.uppercase(),
            startedAt = effectiveStartedAt.toString(),
            expiresAt = newExpiresAt.toString(),
            remainingDays = remainingDays
        )
    }

    suspend fun verifyMarketPurchase(params: VerifyMarketPurchaseParams): VerifyMarketPurchaseResult {
        // 1. Check existing purchase token in database (Replay Attack & Idempotency)
        val existingTx = suspendTransaction {
            MarketPaymentTable.selectAll()
                .where { MarketPaymentTable.purchaseToken eq params.purchaseToken }
                .firstOrNull()
        }

        val isBazaar = params.market.equals("CAFE_BAZAAR", ignoreCase = true) ||
            params.market.equals("BAZAAR", ignoreCase = true)

        var effectivePromoCode = params.promoCode
        var effectiveDeveloperPayload = params.developerPayload
        var effectiveBonusDays = params.bonusDays

        val txId = if (existingTx != null) {
            val existingUserId = existingTx[MarketPaymentTable.userId].value
            val existingStatus = existingTx[MarketPaymentTable.status]
            val existingUpdatedAt = existingTx[MarketPaymentTable.updatedAt]
            val isStalePending = existingStatus == "PENDING" &&
                existingUserId == params.userId &&
                (Clock.System.now().epochSeconds - existingUpdatedAt.epochSeconds) > 120L

            if (existingStatus == "VERIFIED" && existingUserId == params.userId) {
                // Idempotent recovery! Return the current subscription info without duplicate grant
                val info = getSubscriptionInfo(params.userId)
                return VerifyMarketPurchaseResult(
                    isSuccess = true,
                    subscriptionInfo = info,
                    transactionId = existingTx[MarketPaymentTable.id].value.toString(),
                    wasAlreadyVerified = true,
                    resolvedPromoCode = existingTx[MarketPaymentTable.promoCode]
                )
            } else if ((existingStatus == "FAILED" && existingUserId == params.userId) || isStalePending) {
                val existingId = existingTx[MarketPaymentTable.id]
                val preservedPromo = params.promoCode ?: existingTx[MarketPaymentTable.promoCode]
                val preservedPayload = params.developerPayload ?: existingTx[MarketPaymentTable.developerPayload]
                val preservedAmount = if (
                    params.promoCode == null &&
                    existingTx[MarketPaymentTable.promoCode] != null &&
                    existingTx[MarketPaymentTable.amountPaidTomans] > 0L
                ) {
                    existingTx[MarketPaymentTable.amountPaidTomans]
                } else {
                    params.amountPaidTomans
                }
                val preservedBonusDays = if (
                    params.promoCode == null &&
                    existingTx[MarketPaymentTable.promoCode] != null &&
                    params.bonusDays == 0
                ) {
                    existingTx[MarketPaymentTable.bonusDays]
                } else {
                    params.bonusDays
                }
                effectivePromoCode = preservedPromo
                effectiveDeveloperPayload = preservedPayload
                effectiveBonusDays = preservedBonusDays
                suspendTransaction {
                    MarketPaymentTable.update({ MarketPaymentTable.id eq existingId }) {
                        it[sku] = params.sku
                        it[orderId] = params.orderId ?: existingTx[MarketPaymentTable.orderId]
                        it[developerPayload] = preservedPayload
                        it[promoCode] = preservedPromo
                        it[bonusDays] = preservedBonusDays
                        it[amountPaidTomans] = preservedAmount
                        it[status] = "PENDING"
                        it[updatedAt] = Clock.System.now()
                    }
                }
                existingId
            } else if (existingStatus == "PENDING" && existingUserId == params.userId) {
                return VerifyMarketPurchaseResult(
                    isSuccess = false,
                    errorCode = "PURCHASE_VERIFICATION_IN_PROGRESS",
                    errorMessage = "تایید این رسید در حال انجام است. لطفاً چند لحظه دیگر دوباره تلاش کنید."
                )
            } else if (existingUserId != params.userId) {
                val message = if (isBazaar) {
                    "این اشتراک کافه‌بازار قبلاً روی حساب کاربری دیگری در اپلیکیشن فعال شده است. لطفاً با همان شماره موبایل وارد شوید."
                } else {
                    "این رسید قبلاً روی حساب کاربری دیگری ثبت شده است."
                }
                return VerifyMarketPurchaseResult(
                    isSuccess = false,
                    errorCode = "PURCHASE_OWNED_BY_OTHER_ACCOUNT",
                    errorMessage = message
                )
            } else {
                return VerifyMarketPurchaseResult(
                    isSuccess = false,
                    errorCode = "INVALID_OR_DUPLICATE_PURCHASE_TOKEN",
                    errorMessage = "این رسید قبلاً استفاده شده است یا نامعتبر می‌باشد"
                )
            }
        } else {
            // 2. Insert PENDING record in market_payment_transactions
            suspendTransaction {
                MarketPaymentTable.insertAndGetId {
                    it[userId] = params.userId
                    it[market] = params.market.uppercase()
                    it[sku] = params.sku
                    it[purchaseToken] = params.purchaseToken
                    it[developerPayload] = params.developerPayload
                    it[orderId] = params.orderId
                    it[amountPaidTomans] = params.amountPaidTomans
                    it[promoCode] = params.promoCode
                    it[bonusDays] = params.bonusDays
                    it[status] = "PENDING"
                }
            }
        }

        // 3. Verify with market server API
        val verifyResult = marketVerificationService.verifyPurchase(
            market = params.market,
            sku = params.sku,
            purchaseToken = params.purchaseToken,
            developerPayload = effectiveDeveloperPayload
        )

        if (verifyResult.isValid) {
            // Determine duration strictly from verified market SKU (never fallback to a higher-tier plan)
            val planPair = when (params.sku.trim().lowercase()) {
                "30_day", "sub_1m_v2" -> "1_MONTH" to 30
                "90_day", "sub_3m_v2" -> "3_MONTHS" to 90
                "180_day", "sub_6m_v2" -> "6_MONTHS" to 180
                else -> null
            }
            if (planPair == null) {
                suspendTransaction {
                    MarketPaymentTable.update({ MarketPaymentTable.id eq txId }) {
                        it[status] = "FAILED"
                        it[rawResponse] = verifyResult.rawResponse ?: "Unrecognized SKU: ${params.sku}"
                        it[updatedAt] = Clock.System.now()
                    }
                }
                return VerifyMarketPurchaseResult(
                    isSuccess = false,
                    errorCode = "INVALID_SKU",
                    errorMessage = "شناسه محصول نامعتبر است"
                )
            }
            val (planType, baseDays) = planPair
            val totalDays = baseDays + effectiveBonusDays
            val overrideExpiresAt = if (isBazaar && verifyResult.validUntilTimestampMsec != null) {
                val marketExpiry = Instant.fromEpochMilliseconds(verifyResult.validUntilTimestampMsec)
                if (effectiveBonusDays > 0) {
                    marketExpiry.plus(effectiveBonusDays, DateTimeUnit.DAY, TimeZone.UTC)
                } else {
                    marketExpiry
                }
            } else {
                null
            }

            // Activate / extend subscription (honoring CafeBazaar's real validUntilTimestampMsec)
            val subInfo = activateSubscription(
                userId = params.userId,
                planType = planType,
                durationDays = totalDays,
                grantSource = "MARKET_${params.market.uppercase()}",
                reason = "Market IAP (${params.sku}) - bonus days: $effectiveBonusDays",
                overrideExpiresAt = overrideExpiresAt
            )

            // Update transaction to VERIFIED
            suspendTransaction {
                MarketPaymentTable.update({ MarketPaymentTable.id eq txId }) {
                    it[status] = "VERIFIED"
                    it[orderId] = verifyResult.orderId ?: params.orderId
                    it[rawResponse] = verifyResult.rawResponse
                    it[updatedAt] = Clock.System.now()
                }
            }

            return VerifyMarketPurchaseResult(
                isSuccess = true,
                subscriptionInfo = subInfo,
                transactionId = txId.value.toString(),
                resolvedPromoCode = effectivePromoCode
            )
        } else {
            // Update transaction to FAILED
            suspendTransaction {
                MarketPaymentTable.update({ MarketPaymentTable.id eq txId }) {
                    it[status] = "FAILED"
                    it[rawResponse] = verifyResult.rawResponse ?: verifyResult.errorMessage
                    it[updatedAt] = Clock.System.now()
                }
            }

            return VerifyMarketPurchaseResult(
                isSuccess = false,
                errorCode = "VERIFICATION_FAILED",
                errorMessage = verifyResult.errorMessage ?: "استعلام خرید از مارکت ناموفق بود"
            )
        }
    }
}

