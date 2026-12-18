import { CloseIcon, GameButton, GameSheet, GameText, SpellCheckIcon } from '@aispeaking/ui';

export interface LanguageLevelSheetProps {
  readonly visible: boolean;
  readonly userLevel: string | null;
  readonly onDismiss: () => void;
}

/**
 * Leitner-style bottom sheet (mobile) / centered dialog (desktop) concisely explaining
 * the active CEFR level and where to change it.
 */
export function LanguageLevelSheet({ visible, userLevel, onDismiss }: LanguageLevelSheetProps) {
  const displayLevel = userLevel && userLevel.trim().length > 0 ? userLevel.trim() : 'A1';

  return (
    <GameSheet visible={visible} onDismiss={onDismiss} ariaLabel="سطح زبان">
      <div
        data-testid="language-level-sheet"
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
            <SpellCheckIcon style={{ width: '20px', height: '20px', color: 'var(--game-sky)', flexShrink: 0 }} />
            <GameText size={17} bold color="var(--game-text-primary)">
              سطح گفتگو:{' '}
              <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>
                {displayLevel}
              </span>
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

        <GameText size={13.5} lineHeight={22} color="var(--game-text-secondary)">
          واژگان و سرعت گفتگو دقیقاً متناسب با سطح{' '}
          <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>
            {displayLevel}
          </span>{' '}
          تنظیم شده است.
        </GameText>

        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            width: '100%',
            boxSizing: 'border-box',
            gap: '6px',
            padding: '14px 16px',
            borderRadius: '18px',
            background: 'var(--game-surface-item-bg)',
            border: '1px solid var(--game-stroke)',
          }}
        >
          <GameText size={13} bold color="var(--game-sky)">
            تغییر سطح
          </GameText>
          <GameText size={13} lineHeight={21} color="var(--game-text-secondary)">
            پروفایل ← سطح زبان انگلیسی ← تغییر
          </GameText>
        </div>

        <GameButton
          text="متوجه شدم"
          variant="primary"
          onClick={onDismiss}
          fullWidth
          height={48}
          style={{ borderRadius: '9999px', marginTop: '2px' }}
        />
      </div>
    </GameSheet>
  );
}
