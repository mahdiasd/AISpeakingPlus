import { useId, useState, type CSSProperties, type HTMLInputTypeAttribute } from 'react';
import { clsx } from 'clsx';
import { GameText } from './GameText.js';

export interface GameTextFieldProps {
  readonly value: string;
  readonly onChange: (value: string) => void;
  readonly label?: string;
  readonly placeholder?: string;
  readonly type?: HTMLInputTypeAttribute;
  readonly inputMode?: 'text' | 'numeric' | 'tel' | 'email';
  readonly autoComplete?: string;
  readonly ltr?: boolean;
  readonly isError?: boolean;
  readonly disabled?: boolean;
  readonly maxLength?: number;
  readonly ariaLabel?: string;
  readonly onSubmit?: () => void;
  readonly className?: string;
  readonly style?: CSSProperties;
}

export function GameTextField({
  value,
  onChange,
  label,
  placeholder,
  type = 'text',
  inputMode,
  autoComplete,
  ltr = false,
  isError = false,
  disabled = false,
  maxLength,
  ariaLabel,
  onSubmit,
  className,
  style,
}: GameTextFieldProps) {
  const inputId = useId();
  const [focused, setFocused] = useState(false);

  const borderColor = isError
    ? 'var(--game-coral)'
    : focused
      ? 'var(--game-blue)'
      : 'var(--game-stroke-strong)';

  return (
    <div
      className={clsx('game-text-field', className)}
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '6px',
        width: '100%',
        ...style,
      }}
    >
      {label ? (
        <label htmlFor={inputId} style={{ cursor: 'pointer', alignSelf: 'flex-start' }}>
          <GameText size={13} bold color="var(--game-text-secondary)">
            {label}
          </GameText>
        </label>
      ) : null}

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          width: '100%',
          minHeight: '52px',
          padding: '0 14px',
          borderRadius: '16px',
          background: focused ? 'var(--game-panel-raised)' : 'var(--game-panel)',
          border: `${focused || isError ? 1.5 : 1}px solid ${borderColor}`,
          boxSizing: 'border-box',
          transition: 'border-color 150ms ease, background 150ms ease',
        }}
      >
        <input
          id={inputId}
          type={type}
          inputMode={inputMode}
          autoComplete={autoComplete}
          value={value}
          disabled={disabled}
          maxLength={maxLength}
          aria-label={ariaLabel}
          placeholder={placeholder}
          dir={ltr ? 'ltr' : 'rtl'}
          onChange={(e) => onChange(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && onSubmit) {
              e.preventDefault();
              onSubmit();
            }
          }}
          style={{
            width: '100%',
            border: 'none',
            outline: 'none',
            background: 'transparent',
            color: 'var(--game-text-primary)',
            fontSize: '16px',
            fontWeight: 600,
            lineHeight: '24px',
            fontFamily: ltr ? 'var(--font-latin)' : 'var(--font-sans)',
            textAlign: ltr ? 'left' : 'right',
            unicodeBidi: ltr ? 'isolate' : undefined,
          }}
        />
      </div>
    </div>
  );
}
