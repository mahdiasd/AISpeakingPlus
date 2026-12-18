import type { HintSuggestion } from '@aispeaking/domain';
import { CloseIcon, DoneIcon, GameChip, GameSheet, GameText, LampIcon, RefreshIcon } from '@aispeaking/ui';

export interface HintSuggestionCueProps {
  readonly visible: boolean;
  readonly suggestion: HintSuggestion | null;
  readonly errorMessage: string | null;
  readonly onApplySuggestion: (suggestion: string) => void;
  readonly onDismiss: () => void;
  readonly onRetry: () => void;
}

/**
 * Bottom sheet (mobile) / centered dialog (desktop) preserving the classic HintSuggestionCue
 * chip layout over an opaque frosted surface for high legibility.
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
          gap: '12px',
          padding: '10px 20px 22px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <GameChip
            text={isError ? 'خطا در راهنمایی' : 'جمله پیشنهادی'}
            icon={
              isError ? (
                <CloseIcon style={{ width: '14px', height: '14px' }} />
              ) : (
                <LampIcon style={{ width: '14px', height: '14px' }} />
              )
            }
            accent={isError ? 'coral' : 'gold'}
          />
          <GameChip
            text="بستن"
            icon={<CloseIcon style={{ width: '14px', height: '14px' }} />}
            accent="secondary"
            onClick={onDismiss}
          />
        </div>

        {isError ? (
          <>
            <GameText size={13} lineHeight={21} color="var(--game-coral)">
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
            <div dir="ltr" style={{ unicodeBidi: 'isolate' }}>
              <GameText size={17} lineHeight={25} latin bold color="var(--chat-hint-en-fg, #64D2FF)">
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
    </GameSheet>
  );
}
