import {
  DoneIcon,
  GameAvatar,
  GameButton,
  GameModal,
  GameText,
  PlayIcon,
  ScenarioIcon,
} from '@aispeaking/ui';
import type { Stage } from '@aispeaking/domain/models/stage';
import type { ReactNode } from 'react';

export interface StageBriefingDialogProps {
  readonly visible: boolean;
  readonly stage: Stage | null;
  readonly onDismiss: () => void;
  readonly onStartMission: (stage: Stage) => void;
}

interface AppleInsetCardProps {
  readonly icon: ReactNode;
  readonly iconColor: string;
  readonly badgeBg: string;
  readonly title: string;
  readonly body: string;
  readonly latinSubtext?: string | null;
}

function AppleInsetCard({
  icon,
  iconColor,
  badgeBg,
  title,
  body,
  latinSubtext,
}: AppleInsetCardProps) {
  return (
    <div
      style={{
        width: '100%',
        borderRadius: '16px',
        background: 'var(--game-panel-raised)',
        border: '1px solid var(--game-stroke)',
        padding: '14px',
        display: 'flex',
        flexDirection: 'column',
        gap: '8px',
        boxSizing: 'border-box',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
        <div
          style={{
            width: '28px',
            height: '28px',
            borderRadius: '8px',
            background: badgeBg,
            color: iconColor,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}
        >
          {icon}
        </div>
        <GameText size={13} bold color={iconColor}>
          {title}
        </GameText>
      </div>

      <GameText size={13} lineHeight={22} color="var(--game-text-primary)" align="justify">
        {body}
      </GameText>

      {latinSubtext ? (
        <div
          dir="ltr"
          style={{
            width: '100%',
            borderRadius: '8px',
            background: 'var(--game-surface-item-bg)',
            padding: '6px 10px',
            boxSizing: 'border-box',
            unicodeBidi: 'isolate',
          }}
        >
          <GameText size={12} lineHeight={18} latin color="var(--game-text-secondary)">
            {latinSubtext}
          </GameText>
        </div>
      ) : null}
    </div>
  );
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
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '16px',
          padding: '18px 20px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <GameAvatar
            name={stage.characterName}
            imageUrl={stage.characterAvatarUrl}
            size={54}
            ringColor="var(--game-stroke-strong)"
          />
          <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: '3px' }}>
            <GameText size={18} lineHeight={26} bold maxLines={2}>
              {stage.titleFa}
            </GameText>
            <div
              dir="ltr"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                unicodeBidi: 'isolate',
              }}
            >
              <span
                aria-hidden="true"
                style={{
                  width: '7px',
                  height: '7px',
                  borderRadius: '9999px',
                  background: 'var(--game-blue)',
                  flexShrink: 0,
                }}
              />
              <GameText size={12} latin color="var(--game-text-secondary)" maxLines={1}>
                {`${stage.characterName} · AI Partner`}
              </GameText>
            </div>
          </div>
        </div>

        <AppleInsetCard
          icon={<DoneIcon style={{ width: '15px', height: '15px' }} />}
          iconColor="var(--game-blue)"
          badgeBg="var(--game-support-badge-bg)"
          title="هدفت توی این مکالمه"
          body={targetFa}
          latinSubtext={targetEn}
        />

        {stage.briefingFa.trim().length > 0 ? (
          <AppleInsetCard
            icon={<ScenarioIcon style={{ width: '15px', height: '15px' }} />}
            iconColor="var(--game-sky)"
            badgeBg="rgba(56, 189, 248, 0.16)"
            title="ماجرا و موقعیت"
            body={stage.briefingFa}
          />
        ) : null}

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', paddingTop: '2px' }}>
          <div style={{ flex: 1 }}>
            <GameButton
              text="فعلاً نه"
              variant="glass"
              height={46}
              textSize={14}
              fullWidth
              onClick={onDismiss}
            />
          </div>
          <div style={{ flex: 1.35 }}>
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
