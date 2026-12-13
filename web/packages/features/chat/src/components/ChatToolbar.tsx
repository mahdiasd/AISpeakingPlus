import type { Stage } from '@aispeaking/domain';
import { AppBackButton, GameText, toFaDigits } from '@aispeaking/ui';

export interface ChatToolbarProps {
  readonly stage: Stage | null;
  readonly userLevel: string | null;
  readonly turnsCount: number;
  readonly isFinishing: boolean;
  /** True while an AI turn is still being produced; finishing then would grade a truncated transcript. */
  readonly isTurnInFlight?: boolean;
  /** Top-right (RTL start) back button; opens the exit confirmation. */
  readonly onBackClick?: () => void;
  readonly onObjectiveClick: () => void;
  readonly onHeaderClick: () => void;
  readonly onFinishConversationClick: () => void;
  readonly isDark: boolean;
  readonly objectiveRef?: (node: HTMLButtonElement | null) => void;
}

/**
 * 2026 Apple Liquid Glass HUD toolbar: a frosted objective pill, a centered glass
 * stage/level capsule, and a compact Gold Liquid Glass finish pill.
 */
export function ChatToolbar({
  stage,
  userLevel,
  isFinishing,
  isTurnInFlight = false,
  onBackClick,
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
        <TargetGlyph color={objectiveAccent} />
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
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
            <GameText size={11} color="var(--game-text-secondary)" maxLines={1}>
              سطح{' '}
              <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>
                {userLevel}
              </span>
            </GameText>
            <ChevronDownGlyph />
          </div>
        ) : null}
      </button>

      <button
        type="button"
        onClick={onFinishConversationClick}
        disabled={isFinishing || stage === null || isTurnInFlight}
        className="chat-toolbar__finish ai-pressable"
        style={{ minWidth: isFinishing ? '108px' : '74px' }}
      >
        {isFinishing ? (
          <span
            aria-hidden="true"
            style={{
              width: '13px',
              height: '13px',
              borderRadius: '9999px',
              border: '2px solid rgba(26, 18, 0, 0.25)',
              borderTopColor: '#1A1200',
              display: 'inline-block',
              animation: 'chatAudioSpin 0.8s linear infinite',
            }}
          />
        ) : null}
        <GameText size={12} bold color="#1A1200" maxLines={1}>
          {isFinishing ? 'در حال بررسی' : 'پایان'}
        </GameText>
      </button>

      {onBackClick ? (
        <AppBackButton onClick={onBackClick} ariaLabel="بازگشت" size={40} iconSize={17} />
      ) : null}
    </div>
  );
}

function TargetGlyph({ color }: { readonly color: string }) {
  return (
    <svg viewBox="0 0 24 24" width={14} height={14} fill="none" aria-hidden="true" style={{ color, flexShrink: 0 }}>
      <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="12" cy="12" r="1.4" fill="currentColor" />
    </svg>
  );
}

function ChevronDownGlyph() {
  return (
    <svg viewBox="0 0 24 24" width={11} height={11} fill="none" aria-hidden="true" style={{ opacity: 0.65 }}>
      <path d="m6 9 6 6 6-6" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Formats a turn count with Persian digits for the hidden progress HUD. */
export function formatTurnsProgress(turnsCount: number, maxTurns: number): string {
  const safeMax = Math.max(1, maxTurns);
  return `پیشرفت گفتگو: ${toFaDigits(Math.min(turnsCount, safeMax))} از ${toFaDigits(safeMax)} پیام`;
}
