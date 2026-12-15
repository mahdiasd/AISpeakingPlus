import { useEffect, useState } from 'react';
import { BellIcon, GameButton, GameSheet, GameText, toFaDigits } from '@aispeaking/ui';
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
}

const wrapHour = (value: number): number => (value + 24) % 24;
const wrapMinute = (value: number): number => (value + 60) % 60;

/** Daily reminder settings sheet with a keyboardless hour/minute stepper and an enable toggle. */
export function ReminderSheet({
  visible,
  isSaving,
  errorMessage,
  reminder,
  onDismiss,
  onSave,
  onRequestNotificationAccess,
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

  const preview = formatLeitnerTime(hour, minute);

  return (
    <GameSheet visible={visible} onDismiss={onDismiss} ariaLabel="تنظیم یادآور روزانه">
      <div className="leitner-sheet" data-testid="leitner-reminder-sheet">
        <div className="leitner-sheet-title">
          <BellIcon className="leitner-sheet-title-icon" />
          <GameText size={17} bold align="center">
            یادآور مطالعه روزانه
          </GameText>
        </div>
        <GameText size={12} lineHeight={20} color="var(--game-text-secondary)" align="center">
          هر روز در این ساعت برای مرور فلش‌کارت‌هایت یادآوری می‌شویم.
        </GameText>

        <div className="leitner-reminder-time" dir="ltr" style={{ unicodeBidi: 'isolate' }}>
          {toFaDigits(preview)}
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

        {enabled && permission === 'granted' ? (
          <div role="note">
            <GameText size={11} lineHeight={18} color="var(--game-sky)" align="center">
              دسترسی نوتیفیکیشن مرورگر فعال است.
            </GameText>
          </div>
        ) : null}

        {enabled && permission === 'denied' ? (
          <div role="note">
            <GameText size={11} lineHeight={18} color="var(--game-coral)" align="center">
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

        <div className="leitner-sheet-actions">
          <GameButton
            text="ذخیره ساعت یادآور"
            loading={isSaving}
            fullWidth
            onClick={handleSave}
          />
          <GameButton text="انصراف" variant="glass" fullWidth onClick={onDismiss} />
        </div>
      </div>
    </GameSheet>
  );
}
