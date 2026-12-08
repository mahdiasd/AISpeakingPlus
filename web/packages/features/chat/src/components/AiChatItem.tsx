import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { ChatAiMessage } from '@aispeaking/domain';
import { GameAvatar, GameText, CopyIcon, PauseIcon, PlayIcon, SpellCheckIcon, TranslateIcon } from '@aispeaking/ui';

export interface AiChatItemProps {
  readonly chat: ChatAiMessage;
  readonly characterName: string;
  readonly characterAvatarUrl: string | null;
  readonly isStreaming?: boolean;
  readonly onPlayVoice?: () => void;
  readonly onStopVoice?: () => void;
  readonly onCopied?: () => void;
  readonly onOpenDictionary?: (sentence: string) => void;
}

/**
 * 2026 Apple Liquid Glass AI message bubble: progressive typewriter reveal during
 * streaming, an expandable RTL translation, and a 4-action glass pill row.
 */
export function AiChatItem({
  chat,
  characterName,
  characterAvatarUrl,
  isStreaming = false,
  onPlayVoice = () => {},
  onStopVoice = () => {},
  onCopied = () => {},
  onOpenDictionary = () => {},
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

  // Typewriter reveal while the AI is streaming.
  useEffect(() => {
    if (!isStreaming) {
      setDisplayedLength(chat.message.length);
      return undefined;
    }
    const interval = setInterval(() => {
      setDisplayedLength((prev) => {
        const target = messageRef.current.length;
        if (prev >= target) return target;
        const remaining = target - prev;
        const step = remaining > 50 ? 4 : remaining > 20 ? 2 : 1;
        return Math.min(prev + step, target);
      });
    }, 18);
    return () => clearInterval(interval);
  }, [chat.uid, isStreaming, chat.message.length]);

  useEffect(() => {
    if (!copied) return undefined;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  const visibleText = displayedLength >= chat.message.length ? chat.message : chat.message.slice(0, displayedLength);
  const accentColor = 'var(--chat-chip-accent, #0A84FF)';

  const handleCopy = () => {
    try {
      void navigator.clipboard?.writeText(chat.message);
    } catch {
      // clipboard may be unavailable; still show feedback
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
          <GameText size={11.5} color="var(--game-text-secondary)" latin dir="ltr" style={{ paddingInlineStart: '4px' }}>
            {characterName}
          </GameText>
        ) : null}

        <div className={isPlaying ? 'chat-ai-bubble chat-ai-bubble--speaking' : 'chat-ai-bubble'}>
          {visibleText.length === 0 ? (
            <TypingDots />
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
              onClick={isPlaying ? onStopVoice : canPlayOrRetry ? onPlayVoice : undefined}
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
                  <PauseIcon style={{ width: '13px', height: '13px', color: accentColor }} />
                  <Equalizer />
                </>
              ) : isAudioLoading ? (
                <>
                  <AudioLoadingSpinner />
                  <GameText size={12} color={accentColor}>
                    آماده‌سازی صدا
                  </GameText>
                </>
              ) : isAudioFailed ? (
                <>
                  <AudioFailedGlyph />
                  <GameText size={12} color="#FF453A">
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
                  color: hasTranslation ? accentColor : 'var(--game-text-muted)',
                }}
              />
              <GameText
                size={12}
                bold={showTranslation && hasTranslation}
                color={
                  showTranslation && hasTranslation
                    ? accentColor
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
              onClick={handleCopy}
              className={copied ? 'chat-copy-btn ai-pressable chat-copy-btn--copied' : 'chat-copy-btn ai-pressable'}
            >
              {copied ? <CheckGlyph /> : <CopyIcon style={{ width: '13px', height: '13px' }} />}
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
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
    <svg viewBox="0 0 24 24" width={13} height={13} fill="none" aria-hidden="true" style={{ color: '#FF453A' }}>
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
            background: 'linear-gradient(180deg, #38BDF8, #0A84FF)',
            animationDelay: `${phase * 110}ms`,
          }}
        />
      ))}
    </span>
  );
}

function TypingDots() {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '4px' }} data-testid="ai-typing-dots">
      {[0, 1, 2, 3].map((index) => (
        <span
          key={index}
          className="ai-typing-dot"
          style={{
            display: 'block',
            width: '9px',
            height: '9px',
            borderRadius: '9999px',
            background: '#38BDF8',
            animationDelay: `${index * 130}ms`,
          }}
        />
      ))}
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
