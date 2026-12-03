import { useEffect, useState } from 'react';
import { GameButton, GameSheet, GameText, GameTextField, PlusIcon } from '@aispeaking/ui';

export interface AddCardSheetProps {
  readonly visible: boolean;
  readonly isSubmitting: boolean;
  readonly errorMessage: string | null;
  readonly onDismiss: () => void;
  readonly onSubmit: (customWord: string, customMeaning: string, customExample: string) => void;
}

/** Bottom sheet / centered dialog for creating a custom flashcard (`POST /api/v2/leitner/cards`). */
export function AddCardSheet({
  visible,
  isSubmitting,
  errorMessage,
  onDismiss,
  onSubmit,
}: AddCardSheetProps) {
  const [customWord, setCustomWord] = useState('');
  const [customMeaning, setCustomMeaning] = useState('');
  const [customExample, setCustomExample] = useState('');

  // Clear the form each time the sheet is dismissed so a fresh card starts empty.
  useEffect(() => {
    if (visible) return;
    setCustomWord('');
    setCustomMeaning('');
    setCustomExample('');
  }, [visible]);

  const canSubmit =
    customWord.trim().length > 0 && customMeaning.trim().length > 0 && !isSubmitting;

  return (
    <GameSheet visible={visible} onDismiss={onDismiss} ariaLabel="افزودن فلش‌کارت جدید">
      <div className="leitner-sheet" data-testid="leitner-add-sheet">
        <GameText size={17} bold align="center">
          افزودن فلش‌کارت جدید
        </GameText>
        <GameText size={12} lineHeight={20} color="var(--game-text-secondary)" align="center">
          واژه‌های خودت را با معنی به جعبه ۱ اضافه کن تا از همین امروز مرور شوند.
        </GameText>

        <div className="leitner-sheet-fields">
          <GameTextField
            value={customWord}
            onChange={setCustomWord}
            label="واژه انگلیسی"
            placeholder="e.g. perseverance"
            inputMode="text"
            autoComplete="off"
            ltr
            maxLength={64}
            isError={Boolean(errorMessage)}
          />
          <GameTextField
            value={customMeaning}
            onChange={setCustomMeaning}
            label="معنی فارسی"
            placeholder="مثال: پشتکار"
            inputMode="text"
            autoComplete="off"
            isError={Boolean(errorMessage)}
          />
          <GameTextField
            value={customExample}
            onChange={setCustomExample}
            label="جمله مثال (اختیاری)"
            placeholder="Success requires perseverance."
            inputMode="text"
            autoComplete="off"
            ltr
          />
        </div>

        {errorMessage ? (
          <div role="alert">
            <GameText size={12} lineHeight={18} color="var(--game-coral)" align="center">
              {errorMessage}
            </GameText>
          </div>
        ) : null}

        <div className="leitner-sheet-actions">
          <GameButton
            text="افزودن کارت"
            icon={<PlusIcon className="leitner-btn-icon" />}
            loading={isSubmitting}
            disabled={!canSubmit}
            fullWidth
            onClick={() => onSubmit(customWord, customMeaning, customExample)}
          />
          <GameButton text="انصراف" variant="glass" fullWidth onClick={onDismiss} />
        </div>
      </div>
    </GameSheet>
  );
}
