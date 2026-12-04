import type { ChatUserMessage } from '@aispeaking/domain';
import { GameChip, GameText, RefreshIcon, SpellCheckIcon } from '@aispeaking/ui';
import { useIsDarkTheme } from '../theme.js';

export interface UserChatItemProps {
  readonly chat: ChatUserMessage;
  readonly onRetry?: () => void;
}

/**
 * 2026 Apple Liquid Glass user message bubble with a straddling grammar badge and a
 * Champagne Gold grammar tip card connected via a curved dashed line.
 */
export function UserChatItem({ chat, onRetry = () => {} }: UserChatItemProps) {
  const status = chat.status;
  const isDark = useIsDarkTheme();
  const showBadge = status.kind === 'sending' || status.kind === 'answered';
  const hasGrammarError = status.kind === 'answered' && status.hasGrammarError;

  return (
    <div
      dir="ltr"
      style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', width: '100%' }}
    >
      <div style={{ position: 'relative', paddingBottom: showBadge ? '12px' : 0 }}>
        <div
          className="chat-user-bubble"
          style={{
            maxWidth: 'min(440px, 82vw)',
            padding: '10px 14px',
            borderRadius: '20px 6px 20px 20px',
            background:
              'linear-gradient(135deg, rgba(10,132,255,0.86), rgba(94,92,230,0.86))',
            border: '1px solid rgba(255,255,255,0.22)',
            boxShadow: '0 8px 22px rgba(10,132,255,0.24)',
          }}
        >
          <GameText size={14} lineHeight={21} latin dir="ltr" color="#FFFFFF">
            {chat.message}
          </GameText>
        </div>

        {showBadge ? (
          <div
            data-testid="user-grammar-badge"
            style={{
              position: 'absolute',
              right: '10px',
              bottom: 0,
              transform: 'translateY(50%)',
            }}
          >
            {status.kind === 'sending' ? (
              <GrammarLoadingBadge />
            ) : status.hasGrammarError ? (
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                  padding: '4px 9px',
                  borderRadius: '9999px',
                  background: 'rgba(36,31,26,0.94)',
                  border: '1px solid rgba(255,214,10,0.6)',
                }}
              >
                <SpellCheckIcon style={{ width: '13px', height: '13px', color: '#FFD60A' }} />
                <GameText size={11} bold color="#FFD60A">
                  نکته گرامری
                </GameText>
              </span>
            ) : (
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                  padding: '4px 9px',
                  borderRadius: '9999px',
                  background: 'rgba(15,36,24,0.94)',
                  border: '1px solid rgba(100,210,255,0.65)',
                }}
              >
                <CheckGlyph />
                <GameText size={11} bold color="#64D2FF">
                  گرامرت درسته!
                </GameText>
              </span>
            )}
          </div>
        ) : null}
      </div>

      {hasGrammarError ? (
        <div dir="ltr" style={{ display: 'flex', alignItems: 'flex-start' }}>
          <GrammarTipCard
            feedback={status.grammar}
            correctedSentence={status.correctedSentence}
            isDark={isDark}
          />
          <CurvedDashLine />
        </div>
      ) : null}

      {status.kind === 'failed' ? (
        <div style={{ direction: 'rtl', paddingTop: '6px' }}>
          <GameChip
            text="ارسال نشد؛ دوباره تلاش کن"
            icon={<RefreshIcon style={{ width: '14px', height: '14px' }} />}
            accent="coral"
            onClick={onRetry}
          />
        </div>
      ) : null}
    </div>
  );
}

/** Curved dashed gold line connecting the user bubble badge to the grammar tip card. */
export function CurvedDashLine() {
  return (
    <svg
      width={24}
      height={32}
      viewBox="0 0 24 32"
      fill="none"
      aria-hidden="true"
      style={{ marginInlineStart: '6px', marginTop: '16px', flexShrink: 0 }}
    >
      <path
        d="M23 1 C23 18, 11 31, 1 31"
        stroke="#FFD60A"
        strokeWidth="2"
        strokeLinecap="round"
        strokeDasharray="5 4"
      />
    </svg>
  );
}

function GrammarLoadingBadge() {
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '5px',
        padding: '4px 9px',
        borderRadius: '9999px',
        background: 'rgba(21,25,40,0.94)',
        border: '1px solid rgba(10,132,255,0.5)',
      }}
    >
      <span className="ai-spinner" style={{ width: '11px', height: '11px', display: 'inline-block' }}>
        <svg viewBox="0 0 24 24" width={11} height={11} aria-hidden="true">
          <circle cx="12" cy="12" r="9" stroke="rgba(255,255,255,0.25)" strokeWidth="3" fill="none" />
          <path d="M12 3 a9 9 0 0 1 9 9" stroke="#0A84FF" strokeWidth="3" fill="none" strokeLinecap="round" />
        </svg>
      </span>
      <GameText size={10.5} color="rgba(255,255,255,0.92)">
        بررسی گرامر…
      </GameText>
    </span>
  );
}

function CheckGlyph() {
  return (
    <svg viewBox="0 0 24 24" width={13} height={13} aria-hidden="true">
      <path d="M9 16.2 5.5 12.7 4.1 14.1 9 19 20.3 7.7 18.9 6.3Z" fill="#64D2FF" />
    </svg>
  );
}

function GrammarTipCard({
  feedback,
  correctedSentence,
  isDark,
}: {
  readonly feedback: string;
  readonly correctedSentence: string | null;
  readonly isDark: boolean;
}) {
  const hasCorrected = correctedSentence != null && correctedSentence.trim().length > 0;
  const palette = isDark
    ? {
        background: 'rgba(30, 28, 26, 0.88)',
        border: '1px solid rgba(255, 214, 10, 0.50)',
        label: '#FFD60A',
        corrected: '#FFFFFF',
        explanation: 'rgba(255, 255, 255, 0.85)',
      }
    : {
        background: '#FFFBEB',
        border: '1px solid rgba(180, 83, 9, 0.45)',
        label: '#B45309',
        corrected: '#111318',
        explanation: '#4B5563',
      };

  return (
    <div
      dir="rtl"
      style={{
        maxWidth: '280px',
        display: 'flex',
        flexDirection: 'column',
        gap: '6px',
        padding: '10px 14px',
        borderRadius: '16px',
        background: palette.background,
        border: palette.border,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
        <SpellCheckIcon style={{ width: '15px', height: '15px', color: palette.label }} />
        <GameText size={12} bold color={palette.label}>
          نکته گرامری
        </GameText>
      </div>
      {hasCorrected ? (
        <GameText size={13} bold lineHeight={20} latin dir="ltr" color={palette.corrected}>
          {correctedSentence}
        </GameText>
      ) : null}
      {feedback.trim().length > 0 ? (
        <GameText size={12} lineHeight={19} align="justify" color={palette.explanation}>
          {feedback}
        </GameText>
      ) : !hasCorrected ? (
        <GameText size={12} lineHeight={19} color={palette.explanation}>
          این جمله یه نکته گرامری کوچیک داره:
        </GameText>
      ) : null}
    </div>
  );
}
