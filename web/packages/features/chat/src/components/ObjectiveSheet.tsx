import type { Stage } from '@aispeaking/domain';
import { GameButton, GameSheet, GameText } from '@aispeaking/ui';

export interface ObjectiveSheetProps {
  readonly visible: boolean;
  readonly stage: Stage | null;
  readonly isDark?: boolean;
  readonly onDismiss: () => void;
}

function readIsDarkFallback(): boolean {
  if (typeof document === 'undefined') return true;
  return document.documentElement.getAttribute('data-theme') !== 'light';
}

/**
 * Apple Liquid Glass stage objective dialog: the mission goal card and the
 * scenario briefing card.
 */
export function ObjectiveSheet({ visible, stage, isDark: isDarkProp, onDismiss }: ObjectiveSheetProps) {
  const isDark = isDarkProp ?? readIsDarkFallback();
  const hasObjectiveFa = (stage?.targetObjectiveFa.trim().length ?? 0) > 0;
  const hasObjectiveEn = (stage?.targetObjective.trim().length ?? 0) > 0;
  const hasBriefingFa = (stage?.briefingFa.trim().length ?? 0) > 0;

  return (
    <GameSheet visible={visible} onDismiss={onDismiss} ariaLabel="هدف مرحله">
      {stage ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', padding: '12px 20px 22px' }}>
          <GameText size={19} bold>
            {stage.titleFa}
          </GameText>

          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
              padding: '16px',
              borderRadius: '18px',
              background: isDark ? 'rgba(255, 255, 255, 0.03)' : 'rgba(10, 132, 255, 0.04)',
              border: isDark
                ? '1px solid rgba(148, 163, 184, 0.24)'
                : '1px solid rgba(10, 132, 255, 0.22)',
            }}
          >
            <GameText size={13} bold color={isDark ? '#7CB8FF' : '#0369A1'}>
              هدف تو در این مرحله
            </GameText>
            {hasObjectiveFa ? (
              <GameText size={14} lineHeight={23}>
                {stage.targetObjectiveFa}
              </GameText>
            ) : null}
            {hasObjectiveFa && hasObjectiveEn ? (
              <div
                aria-hidden="true"
                style={{
                  height: '1px',
                  background: 'var(--game-stroke)',
                  margin: '2px 0',
                }}
              />
            ) : null}
            {hasObjectiveEn ? (
              <GameText size={13} lineHeight={21} latin dir="ltr" color="var(--game-text-secondary)">
                {stage.targetObjective}
              </GameText>
            ) : null}
          </div>

          {hasBriefingFa ? (
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '8px',
                padding: '16px',
                borderRadius: '18px',
                background: isDark ? 'rgba(245, 158, 11, 0.05)' : 'rgba(245, 158, 11, 0.06)',
                border: isDark
                  ? '1px solid rgba(245, 158, 11, 0.34)'
                  : '1px solid rgba(180, 83, 9, 0.28)',
              }}
            >
              <GameText size={13} bold color={isDark ? '#E89B6C' : '#B45309'}>
                ماجرا چیست؟
              </GameText>
              <GameText size={13.5} lineHeight={23}>
                {stage.briefingFa}
              </GameText>
            </div>
          ) : null}

          <GameButton
            text="متوجه شدم"
            variant="primary"
            onClick={onDismiss}
            fullWidth
            height={48}
            style={{ borderRadius: '9999px', marginTop: '4px' }}
          />
        </div>
      ) : null}
    </GameSheet>
  );
}
