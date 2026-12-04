import type { ReactNode } from 'react';
import type { SttConnectionStatus, SttEngine } from '@aispeaking/domain/models/stt';
import { GameText, KeyboardIcon, LampIcon, MicrophoneIcon, RefreshIcon, SendIcon } from '@aispeaking/ui';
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
  readonly sttEngine: SttEngine;
  readonly sttConnectionStatus: SttConnectionStatus;
  readonly onReconnectStt: () => void;
  readonly onTextChange: (text: string) => void;
  readonly onInputModeChange: (mode: ChatInputMode) => void;
  readonly onVoiceToggle: (start: boolean) => void;
  readonly onSendClick: () => void;
  readonly onHintClick: () => void;
  readonly isGuideActive: boolean;
}

/**
 * 2026 Apple Liquid Glass dockless floating footer. In VOICE mode the three controls
 * cluster near the centre and glide to the edges during active recording or TEXT mode.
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
    sttEngine,
    sttConnectionStatus,
    onReconnectStt,
    onTextChange,
    onInputModeChange,
    onVoiceToggle,
    onSendClick,
    onHintClick,
    isGuideActive,
  } = props;

  const isInteractive = enabled && !isModelSpeaking;
  const isLiveRecordingActive = isRecording && !isRecordingPreparing;
  const visible = !isModelSpeaking || isGuideActive;
  const showConnectionWarning =
    inputMode === 'VOICE' &&
    !isModelSpeaking &&
    sttEngine === 'APP' &&
    (sttConnectionStatus === 'DISCONNECTED' || sttConnectionStatus === 'ERROR');
  const showTranscript = text.trim().length > 0 && inputMode === 'VOICE' && !isModelSpeaking;
  const isClustered = inputMode === 'VOICE' && (!isRecording || isRecordingPreparing);

  const actionTarget: 'SEND' | 'KEYBOARD' | 'VOICE' =
    inputMode === 'VOICE' ? (text.trim().length > 0 ? 'SEND' : 'KEYBOARD') : text.trim().length > 0 ? 'SEND' : 'VOICE';

  return (
    <div
      dir="ltr"
      style={{
        position: 'relative',
        width: '100%',
        display: 'flex',
        flexDirection: 'column',
        transition: 'transform 360ms var(--ease-out), opacity 260ms var(--ease-out)',
        transform: visible ? 'translateY(0)' : 'translateY(140%)',
        opacity: visible ? 1 : 0,
        pointerEvents: visible ? 'auto' : 'none',
      }}
    >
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
            <GameText size={12} bold color="#FF453A" style={{ flex: 1 }}>
              ارتباط با سرور صوتی قطع است.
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
        <div style={{ padding: '4px 14px' }}>
          <CompactTranscriptCapsule
            text={text}
            enabled={isInteractive}
            onEdit={() => onInputModeChange('TEXT')}
            onClear={() => {
              if (isRecording || isRecordingPreparing) onVoiceToggle(false);
              onTextChange('');
            }}
          />
        </div>
      ) : null}

      <div style={{ position: 'relative', padding: '4px 0 16px' }}>
        {isLiveRecordingActive ? <RecordingAura /> : null}

        <div
          style={{
            position: 'relative',
            display: 'flex',
            alignItems: 'center',
            paddingInline: isClustered ? 'max(16px, calc(50% - 140px))' : '16px',
            transition: 'padding 650ms var(--ease-out)',
          }}
        >
          {/* Hint lamp */}
          <button
            type="button"
            data-guide-target="chat_hint"
            aria-label="راهنما"
            disabled={!isInteractive}
            onClick={() => isInteractive && onHintClick()}
            className={isInteractive ? 'ai-pressable' : undefined}
            style={{
              position: 'relative',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '48px',
              height: '48px',
              borderRadius: '9999px',
              border: `1.2px solid ${hintsUsedCount > 0 ? 'rgba(255,178,54,0.7)' : 'var(--game-stroke)'}`,
              background:
                isRequestingHint
                  ? 'color-mix(in srgb, #FF7A45 40%, transparent)'
                  : hintsUsedCount > 0
                    ? 'color-mix(in srgb, #FFB236 28%, transparent)'
                    : 'var(--game-panel-raised)',
              color: isRequestingHint ? '#FF7A45' : hintsUsedCount > 0 ? '#FFB236' : 'var(--game-text-secondary)',
              opacity: enabled ? 1 : 0.38,
              cursor: isInteractive ? 'pointer' : 'default',
              flexShrink: 0,
            }}
          >
            <LampIcon style={{ width: '22px', height: '22px' }} />
            {hintsUsedCount > 0 && !isRequestingHint ? (
              <span
                style={{
                  position: 'absolute',
                  top: '3px',
                  right: '3px',
                  width: '8px',
                  height: '8px',
                  borderRadius: '9999px',
                  background: '#FFB236',
                }}
              />
            ) : null}
          </button>

          {/* Center control */}
          <div
            style={{
              flex: 1,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: inputMode === 'TEXT' ? '0 8px' : 0,
              minWidth: 0,
            }}
          >
            {inputMode === 'VOICE' ? (
              <VoiceControl
                isRecording={isRecording}
                isRecordingPreparing={isRecordingPreparing}
                sttEngine={sttEngine}
                sttConnectionStatus={sttConnectionStatus}
                isInteractive={isInteractive}
                onReconnect={onReconnectStt}
                onStart={() => onVoiceToggle(true)}
                onStop={() => onVoiceToggle(false)}
              />
            ) : (
              <CompactInputField
                text={text}
                isInteractive={isInteractive}
                isModelSpeaking={isModelSpeaking}
                onTextChange={onTextChange}
                onSendClick={onSendClick}
              />
            )}
          </div>

          {/* Right action */}
          {actionTarget === 'SEND' ? (
            <button
              type="button"
              aria-label="ارسال پیام"
              disabled={!isInteractive || text.trim().length === 0}
              onClick={() => isInteractive && text.trim().length > 0 && onSendClick()}
              className="ai-pressable"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: '48px',
                height: '48px',
                borderRadius: '9999px',
                border: '1.2px solid rgba(255,255,255,0.35)',
                background: 'linear-gradient(180deg, #0A84FF, #5E5CE6)',
                color: '#FFFFFF',
                opacity: isInteractive && text.trim().length > 0 ? 1 : 0.4,
                cursor: isInteractive ? 'pointer' : 'default',
                flexShrink: 0,
              }}
            >
              <SendIcon style={{ width: '22px', height: '22px' }} />
            </button>
          ) : actionTarget === 'KEYBOARD' ? (
            <IconCircleButton
              label="تایپ متنی"
              onClick={() => isInteractive && onInputModeChange('TEXT')}
              disabled={!isInteractive}
            >
              <KeyboardIcon style={{ width: '22px', height: '22px' }} />
            </IconCircleButton>
          ) : (
            <IconCircleButton
              label="مکالمه صوتی"
              onClick={() => isInteractive && onInputModeChange('VOICE')}
              disabled={!isInteractive}
              tint="#38BDF8"
            >
              <MicrophoneIcon style={{ width: '22px', height: '22px' }} />
            </IconCircleButton>
          )}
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
  isInteractive,
  onReconnect,
  onStart,
  onStop,
}: {
  readonly isRecording: boolean;
  readonly isRecordingPreparing: boolean;
  readonly sttEngine: SttEngine;
  readonly sttConnectionStatus: SttConnectionStatus;
  readonly isInteractive: boolean;
  readonly onReconnect: () => void;
  readonly onStart: () => void;
  readonly onStop: () => void;
}) {
  if (isRecording) {
    if (isRecordingPreparing) return <RecordingPreparingButton onStop={onStop} />;
    return <RecordingWaveformButton onStop={onStop} />;
  }
  if (sttEngine === 'APP' && (sttConnectionStatus === 'DISCONNECTED' || sttConnectionStatus === 'ERROR')) {
    return (
      <button
        type="button"
        aria-label="اتصال مجدد به سرویس صوتی"
        onClick={onReconnect}
        className="ai-pressable"
        style={circleButtonStyle(68, 'color-mix(in srgb, #FF453A 16%, transparent)', '1.2px solid color-mix(in srgb, #FF453A 60%, transparent)')}
      >
        <RefreshIcon style={{ width: '28px', height: '28px', color: '#FF453A' }} />
      </button>
    );
  }
  if (sttEngine === 'APP' && sttConnectionStatus === 'CONNECTING') {
    return <ConnectingButton />;
  }
  return (
    <button
      type="button"
      data-guide-target="chat_mic"
      aria-label="ضبط صدا"
      disabled={!isInteractive}
      onClick={() => isInteractive && onStart()}
      className={isInteractive ? 'ai-pressable' : undefined}
      style={{
        ...circleButtonStyle(68, 'var(--game-panel-raised)', '1.2px solid var(--game-stroke)'),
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
      className="ai-pressable"
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '8px',
        height: '50px',
        padding: '8px 20px',
        borderRadius: '25px',
        border: '1.4px solid #FF7A45',
        background: 'var(--game-panel-raised)',
        cursor: 'pointer',
      }}
    >
      <span style={{ width: '8px', height: '8px', borderRadius: '9999px', background: '#FFB236' }} className="ai-cursor-pulse" />
      <GameText size={12.5} bold color="#FFB236" maxLines={1}>
        در حال آماده‌سازی…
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
      className="ai-pressable"
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '3px',
        height: '48px',
        padding: '6px 14px',
        borderRadius: '26px',
        border: '1.4px solid #38BDF8',
        background: 'var(--game-panel-raised)',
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
            background: '#0066FF',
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
      aria-label="در حال اتصال به سرور صوتی"
      style={{
        ...circleButtonStyle(62, 'color-mix(in srgb, #0EA5E9 12%, transparent)', '1px solid color-mix(in srgb, #0EA5E9 45%, transparent)'),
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
        height: '52px',
        background: 'linear-gradient(180deg, transparent, rgba(0,122,255,0.08), rgba(0,102,255,0.18))',
        pointerEvents: 'none',
      }}
    />
  );
}

function CompactTranscriptCapsule({
  text,
  enabled,
  onEdit,
  onClear,
}: {
  readonly text: string;
  readonly enabled: boolean;
  readonly onEdit: () => void;
  readonly onClear: () => void;
}) {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '8px',
        padding: '10px 14px',
        borderRadius: '20px',
        background: 'var(--game-panel-raised)',
        border: '1px solid var(--game-stroke)',
      }}
    >
      <div dir="rtl" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span style={{ width: '7px', height: '7px', borderRadius: '9999px', background: '#34D399' }} />
          <GameText size={12} bold color="#34D399">
            رونویسی همزمان صدا
          </GameText>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <button type="button" onClick={() => enabled && onEdit()} style={capsulePillStyle('#64D2FF')}>
            ویرایش متن
          </button>
          <button type="button" onClick={() => enabled && onClear()} style={capsulePillStyle('#FF453A')}>
            پاک کردن
          </button>
        </div>
      </div>
      <div dir="ltr" style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
        <GameText size={14.5} lineHeight={21} latin dir="ltr" maxLines={3}>
          {text}
        </GameText>
        <span
          className="ai-cursor-pulse"
          style={{ display: 'inline-block', width: '2.5px', height: '16px', borderRadius: '1.5px', background: '#64D2FF', flexShrink: 0 }}
        />
      </div>
    </div>
  );
}

function CompactInputField({
  text,
  isInteractive,
  isModelSpeaking,
  onTextChange,
  onSendClick,
}: {
  readonly text: string;
  readonly isInteractive: boolean;
  readonly isModelSpeaking: boolean;
  readonly onTextChange: (text: string) => void;
  readonly onSendClick: () => void;
}) {
  return (
    <div dir="ltr" style={{ flex: 1, minWidth: 0 }}>
      <textarea
        value={text}
        disabled={!isInteractive}
        readOnly={!isInteractive}
        placeholder={isModelSpeaking ? 'Waiting for response…' : 'Type in English…'}
        aria-label="پیام انگلیسی شما"
        rows={1}
        onChange={(event) => isInteractive && onTextChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && !event.shiftKey) {
            event.preventDefault();
            if (isInteractive && text.trim().length > 0) onSendClick();
          }
        }}
        style={{
          width: '100%',
          boxSizing: 'border-box',
          minHeight: '48px',
          maxHeight: '110px',
          resize: 'none',
          borderRadius: '22px',
          border: '1px solid var(--game-stroke)',
          background: 'var(--game-panel-raised)',
          color: 'var(--game-text-primary)',
          fontFamily: 'var(--font-latin)',
          fontSize: '16px',
          lineHeight: '22px',
          padding: '12px 14px',
          outline: 'none',
          unicodeBidi: 'isolate',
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
      className={disabled ? undefined : 'ai-pressable'}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: '48px',
        height: '48px',
        borderRadius: '9999px',
        border: '1.2px solid var(--game-stroke)',
        background: 'var(--game-panel-raised)',
        color: tint ?? 'var(--game-text-secondary)',
        opacity: disabled ? 0.38 : 1,
        cursor: disabled ? 'default' : 'pointer',
        flexShrink: 0,
      }}
    >
      {children}
    </button>
  );
}

function circleButtonStyle(size: number, background: string, border: string) {
  return {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: `${size}px`,
    height: `${size}px`,
    borderRadius: '9999px',
    background,
    border,
  } as const;
}

function capsulePillStyle(accent: string) {
  return {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '4px',
    padding: '4px 8px',
    borderRadius: '12px',
    border: `0.8px solid color-mix(in srgb, ${accent} 45%, transparent)`,
    background: `color-mix(in srgb, ${accent} 12%, transparent)`,
    color: accent,
    fontSize: '11px',
    fontWeight: 700,
    cursor: 'pointer',
  } as const;
}
