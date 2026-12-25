import { useEffect, useRef, type FormEvent, type KeyboardEvent } from 'react';
import { OTPInput, type SlotProps } from 'input-otp';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { filterNumericInput } from '@aispeaking/domain/utils/phoneUtils';

export interface AnimatedOtpInputProps {
  readonly code: string;
  readonly length?: number;
  readonly isError?: boolean;
  readonly disabled?: boolean;
  readonly onCodeChanged: (otp: string) => void;
  readonly onDone: () => void;
}

/**
 * 5-digit OTP input inspired by Animate UI (`input-otp` + `motion`),
 * with spring character pop-in, active focus highlight, fake caret,
 * Persian/Arabic digit normalization, native SMS autofill capture, and reduced-motion support.
 */
export function AnimatedOtpInput({
  code,
  length = 5,
  isError = false,
  disabled = false,
  onCodeChanged,
  onDone,
}: AnimatedOtpInputProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const latestCodeRef = useRef(code);
  latestCodeRef.current = code;
  const onCodeChangedRef = useRef(onCodeChanged);
  onCodeChangedRef.current = onCodeChanged;

  const syncFromDomValue = (rawValue: string) => {
    const normalized = filterNumericInput(rawValue, length);
    if (normalized.length > 0 && normalized !== latestCodeRef.current) {
      latestCodeRef.current = normalized;
      onCodeChangedRef.current(normalized);
    }
  };

  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;

    let rafId = 0;
    let timeoutId = 0;

    const handleNativeSync = () => {
      syncFromDomValue(el.value);
    };

    const scheduleSync = () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timeoutId);
      rafId = window.requestAnimationFrame(() => {
        syncFromDomValue(el.value);
      });
      timeoutId = window.setTimeout(() => {
        syncFromDomValue(el.value);
      }, 50);
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        scheduleSync();
      }
    };

    el.addEventListener('input', handleNativeSync);
    el.addEventListener('change', handleNativeSync);
    el.addEventListener('focus', handleNativeSync);
    el.addEventListener('compositionend', handleNativeSync);
    window.addEventListener('focus', scheduleSync);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timeoutId);
      el.removeEventListener('input', handleNativeSync);
      el.removeEventListener('change', handleNativeSync);
      el.removeEventListener('focus', handleNativeSync);
      el.removeEventListener('compositionend', handleNativeSync);
      window.removeEventListener('focus', scheduleSync);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [length]);

  const handleChange = (rawValue: string) => {
    const normalized = filterNumericInput(rawValue, length);
    latestCodeRef.current = normalized;
    onCodeChanged(normalized);
  };

  const handleInput = (event: FormEvent<HTMLInputElement>) => {
    syncFromDomValue(event.currentTarget.value);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      onDone();
    }
  };

  return (
    <div
      dir="ltr"
      style={{
        unicodeBidi: 'isolate',
        width: '100%',
        display: 'flex',
        justifyContent: 'center',
      }}
    >
      <OTPInput
        ref={inputRef}
        id="otp-code-input"
        name="one-time-code"
        type="text"
        value={code}
        onChange={handleChange}
        onInput={handleInput}
        onKeyDown={handleKeyDown}
        pasteTransformer={(pasted) => filterNumericInput(pasted, length)}
        maxLength={length}
        disabled={disabled}
        autoFocus
        inputMode="numeric"
        autoComplete="one-time-code"
        autoCapitalize="off"
        autoCorrect="off"
        aria-label="کد تایید ۵ رقمی"
        spellCheck={false}
        style={{ fontSize: '16px', cursor: 'text' }}
        containerClassName="relative group flex items-center justify-center w-full"
        render={({ slots }) => (
          <OtpSlotGroup slots={slots} length={length} isError={isError} />
        )}
      />
    </div>
  );
}

function OtpSlotGroup({
  slots,
  length,
  isError,
}: {
  readonly slots: SlotProps[];
  readonly length: number;
  readonly isError: boolean;
}) {
  return (
    <div
      data-slot="input-otp-group"
      className="pointer-events-none flex items-center justify-center gap-2 sm:gap-2.5"
    >
      {Array.from({ length }, (_, index) => {
        const slot = slots[index];
        return (
          <AnimatedOtpSlot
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
  );
}

function AnimatedOtpSlot({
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

  const boxShadow = isError
    ? '0 0 0 3px color-mix(in srgb, var(--game-coral, #F43F5E) 20%, transparent)'
    : isActive
      ? '0 0 0 3px color-mix(in srgb, var(--game-blue, #38BDF8) 22%, transparent)'
      : 'none';

  return (
    <motion.div
      data-slot="input-otp-slot"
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
      className="relative flex h-[54px] w-[46px] sm:h-[58px] sm:w-[50px] items-center justify-center rounded-2xl border-[1.5px] text-[22px] font-bold tracking-tight transition-colors duration-150 select-none"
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
