import React, { useEffect, useState } from 'react';
import { Check, ShieldCheck, CalendarCheck, Zap, Play } from 'lucide-react';
import { DEFAULT_PLANS, SubscriptionPlan } from './landingData';
import { Reveal } from './Reveal';
import { SparkleShimmerButton } from './SparkleShimmerButton';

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
      className="scroll-mt-24 py-20 sm:py-28 lg:py-32 max-w-7xl mx-auto px-5 sm:px-8"
    >
      {/* Header */}
      <Reveal className="max-w-2xl mb-12 sm:mb-14">
        <p className="text-[13px] font-bold text-[#38CBE8] mb-3">تعرفه‌های اشتراک</p>
        <h2 className="text-[clamp(1.65rem,3.6vw,2.5rem)] font-extrabold text-[#F8FAFC] mb-4 leading-[1.42]">
          تعرفه اشتراک، ساده و شفاف
        </h2>
        <p className="text-[#A7B4C9] text-[14px] sm:text-[15px] leading-[1.95]">
          دو مرحله اول داستان را رایگان امتحان کنید. هر زمان خواستید بقیه مراحل را باز کنید، یکی از دوره‌های مدت‌دار زیر را انتخاب کنید.
        </p>
      </Reveal>

      {/* Main Split: Free starter + Shared inclusions on Start | Plan rows on End */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        {/* Free Trial & Shared Feature List */}
        <Reveal className="lg:col-span-5 surface-panel rounded-3xl p-7 sm:p-9 space-y-7">
          <div className="pb-6 border-b border-white/[0.09]">
            <span className="inline-block text-[11px] font-bold px-3 py-1 rounded-full bg-[#0F2922] text-[#6EE7B7] border border-[#34D399]/30 mb-4">
              شروع رایگان
            </span>
            <h3 className="text-xl sm:text-[22px] font-extrabold text-[#F8FAFC] mb-3 leading-snug">
              مرحله ۱ و ۲ بدون پرداخت
            </h3>
            <p className="text-[13.5px] sm:text-[14.5px] text-[#A7B4C9] leading-[1.9] mb-6">
              کیفیت مکالمه صوتی، اصلاح گرامر و دیکشنری داخل مکالمه را پیش از خرید بسنجید.
            </p>
            <SparkleShimmerButton onClick={onLaunchApp} variant="primary" fullWidth>
              <Play className="w-4 h-4 fill-current text-[#38CBE8]" aria-hidden="true" />
              <span>شروع ۲ مرحله رایگان</span>
            </SparkleShimmerButton>
          </div>

          <div>
            <h4 className="text-[13.5px] font-bold text-[#F8FAFC] mb-4">
              همه اشتراک‌ها شامل این امکانات هستند:
            </h4>
            <ul className="space-y-3 text-[13.5px] text-[#D4DCE8]">
              {INCLUDED_FEATURES.map((feat) => (
                <li key={feat} className="flex items-start gap-3">
                  <Check className="w-4 h-4 text-[#38CBE8] shrink-0 mt-1" aria-hidden="true" />
                  <span className="leading-[1.8]">{feat}</span>
                </li>
              ))}
            </ul>
          </div>
        </Reveal>

        {/* Paid Plan Rows */}
        <Reveal delayMs={80} className="lg:col-span-7 space-y-4 sm:space-y-5">
          {plans.length === 0 ? (
            <div className="surface-panel rounded-2xl p-6 text-sm text-[#A7B4C9] leading-[1.9]">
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

              const rowClasses = isHighlighted
                ? 'relative overflow-hidden rounded-3xl p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-6 border border-[#38CBE8]/45 bg-gradient-to-l from-[#122038] via-[#101A2F] to-[#171A34] shadow-[0_18px_40px_-24px_rgba(56,203,232,0.45)]'
                : 'card-hover-glow overflow-hidden rounded-3xl p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-6 surface-panel';

              return (
                <div key={plan.id} className={rowClasses}>
                  {isHighlighted ? (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-l from-transparent via-[#38CBE8]/80 to-transparent"
                    />
                  ) : null}

                  <div className="space-y-2 relative z-10">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h3 className="text-[18px] sm:text-[19px] font-extrabold text-[#F8FAFC]">
                        {plan.titleFa}
                      </h3>
                      {plan.badge ? (
                        <span
                          className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                            isHighlighted
                              ? 'bg-[#22B8D8]/20 text-[#38CBE8] border border-[#22B8D8]/45'
                              : 'bg-white/[0.06] text-[#D4DCE8] border border-white/10'
                          }`}
                        >
                          {plan.badge}
                        </span>
                      ) : null}
                    </div>
                    <p className="text-[13px] text-[#9AA7BD] leading-[1.8]">
                      دسترسی کامل به مدت {toPersianDigits(plan.durationDays)} روز
                      {monthlyPrice ? ` • معادل ماهی ${formatPrice(monthlyPrice)} تومان` : ''}
                    </p>
                  </div>

                  <div className="relative z-10 flex sm:flex-col md:flex-row items-center sm:items-end md:items-center justify-between sm:justify-end gap-4 sm:gap-5 shrink-0">
                    <div className="text-right sm:text-left">
                      {originalPrice ? (
                        <div className="flex items-center sm:justify-end gap-2 text-xs mb-1">
                          <span className="text-[#9AA7BD] line-through">
                            {formatPrice(originalPrice)}
                          </span>
                          {plan.discountPercent && plan.discountPercent > 0 ? (
                            <span className="text-[#6EE7B7] font-semibold">
                              {toPersianDigits(plan.discountPercent)}٪ تخفیف
                            </span>
                          ) : null}
                        </div>
                      ) : null}
                      <div className="flex items-baseline gap-1.5">
                        <span className="text-2xl font-extrabold text-[#F8FAFC] tabular-nums">
                          {formatPrice(plan.priceTomans)}
                        </span>
                        <span className="text-xs text-[#A7B4C9]">تومان</span>
                      </div>
                    </div>

                    {isHighlighted ? (
                      <SparkleShimmerButton onClick={onLaunchApp} variant="compact">
                        انتخاب اشتراک
                      </SparkleShimmerButton>
                    ) : (
                      <button
                        type="button"
                        onClick={onLaunchApp}
                        className="min-h-[44px] px-5 rounded-full text-[13px] font-bold shrink-0 btn-outline-landing"
                      >
                        انتخاب اشتراک
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}

          {/* Honest pricing sync status note */}
          <p className="text-[12.5px] text-[#9AA7BD] pt-2 leading-[1.8]" aria-live="polite">
            {fetchStatus === 'loading'
              ? 'در حال بررسی آخرین تعرفه‌ها از سرور...'
              : fetchStatus === 'fallback'
                ? 'تعرفه‌های پایه نمایش داده شده است؛ مبلغ نهایی پیش از پرداخت داخل برنامه نمایش داده می‌شود.'
                : 'قیمت‌ها به تومان است و پیش از ورود به درگاه بانکی بدون هزینه پنهان نمایش داده می‌شود.'}
          </p>

          {/* Compact Trust Facts */}
          <div className="pt-6 mt-2 border-t border-white/[0.08] flex flex-wrap items-center gap-x-7 gap-y-3.5 text-[13px] text-[#B4C0D4]">
            <span className="inline-flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#38CBE8] shrink-0" aria-hidden="true" />
              پرداخت آنلاین با کارت‌های عضو شتاب
            </span>
            <span className="inline-flex items-center gap-2">
              <Zap className="w-4 h-4 text-[#818CF8] shrink-0" aria-hidden="true" />
              فعال‌سازی بلافاصله پس از پرداخت
            </span>
            <span className="inline-flex items-center gap-2">
              <CalendarCheck className="w-4 h-4 text-[#34D399] shrink-0" aria-hidden="true" />
              بدون تمدید یا کسر خودکار
            </span>
          </div>
        </Reveal>
      </div>
    </section>
  );
};
