import { MinusIcon, PlusIcon, toFaDigits } from '@aispeaking/ui';

export interface NumberStepperProps {
  readonly label: string;
  /** Accessible name used in the increment/decrement button labels. */
  readonly itemName: string;
  readonly value: number;
  readonly min: number;
  readonly max: number;
  readonly pad?: number;
  readonly onDecrement: () => void;
  readonly onIncrement: () => void;
}

/**
 * Keyboardless numeric stepper with large plus/minus tap targets (no virtual keyboard),
 * matching the KMP `LeitnerReminderSheet` hour/minute picker.
 */
export function NumberStepper({
  label,
  itemName,
  value,
  min,
  max,
  pad = 2,
  onDecrement,
  onIncrement,
}: NumberStepperProps) {
  const display = toFaDigits(String(value).padStart(pad, '0'));

  return (
    <div className="leitner-stepper">
      <span className="leitner-stepper-label">{label}</span>
      <div className="leitner-stepper-row">
        <button
          type="button"
          className="leitner-stepper-btn ai-pressable ai-pressable-hover"
          aria-label={`افزایش ${itemName}`}
          disabled={value >= max}
          onClick={onIncrement}
        >
          <PlusIcon className="leitner-stepper-icon" />
        </button>
        <span dir="ltr" className="leitner-stepper-value" style={{ unicodeBidi: 'isolate' }}>
          {display}
        </span>
        <button
          type="button"
          className="leitner-stepper-btn ai-pressable ai-pressable-hover"
          aria-label={`کاهش ${itemName}`}
          disabled={value <= min}
          onClick={onDecrement}
        >
          <MinusIcon className="leitner-stepper-icon" />
        </button>
      </div>
    </div>
  );
}
