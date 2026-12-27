import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { api } from '../api/client';
import { useToast } from '../context/ToastContext';
import { AdminPaymentItem, AdminPaymentSummary } from '../types';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { UserDetailModal } from '../components/users/UserDetailModal';
import { formatPersianDateParts } from '../utils/date';
import {
  CreditCard,
  Search,
  RefreshCw,
  Copy,
  Check,
  TrendingUp,
  Calendar,
  Wallet,
  Globe,
  Smartphone,
  ChevronLeft,
  ChevronRight,
  Clock,
  TicketPercent,
  BarChart3,
} from 'lucide-react';

const normalizeDigits = (str: string): string =>
  str
    .replace(/[۰-۹]/g, (d) => String.fromCharCode(d.charCodeAt(0) - 1728))
    .replace(/[٠-٩]/g, (d) => String.fromCharCode(d.charCodeAt(0) - 1584));

const formatTomans = (amount: number): string => `${amount.toLocaleString('fa-IR')} تومان`;

const MARKET_META: Record<
  string,
  { label: string; badgeVariant: 'purple' | 'info' | 'warning' | 'neutral'; barClass: string }
> = {
  ZARINPAL: {
    label: 'وب (زرین‌پال)',
    badgeVariant: 'purple',
    barClass: 'bg-indigo-500',
  },
  CAFE_BAZAAR: {
    label: 'کافه‌بازار',
    badgeVariant: 'info',
    barClass: 'bg-emerald-500',
  },
  MYKET: {
    label: 'مایکت',
    badgeVariant: 'warning',
    barClass: 'bg-amber-500',
  },
};

const STATUS_META: Record<
  string,
  { label: string; badgeVariant: 'success' | 'warning' | 'danger' | 'neutral' }
> = {
  VERIFIED: { label: 'موفق', badgeVariant: 'success' },
  PENDING: { label: 'در انتظار پرداخت', badgeVariant: 'warning' },
  FAILED: { label: 'ناموفق', badgeVariant: 'danger' },
  CANCELLED: { label: 'لغو شده', badgeVariant: 'neutral' },
};

const getShortPersianDate = (isoDate: string): string => {
  const parsed = new Date(`${isoDate}T12:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString('fa-IR', { month: 'numeric', day: 'numeric' });
};

export const PaymentsPage: React.FC = () => {
  const { error, success } = useToast();

  const [summary, setSummary] = useState<AdminPaymentSummary | null>(null);
  const [payments, setPayments] = useState<AdminPaymentItem[]>([]);
  const [isLoadingList, setIsLoadingList] = useState<boolean>(true);
  const [isLoadingSummary, setIsLoadingSummary] = useState<boolean>(true);

  const [marketFilter, setMarketFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [fromDate, setFromDate] = useState<string>('');
  const [toDate, setToDate] = useState<string>('');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [totalItems, setTotalItems] = useState<number>(0);
  const pageSize = 20;

  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);

  const fetchSummary = useCallback(async () => {
    setIsLoadingSummary(true);
    try {
      const data = await api.getPaymentsSummary();
      setSummary(data);
    } catch (err: any) {
      error(err.message || 'خطا در دریافت آمار فروش');
    } finally {
      setIsLoadingSummary(false);
    }
  }, [error]);

  const fetchPayments = useCallback(async () => {
    setIsLoadingList(true);
    try {
      const res = await api.getPayments({
        page: currentPage,
        limit: pageSize,
        market: marketFilter,
        status: statusFilter,
        search: normalizeDigits(searchQuery.trim()),
        from: fromDate || undefined,
        to: toDate || undefined,
      });
      setPayments(res.items);
      setTotalPages(res.totalPages);
      setTotalItems(res.totalItems);
    } catch (err: any) {
      error(err.message || 'خطا در دریافت لیست تراکنش‌ها');
    } finally {
      setIsLoadingList(false);
    }
  }, [currentPage, pageSize, marketFilter, statusFilter, searchQuery, fromDate, toDate, error]);

  useEffect(() => {
    fetchSummary();
  }, [fetchSummary]);

  useEffect(() => {
    fetchPayments();
  }, [fetchPayments]);

  const handleRefreshAll = () => {
    fetchSummary();
    fetchPayments();
  };

  const handleClearFilters = () => {
    setMarketFilter('ALL');
    setStatusFilter('ALL');
    setSearchQuery('');
    setFromDate('');
    setToDate('');
    setCurrentPage(1);
  };

  const handleCopy = (id: string, value: string) => {
    navigator.clipboard
      .writeText(value)
      .then(() => {
        setCopiedId(id);
        success('کد رهگیری کپی شد');
        setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
      })
      .catch(() => error('امکان کپی در حافظه وجود ندارد'));
  };

  const maxDailyRevenue = useMemo(() => {
    if (!summary?.dailyTrend.length) return 1;
    return Math.max(1, ...summary.dailyTrend.map((d) => d.verifiedRevenueTomans));
  }, [summary]);

  const marketBreakdownMap = useMemo(() => {
    const map: Record<string, { count: number; revenue: number }> = {
      ZARINPAL: { count: 0, revenue: 0 },
      CAFE_BAZAAR: { count: 0, revenue: 0 },
      MYKET: { count: 0, revenue: 0 },
    };
    summary?.byMarket.forEach((m) => {
      map[m.market] = { count: m.verifiedCount, revenue: m.verifiedRevenueTomans };
    });
    return map;
  }, [summary]);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-[#f1f3f5] tracking-tight">
            پرداختی‌ها و تراکنش‌ها
          </h1>
          <Badge variant="purple" size="md">
            {totalItems.toLocaleString('fa-IR')} تراکنش
          </Badge>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={handleRefreshAll}
          disabled={isLoadingList || isLoadingSummary}
          icon={<RefreshCw className={`w-4 h-4 ${isLoadingList || isLoadingSummary ? 'animate-spin' : ''}`} />}
        >
          بروزرسانی
        </Button>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-[#202125] border border-slate-200 dark:border-[#2d3037] rounded-2xl p-4 shadow-2xs">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-[#9ca3af] mb-2">
            <span>فروش امروز</span>
            <span className="p-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              <TrendingUp className="w-4 h-4" />
            </span>
          </div>
          <div className="text-lg font-bold text-slate-900 dark:text-[#f1f3f5] tabular-nums">
            {isLoadingSummary ? '...' : formatTomans(summary?.todayRevenueTomans ?? 0)}
          </div>
          <div className="text-xs text-slate-500 dark:text-[#858a94] mt-1 tabular-nums">
            {(summary?.todayCount ?? 0).toLocaleString('fa-IR')} تراکنش موفق
          </div>
        </div>

        <div className="bg-white dark:bg-[#202125] border border-slate-200 dark:border-[#2d3037] rounded-2xl p-4 shadow-2xs">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-[#9ca3af] mb-2">
            <span>فروش ۳۰ روز اخیر</span>
            <span className="p-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
              <Calendar className="w-4 h-4" />
            </span>
          </div>
          <div className="text-lg font-bold text-slate-900 dark:text-[#f1f3f5] tabular-nums">
            {isLoadingSummary ? '...' : formatTomans(summary?.last30DaysRevenueTomans ?? 0)}
          </div>
          <div className="text-xs text-slate-500 dark:text-[#858a94] mt-1 tabular-nums">
            {(summary?.last30DaysCount ?? 0).toLocaleString('fa-IR')} تراکنش موفق
          </div>
        </div>

        <div className="bg-white dark:bg-[#202125] border border-slate-200 dark:border-[#2d3037] rounded-2xl p-4 shadow-2xs">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-[#9ca3af] mb-2">
            <span>کل درآمد تاییدشده</span>
            <span className="p-1.5 rounded-lg bg-amber-50 dark:bg-amber-500/10 text-amber-600 dark:text-amber-400">
              <Wallet className="w-4 h-4" />
            </span>
          </div>
          <div className="text-lg font-bold text-slate-900 dark:text-[#f1f3f5] tabular-nums">
            {isLoadingSummary ? '...' : formatTomans(summary?.totalVerifiedRevenueTomans ?? 0)}
          </div>
          <div className="text-xs text-slate-500 dark:text-[#858a94] mt-1 tabular-nums flex items-center gap-2">
            <span>{(summary?.totalVerifiedCount ?? 0).toLocaleString('fa-IR')} موفق</span>
            <span>•</span>
            <span>{(summary?.totalPendingCount ?? 0).toLocaleString('fa-IR')} در انتظار</span>
            <span>•</span>
            <span>{(summary?.totalFailedCount ?? 0).toLocaleString('fa-IR')} ناموفق</span>
          </div>
        </div>

        <div className="bg-white dark:bg-[#202125] border border-slate-200 dark:border-[#2d3037] rounded-2xl p-4 shadow-2xs">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-[#9ca3af] mb-2">
            <span>تفکیک درگاه‌ها (موفق)</span>
            <span className="p-1.5 rounded-lg bg-slate-100 dark:bg-[#282a30] text-slate-600 dark:text-slate-300">
              <CreditCard className="w-4 h-4" />
            </span>
          </div>
          <div className="space-y-1.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                <Globe className="w-3.5 h-3.5 text-indigo-500" /> زرین‌پال
              </span>
              <span className="font-semibold tabular-nums text-slate-800 dark:text-slate-100">
                {marketBreakdownMap.ZARINPAL.count.toLocaleString('fa-IR')} /{' '}
                {marketBreakdownMap.ZARINPAL.revenue.toLocaleString('fa-IR')} ت
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                <Smartphone className="w-3.5 h-3.5 text-emerald-500" /> کافه‌بازار
              </span>
              <span className="font-semibold tabular-nums text-slate-800 dark:text-slate-100">
                {marketBreakdownMap.CAFE_BAZAAR.count.toLocaleString('fa-IR')} /{' '}
                {marketBreakdownMap.CAFE_BAZAAR.revenue.toLocaleString('fa-IR')} ت
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                <Smartphone className="w-3.5 h-3.5 text-amber-500" /> مایکت
              </span>
              <span className="font-semibold tabular-nums text-slate-800 dark:text-slate-100">
                {marketBreakdownMap.MYKET.count.toLocaleString('fa-IR')} /{' '}
                {marketBreakdownMap.MYKET.revenue.toLocaleString('fa-IR')} ت
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 14-day Sales Trend Chart */}
      <div className="bg-white dark:bg-[#202125] border border-slate-200 dark:border-[#2d3037] rounded-2xl p-4 sm:p-5 shadow-2xs">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-800 dark:text-[#f1f3f5]">
            <BarChart3 className="w-4 h-4 text-indigo-500" />
            روند فروش ۱۴ روز اخیر (تراکنش‌های موفق)
          </div>
          <span className="text-xs text-slate-400 dark:text-[#858a94]">به وقت تهران</span>
        </div>

        <div className="flex items-end gap-1.5 sm:gap-2.5 h-32 pt-4">
          {(summary?.dailyTrend ?? []).map((day) => {
            const heightPct = day.verifiedRevenueTomans > 0
              ? Math.max(8, Math.round((day.verifiedRevenueTomans / maxDailyRevenue) * 100))
              : 4;
            return (
              <div
                key={day.date}
                className="flex-1 flex flex-col items-center justify-end h-full gap-1.5 group min-w-0"
                title={`${getShortPersianDate(day.date)}: ${formatTomans(day.verifiedRevenueTomans)} (${day.verifiedCount.toLocaleString('fa-IR')} خرید)`}
              >
                <div className="w-full flex-1 flex items-end justify-center">
                  <div
                    className={`w-full max-w-[28px] rounded-t-md transition-all duration-200 ${
                      day.verifiedRevenueTomans > 0
                        ? 'bg-indigo-500 dark:bg-indigo-400 group-hover:bg-indigo-600 dark:group-hover:bg-indigo-300'
                        : 'bg-slate-200 dark:bg-[#2d3037]'
                    }`}
                    style={{ height: `${heightPct}%` }}
                  />
                </div>
                <span className="text-[10px] text-slate-400 dark:text-[#858a94] tabular-nums truncate w-full text-center">
                  {getShortPersianDate(day.date)}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="bg-white dark:bg-[#202125] border border-slate-200 dark:border-[#2d3037] rounded-2xl p-3 sm:p-4 shadow-2xs space-y-3">
        <div className="flex flex-col xl:flex-row items-stretch xl:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Market Filters */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
              <span className="text-xs font-semibold text-slate-400 dark:text-[#858a94] ml-1 hidden sm:inline">درگاه:</span>
              {[
                { id: 'ALL', label: 'همه' },
                { id: 'ZARINPAL', label: 'وب (زرین‌پال)' },
                { id: 'CAFE_BAZAAR', label: 'کافه‌بازار' },
                { id: 'MYKET', label: 'مایکت' },
              ].map((item) => (
                <button
                  key={item.id}
                  onClick={() => {
                    setMarketFilter(item.id);
                    setCurrentPage(1);
                  }}
                  className={`text-xs px-3 py-1.5 rounded-xl font-medium transition-all ${
                    marketFilter === item.id
                      ? 'bg-indigo-50 text-indigo-700 border border-indigo-200 dark:bg-[#282a30] dark:text-[#f1f3f5] dark:border-[#383b44] font-bold'
                      : 'bg-slate-100 dark:bg-[#24262b] text-slate-600 dark:text-[#9ca3af] hover:bg-slate-200/70 dark:hover:bg-[#282a30] border border-transparent'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div className="h-5 w-px bg-slate-200 dark:bg-[#383b44] hidden sm:block" />

            {/* Status Filters */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
              <span className="text-xs font-semibold text-slate-400 dark:text-[#858a94] ml-1 hidden sm:inline">وضعیت:</span>
              {[
                { id: 'ALL', label: 'همه' },
                { id: 'VERIFIED', label: 'موفق' },
                { id: 'PENDING', label: 'در انتظار' },
                { id: 'FAILED', label: 'ناموفق' },
                { id: 'CANCELLED', label: 'لغو شده' },
              ].map((item) => (
                <button
                  key={item.id}
                  onClick={() => {
                    setStatusFilter(item.id);
                    setCurrentPage(1);
                  }}
                  className={`text-xs px-3 py-1.5 rounded-xl font-medium transition-all ${
                    statusFilter === item.id
                      ? 'bg-indigo-50 text-indigo-700 border border-indigo-200 dark:bg-[#282a30] dark:text-[#f1f3f5] dark:border-[#383b44] font-bold'
                      : 'bg-slate-100 dark:bg-[#24262b] text-slate-600 dark:text-[#9ca3af] hover:bg-slate-200/70 dark:hover:bg-[#282a30] border border-transparent'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {/* Search Input */}
          <div className="relative w-full xl:w-80 shrink-0">
            <input
              type="text"
              placeholder="موبایل، نام، کد رهگیری یا کد تخفیف..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full text-sm rounded-xl bg-slate-50 dark:bg-[#24262b] border border-slate-300 dark:border-[#363842] pl-9 pr-4 py-2 text-slate-900 dark:text-[#f1f3f5] placeholder-slate-400 dark:placeholder-[#858a94] focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
            />
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3 pointer-events-none" />
          </div>
        </div>

        {/* Date range filter */}
        <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-slate-100 dark:border-[#2d3037]">
          <span className="text-xs text-slate-500 dark:text-[#9ca3af]">بازه تاریخ (میلادی):</span>
          <input
            type="date"
            value={fromDate}
            onChange={(e) => {
              setFromDate(e.target.value);
              setCurrentPage(1);
            }}
            className="text-xs rounded-lg bg-slate-50 dark:bg-[#24262b] border border-slate-300 dark:border-[#363842] px-2.5 py-1.5 text-slate-800 dark:text-[#f1f3f5]"
          />
          <span className="text-xs text-slate-400">تا</span>
          <input
            type="date"
            value={toDate}
            onChange={(e) => {
              setToDate(e.target.value);
              setCurrentPage(1);
            }}
            className="text-xs rounded-lg bg-slate-50 dark:bg-[#24262b] border border-slate-300 dark:border-[#363842] px-2.5 py-1.5 text-slate-800 dark:text-[#f1f3f5]"
          />
          {(marketFilter !== 'ALL' || statusFilter !== 'ALL' || searchQuery || fromDate || toDate) && (
            <Button variant="ghost" size="sm" onClick={handleClearFilters} className="text-xs mr-auto">
              پاک کردن فیلترها
            </Button>
          )}
        </div>
      </div>

      {/* Transactions Table */}
      <div className="bg-white dark:bg-[#202125] border border-slate-200 dark:border-[#2d3037] rounded-2xl shadow-2xs overflow-hidden">
        {isLoadingList ? (
          <div className="flex flex-col items-center justify-center py-24 gap-3">
            <div className="w-8 h-8 border-3 border-indigo-500/20 border-t-indigo-600 dark:border-t-indigo-400 rounded-full animate-spin" />
            <p className="text-sm font-medium text-slate-500 dark:text-slate-400">در حال بارگذاری تراکنش‌ها...</p>
          </div>
        ) : payments.length === 0 ? (
          <div className="text-center py-20 px-4">
            <div className="w-14 h-14 rounded-2xl bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-200 dark:border-indigo-500/20 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mx-auto mb-4">
              <CreditCard className="w-7 h-7" />
            </div>
            <h3 className="text-base font-bold text-slate-800 dark:text-slate-200">تراکنشی یافت نشد</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              تراکنشی متناسب با فیلترهای انتخابی شما در پایگاه‌داده ثبت نشده است.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-[#2d3037] bg-slate-50/70 dark:bg-[#1b1c1f] text-xs font-semibold text-slate-500 dark:text-[#9ca3af] uppercase tracking-wider">
                  <th className="py-3.5 px-4">کاربر</th>
                  <th className="py-3.5 px-4 text-center">درگاه</th>
                  <th className="py-3.5 px-4">پلن / تخفیف</th>
                  <th className="py-3.5 px-4 text-center">مبلغ</th>
                  <th className="py-3.5 px-4 text-center">وضعیت</th>
                  <th className="py-3.5 px-4">کد رهگیری / توکن</th>
                  <th className="py-3.5 px-4">تاریخ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#2d3037] text-sm">
                {payments.map((tx) => {
                  const marketInfo = MARKET_META[tx.market] ?? {
                    label: tx.market,
                    badgeVariant: 'neutral' as const,
                    barClass: 'bg-slate-400',
                  };
                  const statusInfo = STATUS_META[tx.status] ?? {
                    label: tx.status,
                    badgeVariant: 'neutral' as const,
                  };
                  const trackingCode = tx.orderId || tx.purchaseToken;

                  return (
                    <tr
                      key={tx.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-[#282a30] transition-colors"
                    >
                      <td className="py-3.5 px-4">
                        <button
                          onClick={() => setSelectedUserId(tx.userId)}
                          className="text-right group"
                        >
                          <div className="font-bold text-slate-900 dark:text-[#f1f3f5] group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors text-sm">
                            {tx.userNickName || 'کاربر بدون نام'}
                          </div>
                          <div className="text-xs text-slate-500 dark:text-[#9ca3af] tabular-nums" dir="ltr">
                            {tx.userMobile}
                          </div>
                        </button>
                      </td>

                      <td className="py-3.5 px-4 text-center">
                        <Badge variant={marketInfo.badgeVariant} size="sm">
                          {marketInfo.label}
                        </Badge>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="font-medium text-slate-800 dark:text-[#f1f3f5] text-xs sm:text-sm">
                          {tx.planTitleFa}
                        </div>
                        <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                          <span className="text-[11px] font-mono text-slate-400" dir="ltr">{tx.sku}</span>
                          {tx.promoCode && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-mono px-1.5 py-0.5 rounded bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-200/70 dark:border-amber-500/20">
                              <TicketPercent className="w-3 h-3" />
                              {tx.promoCode}
                            </span>
                          )}
                          {tx.bonusDays > 0 && (
                            <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
                              +{tx.bonusDays.toLocaleString('fa-IR')} روز هدیه
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-center font-semibold text-slate-900 dark:text-[#f1f3f5] tabular-nums text-xs sm:text-sm">
                        {formatTomans(tx.amountPaidTomans)}
                      </td>

                      <td className="py-3.5 px-4 text-center">
                        <Badge variant={statusInfo.badgeVariant} size="sm">
                          {statusInfo.label}
                        </Badge>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-1.5" dir="ltr">
                          <span
                            className="font-mono text-xs text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-[#24262b] px-2 py-0.5 rounded border border-slate-200 dark:border-[#343741] max-w-[160px] truncate"
                            title={trackingCode}
                          >
                            {trackingCode}
                          </span>
                          <button
                            onClick={() => handleCopy(tx.id, trackingCode)}
                            className="p-1 rounded text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-slate-100 dark:hover:bg-[#282a30]"
                            title="کپی کد رهگیری"
                          >
                            {copiedId === tx.id ? (
                              <Check className="w-3.5 h-3.5 text-emerald-500" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-xs text-slate-500 dark:text-[#9ca3af] tabular-nums whitespace-nowrap">
                        {(() => {
                          const dt = formatPersianDateParts(tx.createdAt);
                          if (!dt) return '—';
                          return (
                            <div className="flex items-center gap-1.5">
                              <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                              <span>{dt.date}</span>
                              <span className="text-slate-400 dark:text-[#858a94]" dir="ltr">{dt.time}</span>
                            </div>
                          );
                        })()}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {!isLoadingList && totalPages > 1 && (
          <div className="px-5 py-3 border-t border-slate-200 dark:border-[#2d3037] bg-slate-50/70 dark:bg-[#1b1c1f] flex items-center justify-between text-xs sm:text-sm text-slate-600 dark:text-[#9ca3af]">
            <div className="tabular-nums">
              صفحه <span className="font-semibold text-slate-900 dark:text-[#f1f3f5]">{currentPage}</span> از{' '}
              <span className="font-semibold text-slate-900 dark:text-[#f1f3f5]">{totalPages}</span> (مجموع{' '}
              {totalItems} تراکنش)
            </div>
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="outline"
                disabled={currentPage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
                icon={<ChevronRight className="w-4 h-4" />}
              >
                قبلی
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={currentPage >= totalPages}
                onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
                icon={<ChevronLeft className="w-4 h-4" />}
              >
                بعدی
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* User Detail Modal */}
      <UserDetailModal
        isOpen={Boolean(selectedUserId)}
        onClose={() => setSelectedUserId(null)}
        userId={selectedUserId}
        onUserUpdated={fetchPayments}
      />
    </div>
  );
};
