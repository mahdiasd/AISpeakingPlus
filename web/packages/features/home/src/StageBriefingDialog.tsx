import {
  GameAvatar,
  GameButton,
  GameModal,
  GameSheet,
  GameText,
  useIsDesktop,
} from '@aispeaking/ui';
import type { Stage } from '@aispeaking/domain/models/stage';

export interface StageBriefingDialogProps {
  readonly visible: boolean;
  readonly stage: Stage | null;
  readonly onDismiss: () => void;
  readonly onStartMission: (stage: Stage) => void;
}

/**
 * Concise stage briefing dialog before entering Chat:
 * renders as a bottom sheet on mobile and a centered modal on desktop,
 * with a top-left close button and a single full-width primary CTA.
 */
export function StageBriefingDialog({
  visible,
  stage,
  onDismiss,
  onStartMission,
}: StageBriefingDialogProps) {
  const isDesktop = useIsDesktop();

  if (!stage) return null;

  const targetFa = stage.targetObjectiveFa.trim() || stage.targetObjective;
  const briefingFa = stage.briefingFa.trim();

  const content = (
    <div className="flex flex-col gap-4 px-5 py-[18px]">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-1 items-center gap-3">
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

        <button
          type="button"
          aria-label="بستن"
          onClick={onDismiss}
          className="ai-pressable ai-pressable-hover flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--game-stroke)] bg-[var(--game-panel-raised)] text-[var(--game-text-secondary)]"
          style={{ cursor: 'pointer', outline: 'none' }}
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 16 16"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M4 4L12 12M12 4L4 12"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
            />
          </svg>
        </button>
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

      <div className="pt-1">
        <GameButton
          text="شروع مرحله"
          variant="primary"
          height={48}
          textSize={15}
          fullWidth
          onClick={() => onStartMission(stage)}
        />
      </div>
    </div>
  );

  if (isDesktop) {
    return (
      <GameModal visible={visible} onDismiss={onDismiss} ariaLabel={stage.titleFa}>
        {content}
      </GameModal>
    );
  }

  return (
    <GameSheet visible={visible} onDismiss={onDismiss} ariaLabel={stage.titleFa}>
      {content}
    </GameSheet>
  );
}
