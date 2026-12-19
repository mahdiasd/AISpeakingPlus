import { useState } from 'react';
import {
  AlertCircleIcon,
  AppLoadingIndicator,
  CheckIcon,
  CloseIcon,
  GameText,
  GemIcon,
  GlassPanel,
  toFaDigits,
} from '@aispeaking/ui';

export interface ModernPromoRowProps {
  readonly promoCode: string;
  readonly appliedDiscountPercent: number;
  readonly feedbackMessage: string | null;
  readonly isError: boolean;
  readonly isLoading: boolean;
  readonly onPromoCodeChanged: (code: string) => void;
  readonly onApplyClicked: () => void;
  readonly onClearClicked: () => void;
}

/**
 * Collapsible frosted promo-code row: a collapsed glass pill that expands into a
 * glass input card, and an applied-discount pill with a clear button.
 */
export function ModernPromoRow({
  promoCode,
  appliedDiscountPercent,
  feedbackMessage,
  isError,
  isLoading,
  onPromoCodeChanged,
  onApplyClicked,
  onClearClicked,
}: ModernPromoRowProps) {
  const [isExpanded, setIsExpanded] = useState(
    promoCode.trim().length > 0 || feedbackMessage !== null,
  );

  if (appliedDiscountPercent > 0) {
    return (
      <div className="subscription-promo-row">
        <div className="subscription-promo-applied">
          <span className="subscription-promo-applied-badge" aria-hidden="true">
            <CheckIcon style={{ width: '12px', height: '12px', color: '#FFFFFF' }} />
          </span>
          <GameText size={12} bold color="var(--sub-emerald-strong)" maxLines={1}>
            {`کد تخفیف اعمال شد (${toFaDigits(appliedDiscountPercent)}٪ کسر گردید)`}
          </GameText>
          <button
            type="button"
            className="subscription-promo-clear ai-pressable"
            aria-label="حذف تخفیف"
            onClick={() => {
              onClearClicked();
              setIsExpanded(false);
            }}
          >
            <CloseIcon style={{ width: '11px', height: '11px' }} />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="subscription-promo-row">
      {!isExpanded ? (
        <button
          type="button"
          className="subscription-promo-pill ai-pressable ai-pressable-hover"
          onClick={() => setIsExpanded(true)}
        >
          <GemIcon style={{ width: '14px', height: '14px', color: '#FFC83D' }} />
          <GameText size={12} color="var(--game-text-secondary)">
            کد تخفیف دارید؟
          </GameText>
          <span className="subscription-promo-pill-chip">
            <GameText size={10.5} bold color="#B7791F">
              وارد کنید ›
            </GameText>
          </span>
        </button>
      ) : (
        <GlassPanel
          variant="solid"
          borderRadius={18}
          borderColor={
            isError
              ? 'color-mix(in srgb, var(--game-coral) 60%, transparent)'
              : 'var(--glass-card-border)'
          }
          className="subscription-promo-card"
        >
          <form
            className="subscription-promo-input-row"
            onSubmit={(event) => {
              event.preventDefault();
              if (!isLoading && promoCode.trim().length > 0) {
                onApplyClicked();
              }
            }}
          >
            <GemIcon
              style={{
                width: '16px',
                height: '16px',
                color: '#FFC83D',
                flexShrink: 0,
                marginInlineStart: '6px',
              }}
            />

            <input
              type="text"
              dir={promoCode.length > 0 ? 'ltr' : 'rtl'}
              aria-label="کد تخفیف"
              placeholder="کد تخفیف را وارد کنید"
              value={promoCode}
              onChange={(event) => onPromoCodeChanged(event.target.value.toUpperCase())}
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              className="subscription-promo-native-input"
            />

            <button
              type="submit"
              className="ai-glass-cta ai-glass-cta--emerald ai-pressable ai-pressable-hover subscription-promo-apply"
              disabled={isLoading || promoCode.trim().length === 0}
            >
              {isLoading ? (
                <AppLoadingIndicator
                  size={15}
                  strokeWidth={2}
                  color="#22C55E"
                  trackColor="rgba(255, 255, 255, 0.24)"
                />
              ) : (
                <span>اعمال</span>
              )}
            </button>

            <button
              type="button"
              className="subscription-promo-close ai-pressable"
              aria-label="بستن"
              onClick={() => setIsExpanded(false)}
            >
              <CloseIcon style={{ width: '14px', height: '14px' }} />
            </button>
          </form>

          {feedbackMessage ? (
            <div
              className="subscription-promo-feedback"
              role={isError ? 'alert' : 'status'}
            >
              {isError ? (
                <AlertCircleIcon
                  style={{ width: '13px', height: '13px', color: 'var(--game-coral)', flexShrink: 0 }}
                />
              ) : null}
              <GameText
                size={11.5}
                bold
                color={isError ? 'var(--game-coral)' : 'var(--sub-emerald-strong)'}
                maxLines={2}
              >
                {feedbackMessage}
              </GameText>
            </div>
          ) : null}
        </GlassPanel>
      )}
    </div>
  );
}
