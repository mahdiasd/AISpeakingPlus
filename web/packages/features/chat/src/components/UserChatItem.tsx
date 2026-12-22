import { memo } from 'react';
import type { ChatUserMessage } from '@aispeaking/domain';
import { GameText, RefreshIcon, SpellCheckIcon } from '@aispeaking/ui';

export interface UserChatItemProps {
  readonly chat: ChatUserMessage;
  readonly onRetry?: (uid: string) => void;
}

/**
 * 2026 Apple Liquid Glass user message bubble with a luminous Azure-Indigo glass surface,
 * theme-aware straddling grammar badge, and a frosted grammar tip card.
 */
export const UserChatItem = memo(function UserChatItem({ chat, onRetry = noopRetry }: UserChatItemProps) {
  const status = chat.status;
  const showBadge = status.kind === 'sending' || status.kind === 'answered';
  const hasGrammarError = status.kind === 'answered' && status.hasGrammarError;

  return (
    <div
      dir="ltr"
      style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', width: '100%' }}
    >
      <div style={{ position: 'relative', paddingBottom: showBadge ? '14px' : 0 }}>
        <div className="chat-user-bubble">
          <GameText size={14.5} lineHeight={23} latin dir="ltr" color="#FFFFFF">
            {chat.message}
          </GameText>
        </div>

        {showBadge ? (
          <div
            data-testid="user-grammar-badge"
            style={{
              position: 'absolute',
              right: '12px',
              bottom: 0,
              transform: 'translateY(50%)',
            }}
          >
            {status.kind === 'sending' ? (
              <GrammarLoadingBadge />
            ) : status.hasGrammarError ? (
              <span className="chat-grammar-badge chat-grammar-badge--warn">
                <SpellCheckIcon style={{ width: '13px', height: '13px', color: 'currentColor' }} />
                <GameText size={11} bold color="currentColor">
                  نکته گرامری
                </GameText>
              </span>
            ) : (
              <span className="chat-grammar-badge chat-grammar-badge--ok">
                <CheckGlyph />
                <GameText size={11} bold color="currentColor">
                  گرامرت درسته!
                </GameText>
              </span>
            )}
          </div>
        ) : null}
      </div>

      {hasGrammarError ? (
        <div dir="ltr" style={{ display: 'flex', alignItems: 'flex-start', marginTop: '2px' }}>
          <GrammarTipCard
            feedback={status.grammar}
            correctedSentence={status.correctedSentence}
          />
          <CurvedDashLine />
        </div>
      ) : null}

      {status.kind === 'failed' ? (
        <div className="chat-msg-error" dir="rtl">
          <button
            type="button"
            className="chat-msg-error__retry ai-pressable"
            onClick={() => onRetry(chat.uid)}
          >
            <RefreshIcon style={{ width: '13px', height: '13px' }} />
            <span>ارسال نشد؛ دوباره تلاش کن</span>
          </button>
          {status.reason ? (
            <div role="alert" className="chat-msg-error__reason">
              <GameText size={11.5} lineHeight={18} color="var(--chat-error-note-fg, #FF6961)">
                {status.reason}
              </GameText>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
});

function noopRetry(_uid: string): void {}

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
        stroke="var(--chat-grammar-dash, #FFD60A)"
        strokeWidth="2"
        strokeLinecap="round"
        strokeDasharray="5 4"
      />
    </svg>
  );
}

function GrammarLoadingBadge() {
  return (
    <span className="chat-grammar-badge chat-grammar-badge--loading">
      <span className="ai-spinner" style={{ width: '11px', height: '11px', display: 'inline-block' }}>
        <svg viewBox="0 0 24 24" width={11} height={11} aria-hidden="true">
          <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity={0.25} strokeWidth="3" fill="none" />
          <path d="M12 3 a9 9 0 0 1 9 9" stroke="currentColor" strokeWidth="3" fill="none" strokeLinecap="round" />
        </svg>
      </span>
      <GameText size={10.5} color="currentColor">
        بررسی گرامر…
      </GameText>
    </span>
  );
}

function CheckGlyph() {
  return (
    <svg viewBox="0 0 24 24" width={13} height={13} aria-hidden="true">
      <path d="M9 16.2 5.5 12.7 4.1 14.1 9 19 20.3 7.7 18.9 6.3Z" fill="currentColor" />
    </svg>
  );
}

function GrammarTipCard({
  feedback,
  correctedSentence,
}: {
  readonly feedback: string;
  readonly correctedSentence: string | null;
}) {
  const hasCorrected = correctedSentence != null && correctedSentence.trim().length > 0;

  return (
    <div dir="rtl" className="chat-grammar-card">
      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
        <SpellCheckIcon style={{ width: '15px', height: '15px', color: 'var(--chat-grammar-label, #FFD60A)' }} />
        <GameText size={12} bold color="var(--chat-grammar-label, #FFD60A)">
          نکته گرامری
        </GameText>
      </div>
      {hasCorrected ? (
        <GameText size={13.5} bold lineHeight={21} latin dir="ltr" color="var(--chat-grammar-corrected, #FFFFFF)">
          {correctedSentence}
        </GameText>
      ) : null}
      {feedback.trim().length > 0 ? (
        <GameText size={12} lineHeight={20} align="justify" color="var(--chat-grammar-explanation, rgba(255,255,255,0.85))">
          {feedback}
        </GameText>
      ) : !hasCorrected ? (
        <GameText size={12} lineHeight={20} color="var(--chat-grammar-explanation, rgba(255,255,255,0.85))">
          این جمله یه نکته گرامری کوچیک داره:
        </GameText>
      ) : null}
    </div>
  );
}
