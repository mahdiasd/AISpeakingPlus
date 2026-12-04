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
 * streaming, an expandable RTL translation, and a 4-action row (play/stop, translate,
 * dictionary, copy).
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
    <div dir="ltr" style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', width: '100%' }}>
      <GameAvatar name={characterName} imageUrl={characterAvatarUrl} size={36} ringColor="var(--game-stroke)" />

      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', maxWidth: 'min(520px, 82vw)' }}>
        <div
          style={{
            padding: '10px 14px',
            borderRadius: '6px 20px 20px 20px',
            background: 'var(--game-panel-raised)',
            border: '1px solid var(--game-stroke)',
            boxShadow: '0 6px 18px rgba(0,0,0,0.12)',
          }}
        >
          {visibleText.length === 0 ? (
            <TypingDots />
          ) : (
            <>
              <GameText size={14} lineHeight={21} latin dir="ltr">
                {visibleText}
              </GameText>
              {showTranslation && hasTranslation ? (
                <div dir="rtl" style={{ marginTop: '8px' }}>
                  <div style={{ height: '1px', background: 'var(--game-stroke)', marginBottom: '6px' }} />
                  <GameText size={13} lineHeight={20} color="var(--game-text-secondary)">
                    {chat.translatedMessage}
                  </GameText>
                </div>
              ) : null}
            </>
          )}
        </div>

        {chat.message.trim().length > 0 ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }} dir="ltr">
            <ActionChip
              onClick={chat.voiceState === 'Playing' ? onStopVoice : chat.audioUrl ? onPlayVoice : undefined}
              disabled={!chat.audioUrl}
              active={chat.voiceState === 'Playing'}
            >
              {chat.voiceState === 'Playing' ? (
                <>
                  <PauseIcon style={{ width: '13px', height: '13px', color: '#0A84FF' }} />
                  <Equalizer />
                </>
              ) : (
                <>
                  <PlayIcon style={{ width: '13px', height: '13px', color: chat.audioUrl ? '#0A84FF' : 'var(--game-text-muted)' }} />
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
                  color: hasTranslation ? '#0A84FF' : 'var(--game-text-muted)',
                }}
              />
              <GameText
                size={12}
                bold={showTranslation && hasTranslation}
                color={
                  showTranslation && hasTranslation
                    ? '#0A84FF'
                    : hasTranslation
                      ? 'var(--game-text-primary)'
                      : 'var(--game-text-muted)'
                }
              >
                ترجمه
              </GameText>
            </ActionChip>

            <ActionChip onClick={() => onOpenDictionary(chat.message)}>
              <SpellCheckIcon style={{ width: '13px', height: '13px', color: '#0A84FF' }} />
              <GameText size={12}>دیکشنری</GameText>
            </ActionChip>

            <button
              type="button"
              aria-label={copied ? 'کپی شد' : 'کپی'}
              onClick={handleCopy}
              className="ai-pressable"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: '30px',
                height: '30px',
                borderRadius: '9999px',
                border: `1px solid ${copied ? 'rgba(10,132,255,0.65)' : 'var(--game-stroke)'}`,
                background: 'var(--game-panel-raised)',
                color: copied ? '#0A84FF' : 'var(--game-text-secondary)',
                cursor: 'pointer',
              }}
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
}: {
  readonly children: ReactNode;
  readonly onClick?: () => void;
  readonly disabled?: boolean;
  readonly active?: boolean;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={disabled ? undefined : 'ai-pressable'}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '4px',
        minHeight: '30px',
        padding: '5px 8px',
        borderRadius: '9999px',
        border: `${active ? '1.5px' : '1px'} solid ${
          active ? 'rgba(10,132,255,0.65)' : 'var(--game-stroke)'
        }`,
        background: 'var(--game-panel-raised)',
        opacity: disabled ? 0.42 : 1,
        cursor: disabled ? 'default' : 'pointer',
      }}
    >
      {children}
    </button>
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
            background: 'linear-gradient(180deg, #0A84FF, #5E5CE6)',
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
            width: '10px',
            height: '10px',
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
