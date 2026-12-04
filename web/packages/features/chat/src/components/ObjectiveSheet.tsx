import type { Stage } from '@aispeaking/domain';
import { GameButton, GameSheet, GameText } from '@aispeaking/ui';

export interface ObjectiveSheetProps {
  readonly visible: boolean;
  readonly stage: Stage | null;
  readonly onDismiss: () => void;
}

/**
 * Apple Liquid Glass objective sheet: the mission goal (Serene Cyan/Azure) and the
 * scenario briefing (Champagne Gold).
 */
export function ObjectiveSheet({ visible, stage, onDismiss }: ObjectiveSheetProps) {
  return (
    <GameSheet visible={visible} onDismiss={onDismiss} ariaLabel="هدف مرحله">
      {stage ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', padding: '12px 20px 20px' }}>
          <GameText size={18} bold>
            {stage.titleFa}
          </GameText>

          <div style={goalCardStyle}>
            <GameText size={13} bold color="#64D2FF">
              هدف تو در این مرحله
            </GameText>
            {stage.targetObjectiveFa.trim().length > 0 ? (
              <GameText size={14} lineHeight={23} align="justify">
                {stage.targetObjectiveFa}
              </GameText>
            ) : null}
            {stage.targetObjective.trim().length > 0 ? (
              <GameText size={13} lineHeight={20} latin dir="ltr" color="var(--game-text-secondary)">
                {stage.targetObjective}
              </GameText>
            ) : null}
          </div>

          {stage.briefingFa.trim().length > 0 ? (
            <div style={briefingCardStyle}>
              <GameText size={13} bold color="#B45309">
                ماجرا چیست؟
              </GameText>
              <GameText size={13} lineHeight={22} align="justify" color="var(--game-text-secondary)">
                {stage.briefingFa}
              </GameText>
            </div>
          ) : null}

          <GameButton text="متوجه شدم" variant="primary" onClick={onDismiss} fullWidth height={48} />
        </div>
      ) : null}
    </GameSheet>
  );
}

const goalCardStyle = {
  display: 'flex' as const,
  flexDirection: 'column' as const,
  gap: '6px',
  padding: '16px',
  borderRadius: '20px',
  background: 'color-mix(in srgb, #0A84FF 12%, transparent)',
  border: '1px solid color-mix(in srgb, #0A84FF 45%, transparent)',
};

const briefingCardStyle = {
  display: 'flex' as const,
  flexDirection: 'column' as const,
  gap: '6px',
  padding: '16px',
  borderRadius: '20px',
  background: 'var(--game-panel-raised)',
  border: '1px solid var(--game-stroke)',
};
