package ir.speaking.feature.admin.payment.routing

import io.ktor.http.*
import io.ktor.openapi.*
import io.ktor.server.application.*
import io.ktor.server.auth.*
import io.ktor.server.routing.*
import io.ktor.server.routing.openapi.*
import io.ktor.utils.io.*
import ir.speaking.core.response.PagingMeta
import ir.speaking.core.response.SuccessResponse
import ir.speaking.core.response.successRespond
import ir.speaking.core.utils.MyConstant
import ir.speaking.feature.admin.payment.model.AdminPaymentItemDto
import ir.speaking.feature.admin.payment.model.AdminPaymentSummaryDto
import ir.speaking.feature.admin.payment.service.AdminPaymentService

@OptIn(ExperimentalKtorApi::class)
fun Route.adminPaymentRouting(
    adminPaymentService: AdminPaymentService
) {
    route("/api/admin/payments") {
        authenticate(MyConstant.ADMIN_JWT_NAME) {
            get {
                val page = (call.request.queryParameters["page"]?.toIntOrNull() ?: 1).coerceAtLeast(1)
                val limit = (call.request.queryParameters["limit"]?.toIntOrNull() ?: 20).coerceIn(1, 100)
                val market = call.request.queryParameters["market"]
                val status = call.request.queryParameters["status"]
                val search = call.request.queryParameters["search"]
                val fromDate = call.request.queryParameters["from"]
                val toDate = call.request.queryParameters["to"]

                val (total, items) = adminPaymentService.getPayments(
                    page = page,
                    limit = limit,
                    market = market,
                    status = status,
                    search = search,
                    fromDate = fromDate,
                    toDate = toDate
                )
                val totalPages = if (total == 0L) 1 else ((total + limit - 1) / limit).toInt()

                call.successRespond(
                    data = items,
                    pagingMeta = PagingMeta(
                        totalPages = totalPages,
                        totalItems = total,
                        page = page
                    ),
                    message = "لیست تراکنش‌های پرداخت با موفقیت دریافت شد"
                )
            }.describe {
                tag("Admin Payments")
                summary = "List and Filter Payment Transactions"
                description = "Paginated payment transactions across Web (ZarinPal), Cafe Bazaar, and Myket"
                parameters {
                    query("page") { description = "Page number (1-indexed)"; required = false }
                    query("limit") { description = "Page size (1-100)"; required = false }
                    query("market") { description = "Filter by market: ALL, ZARINPAL, CAFE_BAZAAR, MYKET"; required = false }
                    query("status") { description = "Filter by status: ALL, VERIFIED, PENDING, FAILED, CANCELLED"; required = false }
                    query("search") { description = "Search by user mobile, name, orderId, purchaseToken, or promoCode"; required = false }
                    query("from") { description = "Start date inclusive (YYYY-MM-DD, Asia/Tehran)"; required = false }
                    query("to") { description = "End date inclusive (YYYY-MM-DD, Asia/Tehran)"; required = false }
                }
                responses {
                    HttpStatusCode.OK {
                        description = "Paginated payment transaction list"
                        schema = jsonSchema<SuccessResponse<List<AdminPaymentItemDto>>>()
                    }
                }
            }

            get("/summary") {
                val summary = adminPaymentService.getSummary()
                call.successRespond(
                    data = summary,
                    message = "آمار و خلاصه پرداخت‌ها با موفقیت دریافت شد"
                )
            }.describe {
                tag("Admin Payments")
                summary = "Get Payment Revenue Summary"
                description = "Returns today, last 30 days, and total verified revenue, market breakdown, and 14-day daily sales trend"
                responses {
                    HttpStatusCode.OK {
                        description = "Payment summary statistics"
                        schema = jsonSchema<SuccessResponse<AdminPaymentSummaryDto>>()
                    }
                }
            }
        }
    }
}
