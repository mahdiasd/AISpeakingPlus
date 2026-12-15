import { useEffect, useState } from 'react';
import { GameButton, GameModal, GameText, toFaDigits } from '@aispeaking/ui';
import type { LeitnerReminder } from '@aispeaking/domain/models/leitner';
import { formatLeitnerTime, parseLeitnerTime } from '@aispeaking/domain/models/leitner';
import { NumberStepper } from './NumberStepper.js';

export type NotificationAccessResult =
  | 'granted'
  | 'denied'
  | 'dismissed'
  | 'install-required'
  | 'unsupported';

export interface ReminderSheetProps {
  readonly visible: boolean;
  readonly isSaving: boolean;
  readonly errorMessage: string | null;
  readonly reminder: LeitnerReminder | null;
  readonly onDismiss: () => void;
  readonly onSave: (hour: number, minute: number, enabled: boolean) => void;
  /** Host-provided flow that explains, requests and registers notification access. */
  readonly onRequestNotificationAccess?: () => Promise<NotificationAccessResult>;
  readonly showInstallHint?: boolean;
  readonly onInstallApp?: () => void;
}

const wrapHour = (value: number): number => (value + 24) % 24;
const wrapMinute = (value: number): number => (value + 60) % 60;

const TIME_PRESETS: readonly { readonly hour: number; readonly minute: number; readonly label: string }[] = [
  { hour: 9, minute: 0, label: 'صبح' },
  { hour: 14, minute: 0, label: 'ظهر' },
  { hour: 18, minute: 0, label: 'عصر' },
  { hour: 22, minute: 0, label: 'شب' },
];

/** Daily reminder settings dialog matching the unified modal design with native time picker, presets, and steppers. */
export function ReminderSheet({
  visible,
  isSaving,
  errorMessage,
  reminder,
  onDismiss,
  onSave,
  onRequestNotificationAccess,
  showInstallHint = false,
  onInstallApp,
}: ReminderSheetProps) {
  const [hour, setHour] = useState(20);
  const [minute, setMinute] = useState(0);
  const [enabled, setEnabled] = useState(true);
  const [permission, setPermission] = useState<NotificationPermission | 'unsupported'>(() =>
    typeof Notification === 'undefined' ? 'unsupported' : Notification.permission,
  );

  useEffect(() => {
    if (!visible) return;
    const parsed = parseLeitnerTime(reminder?.reminderTime ?? '20:00');
    setHour(parsed.hour);
    setMinute(parsed.minute);
    setEnabled(reminder?.enabled ?? true);
    setPermission(typeof Notification === 'undefined' ? 'unsupported' : Notification.permission);
  }, [visible, reminder]);

  const handleSave = async () => {
    if (enabled && onRequestNotificationAccess) {
      try {
        const result = await onRequestNotificationAccess();
        setPermission(typeof Notification === 'undefined' ? 'unsupported' : Notification.permission);
        if (result !== 'granted') return;
      } catch {
        return;
      }
    }
    onSave(hour, minute, enabled);
  };

  const handleNativeTimeChange = (raw: string) => {
    if (!raw || !raw.includes(':')) return;
    const parsed = parseLeitnerTime(raw);
    setHour(parsed.hour);
    setMinute(parsed.minute);
  };

  const preview = formatLeitnerTime(hour, minute);

  return (
    <GameModal visible={visible} onDismiss={onDismiss} ariaLabel="تنظیم یادآور روزانه">
      <div
        data-testid="leitner-reminder-sheet"
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '14px',
          padding: '22px',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
          }}
        >
          <GameText size={19} bold>
            یادآور مطالعه روزانه
          </GameText>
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
              flexShrink: 0,
            }}
          >
            <CloseGlyph />
          </button>
        </div>

        <GameText size={14} lineHeight={23} color="var(--game-text-secondary)">
          هر روز در این ساعت برای مرور فلش‌کارت‌هایت یادآوری می‌شویم.
        </GameText>

        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '14px',
            padding: '16px',
            borderRadius: '18px',
            background: 'var(--game-surface-item-bg)',
            border: '1px solid var(--game-stroke)',
          }}
        >
          {/* Tappable clock display backed by native time input for one-tap mobile wheel selection */}
          <label
            style={{
              position: 'relative',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '4px',
              cursor: 'pointer',
              padding: '6px 0',
            }}
          >
            <div className="leitner-reminder-time" dir="ltr" style={{ unicodeBidi: 'isolate' }}>
              {toFaDigits(preview)}
            </div>
            <GameText size={11} color="var(--game-sky)">
              برای انتخاب سریع ساعت اینجا لمس کن
            </GameText>
            <input
              type="time"
              aria-label="انتخاب ساعت یادآور"
              value={preview}
              onChange={(e) => handleNativeTimeChange(e.target.value)}
              style={{
                position: 'absolute',
                inset: 0,
                width: '100%',
                height: '100%',
                opacity: 0,
                cursor: 'pointer',
              }}
            />
          </label>

          {/* Quick time presets */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(4, 1fr)',
              gap: '6px',
            }}
          >
            {TIME_PRESETS.map((preset) => {
              const active = hour === preset.hour && minute === preset.minute;
              return (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => {
                    setHour(preset.hour);
                    setMinute(preset.minute);
                  }}
                  className="ai-pressable"
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '2px',
                    padding: '7px 4px',
                    borderRadius: '12px',
                    border: active
                      ? '1px solid color-mix(in srgb, var(--game-blue) 60%, transparent)'
                      : '1px solid var(--game-stroke)',
                    background: active
                      ? 'color-mix(in srgb, var(--game-blue) 16%, transparent)'
                      : 'var(--game-panel-raised)',
                    color: active ? 'var(--game-blue)' : 'var(--game-text-primary)',
                    cursor: 'pointer',
                  }}
                >
                  <span style={{ fontSize: '12px', fontWeight: 700 }} dir="ltr">
                    {toFaDigits(formatLeitnerTime(preset.hour, preset.minute))}
                  </span>
                  <span style={{ fontSize: '10px', opacity: 0.8 }}>{preset.label}</span>
                </button>
              );
            })}
          </div>

          <div className="leitner-reminder-steppers">
            <NumberStepper
              label="ساعت"
              itemName="ساعت"
              value={hour}
              min={0}
              max={23}
              onDecrement={() => setHour((value) => wrapHour(value - 1))}
              onIncrement={() => setHour((value) => wrapHour(value + 1))}
            />
            <NumberStepper
              label="دقیقه"
              itemName="دقیقه"
              value={minute}
              min={0}
              max={59}
              onDecrement={() => setMinute((value) => wrapMinute(value - 1))}
              onIncrement={() => setMinute((value) => wrapMinute(value + 1))}
            />
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingTop: '4px',
              borderTop: '1px solid var(--game-stroke)',
            }}
          >
            <GameText size={13} bold>
              فعال بودن یادآور
            </GameText>
            <button
              type="button"
              role="switch"
              aria-checked={enabled}
              aria-label="فعال بودن یادآور"
              data-testid="leitner-reminder-toggle"
              className={`leitner-switch ai-pressable${enabled ? ' is-on' : ''}`}
              onClick={() => setEnabled((value) => !value)}
            >
              <span className="leitner-switch-knob" aria-hidden="true" />
            </button>
          </div>
        </div>

        {showInstallHint && onInstallApp ? (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '10px',
              padding: '12px 14px',
              borderRadius: '14px',
              background: 'color-mix(in srgb, var(--game-blue) 8%, transparent)',
              border: '1px solid color-mix(in srgb, var(--game-blue) 28%, transparent)',
            }}
          >
            <GameText size={12} lineHeight={19} color="var(--game-text-secondary)" style={{ flex: 1 }}>
              اگر اپلیکیشن را نصب کنی، یادآورها راحت‌تر و مطمئن‌تر به دستت می‌رسد.
            </GameText>
            <button
              type="button"
              onClick={onInstallApp}
              className="ai-pressable"
              style={{
                padding: '6px 12px',
                borderRadius: '9999px',
                border: '1px solid color-mix(in srgb, var(--game-blue) 45%, transparent)',
                background: 'color-mix(in srgb, var(--game-blue) 16%, transparent)',
                color: 'var(--game-blue)',
                fontSize: '12px',
                fontWeight: 700,
                cursor: 'pointer',
                flexShrink: 0,
              }}
            >
              نصب اپ
            </button>
          </div>
        ) : null}

        {enabled && permission === 'denied' ? (
          <div role="note">
            <GameText size={12} lineHeight={19} color="var(--game-coral)" align="center">
              دسترسی نوتیفیکیشن در مرورگر مسدود است. برای دریافت یادآور، اعلان‌ها را در تنظیمات مرورگر فعال کنید.
            </GameText>
          </div>
        ) : null}

        {errorMessage ? (
          <div role="alert">
            <GameText size={12} lineHeight={18} color="var(--game-coral)" align="center">
              {errorMessage}
            </GameText>
          </div>
        ) : null}

        <GameButton
          text="ذخیره ساعت یادآور"
          variant="primary"
          loading={isSaving}
          fullWidth
          height={48}
          onClick={handleSave}
          style={{ borderRadius: '9999px', marginTop: '4px' }}
        />
      </div>
    </GameModal>
  );
}

function CloseGlyph() {
  return (
    <svg viewBox="0 0 24 24" width={16} height={16} fill="none" aria-hidden="true">
      <path d="M6 6l12 12M18 6 6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
