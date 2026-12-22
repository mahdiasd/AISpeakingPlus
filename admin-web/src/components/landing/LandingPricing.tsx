import React, { useEffect, useState } from 'react';
import { Check, ShieldCheck, CalendarCheck, Zap } from 'lucide-react';
import { DEFAULT_PLANS, SubscriptionPlan } from './landingData';
import { Reveal } from './Reveal';

interface LandingPricingProps {
  onLaunchApp: () => void;
}

const INCLUDED_FEATURES = [
  'دسترسی به همه مراحل داستانی لندن',
  'مکالمه صوتی و متنی با شخصیت‌های داستان',
  'اصلاح گرامر جملات همراه با توضیح فارسی',
  'دیکشنری داخل مکالمه و جعبه لایتنر ۵ خانه‌ای',
  'ترجمه فارسی پیام‌ها و راهنمای جمله',
  'آزمون تعیین سطح رایگان و ثبت امتیازها',
];

const PLANS_CACHE_KEY = 'aispeaking_plans_cache_v1';
const PLANS_CACHE_TTL_MS = 5 * 60 * 1000;

const FARSI_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];

const toPersianDigits = (value: number | string): string =>
  value.toString().replace(/[0-9]/g, (d) => FARSI_DIGITS[parseInt(d, 10)] ?? d);

const formatPrice = (tomans: number): string => {
  const parts = tomans.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '٬');
  return toPersianDigits(parts);
};

function readCachedPlans(): SubscriptionPlan[] | null {
  try {
    const raw = window.sessionStorage.getItem(PLANS_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { ts?: number; data?: SubscriptionPlan[] };
    if (!parsed.ts || !Array.isArray(parsed.data) || parsed.data.length === 0) return null;
    if (Date.now() - parsed.ts > PLANS_CACHE_TTL_MS) return null;
    return parsed.data;
  } catch {
    return null;
  }
}

function writeCachedPlans(data: SubscriptionPlan[]): void {
  try {
    window.sessionStorage.setItem(PLANS_CACHE_KEY, JSON.stringify({ ts: Date.now(), data }));
  } catch {
    // Ignore quota/privacy errors
  }
}

type FetchStatus = 'idle' | 'loading' | 'live' | 'fallback';

export const LandingPricing: React.FC<LandingPricingProps> = ({ onLaunchApp }) => {
  const [plans, setPlans] = useState<SubscriptionPlan[]>(DEFAULT_PLANS);
  const [fetchStatus, setFetchStatus] = useState<FetchStatus>('idle');

  useEffect(() => {
    const cached = readCachedPlans();
    if (cached) {
      setPlans(cached);
      setFetchStatus('live');
      return;
    }

    const controller = new AbortController();
    setFetchStatus('loading');
    const fetchPlans = async () => {
      try {
        const res = await fetch('/api/v2/subscriptions/plans', { signal: controller.signal });
        if (!res.ok) {
          setFetchStatus('fallback');
          return;
        }
        const json = await res.json();
        if (json?.data && Array.isArray(json.data) && json.data.length > 0) {
          setPlans(json.data);
          writeCachedPlans(json.data);
          setFetchStatus('live');
        } else {
          setFetchStatus('fallback');
        }
      } catch {
        if (!controller.signal.aborted) {
          setFetchStatus('fallback');
        }
      }
    };

    fetchPlans();
    return () => controller.abort();
  }, []);

  return (
    <section
      id="pricing"
      className="scroll-mt-24 py-16 sm:py-24 max-w-7xl mx-auto px-5 sm:px-8"
    >
      {/* Header */}
      <Reveal className="max-w-2xl mb-10 sm:mb-12">
        <h2 className="text-[clamp(1.6rem,3.6vw,2.5rem)] font-extrabold text-[#F3F5F8] mb-3 leading-tight">
          تعرفه اشتراک، ساده و شفاف
        </h2>
        <p className="text-[#A7B3C5] text-[14px] sm:text-[15px] leading-relaxed">
          دو مرحله اول داستان را رایگان امتحان کنید. هر زمان خواستید بقیه مراحل را باز کنید، یکی از دوره‌های مدت‌دار زیر را انتخاب کنید.
        </p>
      </Reveal>

      {/* Main Split: Free starter + Shared inclusions on Start | Plan rows on End */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
        {/* Free Trial & Shared Feature List (shown ONCE instead of repeating 3x) */}
        <Reveal className="lg:col-span-5 surface-panel rounded-2xl p-6 sm:p-7 space-y-6">
          <div className="pb-5 border-b border-white/[0.09]">
            <span className="inline-block text-[11px] font-bold px-2.5 py-1 rounded-md bg-[#0F2922] text-[#6EE7B7] border border-[#34D399]/30 mb-3">
              شروع رایگان
            </span>
            <h3 className="text-xl font-extrabold text-[#F3F5F8] mb-2">
              مرحله ۱ و ۲ بدون پرداخت
            </h3>
            <p className="text-[13px] sm:text-[14px] text-[#A7B3C5] leading-relaxed mb-5">
              کیفیت مکالمه صوتی، اصلاح گرامر و دیکشنری داخل مکالمه را پیش از خرید بسنجید.
            </p>
            <button
              type="button"
              onClick={onLaunchApp}
              className="w-full min-h-[48px] px-6 rounded-xl btn-primary-landing font-bold text-[14px]"
            >
              شروع ۲ مرحله رایگان
            </button>
          </div>

          <div>
            <h4 className="text-[13px] font-bold text-[#F3F5F8] mb-3.5">
              همه اشتراک‌ها شامل این امکانات هستند:
            </h4>
            <ul className="space-y-2.5 text-[13px] text-[#C7D0DC]">
              {INCLUDED_FEATURES.map((feat) => (
                <li key={feat} className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-[#38CBE8] shrink-0 mt-0.5" aria-hidden="true" />
                  <span className="leading-relaxed">{feat}</span>
                </li>
              ))}
            </ul>
          </div>
        </Reveal>

        {/* Paid Plan Rows (clean horizontal comparison instead of 3 identical floating columns) */}
        <Reveal delayMs={70} className="lg:col-span-7 space-y-3.5">
          {plans.length === 0 ? (
            <div className="surface-panel rounded-2xl p-6 text-sm text-[#A7B3C5]">
              در حال حاضر پلنی برای نمایش ثبت نشده است. برای بررسی جدیدترین تعرفه‌ها وارد نسخه وب شوید.
            </div>
          ) : (
            plans.map((plan) => {
              const isHighlighted = plan.durationDays === 90;
              const originalPrice =
                plan.originalPriceTomans ||
                (plan.discountPercent && plan.discountPercent > 0
                  ? Math.round(plan.priceTomans / (1 - plan.discountPercent / 100))
                  : null);
              const monthlyPrice =
                plan.durationDays >= 60
                  ? Math.round(plan.priceTomans / (plan.durationDays / 30))
                  : null;

              return (
                <div
                  key={plan.id}
                  className={`rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5 border transition-colors ${
                    isHighlighted
                      ? 'bg-[#121D28] border-[#22B8D8]/50'
                      : 'surface-panel hover:border-white/20'
                  }`}
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h3 className="text-[17px] sm:text-lg font-extrabold text-[#F3F5F8]">
                        {plan.titleFa}
                      </h3>
                      {plan.badge ? (
                        <span
                          className={`text-[11px] font-bold px-2 py-0.5 rounded-md ${
                            isHighlighted
                              ? 'bg-[#22B8D8]/20 text-[#38CBE8] border border-[#22B8D8]/40'
                              : 'bg-white/[0.06] text-[#C7D0DC] border border-white/10'
                          }`}
                        >
                          {plan.badge}
                        </span>
                      ) : null}
                    </div>
                    <p className="text-[13px] text-[#94A3B8]">
                      دسترسی کامل به مدت {toPersianDigits(plan.durationDays)} روز
                      {monthlyPrice ? ` • معادل ماهی ${formatPrice(monthlyPrice)} تومان` : ''}
                    </p>
                  </div>

                  <div className="flex sm:flex-col md:flex-row items-center sm:items-end md:items-center justify-between sm:justify-end gap-4 sm:gap-5 shrink-0">
                    <div className="text-right sm:text-left">
                      {originalPrice ? (
                        <div className="flex items-center sm:justify-end gap-2 text-xs mb-0.5">
                          <span className="text-[#94A3B8] line-through">
                            {formatPrice(originalPrice)}
                          </span>
                          {plan.discountPercent && plan.discountPercent > 0 ? (
                            <span className="text-[#6EE7B7] font-semibold">
                              {toPersianDigits(plan.discountPercent)}٪ تخفیف
                            </span>
                          ) : null}
                        </div>
                      ) : null}
                      <div className="flex items-baseline gap-1">
                        <span className="text-2xl font-extrabold text-[#F3F5F8] tabular-nums">
                          {formatPrice(plan.priceTomans)}
                        </span>
                        <span className="text-xs text-[#A7B3C5]">تومان</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={onLaunchApp}
                      className={`min-h-[44px] px-5 rounded-xl text-[13px] font-bold shrink-0 ${
                        isHighlighted ? 'btn-accent-landing' : 'btn-outline-landing'
                      }`}
                    >
                      انتخاب اشتراک
                    </button>
                  </div>
                </div>
              );
            })
          )}

          {/* Honest pricing sync status note (R-27) */}
          <p className="text-[12px] text-[#94A3B8] pt-1" aria-live="polite">
            {fetchStatus === 'loading'
              ? 'در حال بررسی آخرین تعرفه‌ها از سرور...'
              : fetchStatus === 'fallback'
                ? 'تعرفه‌های پایه نمایش داده شده است؛ مبلغ نهایی پیش از پرداخت داخل برنامه نمایش داده می‌شود.'
                : 'قیمت‌ها به تومان است و پیش از ورود به درگاه بانکی بدون هزینه پنهان نمایش داده می‌شود.'}
          </p>

          {/* Compact Trust Facts */}
          <div className="pt-5 mt-2 border-t border-white/[0.08] flex flex-wrap items-center gap-x-7 gap-y-3 text-[13px] text-[#A7B3C5]">
            <span className="inline-flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#38CBE8] shrink-0" aria-hidden="true" />
              پرداخت آنلاین با کارت‌های عضو شتاب
            </span>
            <span className="inline-flex items-center gap-2">
              <Zap className="w-4 h-4 text-[#38CBE8] shrink-0" aria-hidden="true" />
              فعال‌سازی بلافاصله پس از پرداخت
            </span>
            <span className="inline-flex items-center gap-2">
              <CalendarCheck className="w-4 h-4 text-[#38CBE8] shrink-0" aria-hidden="true" />
              بدون تمدید یا کسر خودکار
            </span>
          </div>
        </Reveal>
      </div>
    </section>
  );
};
