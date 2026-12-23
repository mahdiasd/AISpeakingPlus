import { type ClipboardEvent, type KeyboardEvent } from 'react';
import { OTPInput, type SlotProps } from 'input-otp';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  filterNumericInput,
  normalizeDigits,
} from '@aispeaking/domain/utils/phoneUtils';

const PHONE_LENGTH = 11;
const PLACEHOLDER_DIGITS = '09123456789';
const PHONE_GROUPS = [
  [0, 1, 2, 3],
  [4, 5, 6],
  [7, 8, 9, 10],
] as const;

export interface AnimatedPhoneInputProps {
  readonly value: string;
  readonly isError?: boolean;
  readonly disabled?: boolean;
  readonly onChange: (phone: string) => void;
  readonly onSubmit: () => void;
}

function normalizePhoneInput(rawValue: string): string {
  const ascii = normalizeDigits(rawValue).replace(/[\s\-()]/g, '');
  const local = ascii.startsWith('+98')
    ? `0${ascii.slice(3)}`
    : ascii.startsWith('0098')
      ? `0${ascii.slice(4)}`
      : ascii;
  return filterNumericInput(local, PHONE_LENGTH);
}

/**
 * 11-digit Iranian mobile input styled after `AnimatedOtpInput` (`input-otp` + `motion`),
 * grouped in a compact responsive 4-3-4 layout that fits 360px mobile screens cleanly.
 */
export function AnimatedPhoneInput({
  value,
  isError = false,
  disabled = false,
  onChange,
  onSubmit,
}: AnimatedPhoneInputProps) {
  const handleChange = (rawValue: string) => {
    onChange(normalizePhoneInput(rawValue));
  };

  const handlePaste = (event: ClipboardEvent<HTMLInputElement>) => {
    const pasted = event.clipboardData?.getData('text');
    if (!pasted) return;
    event.preventDefault();
    onChange(normalizePhoneInput(pasted));
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      onSubmit();
    }
  };

  return (
    <div className="flex w-full flex-col gap-1.5">
      <span className="text-right text-xs font-medium text-[var(--game-text-secondary)]">
        شماره موبایل
      </span>

      <div
        dir="ltr"
        style={{
          unicodeBidi: 'isolate',
          width: '100%',
        }}
      >
        <OTPInput
          value={value}
          onChange={handleChange}
          onPaste={handlePaste}
          onKeyDown={handleKeyDown}
          maxLength={PHONE_LENGTH}
          disabled={disabled}
          inputMode="numeric"
          autoComplete="tel-national"
          aria-label="شماره موبایل"
          spellCheck={false}
          style={{ fontSize: '16px', cursor: 'text' }}
          containerClassName="relative group flex w-full items-center"
          render={({ slots }) => (
            <PhoneSlotGroups slots={slots} isError={isError} />
          )}
        />
      </div>
    </div>
  );
}

function PhoneSlotGroups({
  slots,
  isError,
}: {
  readonly slots: SlotProps[];
  readonly isError: boolean;
}) {
  return (
    <div
      data-slot="input-phone-groups"
      className="pointer-events-none flex w-full items-center gap-1.5 sm:gap-2"
    >
      {PHONE_GROUPS.map((indices, groupIdx) => (
        <div
          key={groupIdx}
          className="contents"
        >
          <div
            data-slot="input-phone-group"
            className={`flex min-w-0 items-center ${indices.length === 4 ? 'flex-[4]' : 'flex-[3]'}`}
          >
            {indices.map((index) => {
              const slot = slots[index];
              return (
                <AnimatedPhoneSlot
                  key={index}
                  index={index}
                  char={slot?.char ?? null}
                  hasFakeCaret={slot?.hasFakeCaret ?? false}
                  isActive={slot?.isActive ?? false}
                  isError={isError}
                />
              );
            })}
          </div>
          {groupIdx < PHONE_GROUPS.length - 1 ? (
            <span
              aria-hidden="true"
              className="h-[2px] w-1.5 shrink-0 rounded-full"
              style={{ background: 'var(--game-stroke-strong, rgba(255, 255, 255, 0.2))' }}
            />
          ) : null}
        </div>
      ))}
    </div>
  );
}

function AnimatedPhoneSlot({
  index,
  char,
  hasFakeCaret,
  isActive,
  isError,
}: {
  readonly index: number;
  readonly char: string | null;
  readonly hasFakeCaret: boolean;
  readonly isActive: boolean;
  readonly isError: boolean;
}) {
  const prefersReducedMotion = useReducedMotion();

  const borderColor = isError
    ? 'var(--game-coral, #F43F5E)'
    : isActive
      ? 'var(--game-blue, #38BDF8)'
      : char
        ? 'color-mix(in srgb, var(--game-blue, #38BDF8) 45%, transparent)'
        : 'var(--game-stroke-strong, rgba(255, 255, 255, 0.14))';

  const boxShadow = isError && isActive
    ? '0 0 0 2.5px color-mix(in srgb, var(--game-coral, #F43F5E) 22%, transparent)'
    : isActive
      ? '0 0 0 2.5px color-mix(in srgb, var(--game-blue, #38BDF8) 22%, transparent)'
      : 'none';

  return (
    <motion.div
      data-slot="input-phone-slot"
      data-active={isActive}
      animate={{
        scale: isActive && !prefersReducedMotion ? 1.04 : 1,
      }}
      transition={
        prefersReducedMotion
          ? { duration: 0 }
          : { type: 'spring', stiffness: 420, damping: 28 }
      }
      style={{
        borderColor,
        boxShadow,
        background: isActive
          ? 'var(--game-panel-raised, rgba(255, 255, 255, 0.08))'
          : 'var(--game-panel, rgba(255, 255, 255, 0.04))',
        WebkitTapHighlightColor: 'transparent',
      }}
      className={`relative -ml-[1.5px] flex h-[48px] min-w-0 flex-1 items-center justify-center border-[1.5px] text-[16px] font-bold tracking-tight transition-colors duration-150 select-none first:ml-0 first:rounded-l-xl last:rounded-r-xl sm:h-[52px] sm:text-[18px] ${
        isActive ? 'z-10' : char ? 'z-[1]' : 'z-0'
      }`}
    >
      <AnimatePresence mode="popLayout" initial={false}>
        {char ? (
          <motion.span
            key={char}
            initial={
              prefersReducedMotion
                ? { opacity: 1 }
                : { opacity: 0, scale: 0.55, y: 7 }
            }
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, scale: 0.55, y: -7 }
            }
            transition={
              prefersReducedMotion
                ? { duration: 0 }
                : { type: 'spring', stiffness: 520, damping: 26 }
            }
            style={{
              fontFamily: 'var(--font-latin, "Poppins", sans-serif)',
              color: 'var(--game-text-primary)',
            }}
          >
            {char}
          </motion.span>
        ) : !isActive ? (
          <span
            aria-hidden="true"
            style={{
              fontFamily: 'var(--font-latin, "Poppins", sans-serif)',
              color: 'var(--game-text-muted)',
              opacity: 0.3,
            }}
          >
            {PLACEHOLDER_DIGITS[index] ?? ''}
          </span>
        ) : null}
      </AnimatePresence>

      {hasFakeCaret ? (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <motion.div
            animate={prefersReducedMotion ? { opacity: 1 } : { opacity: [1, 0, 1] }}
            transition={
              prefersReducedMotion
                ? { duration: 0 }
                : { duration: 0.9, repeat: Infinity, ease: 'easeInOut' }
            }
            className="h-5 w-[2px] rounded-full"
            style={{ background: 'var(--game-blue, #38BDF8)' }}
          />
        </div>
      ) : null}
    </motion.div>
  );
}
