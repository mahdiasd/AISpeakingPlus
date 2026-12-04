import type { ReactNode } from 'react';
import type { SttConnectionStatus, SttEngine } from '@aispeaking/domain/models/stt';
import { AppLoadingIndicator, GameButton, GameSheet, GameText, CloseIcon, SettingsIcon } from '@aispeaking/ui';

export interface ChatSettingsSheetProps {
  readonly visible: boolean;
  readonly currentEngine: SttEngine;
  readonly connectionStatus: SttConnectionStatus;
  readonly hasBrowserSupport: boolean;
  readonly onSelectEngine: (engine: SttEngine) => void;
  readonly onReconnect: () => void;
  readonly onDismiss: () => void;
}

/**
 * Apple Liquid Glass speech-to-text settings sheet, letting the learner pick the app's
 * smart voice service or the browser's native recognition (only when supported).
 */
export function ChatSettingsSheet({
  visible,
  currentEngine,
  connectionStatus,
  hasBrowserSupport,
  onSelectEngine,
  onReconnect,
  onDismiss,
}: ChatSettingsSheetProps) {
  return (
    <GameSheet visible={visible} onDismiss={onDismiss} ariaLabel="تنظیمات صوتی">
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '16px',
          padding: '14px 20px 20px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
          <button
            type="button"
            aria-label="بستن"
            onClick={onDismiss}
            className="ai-pressable"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '36px',
              height: '36px',
              borderRadius: '9999px',
              border: '1px solid var(--game-stroke)',
              background: 'var(--game-surface-item-bg)',
              color: 'var(--game-text-secondary)',
              cursor: 'pointer',
            }}
          >
            <CloseIcon style={{ width: '16px', height: '16px' }} />
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <GameText size={16} bold>
              تنظیمات صوتی و مکالمه
            </GameText>
            <span
              aria-hidden="true"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: '34px',
                height: '34px',
                borderRadius: '9999px',
                color: '#0A84FF',
                background: 'color-mix(in srgb, #0A84FF 15%, transparent)',
                border: '1px solid color-mix(in srgb, #0A84FF 40%, transparent)',
              }}
            >
              <SettingsIcon style={{ width: '18px', height: '18px' }} />
            </span>
          </div>

          <div style={{ width: '36px' }} aria-hidden="true" />
        </div>

        <GameText size={12} lineHeight={18} align="center" color="var(--game-text-secondary)">
          موتور تبدیل گفتار به متن (Speech-to-Text) را متناسب با کیفیت اتصال خود تنظیم کنید.
        </GameText>

        <SttOptionCard
          title="سرویس صوتی هوشمند اپلیکیشن"
          subtitle="پردازش بلادرنگ و دقیق با هوش مصنوعی اختصاصی"
          badgeText="پیشنهادی"
          isSelected={currentEngine === 'APP'}
          onClick={() => onSelectEngine('APP')}
        >
          {currentEngine === 'APP' ? (
            <ConnectionStatusBadge status={connectionStatus} onReconnect={onReconnect} />
          ) : null}
        </SttOptionCard>

        {hasBrowserSupport ? (
          <SttOptionCard
            title="تشخیص گفتار مرورگر / دستگاه"
            subtitle="استفاده از سیستم داخلی مرورگر برای تبدیل گفتار (نیازمند پشتیبانی مرورگر)"
            isSelected={currentEngine === 'BROWSER'}
            onClick={() => onSelectEngine('BROWSER')}
          >
            {currentEngine === 'BROWSER' ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', paddingTop: '4px' }}>
                <span style={{ width: '7px', height: '7px', borderRadius: '9999px', background: '#64D2FF' }} />
                <GameText size={11} color="#64D2FF">
                  فعال • آماده تبدیل صدا
                </GameText>
              </div>
            ) : null}
          </SttOptionCard>
        ) : null}

        <GameButton text="تایید و بازگشت" variant="primary" onClick={onDismiss} fullWidth height={46} textSize={14} />
      </div>
    </GameSheet>
  );
}

interface SttOptionCardProps {
  readonly title: string;
  readonly subtitle: string;
  readonly badgeText?: string;
  readonly isSelected: boolean;
  readonly onClick: () => void;
  readonly children?: ReactNode;
}

function SttOptionCard({ title, subtitle, badgeText, isSelected, onClick, children }: SttOptionCardProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="ai-pressable"
      style={{
        display: 'flex',
        flexDirection: 'column',
        width: '100%',
        boxSizing: 'border-box',
        gap: '8px',
        padding: '14px',
        borderRadius: '18px',
        textAlign: 'start',
        cursor: 'pointer',
        background: isSelected ? 'color-mix(in srgb, #007AFF 20%, transparent)' : 'var(--game-panel-raised)',
        border: `${isSelected ? '1.2px' : '1px'} solid ${
          isSelected ? 'color-mix(in srgb, #0A84FF 75%, transparent)' : 'var(--game-stroke)'
        }`,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
        <span
          aria-hidden="true"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '22px',
            height: '22px',
            borderRadius: '9999px',
            background: isSelected ? '#0A84FF' : 'transparent',
            border: `1.5px solid ${isSelected ? '#0A84FF' : 'var(--game-text-muted)'}`,
          }}
        >
          {isSelected ? <span style={{ width: '9px', height: '9px', borderRadius: '9999px', background: '#fff' }} /> : null}
        </span>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {badgeText ? (
            <span
              style={{
                fontSize: '10px',
                fontWeight: 700,
                color: '#0A84FF',
                background: 'color-mix(in srgb, #0A84FF 18%, transparent)',
                border: '0.8px solid color-mix(in srgb, #0A84FF 45%, transparent)',
                borderRadius: '8px',
                padding: '2px 6px',
              }}
            >
              {badgeText}
            </span>
          ) : null}
          <GameText size={14} bold color={isSelected ? '#0A84FF' : 'var(--game-text-primary)'}>
            {title}
          </GameText>
        </div>
      </div>

      <GameText size={11} lineHeight={16} color="var(--game-text-secondary)" align="start">
        {subtitle}
      </GameText>

      {children}
    </button>
  );
}

function ConnectionStatusBadge({
  status,
  onReconnect,
}: {
  readonly status: SttConnectionStatus;
  readonly onReconnect: () => void;
}) {
  if (status === 'CONNECTED') {
    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', paddingTop: '4px' }}>
        <span style={{ width: '7px', height: '7px', borderRadius: '9999px', background: '#64D2FF' }} />
        <GameText size={11} color="#64D2FF">
          ارتباط با سرور صوتی: برقرار و آماده
        </GameText>
      </div>
    );
  }
  if (status === 'CONNECTING') {
    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', paddingTop: '4px' }}>
        <span className="ai-spinner" style={{ width: '12px', height: '12px', display: 'inline-flex' }}>
          <AppLoadingIndicator size={12} color="#0A84FF" />
        </span>
        <GameText size={11} color="#0A84FF">
          در حال اتصال به سرویس صوتی…
        </GameText>
      </div>
    );
  }
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: '4px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
        <span style={{ width: '7px', height: '7px', borderRadius: '9999px', background: '#FF453A' }} />
        <GameText size={11} color="#FF453A">
          عدم ارتباط با سرور صوتی
        </GameText>
      </div>
      <button
        type="button"
        onClick={onReconnect}
        className="ai-pressable"
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '4px',
          fontSize: '11px',
          fontWeight: 700,
          color: '#FF453A',
          background: 'color-mix(in srgb, #FF453A 12%, transparent)',
          border: '0.8px solid color-mix(in srgb, #FF453A 45%, transparent)',
          borderRadius: '10px',
          padding: '3px 8px',
          cursor: 'pointer',
        }}
      >
        تلاش مجدد
      </button>
    </div>
  );
}
