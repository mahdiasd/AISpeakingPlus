import { useEffect, useRef, type ReactNode } from 'react';
import type { SttConnectionStatus, SttEngine } from '@aispeaking/domain/models/stt';
import { EditIcon, GameText, KeyboardIcon, LampIcon, MicrophoneIcon, RefreshIcon, SendIcon, TrashIcon } from '@aispeaking/ui';
import type { ChatInputMode } from '../ChatContract.js';

export interface ChatBottomBarProps {
  readonly inputMode: ChatInputMode;
  readonly text: string;
  readonly isRecording: boolean;
  readonly isRecordingPreparing: boolean;
  readonly isModelSpeaking: boolean;
  readonly enabled: boolean;
  readonly hintsUsedCount: number;
  readonly isRequestingHint: boolean;
  /** An AI turn is still being produced (audio may still be pending): sending is paused. */
  readonly isTurnInFlight?: boolean;
  /** Non-STT feedback (English-only hint, offline) — never mixed into the STT banner. */
  readonly inputNotice?: string | null;
  readonly sttEngine: SttEngine;
  readonly sttConnectionStatus: SttConnectionStatus;
  readonly sttError?: string | null;
  readonly isSttModelReady?: boolean;
  readonly onReconnectStt: () => void;
  readonly onTextChange: (text: string) => void;
  /** Clears the text and resets any dictation in progress. */
  readonly onClearText: () => void;
  readonly onInputModeChange: (mode: ChatInputMode) => void;
  readonly onVoiceToggle: (start: boolean) => void;
  readonly onSendClick: () => void;
  readonly onHintClick: () => void;
  readonly isGuideActive: boolean;
}

/**
 * 2026 Apple Liquid Glass dockless floating footer. In VOICE mode the three controls
 * cluster near the centre using compositor-only transform gliding, and expand smoothly
 * during active recording or TEXT mode.
 */
export function ChatBottomBar(props: ChatBottomBarProps) {
  const {
    inputMode,
    text,
    isRecording,
    isRecordingPreparing,
    isModelSpeaking,
    enabled,
    hintsUsedCount,
    isRequestingHint,
    isTurnInFlight = false,
    inputNotice = null,
    sttEngine,
    sttConnectionStatus,
    sttError,
    isSttModelReady = true,
    onReconnectStt,
    onTextChange,
    onClearText,
    onInputModeChange,
    onVoiceToggle,
    onSendClick,
    onHintClick,
    isGuideActive,
  } = props;

  const isInteractive = enabled && !isModelSpeaking;
  const canSend = isInteractive && !isTurnInFlight;
  const isLiveRecordingActive = isRecording && !isRecordingPreparing;
  const visible = !isModelSpeaking || isGuideActive;
  const showConnectionWarning =
    inputMode === 'VOICE' &&
    !isModelSpeaking &&
    (Boolean(sttError) ||
      (isSttModelReady && (sttConnectionStatus === 'DISCONNECTED' || sttConnectionStatus === 'ERROR')));
  const showTranscript = text.trim().length > 0 && inputMode === 'VOICE' && !isModelSpeaking;
  const isClustered = inputMode === 'VOICE' && (!isRecording || isRecordingPreparing);

  const dockRef = useRef<HTMLDivElement>(null);
  // A hidden (translated off-screen) dock must not stay reachable by keyboard / screen readers.
  // Skipped while a field inside still has focus: `inert` would blur it and close the mobile keyboard.
  useEffect(() => {
    const node = dockRef.current;
    if (!node) return;
    const hasFocusInside = node.contains(document.activeElement);
    node.inert = !visible && !hasFocusInside;
  }, [visible]);

  const actionTarget: 'SEND' | 'KEYBOARD' | 'VOICE' =
    inputMode === 'VOICE' ? (text.trim().length > 0 ? 'SEND' : 'KEYBOARD') : text.trim().length > 0 ? 'SEND' : 'VOICE';

  return (
    <div
      ref={dockRef}
      dir="ltr"
      className="chat-dock-wrap"
      style={{
        transform: visible ? 'translateY(0)' : 'translateY(140%)',
        opacity: visible ? 1 : 0,
        pointerEvents: visible ? 'auto' : 'none',
      }}
    >
      {inputNotice ? (
        <div role="status" style={{ padding: '4px 14px' }} data-testid="chat-input-notice">
          <div
            dir="rtl"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              padding: '8px 14px',
              borderRadius: '16px',
              border: '1px solid color-mix(in srgb, #FF9F0A 50%, transparent)',
              background: 'color-mix(in srgb, #FF9F0A 14%, transparent)',
            }}
          >
            <span aria-hidden="true" style={{ width: '8px', height: '8px', borderRadius: '9999px', background: '#FF9F0A' }} />
            <GameText size={12} bold color="#FF9F0A" style={{ flex: 1, wordBreak: 'break-word' }}>
              {inputNotice}
            </GameText>
          </div>
        </div>
      ) : null}

      {showConnectionWarning ? (
        <div style={{ padding: '4px 14px' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              padding: '8px 14px',
              borderRadius: '16px',
              border: '1px solid color-mix(in srgb, #FF453A 50%, transparent)',
              background: 'color-mix(in srgb, #FF453A 14%, transparent)',
            }}
          >
            <span style={{ width: '8px', height: '8px', borderRadius: '9999px', background: '#FF453A' }} />
            <GameText
              size={12}
              bold
              color="#FF453A"
              style={{ flex: 1, wordBreak: 'break-word', userSelect: 'text' }}
            >
              {sttError || 'موتور تشخیص گفتار در دسترس نیست.'}
            </GameText>
            <button
              type="button"
              onClick={onReconnectStt}
              className="ai-pressable"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                padding: '5px 10px',
                borderRadius: '10px',
                border: '0.8px solid color-mix(in srgb, #FF453A 60%, transparent)',
                background: 'color-mix(in srgb, #FF453A 18%, transparent)',
                color: '#FF453A',
                fontSize: '11px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              <RefreshIcon style={{ width: '13px', height: '13px' }} />
              تلاش مجدد
            </button>
          </div>
        </div>
      ) : null}

      {showTranscript ? (
        <div className="chat-stt-shell">
          <CompactTranscriptCapsule
            text={text}
            isLive={isLiveRecordingActive}
            enabled={isInteractive}
            onEdit={() => onInputModeChange('TEXT')}
            onClear={onClearText}
          />
        </div>
      ) : null}

      <div style={{ position: 'relative' }}>
        {isLiveRecordingActive ? <RecordingAura /> : null}

        <div className="chat-dock-row">
          {/* Hint lamp */}
          <div className={isClustered ? 'chat-dock-side chat-dock-side--start-clustered' : 'chat-dock-side'}>
            <button
              type="button"
              data-guide-target="chat_hint"
              aria-label="راهنما"
              disabled={!isInteractive || isRequestingHint}
              aria-busy={isRequestingHint}
              onClick={() => isInteractive && !isRequestingHint && onHintClick()}
              className={isInteractive && !isRequestingHint ? 'chat-dock-btn chat-dock-btn--mic ai-pressable' : 'chat-dock-btn chat-dock-btn--mic'}
              style={{
                width: '48px',
                height: '48px',
                borderColor: hintsUsedCount > 0 ? 'rgba(255,178,54,0.7)' : undefined,
                background:
                  isRequestingHint
                    ? 'color-mix(in srgb, #FF7A45 36%, transparent)'
                    : hintsUsedCount > 0
                      ? 'color-mix(in srgb, #FFB236 22%, transparent)'
                      : undefined,
                color: isRequestingHint ? '#FF7A45' : hintsUsedCount > 0 ? '#FFB236' : 'var(--game-text-secondary)',
                opacity: enabled ? 1 : 0.38,
                cursor: isInteractive && !isRequestingHint ? 'pointer' : 'default',
              }}
            >
              {isRequestingHint ? (
                <span
                  aria-hidden="true"
                  className="ai-spinner"
                  data-testid="hint-loading-spinner"
                  style={{
                    width: '20px',
                    height: '20px',
                    borderRadius: '9999px',
                    border: '2.2px solid rgba(255, 122, 69, 0.28)',
                    borderTopColor: '#FF7A45',
                    display: 'inline-block',
                  }}
                />
              ) : (
                <LampIcon style={{ width: '22px', height: '22px' }} />
              )}
              {hintsUsedCount > 0 && !isRequestingHint ? (
                <span
                  style={{
                    position: 'absolute',
                    top: '4px',
                    right: '4px',
                    width: '8px',
                    height: '8px',
                    borderRadius: '9999px',
                    background: '#FFB236',
                  }}
                />
              ) : null}
            </button>
          </div>

          {/* Center control (keyed by inputMode for crisp compositor-only morph entry) */}
          <div key={inputMode} className="chat-dock-center chat-dock-mode-enter">
            {inputMode === 'VOICE' ? (
              <VoiceControl
                isRecording={isRecording}
                isRecordingPreparing={isRecordingPreparing}
                sttEngine={sttEngine}
                sttConnectionStatus={sttConnectionStatus}
                isSttModelReady={isSttModelReady}
                isInteractive={isInteractive}
                onReconnect={onReconnectStt}
                onStart={() => onVoiceToggle(true)}
                onStop={() => onVoiceToggle(false)}
              />
            ) : (
              <CompactInputField
                text={text}
                isInteractive={isInteractive}
                canSend={canSend}
                isModelSpeaking={isModelSpeaking}
                onTextChange={onTextChange}
                onSendClick={onSendClick}
              />
            )}
          </div>

          {/* Right action */}
          <div className={isClustered ? 'chat-dock-side chat-dock-side--end-clustered' : 'chat-dock-side'}>
            {actionTarget === 'SEND' ? (
              <button
                type="button"
                aria-label="ارسال پیام"
                disabled={!canSend || text.trim().length === 0}
                onClick={() => canSend && text.trim().length > 0 && onSendClick()}
                className="chat-dock-btn ai-pressable"
                style={{
                  width: '48px',
                  height: '48px',
                  border: '1.2px solid rgba(255,255,255,0.38)',
                  background: 'linear-gradient(155deg, #0A84FF, #5E5CE6)',
                  boxShadow: '0 8px 22px rgba(10, 132, 255, 0.34), inset 0 1px 0 rgba(255,255,255,0.42)',
                  color: '#FFFFFF',
                  opacity: canSend && text.trim().length > 0 ? 1 : 0.4,
                  cursor: canSend ? 'pointer' : 'default',
                }}
              >
                <span key={actionTarget} className="chat-dock-icon-enter">
                  <SendIcon style={{ width: '21px', height: '21px' }} />
                </span>
              </button>
            ) : actionTarget === 'KEYBOARD' ? (
              <IconCircleButton
                label="تایپ متنی"
                onClick={() => isInteractive && onInputModeChange('TEXT')}
                disabled={!isInteractive}
              >
                <span key={actionTarget} className="chat-dock-icon-enter">
                  <KeyboardIcon style={{ width: '22px', height: '22px' }} />
                </span>
              </IconCircleButton>
            ) : (
              <IconCircleButton
                label="مکالمه صوتی"
                onClick={() => isInteractive && onInputModeChange('VOICE')}
                disabled={!isInteractive}
                tint="var(--chat-chip-accent, #38BDF8)"
              >
                <span key={actionTarget} className="chat-dock-icon-enter">
                  <MicrophoneIcon style={{ width: '22px', height: '22px' }} />
                </span>
              </IconCircleButton>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function VoiceControl({
  isRecording,
  isRecordingPreparing,
  sttEngine,
  sttConnectionStatus,
  isSttModelReady,
  isInteractive,
  onReconnect,
  onStart,
  onStop,
}: {
  readonly isRecording: boolean;
  readonly isRecordingPreparing: boolean;
  readonly sttEngine: SttEngine;
  readonly sttConnectionStatus: SttConnectionStatus;
  readonly isSttModelReady: boolean;
  readonly isInteractive: boolean;
  readonly onReconnect: () => void;
  readonly onStart: () => void;
  readonly onStop: () => void;
}) {
  if (isRecording) {
    if (isRecordingPreparing) return <RecordingPreparingButton onStop={onStop} />;
    return <RecordingWaveformButton onStop={onStop} />;
  }
  if (isSttModelReady && (sttConnectionStatus === 'DISCONNECTED' || sttConnectionStatus === 'ERROR')) {
    return (
      <button
        type="button"
        data-guide-target="chat_mic"
        aria-label="اتصال مجدد به سرویس صوتی"
        onClick={onReconnect}
        className="chat-dock-btn ai-pressable"
        style={{
          width: '68px',
          height: '68px',
          background: 'color-mix(in srgb, #FF453A 16%, transparent)',
          border: '1.2px solid color-mix(in srgb, #FF453A 60%, transparent)',
        }}
      >
        <RefreshIcon style={{ width: '28px', height: '28px', color: '#FF453A' }} />
      </button>
    );
  }
  if (sttConnectionStatus === 'CONNECTING') {
    return <ConnectingButton />;
  }
  return (
    <button
      type="button"
      data-guide-target="chat_mic"
      aria-label="ضبط صدا"
      disabled={!isInteractive}
      onClick={() => isInteractive && onStart()}
      className={isInteractive ? 'chat-dock-btn chat-dock-btn--mic ai-pressable' : 'chat-dock-btn chat-dock-btn--mic'}
      style={{
        width: '68px',
        height: '68px',
        opacity: isInteractive ? 1 : 0.5,
        cursor: isInteractive ? 'pointer' : 'default',
      }}
    >
      <MicrophoneIcon style={{ width: '32px', height: '32px', color: 'var(--game-text-primary)' }} />
    </button>
  );
}

function RecordingPreparingButton({ onStop }: { readonly onStop: () => void }) {
  return (
    <button
      type="button"
      onClick={onStop}
      className="chat-dock-btn ai-pressable"
      style={{
        gap: '8px',
        height: '50px',
        padding: '8px 20px',
        borderRadius: '25px',
        border: '1.4px solid #FF7A45',
        cursor: 'pointer',
      }}
    >
      <span style={{ width: '8px', height: '8px', borderRadius: '9999px', background: '#FFB236' }} className="ai-cursor-pulse" />
      <GameText size={12.5} bold color="#FFB236" maxLines={1}>
        چند لحظه صبر کن…
      </GameText>
    </button>
  );
}

function RecordingWaveformButton({ onStop }: { readonly onStop: () => void }) {
  const baseFactors = [0.12, 0.22, 0.62, 0.96, 0.82, 0.22, 0.18, 0.22, 0.82, 0.96, 0.62, 0.22, 0.12];
  return (
    <button
      type="button"
      aria-label="توقف ضبط"
      onClick={onStop}
      className="chat-dock-btn ai-pressable"
      style={{
        gap: '3px',
        height: '50px',
        padding: '6px 16px',
        borderRadius: '26px',
        border: '1.4px solid rgba(56, 189, 248, 0.72)',
        boxShadow: '0 8px 24px rgba(10, 132, 255, 0.24), inset 0 1px 0 rgba(255,255,255,0.28)',
        cursor: 'pointer',
      }}
    >
      {baseFactors.map((factor, index) => (
        <span
          key={index}
          className="ai-wave-bar"
          style={{
            display: 'block',
            width: '4.2px',
            height: `${6 + factor * 30}px`,
            borderRadius: '3px',
            background: 'linear-gradient(180deg, #38BDF8, #0A84FF)',
            animationDelay: `${index * 70}ms`,
          }}
        />
      ))}
    </button>
  );
}

function ConnectingButton() {
  return (
    <span
      data-guide-target="chat_mic"
      aria-label="در حال اتصال به سرور صوتی"
      className="chat-dock-btn"
      style={{
        width: '62px',
        height: '62px',
        background: 'color-mix(in srgb, #0EA5E9 12%, transparent)',
        border: '1px solid color-mix(in srgb, #0EA5E9 45%, transparent)',
        boxShadow: '0 0 0 6px color-mix(in srgb, #0EA5E9 12%, transparent)',
      }}
    >
      <MicrophoneIcon style={{ width: '28px', height: '28px', color: '#0EA5E9' }} />
    </span>
  );
}

function RecordingAura() {
  return (
    <span
      aria-hidden="true"
      className="ai-recording-aura"
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        height: '56px',
        background: 'linear-gradient(180deg, transparent, rgba(56,189,248,0.08), rgba(10,132,255,0.18))',
        pointerEvents: 'none',
      }}
    />
  );
}

function CompactTranscriptCapsule({
  text,
  isLive,
  enabled,
  onEdit,
  onClear,
}: {
  readonly text: string;
  readonly isLive: boolean;
  readonly enabled: boolean;
  readonly onEdit: () => void;
  readonly onClear: () => void;
}) {
  return (
    <div className="chat-stt-stack">
      <div dir="rtl" className="chat-stt-actions">
        <button
          type="button"
          aria-label="ویرایش متن"
          title="ویرایش متن"
          disabled={!enabled}
          onClick={() => enabled && onEdit()}
          className={
            enabled
              ? 'chat-stt-action-btn chat-stt-action-btn--edit ai-pressable'
              : 'chat-stt-action-btn chat-stt-action-btn--edit'
          }
        >
          <EditIcon style={{ width: '15px', height: '15px' }} />
        </button>
        <button
          type="button"
          aria-label="پاک کردن"
          title="پاک کردن"
          disabled={!enabled}
          onClick={() => enabled && onClear()}
          className={
            enabled
              ? 'chat-stt-action-btn chat-stt-action-btn--clear ai-pressable'
              : 'chat-stt-action-btn chat-stt-action-btn--clear'
          }
        >
          <TrashIcon style={{ width: '15px', height: '15px' }} />
        </button>
      </div>
      <div className={isLive ? 'chat-stt-capsule chat-stt-capsule--live' : 'chat-stt-capsule'}>
        <div dir="ltr" style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
          <GameText size={14.5} lineHeight={22} latin dir="ltr" maxLines={3}>
            {text}
          </GameText>
          <span
            className="ai-cursor-pulse"
            style={{
              display: 'inline-block',
              width: '2.5px',
              height: '16px',
              borderRadius: '1.5px',
              background: 'var(--chat-stt-edit-fg, #64D2FF)',
              flexShrink: 0,
            }}
          />
        </div>
      </div>
    </div>
  );
}

function CompactInputField({
  text,
  isInteractive,
  canSend,
  isModelSpeaking,
  onTextChange,
  onSendClick,
}: {
  readonly text: string;
  readonly isInteractive: boolean;
  readonly canSend: boolean;
  readonly isModelSpeaking: boolean;
  readonly onTextChange: (text: string) => void;
  readonly onSendClick: () => void;
}) {
  const fieldRef = useRef<HTMLTextAreaElement>(null);

  // Switching to TEXT mode is the user's intent to type: open the keyboard right away.
  useEffect(() => {
    fieldRef.current?.focus({ preventScroll: true });
  }, []);

  return (
    <div dir="ltr" className="chat-text-field-wrap">
      <textarea
        ref={fieldRef}
        value={text}
        // `readOnly` (not `disabled`) while the AI answers: a disabled field loses focus and
        // the mobile keyboard closes on every turn.
        readOnly={!isInteractive}
        aria-disabled={!isInteractive}
        placeholder={isModelSpeaking ? 'Waiting for response…' : 'Type in English…'}
        aria-label="پیام انگلیسی شما"
        rows={1}
        className="chat-text-field"
        onChange={(event) => isInteractive && onTextChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && !event.shiftKey) {
            event.preventDefault();
            if (canSend && text.trim().length > 0) onSendClick();
          }
        }}
      />
    </div>
  );
}

function IconCircleButton({
  label,
  onClick,
  disabled,
  tint,
  children,
}: {
  readonly label: string;
  readonly onClick: () => void;
  readonly disabled: boolean;
  readonly tint?: string;
  readonly children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className={!disabled ? 'chat-dock-btn ai-pressable' : 'chat-dock-btn'}
      style={{
        width: '48px',
        height: '48px',
        color: tint ?? 'var(--game-text-secondary)',
        opacity: disabled ? 0.38 : 1,
        cursor: disabled ? 'default' : 'pointer',
      }}
    >
      {children}
    </button>
  );
}
