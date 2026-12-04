import type { Stage } from '@aispeaking/domain';
import { GameButton, GameText, toFaDigits } from '@aispeaking/ui';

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
 * 2026 Apple Liquid Glass HUD toolbar: a frosted objective chip, a centered glass
 * stage/level capsule, and a compact Gold finish CTA.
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
  const objectiveAccent = isDark ? '#64D2FF' : '#0369A1';

  return (
    <div dir="ltr" className="chat-toolbar">
      <button
        ref={objectiveRef}
        type="button"
        data-guide-target="chat_objective"
        onClick={onObjectiveClick}
        className="chat-toolbar__objective ai-pressable"
      >
        <GameText size={12} bold color={objectiveAccent} maxLines={1}>
          هدف مرحله
        </GameText>
      </button>

      <button
        type="button"
        onClick={onHeaderClick}
        className="chat-toolbar__capsule ai-pressable"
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

      <div style={{ width: isFinishing ? '104px' : '70px', flexShrink: 0 }}>
        <GameButton
          text={isFinishing ? 'در حال بررسی' : 'پایان'}
          variant="gold"
          onClick={onFinishConversationClick}
          disabled={isFinishing || stage === null}
          loading={isFinishing}
          height={38}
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
