import type { HintSuggestion } from '@aispeaking/domain';
import { CloseIcon, DoneIcon, GameChip, GameText, LampIcon, RefreshIcon } from '@aispeaking/ui';

export interface HintSuggestionCueProps {
  readonly visible: boolean;
  readonly suggestion: HintSuggestion | null;
  readonly errorMessage: string | null;
  readonly onApplySuggestion: (suggestion: string) => void;
  readonly onDismiss: () => void;
  readonly onRetry: () => void;
}

/**
 * Apple Liquid Glass floating suggestion card, shown above the dock after a hint request.
 * Mirrors the Compose `HintSuggestionCue` (Gold suggestion / Coral error states).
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
  if (!visible || (!isError && !isSuggestion)) return null;

  const borderColor = isError ? 'color-mix(in srgb, #FF453A 60%, transparent)' : 'color-mix(in srgb, #FFD60A 55%, transparent)';

  return (
    <div dir="rtl" style={{ padding: '4px 14px' }}>
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '10px',
          padding: '16px',
          borderRadius: '24px',
          background: 'var(--game-panel-raised)',
          border: `1px solid ${borderColor}`,
          boxShadow: '0 12px 32px rgba(0,0,0,0.2)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <GameChip
            text={isError ? 'خطا در راهنمایی' : 'جمله پیشنهادی'}
            icon={isError ? <CloseIcon style={{ width: '14px', height: '14px' }} /> : <LampIcon style={{ width: '14px', height: '14px' }} />}
            accent={isError ? 'coral' : 'gold'}
          />
          <GameChip text="بستن" icon={<CloseIcon style={{ width: '14px', height: '14px' }} />} accent="secondary" onClick={onDismiss} />
        </div>

        {isError ? (
          <>
            <GameText size={13} lineHeight={21} color="#FF453A">
              {errorMessage}
            </GameText>
            <div>
              <GameChip
                text="تلاش مجدد"
                icon={<RefreshIcon style={{ width: '14px', height: '14px' }} />}
                accent="gold"
                onClick={onRetry}
              />
            </div>
          </>
        ) : (
          <>
            <div dir="ltr">
              <GameText size={17} lineHeight={25} latin bold color="#64D2FF">
                {suggestion?.suggestionEn}
              </GameText>
            </div>
            {suggestion?.explanationFa.trim().length ? (
              <GameText size={13} lineHeight={21} align="justify" color="var(--game-text-secondary)">
                {suggestion.explanationFa}
              </GameText>
            ) : null}
            <div>
              <GameChip
                text="استفاده از این جمله"
                icon={<DoneIcon style={{ width: '14px', height: '14px' }} />}
                accent="sky"
                onClick={() => suggestion && onApplySuggestion(suggestion.suggestionEn)}
              />
            </div>
          </>
        )}
      </div>
    </div>
  );
}
