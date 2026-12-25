import { memo, useEffect, useRef, useState, type ReactNode } from 'react';
import type { ChatAiMessage } from '@aispeaking/domain';
import { GameAvatar, GameText, TextShimmer, CopyIcon, PauseIcon, PlayIcon, SpellCheckIcon, TranslateIcon } from '@aispeaking/ui';

export interface AiChatItemProps {
  readonly chat: ChatAiMessage;
  readonly characterName: string;
  readonly characterAvatarUrl: string | null;
  readonly isStreaming?: boolean;
  /** Receives the message uid so the parent can pass one stable callback to every row. */
  readonly onPlayVoice?: (uid: string) => void;
  readonly onStopVoice?: (uid: string) => void;
  readonly onCopied?: () => void;
  readonly onCopyFailed?: () => void;
  readonly onOpenDictionary?: (sentence: string) => void;
}

/**
 * 2026 Apple Liquid Glass AI message bubble: progressive typewriter reveal during
 * streaming, an expandable RTL translation, and a 4-action glass pill row.
 */
export const AiChatItem = memo(function AiChatItem({
  chat,
  characterName,
  characterAvatarUrl,
  isStreaming = false,
  onPlayVoice = noopWithUid,
  onStopVoice = noopWithUid,
  onCopied = noop,
  onCopyFailed = noop,
  onOpenDictionary = noopWithSentence,
}: AiChatItemProps) {
  const [showTranslation, setShowTranslation] = useState(false);
  const [copied, setCopied] = useState(false);
  const [displayedLength, setDisplayedLength] = useState(isStreaming ? 0 : chat.message.length);
  const messageRef = useRef(chat.message);
  messageRef.current = chat.message;

  const hasTranslation = chat.translatedMessage != null && chat.translatedMessage.trim().length > 0;
  const isPlaying = chat.voiceState === 'Playing';
  const isAudioLoading = chat.voiceState === 'Loading';
  const isAudioFailed = chat.voiceState === 'Failed';
  const canPlayOrRetry = Boolean(chat.audioUrl) || isAudioFailed;

  // Typewriter reveal. Whether it must tick is derived while rendering (a primitive), so the
  // loop is created once per run instead of being rebuilt on every streamed chunk, and it
  // keeps running after streaming ends until the visible text has caught up (no jump on `text_done`).
  // Driven by `requestAnimationFrame` with an 18ms cadence so steps stay synced to display vsync.
  const needsTypewriter = isStreaming || displayedLength < chat.message.length;
  useEffect(() => {
    if (!needsTypewriter) return undefined;
    if (typeof requestAnimationFrame !== 'function' || typeof cancelAnimationFrame !== 'function') {
      const interval = setInterval(() => {
        setDisplayedLength((prev) => {
          const target = messageRef.current.length;
          if (prev >= target) return prev;
          const remaining = target - prev;
          const step = remaining > 50 ? 4 : remaining > 20 ? 2 : 1;
          return Math.min(prev + step, target);
        });
      }, 18);
      return () => clearInterval(interval);
    }

    const STEP_INTERVAL_MS = 18;
    let rafId = 0;
    let cancelled = false;
    let lastTick: number | null = null;

    const tick = (now: number) => {
      if (cancelled) return;
      if (lastTick === null) lastTick = now - STEP_INTERVAL_MS;
      const elapsed = now - lastTick;
      if (elapsed >= STEP_INTERVAL_MS) {
        const steps = Math.min(Math.floor(elapsed / STEP_INTERVAL_MS), 8);
        lastTick = now - (elapsed % STEP_INTERVAL_MS);
        setDisplayedLength((prev) => {
          const target = messageRef.current.length;
          if (prev >= target) return prev;
          let next = prev;
          for (let i = 0; i < steps && next < target; i += 1) {
            const remaining = target - next;
            const step = remaining > 50 ? 4 : remaining > 20 ? 2 : 1;
            next = Math.min(next + step, target);
          }
          return next;
        });
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
    };
  }, [needsTypewriter]);

  useEffect(() => {
    if (!copied) return undefined;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  const visibleText = displayedLength >= chat.message.length ? chat.message : chat.message.slice(0, displayedLength);
  const accentColor = 'var(--chat-chip-accent, #0A84FF)';
  const activeFg = 'var(--chat-chip-active-fg, #E0F5FF)';
  const loadingFg = 'var(--chat-chip-loading-fg, #BAE6FD)';
  const errorFg = 'var(--chat-chip-error-fg, #FECACA)';

  const handleCopy = async () => {
    const copiedOk = await copyTextToClipboard(chat.message);
    if (!copiedOk) {
      // Permission denied / insecure context: report the failure instead of claiming success.
      onCopyFailed();
      return;
    }
    setCopied(true);
    onCopied();
  };

  return (
    <div dir="ltr" style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', width: '100%' }}>
      <GameAvatar
        name={characterName}
        imageUrl={characterAvatarUrl}
        size={36}
        ringColor={isPlaying ? '#38BDF8' : 'var(--game-stroke)'}
      />

      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', maxWidth: 'min(520px, 82vw)' }}>
        {characterName.trim().length > 0 ? (
          <GameText size={11.5} color="var(--chat-sender-name-fg, var(--game-text-secondary))" latin dir="ltr" style={{ paddingInlineStart: '4px' }}>
            {characterName}
          </GameText>
        ) : null}

        <div className={isPlaying ? 'chat-ai-bubble chat-ai-bubble--speaking' : 'chat-ai-bubble'}>
          {visibleText.length === 0 ? (
            <AiThinkingStatus characterName={characterName} />
          ) : (
            <>
              <GameText size={14.5} lineHeight={23} latin dir="ltr">
                {visibleText}
              </GameText>
              {showTranslation && hasTranslation ? (
                <div dir="rtl" className="chat-ai-translation">
                  <GameText size={13} lineHeight={21} color="var(--game-text-secondary)">
                    {chat.translatedMessage}
                  </GameText>
                </div>
              ) : null}
            </>
          )}
        </div>

        {chat.message.trim().length > 0 ? (
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '6px' }} dir="ltr">
            <ActionChip
              onClick={
                isPlaying
                  ? () => onStopVoice(chat.uid)
                  : canPlayOrRetry
                    ? () => onPlayVoice(chat.uid)
                    : undefined
              }
              disabled={isAudioLoading || !canPlayOrRetry}
              active={isPlaying}
              variant={isAudioLoading ? 'loading' : isAudioFailed ? 'error' : 'default'}
              ariaLabel={
                isPlaying
                  ? 'توقف پخش'
                  : isAudioLoading
                    ? 'در حال آماده‌سازی صدا'
                    : isAudioFailed
                      ? 'صدا نرسید، تلاش مجدد'
                      : 'پخش'
              }
            >
              {isPlaying ? (
                <>
                  <PauseIcon style={{ width: '13px', height: '13px', color: activeFg }} />
                  <Equalizer />
                </>
              ) : isAudioLoading ? (
                <>
                  <AudioLoadingSpinner />
                  <GameText size={12} bold color={loadingFg}>
                    آماده‌سازی صدا
                  </GameText>
                </>
              ) : isAudioFailed ? (
                <>
                  <AudioFailedGlyph />
                  <GameText size={12} bold color={errorFg}>
                    صدا نرسید
                  </GameText>
                </>
              ) : (
                <>
                  <PlayIcon style={{ width: '13px', height: '13px', color: chat.audioUrl ? accentColor : 'var(--game-text-muted)' }} />
                  <GameText size={12} color={chat.audioUrl ? 'var(--game-text-primary)' : 'var(--game-text-muted)'}>
                    پخش
                  </GameText>
                </>
              )}
            </ActionChip>

            <ActionChip
              onClick={hasTranslation ? () => setShowTranslation((prev) => !prev) : undefined}
              disabled={!hasTranslation}
              active={showTranslation && hasTranslation}
            >
              <TranslateIcon
                style={{
                  width: '13px',
                  height: '13px',
                  color:
                    showTranslation && hasTranslation
                      ? activeFg
                      : hasTranslation
                        ? accentColor
                        : 'var(--game-text-muted)',
                }}
              />
              <GameText
                size={12}
                bold={showTranslation && hasTranslation}
                color={
                  showTranslation && hasTranslation
                    ? activeFg
                    : hasTranslation
                      ? 'var(--game-text-primary)'
                      : 'var(--game-text-muted)'
                }
              >
                ترجمه
              </GameText>
            </ActionChip>

            <ActionChip onClick={() => onOpenDictionary(chat.message)}>
              <SpellCheckIcon style={{ width: '13px', height: '13px', color: accentColor }} />
              <GameText size={12}>دیکشنری</GameText>
            </ActionChip>

            <button
              type="button"
              aria-label={copied ? 'کپی شد' : 'کپی'}
              onClick={() => void handleCopy()}
              className={copied ? 'chat-copy-btn ai-pressable chat-copy-btn--copied' : 'chat-copy-btn ai-pressable'}
            >
              {copied ? <CheckGlyph /> : <CopyIcon style={{ width: '13px', height: '13px' }} />}
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
});

function noop(): void {}
function noopWithUid(_uid: string): void {}
function noopWithSentence(_sentence: string): void {}

async function copyTextToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to execCommand fallback when Clipboard API permission is denied.
    }
  }
  if (typeof document !== 'undefined' && typeof document.execCommand === 'function') {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    textarea.style.pointerEvents = 'none';
    document.body.appendChild(textarea);
    textarea.select();
    try {
      return document.execCommand('copy');
    } catch {
      return false;
    } finally {
      document.body.removeChild(textarea);
    }
  }
  return false;
}

function ActionChip({
  children,
  onClick,
  disabled = false,
  active = false,
  variant = 'default',
  ariaLabel,
}: {
  readonly children: ReactNode;
  readonly onClick?: () => void;
  readonly disabled?: boolean;
  readonly active?: boolean;
  readonly variant?: 'default' | 'loading' | 'error';
  readonly ariaLabel?: string;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      aria-label={ariaLabel}
      className={[
        'chat-action-chip',
        active && 'chat-action-chip--active',
        variant === 'loading' && 'chat-action-chip--loading',
        variant === 'error' && 'chat-action-chip--error',
        !disabled && 'ai-pressable',
      ]
        .filter(Boolean)
        .join(' ')}
      style={{
        opacity: disabled && variant === 'default' ? 0.42 : 1,
        cursor: disabled ? 'default' : 'pointer',
      }}
    >
      {children}
    </button>
  );
}

function AudioLoadingSpinner() {
  return (
    <span className="chat-audio-spinner" aria-hidden="true">
      <svg viewBox="0 0 24 24" width={13} height={13} fill="none">
        <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.22" strokeWidth="2.4" />
        <path
          d="M12 3a9 9 0 0 1 9 9"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      </svg>
    </span>
  );
}

function AudioFailedGlyph() {
  return (
    <svg viewBox="0 0 24 24" width={13} height={13} fill="none" aria-hidden="true" style={{ color: 'var(--chat-chip-error-fg, #FECACA)' }}>
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.8" />
      <path d="M12 8v5" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
      <circle cx="12" cy="16.2" r="1" fill="currentColor" />
    </svg>
  );
}

function Equalizer() {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '2px', height: '13px' }} aria-hidden="true">
      {[0, 1, 2, 3, 1].map((phase, index) => (
        <span
          key={index}
          className="ai-eq-bar"
          style={{
            display: 'block',
            width: '2px',
            height: '13px',
            borderRadius: '1px',
            background: 'var(--chat-chip-eq-bg, linear-gradient(180deg, #E0F5FF, #7DD3FC))',
            animationDelay: `${phase * 110}ms`,
          }}
        />
      ))}
    </span>
  );
}

export function AiThinkingStatus({ characterName: _characterName }: { readonly characterName: string }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', padding: '2px 0' }} data-testid="ai-typing-dots">
      <TextShimmer dir="ltr" className="font-latin text-[14px] font-light tracking-tight">
        Let me think...
      </TextShimmer>
    </div>
  );
}

function CheckGlyph() {
  return (
    <svg viewBox="0 0 24 24" width={13} height={13} aria-hidden="true">
      <path d="M9 16.2 5.5 12.7 4.1 14.1 9 19 20.3 7.7 18.9 6.3Z" fill="currentColor" />
    </svg>
  );
}
