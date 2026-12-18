import type { HintSuggestion } from '@aispeaking/domain';
import { CloseIcon, GameButton, GameSheet, GameText, LampIcon } from '@aispeaking/ui';

export interface HintSuggestionCueProps {
  readonly visible: boolean;
  readonly suggestion: HintSuggestion | null;
  readonly errorMessage: string | null;
  readonly onApplySuggestion: (suggestion: string) => void;
  readonly onDismiss: () => void;
  readonly onRetry: () => void;
}

/**
 * Leitner-style bottom sheet (mobile) / centered dialog (desktop) showing the
 * AI-suggested English sentence or retryable error state.
 */
export function HintSuggestionCue({
  visible,
  suggestion,
  errorMessage,
  onApplySuggestion,
  onDismiss,
  onRetry,
}: HintSuggestionCueProps) {
  const isError = errorMessage != null && errorMessage.trim().length > 0;
  const isSuggestion = suggestion != null && suggestion.suggestionEn.trim().length > 0;
  const isOpen = visible && (isError || isSuggestion);

  return (
    <GameSheet visible={isOpen} onDismiss={onDismiss} ariaLabel={isError ? 'خطا در راهنمایی' : 'جمله پیشنهادی'}>
      <div
        data-testid="hint-suggestion-sheet"
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '14px',
          padding: '12px 20px 22px',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
          }}
        >
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
            <LampIcon
              style={{
                width: '20px',
                height: '20px',
                color: isError ? 'var(--game-coral)' : 'var(--game-gold)',
                flexShrink: 0,
              }}
            />
            <GameText size={17} bold color="var(--game-text-primary)">
              {isError ? 'خطا در راهنمایی' : 'جمله پیشنهادی'}
            </GameText>
          </div>

          <button
            type="button"
            aria-label="بستن"
            onClick={onDismiss}
            className="ai-pressable"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '36px',
              height: '36px',
              borderRadius: '9999px',
              border: '1px solid var(--game-stroke)',
              background: 'var(--game-surface-item-bg)',
              color: 'var(--game-text-secondary)',
              cursor: 'pointer',
              flexShrink: 0,
            }}
          >
            <CloseIcon style={{ width: '15px', height: '15px' }} />
          </button>
        </div>

        {isError ? (
          <>
            <div
              style={{
                padding: '14px 16px',
                borderRadius: '18px',
                background: 'var(--game-surface-item-bg)',
                border: '1px solid var(--game-stroke)',
              }}
            >
              <GameText size={13.5} lineHeight={22} color="var(--game-coral)">
                {errorMessage}
              </GameText>
            </div>
            <GameButton
              text="تلاش مجدد"
              variant="primary"
              onClick={onRetry}
              fullWidth
              height={48}
              style={{ borderRadius: '9999px' }}
            />
          </>
        ) : (
          <>
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '10px',
                padding: '16px',
                borderRadius: '18px',
                background: 'var(--game-surface-item-bg)',
                border: '1px solid var(--game-stroke)',
              }}
            >
              <div dir="ltr" style={{ unicodeBidi: 'isolate' }}>
                <GameText size={16.5} lineHeight={25} latin bold color="var(--game-text-primary)">
                  {suggestion?.suggestionEn}
                </GameText>
              </div>
              {suggestion?.explanationFa.trim().length ? (
                <GameText size={13} lineHeight={21} color="var(--game-text-secondary)">
                  {suggestion.explanationFa}
                </GameText>
              ) : null}
            </div>

            <GameButton
              text="استفاده از این جمله"
              variant="primary"
              onClick={() => suggestion && onApplySuggestion(suggestion.suggestionEn)}
              fullWidth
              height={48}
              style={{ borderRadius: '9999px' }}
            />
          </>
        )}
      </div>
    </GameSheet>
  );
}
