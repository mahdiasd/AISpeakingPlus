package ir.speaking.feature.admin

import ir.speaking.feature.admin.db.AdminUserTable
import ir.speaking.feature.admin.payment.service.AdminPaymentService
import ir.speaking.feature.admin.user.service.AdminUserService
import ir.speaking.feature.stage.db.StageTable
import ir.speaking.feature.stage_progress.db.StageProgressTable
import ir.speaking.feature.subscription.db.MarketPaymentTable
import ir.speaking.feature.subscription.db.SubscriptionTable
import ir.speaking.feature.user.db.UserTable
import kotlinx.coroutines.runBlocking
import kotlinx.datetime.DateTimeUnit
import kotlinx.datetime.Instant
import kotlinx.datetime.TimeZone
import kotlinx.datetime.minus
import org.jetbrains.exposed.sql.Database
import org.jetbrains.exposed.sql.SchemaUtils
import org.jetbrains.exposed.sql.deleteAll
import org.jetbrains.exposed.sql.insertAndGetId
import org.jetbrains.exposed.sql.transactions.transaction
import java.util.UUID
import kotlin.test.BeforeTest
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNull
import kotlin.test.assertTrue

class AdminPaymentsAndActivityTest {

    private val userService = AdminUserService()
    private val paymentService = AdminPaymentService()
    private val baseNow = Instant.parse("2026-12-26T12:00:00Z")
    private fun Instant.minusDays(days: Int): Instant = minus(days, DateTimeUnit.DAY, TimeZone.UTC)

    @BeforeTest
    fun setUp() {
        val db = Database.connect(
            url = "jdbc:h2:mem:admin_payments_activity_${UUID.randomUUID()};MODE=PostgreSQL;DATABASE_TO_LOWER=TRUE;DB_CLOSE_DELAY=-1",
            driver = "org.h2.Driver"
        )
        org.jetbrains.exposed.sql.transactions.TransactionManager.defaultDatabase = db
        transaction(db) {
            SchemaUtils.create(UserTable, AdminUserTable, StageTable, StageProgressTable, SubscriptionTable, MarketPaymentTable)
            MarketPaymentTable.deleteAll()
            SubscriptionTable.deleteAll()
            StageProgressTable.deleteAll()
            UserTable.deleteAll()
        }
    }

    @Test
    fun `getUsers sorts by last_active descending with nulls last`() = runBlocking {
        val oldActiveId = UUID.randomUUID()
        val recentActiveId = UUID.randomUUID()
        val neverActiveId = UUID.randomUUID()

        transaction {
            UserTable.insertAndGetId {
                it[id] = oldActiveId
                it[mobile] = "09120000001"
                it[nickName] = "Old Active"
                it[lastActiveAt] = baseNow.minus(5, DateTimeUnit.HOUR)
                it[createdAt] = baseNow.minusDays(10)
            }
            UserTable.insertAndGetId {
                it[id] = recentActiveId
                it[mobile] = "09120000002"
                it[nickName] = "Recent Active"
                it[lastActiveAt] = baseNow.minus(10, DateTimeUnit.MINUTE)
                it[createdAt] = baseNow.minusDays(30)
            }
            UserTable.insertAndGetId {
                it[id] = neverActiveId
                it[mobile] = "09120000003"
                it[nickName] = "Never Active"
                it[lastActiveAt] = null
                it[createdAt] = baseNow.minusDays(1)
            }
        }

        val (total, users) = userService.getUsers(sort = "last_active")
        assertEquals(3L, total)
        assertEquals(recentActiveId.toString(), users[0].id)
        assertEquals(oldActiveId.toString(), users[1].id)
        assertEquals(neverActiveId.toString(), users[2].id)
        assertNull(users[2].lastActiveAt)

        val detail = userService.getUserDetail(recentActiveId)
        assertEquals(baseNow.minus(10, DateTimeUnit.MINUTE).toString(), detail?.lastActiveAt)
    }

    @Test
    fun `getPayments filters by market, status, and Persian digit search`() = runBlocking {
        val user1Id = UUID.randomUUID()
        val user2Id = UUID.randomUUID()

        transaction {
            UserTable.insertAndGetId {
                it[id] = user1Id
                it[mobile] = "09152413498"
                it[nickName] = "Ali"
            }
            UserTable.insertAndGetId {
                it[id] = user2Id
                it[mobile] = "09121112233"
                it[nickName] = "Sara"
            }

            MarketPaymentTable.insertAndGetId {
                it[userId] = user1Id
                it[market] = "ZARINPAL"
                it[sku] = "plan-1m"
                it[purchaseToken] = "A00000001"
                it[orderId] = "REF-1001"
                it[amountPaidTomans] = 79_000L
                it[status] = "VERIFIED"
                it[createdAt] = baseNow
                it[updatedAt] = baseNow
            }
            MarketPaymentTable.insertAndGetId {
                it[userId] = user1Id
                it[market] = "ZARINPAL"
                it[sku] = "plan-3m"
                it[purchaseToken] = "A00000002"
                it[orderId] = null
                it[amountPaidTomans] = 195_000L
                it[status] = "PENDING"
                it[createdAt] = baseNow.minusDays(2)
                it[updatedAt] = baseNow.minusDays(2)
            }
            MarketPaymentTable.insertAndGetId {
                it[userId] = user2Id
                it[market] = "CAFE_BAZAAR"
                it[sku] = "sub_1m_v2"
                it[purchaseToken] = "BAZ_TOKEN_1"
                it[orderId] = "BAZ-999"
                it[amountPaidTomans] = 65_000L
                it[promoCode] = "OFF10"
                it[status] = "VERIFIED"
                it[createdAt] = baseNow.minusDays(1)
                it[updatedAt] = baseNow.minusDays(1)
            }
        }

        val (bazaarTotal, bazaarItems) = paymentService.getPayments(market = "CAFE_BAZAAR", status = "VERIFIED")
        assertEquals(1L, bazaarTotal)
        assertEquals("BAZ-999", bazaarItems.first().orderId)
        assertEquals("اشتراک ۱ ماهه", bazaarItems.first().planTitleFa)

        val (searchTotal, searchItems) = paymentService.getPayments(search = "۰۹۱۵۲۴۱۳۴۹۸")
        assertEquals(2L, searchTotal)
        assertTrue(searchItems.all { it.userMobile == "09152413498" })

        val (orderTotal, orderItems) = paymentService.getPayments(search = "ref-1001")
        assertEquals(1L, orderTotal)
        assertEquals("REF-1001", orderItems.first().orderId)
    }

    @Test
    fun `getSummary aggregates revenue, counts, markets, and 14-day trend`() = runBlocking {
        val userId = UUID.randomUUID()
        transaction {
            UserTable.insertAndGetId {
                it[id] = userId
                it[mobile] = "09150000099"
                it[nickName] = "Tester"
            }

            MarketPaymentTable.insertAndGetId {
                it[this.userId] = userId
                it[market] = "ZARINPAL"
                it[sku] = "plan-1m"
                it[purchaseToken] = "TOK-1"
                it[orderId] = "REF-1"
                it[amountPaidTomans] = 79_000L
                it[status] = "VERIFIED"
                it[createdAt] = baseNow
                it[updatedAt] = baseNow
            }
            MarketPaymentTable.insertAndGetId {
                it[this.userId] = userId
                it[market] = "CAFE_BAZAAR"
                it[sku] = "sub_3m_v2"
                it[purchaseToken] = "TOK-2"
                it[orderId] = "REF-2"
                it[amountPaidTomans] = 195_000L
                it[status] = "VERIFIED"
                it[createdAt] = baseNow.minusDays(5)
                it[updatedAt] = baseNow.minusDays(5)
            }
            MarketPaymentTable.insertAndGetId {
                it[this.userId] = userId
                it[market] = "MYKET"
                it[sku] = "sub_1m_v2"
                it[purchaseToken] = "TOK-3"
                it[amountPaidTomans] = 79_000L
                it[status] = "PENDING"
                it[createdAt] = baseNow.minusDays(1)
                it[updatedAt] = baseNow.minusDays(1)
            }
            MarketPaymentTable.insertAndGetId {
                it[this.userId] = userId
                it[market] = "ZARINPAL"
                it[sku] = "plan-6m"
                it[purchaseToken] = "TOK-4"
                it[amountPaidTomans] = 348_000L
                it[status] = "FAILED"
                it[createdAt] = baseNow.minusDays(2)
                it[updatedAt] = baseNow.minusDays(2)
            }
        }

        val summary = paymentService.getSummary(now = baseNow)
        assertEquals(79_000L, summary.todayRevenueTomans)
        assertEquals(1L, summary.todayCount)
        assertEquals(274_000L, summary.last30DaysRevenueTomans)
        assertEquals(2L, summary.last30DaysCount)
        assertEquals(274_000L, summary.totalVerifiedRevenueTomans)
        assertEquals(2L, summary.totalVerifiedCount)
        assertEquals(1L, summary.totalPendingCount)
        assertEquals(1L, summary.totalFailedCount)
        assertEquals(3, summary.byMarket.size)
        assertEquals(14, summary.dailyTrend.size)

        val zarinpal = summary.byMarket.first { it.market == "ZARINPAL" }
        assertEquals(79_000L, zarinpal.verifiedRevenueTomans)
        val myket = summary.byMarket.first { it.market == "MYKET" }
        assertEquals(0L, myket.verifiedRevenueTomans)
    }
}
