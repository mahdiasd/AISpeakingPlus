import type { Stage } from '@aispeaking/domain';
import { GameButton, GameText, resolveChatPalette, toFaDigits } from '@aispeaking/ui';

export interface ChatToolbarProps {
  readonly stage: Stage | null;
  readonly userLevel: string | null;
  readonly turnsCount: number;
  readonly isFinishing: boolean;
  readonly onObjectiveClick: () => void;
  readonly onHeaderClick: () => void;
  readonly onFinishConversationClick: () => void;
  readonly isDark: boolean;
  readonly objectiveRef?: (node: HTMLButtonElement | null) => void;
}

/**
 * 2026 Apple Liquid Glass HUD toolbar: an objective chip, a tap-and-hold stage/level
 * capsule, and a compact Gold finish CTA.
 */
export function ChatToolbar({
  stage,
  userLevel,
  isFinishing,
  onObjectiveClick,
  onHeaderClick,
  onFinishConversationClick,
  isDark,
  objectiveRef,
}: ChatToolbarProps) {
  const palette = resolveChatPalette(isDark);
  const objectiveAccent = isDark ? '#64D2FF' : '#0A84FF';

  return (
    <div
      dir="ltr"
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '6px',
        padding: '6px 14px',
        width: '100%',
        boxSizing: 'border-box',
      }}
    >
      <button
        ref={objectiveRef}
        type="button"
        data-guide-target="chat_objective"
        onClick={onObjectiveClick}
        className="ai-pressable ai-pressable-hover"
        style={{
          height: '36px',
          padding: '0 12px',
          borderRadius: '14px',
          border: `1px solid ${objectiveAccent}${isDark ? '73' : '80'}`,
          background: isDark ? 'rgba(24,26,40,0.85)' : 'rgba(235,245,255,0.85)',
          color: objectiveAccent,
          cursor: 'pointer',
          flexShrink: 0,
        }}
      >
        <GameText size={12} bold color={objectiveAccent} maxLines={1}>
          هدف مرحله
        </GameText>
      </button>

      <button
        type="button"
        onClick={onHeaderClick}
        className="ai-pressable ai-pressable-hover"
        style={{
          flex: 1,
          height: '42px',
          minWidth: 0,
          borderRadius: '18px',
          border: `1px solid ${palette.specularBorder}`,
          background: palette.glassPanel,
          color: 'var(--game-text-primary)',
          cursor: 'pointer',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '1px',
          padding: '2px 10px',
        }}
      >
        <GameText size={13} bold maxLines={1}>
          {stage?.titleFa ?? 'مکالمه انگلیسی'}
        </GameText>
        {userLevel ? (
          <GameText size={11} color="var(--game-text-secondary)" maxLines={1}>
            سطح{' '}
            <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>
              {userLevel}
            </span>
          </GameText>
        ) : null}
      </button>

      <div style={{ width: isFinishing ? '104px' : '68px', flexShrink: 0 }}>
        <GameButton
          text={isFinishing ? 'در حال بررسی' : 'پایان'}
          variant="gold"
          onClick={onFinishConversationClick}
          disabled={isFinishing || stage === null}
          loading={isFinishing}
          height={36}
          textSize={12}
          fullWidth
        />
      </div>
    </div>
  );
}

/** Formats a turn count with Persian digits for the hidden progress HUD. */
export function formatTurnsProgress(turnsCount: number, maxTurns: number): string {
  const safeMax = Math.max(1, maxTurns);
  return `پیشرفت گفتگو: ${toFaDigits(Math.min(turnsCount, safeMax))} از ${toFaDigits(safeMax)} پیام`;
}
