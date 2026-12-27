import React, { useState, useEffect, useCallback } from 'react';
import { api } from '../api/client';
import { useToast } from '../context/ToastContext';
import { UserItem } from '../types';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { UserDetailModal } from '../components/users/UserDetailModal';
import { GrantSubscriptionModal } from '../components/users/GrantSubscriptionModal';
import { formatPersianDateParts } from '../utils/date';
import {
  Users,
  Search,
  Filter,
  Gift,
  Eye,
  ChevronLeft,
  ChevronRight,
  Crown,
  Clock,
  ArrowUpDown,
} from 'lucide-react';

// Normalize Persian and Arabic numerals to English digits
const normalizeDigits = (str: string): string => {
  return str
    .replace(/[۰-۹]/g, (d) => String.fromCharCode(d.charCodeAt(0) - 1728))
    .replace(/[٠-٩]/g, (d) => String.fromCharCode(d.charCodeAt(0) - 1584));
};

export const UsersPage: React.FC = () => {
  const { error } = useToast();

  const [users, setUsers] = useState<UserItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [subscriptionFilter, setSubscriptionFilter] = useState<string>('ALL');
  const [sortBy, setSortBy] = useState<'created_at' | 'last_active'>('created_at');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [totalItems, setTotalItems] = useState<number>(0);
  const pageSize = 20;

  // Selected user for details or grant
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [detailModalOpen, setDetailModalOpen] = useState<boolean>(false);
  const [grantModalUser, setGrantModalUser] = useState<UserItem | null>(null);

  const fetchUsers = useCallback(async () => {
    setIsLoading(true);
    try {
      const normalizedSearch = normalizeDigits(searchQuery.trim());
      const res = await api.getUsers(currentPage, pageSize, normalizedSearch, statusFilter, subscriptionFilter, sortBy);
      setUsers(res.users);
      setTotalPages(res.totalPages);
      setTotalItems(res.totalItems);
    } catch (err: any) {
      error(err.message || 'خطا در بارگذاری لیست کاربران');
    } finally {
      setIsLoading(false);
    }
  }, [currentPage, pageSize, searchQuery, statusFilter, subscriptionFilter, sortBy, error]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  // Handle Search Input with digit normalization
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
    setCurrentPage(1);
  };

  const handleStatusFilterChange = (st: string) => {
    setStatusFilter(st);
    setCurrentPage(1);
  };

  const handleSubscriptionFilterChange = (sub: string) => {
    setSubscriptionFilter(sub);
    setCurrentPage(1);
  };

  const handleClearFilters = () => {
    setSearchQuery('');
    setStatusFilter('ALL');
    setSubscriptionFilter('ALL');
    setSortBy('created_at');
    setCurrentPage(1);
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-[#f1f3f5] tracking-tight">
            مدیریت کاربران
          </h1>
          <Badge variant="purple" size="md">
            {totalItems} کاربر
          </Badge>
          {subscriptionFilter === 'ACTIVE' && (
            <Badge variant="warning" size="md">
              <Crown className="w-3 h-3 ml-1" />
              فیلتر: اشتراک فعال
            </Badge>
          )}
        </div>
      </div>

      {/* Filter and Search Toolbar */}
      <div className="bg-white dark:bg-[#202125] border border-slate-200 dark:border-[#2d3037] rounded-2xl p-3 sm:p-4 shadow-2xs flex flex-col xl:flex-row items-stretch xl:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Status Filter Buttons */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
            <span className="text-xs font-semibold text-slate-400 dark:text-[#858a94] ml-1 hidden sm:inline-flex items-center gap-1.5 uppercase tracking-wider">
              <Filter className="w-3.5 h-3.5 text-indigo-500" /> حساب:
            </span>
            {[
              { id: 'ALL', label: 'همه' },
              { id: 'ACTIVE', label: 'فعال' },
              { id: 'SUSPENDED', label: 'تعلیق شده' },
            ].map((item) => (
              <button
                key={item.id}
                onClick={() => handleStatusFilterChange(item.id)}
                className={`text-xs px-3 py-1.5 rounded-xl font-medium transition-all ${
                  statusFilter === item.id
                    ? 'bg-indigo-50 text-indigo-700 border border-indigo-200 shadow-2xs dark:bg-[#282a30] dark:text-[#f1f3f5] dark:border-[#383b44] font-bold'
                    : 'bg-slate-100 dark:bg-[#24262b] text-slate-600 dark:text-[#9ca3af] hover:text-slate-900 dark:hover:text-[#f1f3f5] hover:bg-slate-200/70 dark:hover:bg-[#282a30] border border-transparent'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="h-5 w-px bg-slate-200 dark:bg-[#383b44] hidden sm:block" />

          {/* Subscription Filter Buttons */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
            <span className="text-xs font-semibold text-slate-400 dark:text-[#858a94] ml-1 hidden sm:inline-flex items-center gap-1.5 uppercase tracking-wider">
              <Crown className="w-3.5 h-3.5 text-amber-500" /> اشتراک:
            </span>
            {[
              { id: 'ALL', label: 'همه', icon: null },
              { id: 'ACTIVE', label: 'دارای اشتراک فعال', icon: Crown },
              { id: 'INACTIVE', label: 'بدون اشتراک', icon: null },
            ].map((item) => {
              const Icon = item.icon;
              const isSelected = subscriptionFilter === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleSubscriptionFilterChange(item.id)}
                  className={`text-xs px-3 py-1.5 rounded-xl font-medium transition-all inline-flex items-center gap-1.5 ${
                    isSelected
                      ? item.id === 'ACTIVE'
                        ? 'bg-amber-50 text-amber-800 border border-amber-300 shadow-2xs dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30 font-bold'
                        : 'bg-indigo-50 text-indigo-700 border border-indigo-200 shadow-2xs dark:bg-[#282a30] dark:text-[#f1f3f5] dark:border-[#383b44] font-bold'
                      : 'bg-slate-100 dark:bg-[#24262b] text-slate-600 dark:text-[#9ca3af] hover:text-slate-900 dark:hover:text-[#f1f3f5] hover:bg-slate-200/70 dark:hover:bg-[#282a30] border border-transparent'
                  }`}
                >
                  {Icon && <Icon className={`w-3.5 h-3.5 ${isSelected ? 'text-amber-600 dark:text-amber-400' : 'text-amber-500/70'}`} />}
                  {item.label}
                </button>
              );
            })}
          </div>

          <div className="h-5 w-px bg-slate-200 dark:bg-[#383b44] hidden sm:block" />

          {/* Sort Filter Buttons */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
            <span className="text-xs font-semibold text-slate-400 dark:text-[#858a94] ml-1 hidden sm:inline-flex items-center gap-1.5 uppercase tracking-wider">
              <ArrowUpDown className="w-3.5 h-3.5 text-emerald-500" /> مرتب‌سازی:
            </span>
            {[
              { id: 'created_at' as const, label: 'جدیدترین عضویت' },
              { id: 'last_active' as const, label: 'آخرین استفاده از اپ' },
            ].map((item) => {
              const isSelected = sortBy === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setSortBy(item.id);
                    setCurrentPage(1);
                  }}
                  className={`text-xs px-3 py-1.5 rounded-xl font-medium transition-all inline-flex items-center gap-1.5 ${
                    isSelected
                      ? item.id === 'last_active'
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-300 shadow-2xs dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30 font-bold'
                        : 'bg-indigo-50 text-indigo-700 border border-indigo-200 shadow-2xs dark:bg-[#282a30] dark:text-[#f1f3f5] dark:border-[#383b44] font-bold'
                      : 'bg-slate-100 dark:bg-[#24262b] text-slate-600 dark:text-[#9ca3af] hover:text-slate-900 dark:hover:text-[#f1f3f5] hover:bg-slate-200/70 dark:hover:bg-[#282a30] border border-transparent'
                  }`}
                >
                  {item.id === 'last_active' && (
                    <Clock className={`w-3.5 h-3.5 ${isSelected ? 'text-emerald-600 dark:text-emerald-400' : 'text-emerald-500/70'}`} />
                  )}
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Search Input Box */}
        <div className="relative w-full xl:w-80 shrink-0">
          <input
            type="text"
            placeholder="جستجوی شماره همراه یا نام..."
            value={searchQuery}
            onChange={handleSearchChange}
            className="w-full text-sm rounded-xl bg-slate-50 dark:bg-[#24262b] border border-slate-300 dark:border-[#363842] pl-9 pr-4 py-2 text-slate-900 dark:text-[#f1f3f5] placeholder-slate-400 dark:placeholder-[#858a94] focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
          />
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3 pointer-events-none" />
        </div>
      </div>

      {/* Users Table */}
      <div className="bg-white dark:bg-[#202125] border border-slate-200 dark:border-[#2d3037] rounded-2xl shadow-2xs overflow-hidden">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-24 gap-3">
            <div className="w-8 h-8 border-3 border-indigo-500/20 border-t-indigo-600 dark:border-t-indigo-400 rounded-full animate-spin" />
            <p className="text-sm font-medium text-slate-500 dark:text-slate-400">در حال بارگذاری لیست کاربران...</p>
          </div>
        ) : users.length === 0 ? (
          <div className="text-center py-20 px-4">
            <div className="w-14 h-14 rounded-2xl bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-200 dark:border-indigo-500/20 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mx-auto mb-4 shadow-xs">
              <Users className="w-7 h-7" />
            </div>
            <h3 className="text-base font-bold text-slate-800 dark:text-slate-200">کاربری یافت نشد</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">
              {searchQuery || statusFilter !== 'ALL' || subscriptionFilter !== 'ALL'
                ? 'کاربری متناسب با فیلترها و جستجوی شما یافت نشد.'
                : 'با این مشخصات یا شماره همراه هیچ کاربری در پایگاه‌داده وجود ندارد.'}
            </p>
            {(searchQuery || statusFilter !== 'ALL' || subscriptionFilter !== 'ALL') && (
              <Button
                variant="outline"
                size="sm"
                className="mt-4 text-xs"
                onClick={handleClearFilters}
              >
                پاک کردن تمام فیلترها
              </Button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-[#2d3037] bg-slate-50/70 dark:bg-[#1b1c1f] text-xs font-semibold text-slate-500 dark:text-[#9ca3af] uppercase tracking-wider">
                  <th className="py-3.5 px-4">کاربر</th>
                  <th className="py-3.5 px-3 whitespace-nowrap">شماره همراه</th>
                  <th className="py-3.5 px-3 hidden sm:table-cell whitespace-nowrap">تاریخ عضویت</th>
                  <th className="py-3.5 px-3 hidden lg:table-cell whitespace-nowrap">آخرین فعالیت</th>
                  <th className="py-3.5 px-3 text-center whitespace-nowrap">وضعیت اشتراک</th>
                  <th className="py-3.5 px-2.5 text-center whitespace-nowrap w-20">وضعیت</th>
                  <th className="py-3.5 px-4 text-left whitespace-nowrap">عملیات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#2d3037] text-sm">
                {users.map((user) => {
                  const joined = formatPersianDateParts(user.createdAt);
                  const lastActive = formatPersianDateParts(user.lastActiveAt);

                  return (
                    <tr
                      key={user.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-[#282a30] transition-colors group"
                    >
                      {/* User Identity */}
                      <td className="py-3.5 px-4 min-w-[150px] max-w-[230px]">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-[#282a30] border border-slate-200 dark:border-[#383b44] flex items-center justify-center text-slate-700 dark:text-[#f1f3f5] font-bold shrink-0 shadow-2xs">
                            {user.nickName ? user.nickName.charAt(0) : 'U'}
                          </div>
                          <div className="font-bold text-slate-900 dark:text-[#f1f3f5] text-sm leading-snug break-words">
                            {user.nickName || 'کاربر بدون نام'}
                          </div>
                        </div>
                      </td>

                      {/* Mobile Number */}
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <span
                          className="text-slate-800 dark:text-[#f1f3f5] bg-slate-100 dark:bg-[#24262b] px-2.5 py-0.5 rounded-lg border border-slate-200 dark:border-[#343741] tabular-nums text-xs sm:text-sm inline-block"
                          dir="ltr"
                        >
                          {user.mobile}
                        </span>
                      </td>

                      {/* Created Date & Time (3rd column) */}
                      <td className="py-3.5 px-3 hidden sm:table-cell whitespace-nowrap tabular-nums">
                        {joined ? (
                          <div className="flex flex-col leading-tight">
                            <span className="text-xs font-medium text-slate-700 dark:text-[#e5e7eb]">
                              {joined.date}
                            </span>
                            <span className="text-[11px] text-slate-400 dark:text-[#858a94] mt-0.5 text-right" dir="ltr">
                              {joined.time}
                            </span>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400 dark:text-[#6b7280]">—</span>
                        )}
                      </td>

                      {/* Last Active */}
                      <td className="py-3.5 px-3 hidden lg:table-cell text-xs tabular-nums whitespace-nowrap">
                        {lastActive ? (
                          <div className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200/70 dark:border-emerald-500/20 px-2.5 py-1 rounded-lg">
                            <Clock className="w-3.5 h-3.5 shrink-0" />
                            <div className="flex flex-col leading-tight">
                              <span className="text-xs font-medium">{lastActive.date}</span>
                              <span className="text-[11px] opacity-85 mt-0.5 text-right" dir="ltr">
                                {lastActive.time}
                              </span>
                            </div>
                          </div>
                        ) : (
                          <span className="text-slate-400 dark:text-[#6b7280]">ثبت نشده</span>
                        )}
                      </td>

                      {/* Subscription Status */}
                      <td className="py-3.5 px-3 text-center whitespace-nowrap">
                        {user.hasActiveSubscription ? (
                          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/25 px-2.5 py-1 rounded-lg whitespace-nowrap">
                            <Crown className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                            <span>اشتراک ویژه</span>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-500 dark:text-[#9ca3af] font-medium whitespace-nowrap">
                            پایه (رایگان)
                          </span>
                        )}
                      </td>

                      {/* Account Status (second to last, compact width) */}
                      <td className="py-3.5 px-2.5 text-center whitespace-nowrap w-20">
                        <Badge
                          size="sm"
                          variant={user.status === 'ACTIVE' ? 'success' : 'danger'}
                          pulse={user.status === 'ACTIVE'}
                          className="whitespace-nowrap px-2"
                        >
                          {user.status === 'ACTIVE' ? 'فعال' : 'تعلیق'}
                        </Badge>
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-4 text-left whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => {
                              setGrantModalUser(user);
                            }}
                            className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:text-amber-600 dark:hover:text-amber-300 hover:bg-amber-50 dark:hover:bg-[#282a30] transition-colors"
                            title="اعطای اشتراک دستی"
                          >
                            <Gift className="w-4 h-4" />
                          </button>

                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => {
                              setSelectedUserId(user.id);
                              setDetailModalOpen(true);
                            }}
                            icon={<Eye className="w-4 h-4" />}
                          >
                            پرونده
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Bar */}
        {!isLoading && totalPages > 1 && (
          <div className="px-5 py-3 border-t border-slate-200 dark:border-[#2d3037] bg-slate-50/70 dark:bg-[#1b1c1f] flex items-center justify-between text-xs sm:text-sm text-slate-600 dark:text-[#9ca3af]">
            <div className="tabular-nums">
              صفحه <span className="font-semibold text-slate-900 dark:text-[#f1f3f5]">{currentPage}</span> از{' '}
              <span className="font-semibold text-slate-900 dark:text-[#f1f3f5]">{totalPages}</span> (مجموع{' '}
              {totalItems} کاربر)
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
        isOpen={detailModalOpen}
        onClose={() => {
          setDetailModalOpen(false);
          setSelectedUserId(null);
        }}
        userId={selectedUserId}
        onUserUpdated={fetchUsers}
      />

      {/* Quick Grant Subscription Modal from Table Action */}
      <GrantSubscriptionModal
        isOpen={Boolean(grantModalUser)}
        onClose={() => setGrantModalUser(null)}
        user={grantModalUser}
        onSuccess={fetchUsers}
      />
    </div>
  );
};
