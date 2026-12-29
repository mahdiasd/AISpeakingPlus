import { useEffect, useRef, useState } from 'react';
import type { PaymentResultStatus } from '@aispeaking/domain';
import { resolveMarketLabel, resolvePaymentErrorMessage } from '@aispeaking/domain';
import {
  AlertCircleIcon,
  AppBackButton,
  CheckedIcon,
  CopyIcon,
  CrownIcon,
  DoneIcon,
  GameButton,
  GameText,
  GlassCard,
  NoiseBg,
  ProfileIcon,
  RefreshIcon,
  RoadmapIcon,
  SupportDialog,
  toFaDigits,
} from '@aispeaking/ui';
import './PaymentResultScreen.css';

export interface PaymentResultScreenProps {
  readonly status: PaymentResultStatus;
  readonly refId: string | null;
  readonly orderId: string | null;
  readonly planTitle: string | null;
  readonly plan: string | null;
  readonly error: string | null;
  readonly market: string | null;
  readonly isRecovering?: boolean;
  readonly recoveryFeedback?: string | null;
  readonly onCheckPaymentStatus?: () => void;
  readonly onNavigateHome: () => void;
  readonly onNavigateProfile: () => void;
  readonly onRetryPayment: () => void;
}

const SUCCESS_FEATURES = [
  'دسترسی به تمام مراحل داستانی',
  'تمرین مکالمه صوتی نامحدود با AI',
  'تصحیح در لحظه گرامر و ساختار جملات',
] as const;

function ReceiptRow({ label, value }: { readonly label: string; readonly value: string }) {
  return (
    <div className="payment-result-row">
      <GameText size={13} color="var(--game-text-secondary)">
        {label}
      </GameText>
      <GameText size={13} bold maxLines={1}>
        {value}
      </GameText>
    </div>
  );
}

/**
 * Payment result screen (`/payment-result`): frosted glassmorphic success and
 * failed/cancelled states over `NoiseBg` with a radial aura and copyable tracking code.
 */
export function PaymentResultScreen({
  status,
  refId,
  orderId,
  planTitle,
  error,
  market,
  isRecovering = false,
  recoveryFeedback = null,
  onCheckPaymentStatus,
  onNavigateHome,
  onNavigateProfile,
  onRetryPayment,
}: PaymentResultScreenProps) {
  const isSuccess = status === 'success';
  const [isCopied, setIsCopied] = useState(false);
  const [showSupport, setShowSupport] = useState(false);
  const copiedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (copiedTimerRef.current !== null) clearTimeout(copiedTimerRef.current);
    },
    [],
  );

  const trackingCode = (refId && refId.trim().length > 0 ? refId : orderId) ?? null;
  const marketLabel = resolveMarketLabel(market);
  const resolvedPlanTitle = planTitle ?? 'اشتراک ویژه';
  // Localize raw backend error codes; keep already-Persian text untouched.
  const resolvedErrorMessage = resolvePaymentErrorMessage(error, status);
  // Only convert to Persian digits for purely numeric codes; keep alphanumeric codes (AUTHFAIL99, FREE_PROMO_…) intact.
  const displayTrackingCode =
    trackingCode && /^\d+$/.test(trackingCode) ? toFaDigits(trackingCode) : trackingCode;

  const handleCopy = async () => {
    if (!trackingCode) return;
    try {
      await navigator.clipboard?.writeText(trackingCode);
    } catch {
      // Clipboard may be unavailable (insecure context / permissions) — still show feedback.
    }
    setIsCopied(true);
    if (copiedTimerRef.current !== null) clearTimeout(copiedTimerRef.current);
    copiedTimerRef.current = setTimeout(() => setIsCopied(false), 2500);
  };

  return (
    <main dir="rtl" className="payment-result-root" data-status={status}>
      <NoiseBg />
      <div
        className={`payment-result-aura payment-result-aura--${isSuccess ? 'success' : 'failure'}`}
        aria-hidden="true"
      />

      <header className="payment-result-topbar">
        <div className="payment-result-topbar-inner">
          <div className="payment-result-topbar-start">
            <AppBackButton onClick={onNavigateHome} />
          </div>
          <div className="payment-result-topbar-title">
            <div className="payment-result-title-pill ai-glass-surface">
              <GameText size={16} lineHeight={22} bold align="center">
                وضعیت پرداخت
              </GameText>
            </div>
          </div>
          <div className="payment-result-topbar-end">
            <div style={{ width: '44px', height: '44px' }} aria-hidden="true" />
          </div>
        </div>
      </header>

      <div className="payment-result-body">
        <div className={`payment-result-badge payment-result-badge--${isSuccess ? 'success' : 'failure'}`}>
          <span className="payment-result-badge-aura" aria-hidden="true" />
          <span className="payment-result-badge-core">
            {isSuccess ? (
              <CheckedIcon style={{ width: '38px', height: '38px' }} />
            ) : (
              <AlertCircleIcon style={{ width: '38px', height: '38px' }} />
            )}
          </span>
        </div>

        <span className={`payment-result-pill payment-result-pill--${isSuccess ? 'success' : 'failure'}`}>
          {isSuccess ? (
            <>
              <CrownIcon style={{ width: '16px', height: '16px', color: '#FBBF24' }} />
              <GameText size={13} bold color="#FBBF24">
                اشتراک ویژه فعال شد
              </GameText>
            </>
          ) : (
            <GameText size={13} bold color="var(--game-ruby)">
              {status === 'cancelled' ? 'تراکنش لغو شد' : 'تراکنش ناموفق'}
            </GameText>
          )}
        </span>

        <GameText size={22} lineHeight={30} bold align="center">
          {isSuccess ? 'پرداخت با موفقیت انجام شد!' : 'پرداخت انجام نشد'}
        </GameText>

        <GameText size={14} lineHeight={22} align="center" color="var(--game-text-secondary)">
          {isSuccess
            ? 'به جمع کاربران ویژه AI Speaking خوش آمدید. حساب کاربری شما با موفقیت ارتقا یافت و هم‌اکنون به تمامی مراحل، مکالمات هوش مصنوعی و تصحیح هوشمند دسترسی دارید.'
            : resolvedErrorMessage}
        </GameText>

        <GlassCard
          tone={isSuccess ? 'emerald' : 'ruby'}
          borderRadius={24}
          className="payment-result-card"
          contentClassName="payment-result-card-inner"
        >
          <div className="payment-result-card-header">
            <GameText size={14} bold>
              {isSuccess ? 'رسید تراکنش' : 'جزئیات تراکنش'}
            </GameText>
            {isSuccess ? (
              <span className="payment-result-status-dot">
                <span className="payment-result-status-dot-mark" aria-hidden="true" />
                <GameText size={12} bold color="var(--sub-emerald-strong)">
                  موفق و تایید شده
                </GameText>
              </span>
            ) : (
              <GameText size={12} bold color="var(--game-ruby)">
                لغو شده / ناموفق
              </GameText>
            )}
          </div>

          <div className="payment-result-divider" aria-hidden="true" />

          {!isSuccess && error && error.trim().length > 0 ? (
            <ReceiptRow label="علت خطا" value={resolvedErrorMessage} />
          ) : null}

          <ReceiptRow label={isSuccess ? 'بسته خریداری شده' : 'پلن درخواستی'} value={resolvedPlanTitle} />

          {trackingCode ? (
            <div className="payment-result-row">
              <GameText size={13} color="var(--game-text-secondary)">
                شناسه پیگیری
              </GameText>
              <div className="payment-result-tracking">
                <span dir="ltr" className="payment-result-tracking-code">
                  <GameText size={13} bold latin>
                    {displayTrackingCode}
                  </GameText>
                </span>
                <button
                  type="button"
                  className="payment-result-copy ai-pressable"
                  aria-label="کپی شناسه پیگیری"
                  onClick={handleCopy}
                >
                  <CopyIcon
                    style={{
                      width: '14px',
                      height: '14px',
                      color: isCopied ? 'var(--sub-emerald-strong)' : 'var(--game-text-secondary)',
                    }}
                  />
                  {isCopied ? (
                    <GameText size={11} bold color="var(--sub-emerald-strong)">
                      کپی شد
                    </GameText>
                  ) : null}
                </button>
              </div>
            </div>
          ) : null}

          <ReceiptRow label="روش پرداخت" value={marketLabel} />
        </GlassCard>

        {isSuccess ? (
          <GlassCard
            tone="slate"
            borderRadius={22}
            className="payment-result-features-card"
            contentClassName="payment-result-features"
          >
            {SUCCESS_FEATURES.map((feature) => (
              <div key={feature} className="payment-result-feature">
                <span className="payment-result-feature-badge">
                  <DoneIcon style={{ width: '12px', height: '12px', color: '#34D399' }} />
                </span>
                <GameText size={13} lineHeight={20}>
                  {feature}
                </GameText>
              </div>
            ))}
          </GlassCard>
        ) : null}

        <div className="payment-result-actions">
          {isSuccess ? (
            <>
              <GameButton
                text="شروع مکالمه و ورود به نقشه"
                variant="gold"
                icon={<RoadmapIcon style={{ width: '17px', height: '17px' }} />}
                onClick={onNavigateHome}
                fullWidth
                height={52}
                textSize={15}
              />
              <GameButton
                text="مشاهده جزئیات در پروفایل"
                variant="glass"
                icon={<ProfileIcon style={{ width: '17px', height: '17px' }} />}
                onClick={onNavigateProfile}
                fullWidth
                height={48}
                textSize={14}
              />
            </>
          ) : (
            <>
              {recoveryFeedback && recoveryFeedback.trim().length > 0 ? (
                <GameText size={13} align="center" color="var(--game-text-secondary)">
                  {recoveryFeedback}
                </GameText>
              ) : null}
              {onCheckPaymentStatus ? (
                <GameButton
                  text={isRecovering ? 'در حال بررسی وضعیت پرداخت...' : 'بررسی مجدد وضعیت پرداخت'}
                  variant="gold"
                  loading={isRecovering}
                  disabled={isRecovering}
                  icon={<RefreshIcon style={{ width: '17px', height: '17px' }} />}
                  onClick={onCheckPaymentStatus}
                  fullWidth
                  height={52}
                  textSize={15}
                />
              ) : null}
              <GameButton
                text="تلاش مجدد و مشاهده پلن‌ها"
                icon={<RefreshIcon style={{ width: '17px', height: '17px' }} />}
                onClick={onRetryPayment}
                fullWidth
                height={52}
                textSize={15}
              />
              <GameButton
                text="ارتباط با پشتیبانی"
                variant="glass"
                onClick={() => setShowSupport(true)}
                fullWidth
                height={48}
                textSize={14}
              />
              <GameButton
                text="بازگشت به صفحه اصلی"
                variant="glass"
                icon={<RoadmapIcon style={{ width: '17px', height: '17px' }} />}
                onClick={onNavigateHome}
                fullWidth
                height={48}
                textSize={14}
              />
            </>
          )}
        </div>
      </div>

      <SupportDialog visible={showSupport} onDismiss={() => setShowSupport(false)} />
    </main>
  );
}
