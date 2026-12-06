import { GameAvatar, GameButton, GameModal, GameText } from '@aispeaking/ui';
import type { Stage } from '@aispeaking/domain/models/stage';

export interface StageBriefingDialogProps {
  readonly visible: boolean;
  readonly stage: Stage | null;
  readonly onDismiss: () => void;
  readonly onStartMission: (stage: Stage) => void;
}

/**
 * Concise stage briefing modal before entering Chat: single visual focal point,
 * minimal text hierarchy, and no play-icon clutter.
 */
export function StageBriefingDialog({
  visible,
  stage,
  onDismiss,
  onStartMission,
}: StageBriefingDialogProps) {
  if (!stage) return null;

  const targetFa = stage.targetObjectiveFa.trim() || stage.targetObjective;
  const briefingFa = stage.briefingFa.trim();

  return (
    <GameModal visible={visible} onDismiss={onDismiss} ariaLabel={stage.titleFa}>
      <div className="flex flex-col gap-3.5 px-5 py-[18px]">
        <div className="flex items-center gap-3">
          <GameAvatar
            name={stage.characterName}
            imageUrl={stage.characterAvatarUrl}
            size={46}
            ringColor="var(--game-stroke)"
          />
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <GameText size={17} lineHeight={24} bold maxLines={2}>
              {stage.titleFa}
            </GameText>
            <GameText size={12} color="var(--game-text-secondary)" maxLines={1}>
              {`گفتگو با ${stage.characterName}`}
            </GameText>
          </div>
        </div>

        <div
          style={{
            borderTop: '1px solid var(--game-stroke)',
            paddingTop: '12px',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
          }}
        >
          <GameText size={13} lineHeight={21} bold color="var(--game-text-primary)">
            {`هدف: ${targetFa}`}
          </GameText>
          {briefingFa.length > 0 ? (
            <GameText size={13} lineHeight={21} color="var(--game-text-secondary)" maxLines={3}>
              {briefingFa}
            </GameText>
          ) : null}
        </div>

        <div className="flex items-center gap-2.5 pt-1">
          <div className="flex-1">
            <GameButton
              text="فعلاً نه"
              variant="glass"
              height={44}
              textSize={14}
              fullWidth
              onClick={onDismiss}
            />
          </div>
          <div className="flex-[1.35]">
            <GameButton
              text="شروع گفتگو"
              variant="primary"
              height={44}
              textSize={14}
              fullWidth
              onClick={() => onStartMission(stage)}
            />
          </div>
        </div>
      </div>
    </GameModal>
  );
}
