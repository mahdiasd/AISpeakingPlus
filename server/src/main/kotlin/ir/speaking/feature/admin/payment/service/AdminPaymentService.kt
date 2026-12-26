package ir.speaking.feature.admin.payment.service

import ir.speaking.feature.admin.payment.model.AdminPaymentDailyStatDto
import ir.speaking.feature.admin.payment.model.AdminPaymentItemDto
import ir.speaking.feature.admin.payment.model.AdminPaymentMarketBreakdownDto
import ir.speaking.feature.admin.payment.model.AdminPaymentSummaryDto
import ir.speaking.feature.subscription.db.MarketPaymentTable
import ir.speaking.feature.user.db.UserTable
import kotlinx.coroutines.Dispatchers
import kotlinx.datetime.Clock
import kotlinx.datetime.DateTimeUnit
import kotlinx.datetime.Instant
import kotlinx.datetime.LocalDate
import kotlinx.datetime.TimeZone
import kotlinx.datetime.atStartOfDayIn
import kotlinx.datetime.minus
import kotlinx.datetime.plus
import kotlinx.datetime.toLocalDateTime
import org.jetbrains.exposed.sql.SortOrder
import org.jetbrains.exposed.sql.andWhere
import org.jetbrains.exposed.sql.lowerCase
import org.jetbrains.exposed.sql.or
import org.jetbrains.exposed.sql.selectAll
import org.jetbrains.exposed.sql.transactions.experimental.newSuspendedTransaction

class AdminPaymentService {

    private val tehranTz = TimeZone.of("Asia/Tehran")
    private val trackedMarkets = listOf("ZARINPAL", "CAFE_BAZAAR", "MYKET")

    fun normalizeDigits(input: String): String {
        val persian = "۰۱۲۳۴۵۶۷۸۹"
        val arabic = "٠١٢٣٤٥٦٧٨٩"
        var res = input.trim()
        for (i in 0..9) {
            res = res.replace(persian[i], '0' + i).replace(arabic[i], '0' + i)
        }
        return res
    }

    private fun normalizePhone(input: String): String {
        var res = normalizeDigits(input).replace(" ", "").replace("-", "")
        if (res.startsWith("+98")) res = "0" + res.substring(3)
        else if (res.startsWith("0098")) res = "0" + res.substring(4)
        else if (res.startsWith("98") && res.length == 12) res = "0" + res.substring(2)
        return res
    }

    private fun planTitleFor(sku: String?): String = when (sku?.trim()?.lowercase()) {
        "plan-1m", "1_month", "30_day", "sub_1m_v2" -> "اشتراک ۱ ماهه"
        "plan-3m", "3_months", "90_day", "sub_3m_v2" -> "اشتراک ۳ ماهه"
        "plan-6m", "6_months", "180_day", "sub_6m_v2" -> "اشتراک ۶ ماهه"
        else -> "اشتراک ویژه"
    }

    private fun parseLocalDate(raw: String?): LocalDate? {
        if (raw.isNullOrBlank()) return null
        return runCatching { LocalDate.parse(normalizeDigits(raw)) }.getOrNull()
    }

    suspend fun getPayments(
        page: Int = 1,
        limit: Int = 20,
        market: String? = null,
        status: String? = null,
        search: String? = null,
        fromDate: String? = null,
        toDate: String? = null
    ): Pair<Long, List<AdminPaymentItemDto>> = newSuspendedTransaction(Dispatchers.IO) {
        val query = (MarketPaymentTable innerJoin UserTable).selectAll()

        if (!market.isNullOrBlank() && !market.equals("ALL", ignoreCase = true)) {
            query.andWhere { MarketPaymentTable.market eq market.trim().uppercase() }
        }

        if (!status.isNullOrBlank() && !status.equals("ALL", ignoreCase = true)) {
            query.andWhere { MarketPaymentTable.status eq status.trim().uppercase() }
        }

        if (!search.isNullOrBlank()) {
            val rawTerm = search.trim()
            val normalizedTerm = normalizeDigits(rawTerm)
            val normalizedPhone = normalizePhone(rawTerm)
            val lowerTerm = normalizedTerm.lowercase()
            val pattern = "%$lowerTerm%"
            val phonePattern = "%$normalizedPhone%"
            val namePattern = "%$rawTerm%"

            query.andWhere {
                (UserTable.mobile like phonePattern) or
                (UserTable.nickName like namePattern) or
                (MarketPaymentTable.orderId.lowerCase() like pattern) or
                (MarketPaymentTable.purchaseToken.lowerCase() like pattern) or
                (MarketPaymentTable.promoCode.lowerCase() like pattern)
            }
        }

        val parsedFrom = parseLocalDate(fromDate)
        if (parsedFrom != null) {
            val startInstant: Instant = parsedFrom.atStartOfDayIn(tehranTz)
            query.andWhere { MarketPaymentTable.createdAt greaterEq startInstant }
        }

        val parsedTo = parseLocalDate(toDate)
        if (parsedTo != null) {
            val endExclusiveInstant: Instant = parsedTo.plus(1, DateTimeUnit.DAY).atStartOfDayIn(tehranTz)
            query.andWhere { MarketPaymentTable.createdAt less endExclusiveInstant }
        }

        val total = query.count()
        val safePage = page.coerceAtLeast(1)
        val safeLimit = limit.coerceIn(1, 100)
        val offset = ((safePage - 1) * safeLimit).toLong()

        val rows = query
            .orderBy(MarketPaymentTable.createdAt to SortOrder.DESC)
            .limit(safeLimit)
            .offset(offset)
            .toList()

        val items = rows.map { row ->
            val sku = row[MarketPaymentTable.sku]
            AdminPaymentItemDto(
                id = row[MarketPaymentTable.id].value.toString(),
                userId = row[UserTable.id].value.toString(),
                userMobile = row[UserTable.mobile],
                userNickName = row[UserTable.nickName],
                market = row[MarketPaymentTable.market],
                sku = sku,
                planTitleFa = planTitleFor(sku),
                orderId = row[MarketPaymentTable.orderId],
                purchaseToken = row[MarketPaymentTable.purchaseToken],
                amountPaidTomans = row[MarketPaymentTable.amountPaidTomans],
                promoCode = row[MarketPaymentTable.promoCode],
                bonusDays = row[MarketPaymentTable.bonusDays],
                status = row[MarketPaymentTable.status],
                createdAt = row[MarketPaymentTable.createdAt].toString(),
                updatedAt = row[MarketPaymentTable.updatedAt].toString()
            )
        }

        Pair(total, items)
    }

    suspend fun getSummary(now: Instant = Clock.System.now()): AdminPaymentSummaryDto =
        newSuspendedTransaction(Dispatchers.IO) {
            val todayTehran = now.toLocalDateTime(tehranTz).date
            val todayStart = todayTehran.atStartOfDayIn(tehranTz)
            val thirtyDaysStart = todayTehran.minus(29, DateTimeUnit.DAY).atStartOfDayIn(tehranTz)
            val fourteenDaysDates = (13 downTo 0).map { todayTehran.minus(it, DateTimeUnit.DAY) }

            val allRows = MarketPaymentTable.selectAll().toList()

            var todayRevenue = 0L
            var todayCount = 0L
            var last30Revenue = 0L
            var last30Count = 0L
            var totalVerifiedRevenue = 0L
            var totalVerifiedCount = 0L
            var totalPendingCount = 0L
            var totalFailedCount = 0L

            val marketStats = linkedMapOf<String, Pair<Long, Long>>()
            for (m in trackedMarkets) {
                marketStats[m] = 0L to 0L
            }

            val dailyStats = linkedMapOf<LocalDate, Pair<Long, Long>>()
            for (d in fourteenDaysDates) {
                dailyStats[d] = 0L to 0L
            }

            for (row in allRows) {
                val status = row[MarketPaymentTable.status].uppercase()
                val amount = row[MarketPaymentTable.amountPaidTomans]
                val market = row[MarketPaymentTable.market].uppercase()
                val createdAt = row[MarketPaymentTable.createdAt]

                when (status) {
                    "VERIFIED" -> {
                        totalVerifiedCount += 1
                        totalVerifiedRevenue += amount

                        if (createdAt >= todayStart) {
                            todayCount += 1
                            todayRevenue += amount
                        }
                        if (createdAt >= thirtyDaysStart) {
                            last30Count += 1
                            last30Revenue += amount
                        }

                        val prevMarket = marketStats[market] ?: (0L to 0L)
                        marketStats[market] = (prevMarket.first + 1) to (prevMarket.second + amount)

                        val txDate = createdAt.toLocalDateTime(tehranTz).date
                        if (dailyStats.containsKey(txDate)) {
                            val prevDay = dailyStats[txDate] ?: (0L to 0L)
                            dailyStats[txDate] = (prevDay.first + 1) to (prevDay.second + amount)
                        }
                    }
                    "PENDING" -> totalPendingCount += 1
                    "FAILED", "CANCELLED" -> totalFailedCount += 1
                }
            }

            AdminPaymentSummaryDto(
                todayRevenueTomans = todayRevenue,
                todayCount = todayCount,
                last30DaysRevenueTomans = last30Revenue,
                last30DaysCount = last30Count,
                totalVerifiedRevenueTomans = totalVerifiedRevenue,
                totalVerifiedCount = totalVerifiedCount,
                totalPendingCount = totalPendingCount,
                totalFailedCount = totalFailedCount,
                byMarket = marketStats.map { (market, pair) ->
                    AdminPaymentMarketBreakdownDto(
                        market = market,
                        verifiedCount = pair.first,
                        verifiedRevenueTomans = pair.second
                    )
                },
                dailyTrend = dailyStats.map { (date, pair) ->
                    AdminPaymentDailyStatDto(
                        date = date.toString(),
                        verifiedCount = pair.first,
                        verifiedRevenueTomans = pair.second
                    )
                }
            )
        }
}
