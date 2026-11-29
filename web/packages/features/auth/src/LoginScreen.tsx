import { useRef } from 'react';
import {
  AppBackButton,
  authVectorSrc,
  dialogMessageVectorSrc,
  EditIcon,
  GameButton,
  GameChip,
  GameText,
  GameTextField,
  GlassPanel,
  RefreshIcon,
} from '@aispeaking/ui';
import type { LoginIntent, LoginStep, LoginUiState } from './loginContract.js';

export interface LoginScreenProps {
  readonly uiState: LoginUiState;
  readonly onIntent: (intent: LoginIntent) => void;
  readonly onNavigateBack?: () => void;
}

const PERSIAN_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'] as const;

function toPersianDigits(num: number): string {
  return String(num)
    .split('')
    .map((ch) => {
      const idx = Number(ch);
      return Number.isNaN(idx) ? ch : (PERSIAN_DIGITS[idx] ?? ch);
    })
    .join('');
}

export function LoginScreen({
  uiState,
  onIntent,
  onNavigateBack,
}: LoginScreenProps) {
  const handleBack = () => {
    if (uiState.step === 'ENTER_OTP') {
      onIntent({ type: 'CHANGE_PHONE_CLICKED' });
    } else if (onNavigateBack) {
      onNavigateBack();
    } else {
      onIntent({ type: 'SKIP_GUEST_CLICKED' });
    }
  };

  return (
    <main
      dir="rtl"
      className="login-screen-bg"
      style={{
        display: 'flex',
        flexDirection: 'column',
        width: '100%',
        minHeight: '100dvh',
        paddingTop: 'env(safe-area-inset-top)',
        paddingBottom: 'env(safe-area-inset-bottom)',
        boxSizing: 'border-box',
      }}
    >
      <style>{`
        .login-screen-bg {
          background: linear-gradient(180deg, #1B1F4B 0%, #0E1433 50%, var(--game-ink) 100%);
        }
        [data-theme="light"] .login-screen-bg {
          background: linear-gradient(180deg, #EBF4FF 0%, #F4F6F9 50%, #FFFFFF 100%);
        }
        @keyframes authFloat {
          0%, 100% { transform: translateY(-4px); }
          50% { transform: translateY(4px); }
        }
        .auth-character-float {
          animation: authFloat 2.4s ease-in-out infinite;
        }
        @media (prefers-reduced-motion: reduce) {
          .auth-character-float { animation: none; }
        }
      `}</style>

      <header
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          width: '100%',
          padding: '12px 16px',
          boxSizing: 'border-box',
        }}
      >
        <AppBackButton onClick={handleBack} />

        <GameText size={17} bold align="center">
          ورود به حساب
        </GameText>

        <div aria-hidden="true" style={{ width: '38px', height: '38px' }} />
      </header>

      <div
        style={{
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '12px 18px',
          boxSizing: 'border-box',
        }}
      >
        <div
          style={{
            width: '100%',
            maxWidth: '440px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '14px',
          }}
        >
          <CharacterHeroSection step={uiState.step} />

          <GlassPanel
            variant="solid"
            style={{
              width: '100%',
              borderRadius: '30px',
              borderColor: 'var(--game-stroke-strong)',
            }}
          >
            <div
              style={{
                padding: '24px 20px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
              }}
            >
              {uiState.step === 'ENTER_PHONE' ? (
                <PhoneInputStep uiState={uiState} onIntent={onIntent} />
              ) : (
                <OtpInputStep uiState={uiState} onIntent={onIntent} />
              )}
            </div>
          </GlassPanel>

          <GameText
            size={12}
            color="var(--game-text-muted)"
            align="center"
            style={{ marginTop: '2px' }}
          >
            ورود امن و سریع با کد یک‌بار مصرف پیامکی
          </GameText>
        </div>
      </div>
    </main>
  );
}

function CharacterHeroSection({ step }: { readonly step: LoginStep }) {
  const message =
    step === 'ENTER_PHONE'
      ? 'سلام دوست من!\nشماره موبایلت رو بنویس تا با هم شروع کنیم.'
      : 'عالیه!\nکدی که برات پیامک شد رو وارد کن.';

  return (
    <div
      className="auth-character-float"
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        width: '100%',
        gap: '8px',
      }}
    >
      <div
        style={{
          padding: '10px 16px',
          borderRadius: '20px',
          background: 'var(--game-panel-raised)',
          border: '1px solid var(--game-stroke-strong)',
          maxWidth: '340px',
        }}
      >
        <GameText
          size={14}
          lineHeight={22}
          bold
          align="center"
          style={{ whiteSpace: 'pre-line' }}
        >
          {message}
        </GameText>
      </div>

      <img
        src={step === 'ENTER_PHONE' ? authVectorSrc : dialogMessageVectorSrc}
        alt=""
        aria-hidden="true"
        style={{ width: '132px', height: '132px', objectFit: 'contain' }}
      />
    </div>
  );
}

function PhoneInputStep({
  uiState,
  onIntent,
}: {
  readonly uiState: LoginUiState;
  readonly onIntent: (intent: LoginIntent) => void;
}) {
  const canSubmit = !uiState.isLoading && uiState.phoneNumber.trim().length > 0;
  const error = uiState.phoneError ?? uiState.generalError;

  return (
    <div
      style={{
        width: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: '14px',
      }}
    >
      <GameText size={22} bold align="center">
        ورود / ثبت‌نام
      </GameText>

      <GameText
        size={13}
        lineHeight={21}
        color="var(--game-text-secondary)"
        align="center"
      >
        برای شروع یادگیری و گفتگو، شماره موبایلت رو وارد کن.
      </GameText>

      <GameTextField
        value={uiState.phoneNumber}
        onChange={(phone) => onIntent({ type: 'ON_PHONE_CHANGED', phone })}
        label="شماره موبایل"
        placeholder="09123456789"
        type="tel"
        inputMode="numeric"
        autoComplete="tel-national"
        maxLength={11}
        ltr
        isError={uiState.phoneError !== null}
        onSubmit={() => {
          if (canSubmit) {
            onIntent({ type: 'SEND_OTP_CLICKED' });
          }
        }}
      />

      {error ? (
        <GameText size={12} color="var(--game-coral)" align="center">
          {error}
        </GameText>
      ) : null}

      <GameButton
        text="ارسال کد تایید"
        onClick={() => onIntent({ type: 'SEND_OTP_CLICKED' })}
        fullWidth
        disabled={!canSubmit}
        loading={uiState.isLoading}
      />

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          width: '100%',
          gap: '10px',
        }}
      >
        <div style={{ flex: 1, height: '1px', background: 'var(--game-stroke)' }} />
        <GameText size={12} color="var(--game-text-muted)">
          یا
        </GameText>
        <div style={{ flex: 1, height: '1px', background: 'var(--game-stroke)' }} />
      </div>

      <GameButton
        text="ورود به‌عنوان مهمان"
        onClick={() => onIntent({ type: 'SKIP_GUEST_CLICKED' })}
        variant="glass"
        height={48}
        textSize={14}
        fullWidth
        disabled={uiState.isLoading}
      />

      <GameText
        size={11}
        lineHeight={18}
        color="var(--game-text-muted)"
        align="center"
      >
        می‌تونی بدون ثبت‌نام شروع کنی؛ فقط یادت باشه پیشرفتت روی همین دستگاه ذخیره میشه.
      </GameText>
    </div>
  );
}

function OtpInputStep({
  uiState,
  onIntent,
}: {
  readonly uiState: LoginUiState;
  readonly onIntent: (intent: LoginIntent) => void;
}) {
  const canSubmit = !uiState.isLoading && uiState.otpCode.trim().length > 0;
  const error = uiState.otpError ?? uiState.generalError;

  return (
    <div
      style={{
        width: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: '14px',
      }}
    >
      <GameText size={22} bold align="center">
        کد تایید رو وارد کن
      </GameText>

      <GameText size={13} color="var(--game-text-secondary)" align="center">
        کدی که برات پیامک کردیم رو بنویس:
      </GameText>

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '10px',
          flexWrap: 'wrap',
        }}
      >
        <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>
          <GameText size={17} bold latin>
            {uiState.phoneNumber}
          </GameText>
        </span>

        <GameChip
          text="ویرایش شماره"
          accent="sky"
          icon={<EditIcon style={{ width: '14px', height: '14px' }} />}
          onClick={() => onIntent({ type: 'CHANGE_PHONE_CLICKED' })}
        />
      </div>

      <OtpDigitBoxes
        code={uiState.otpCode}
        isError={uiState.otpError !== null}
        onCodeChanged={(otp) => {
          onIntent({ type: 'ON_OTP_CHANGED', otp });
          if (otp.length === 5 && !uiState.isLoading) {
            onIntent({ type: 'VERIFY_OTP_CLICKED', otpOverride: otp });
          }
        }}
        onDone={() => {
          if (canSubmit) {
            onIntent({ type: 'VERIFY_OTP_CLICKED' });
          }
        }}
      />

      {error ? (
        <GameText size={12} color="var(--game-coral)" align="center">
          {error}
        </GameText>
      ) : null}

      <GameButton
        text="تایید و ورود"
        variant="gold"
        onClick={() => onIntent({ type: 'VERIFY_OTP_CLICKED' })}
        fullWidth
        disabled={!canSubmit}
        loading={uiState.isLoading}
      />

      <div
        style={{
          display: 'flex',
          justifyContent: 'center',
          width: '100%',
        }}
      >
        {uiState.canResendOtp ? (
          <GameChip
            text="ارسال دوباره کد"
            accent="blue"
            icon={<RefreshIcon style={{ width: '14px', height: '14px' }} />}
            onClick={() => onIntent({ type: 'RESEND_OTP_CLICKED' })}
          />
        ) : (
          <GameText size={12} color="var(--game-text-secondary)">
            {`ارسال دوباره کد تا ${toPersianDigits(uiState.countdownSeconds)} ثانیه دیگه`}
          </GameText>
        )}
      </div>
    </div>
  );
}

function OtpDigitBoxes({
  code,
  isError,
  onCodeChanged,
  onDone,
}: {
  readonly code: string;
  readonly isError: boolean;
  readonly onCodeChanged: (otp: string) => void;
  readonly onDone: () => void;
}) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const boxCount = 5;

  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        display: 'flex',
        justifyContent: 'center',
      }}
    >
      <input
        ref={inputRef}
        type="text"
        inputMode="numeric"
        autoComplete="one-time-code"
        aria-label="کد تایید ۵ رقمی"
        maxLength={boxCount}
        value={code}
        onChange={(e) => {
          const raw = e.target.value;
          onCodeChanged(raw.slice(0, boxCount));
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            onDone();
          }
        }}
        style={{
          position: 'absolute',
          inset: 0,
          opacity: 0,
          width: '100%',
          height: '100%',
          fontSize: '16px',
          cursor: 'text',
        }}
      />

      <div
        dir="ltr"
        style={{
          display: 'flex',
          justifyContent: 'center',
          gap: '8px',
          width: '100%',
          unicodeBidi: 'isolate',
        }}
      >
        {Array.from({ length: boxCount }, (_, index) => {
          const char = code[index] ?? '';
          const isFocused =
            code.length === index || (index === boxCount - 1 && code.length >= boxCount);

          const borderColor = isError
            ? 'var(--game-coral)'
            : isFocused
              ? 'var(--game-blue)'
              : char
                ? 'color-mix(in srgb, var(--game-blue) 50%, transparent)'
                : 'var(--game-stroke-strong)';

          return (
            <button
              key={index}
              type="button"
              tabIndex={-1}
              onClick={() => {
                if (index < code.length) {
                  onCodeChanged(code.slice(0, index));
                }
                inputRef.current?.focus();
              }}
              style={{
                width: '50px',
                height: '60px',
                borderRadius: '16px',
                background: isFocused ? 'var(--game-panel-raised)' : 'var(--game-panel)',
                border: `${isFocused ? 2 : 1}px solid ${borderColor}`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'text',
                padding: 0,
                WebkitTapHighlightColor: 'transparent',
              }}
            >
              <GameText size={24} bold latin align="center">
                {char}
              </GameText>
            </button>
          );
        })}
      </div>
    </div>
  );
}
