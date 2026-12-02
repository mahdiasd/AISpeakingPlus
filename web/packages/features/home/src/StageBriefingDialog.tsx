import {
  DoneIcon,
  GameAvatar,
  GameButton,
  GameModal,
  GameText,
  InsetInfoCard,
  PlayIcon,
  ScenarioIcon,
} from '@aispeaking/ui';
import type { Stage } from '@aispeaking/domain/models/stage';

export interface StageBriefingDialogProps {
  readonly visible: boolean;
  readonly stage: Stage | null;
  readonly onDismiss: () => void;
  readonly onStartMission: (stage: Stage) => void;
}

export function StageBriefingDialog({
  visible,
  stage,
  onDismiss,
  onStartMission,
}: StageBriefingDialogProps) {
  if (!stage) return null;

  const targetFa = stage.targetObjectiveFa.trim() || stage.targetObjective;
  const targetEn =
    stage.targetObjectiveFa.trim().length > 0 && stage.targetObjective.trim().length > 0
      ? stage.targetObjective
      : null;

  return (
    <GameModal visible={visible} onDismiss={onDismiss} ariaLabel={stage.titleFa}>
      <div className="flex flex-col gap-4 px-5 py-[18px]">
        <div className="flex items-center gap-3.5">
          <GameAvatar
            name={stage.characterName}
            imageUrl={stage.characterAvatarUrl}
            size={54}
            ringColor="var(--game-stroke-strong)"
          />
          <div className="flex min-w-0 flex-1 flex-col gap-[3px]">
            <GameText size={18} lineHeight={26} bold maxLines={2}>
              {stage.titleFa}
            </GameText>
            <div
              dir="ltr"
              style={{ unicodeBidi: 'isolate' }}
              className="inline-flex items-center gap-1.5"
            >
              <span
                aria-hidden="true"
                className="h-[7px] w-[7px] shrink-0 rounded-full bg-[var(--game-blue)]"
              />
              <GameText size={12} latin color="var(--game-text-secondary)" maxLines={1}>
                {`${stage.characterName} · AI Partner`}
              </GameText>
            </div>
          </div>
        </div>

        <InsetInfoCard
          icon={<DoneIcon style={{ width: '15px', height: '15px' }} />}
          iconColor="var(--game-blue)"
          badgeBg="var(--game-support-badge-bg)"
          title="هدفت توی این مکالمه"
          body={targetFa}
          latinSubtext={targetEn}
        />

        {stage.briefingFa.trim().length > 0 ? (
          <InsetInfoCard
            icon={<ScenarioIcon style={{ width: '15px', height: '15px' }} />}
            iconColor="var(--game-sky)"
            badgeBg="rgba(56, 189, 248, 0.16)"
            title="ماجرا و موقعیت"
            body={stage.briefingFa}
          />
        ) : null}

        <div className="flex items-center gap-2.5 pt-0.5">
          <div className="flex-1">
            <GameButton
              text="فعلاً نه"
              variant="glass"
              height={46}
              textSize={14}
              fullWidth
              onClick={onDismiss}
            />
          </div>
          <div className="flex-[1.35]">
            <GameButton
              text="شروع گفتگو"
              variant="primary"
              icon={<PlayIcon style={{ width: '16px', height: '16px' }} />}
              height={46}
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
