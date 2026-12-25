import {
  AppBackButton,
  appLogoSrc,
  authVectorSrc,
  dialogMessageVectorSrc,
  EditIcon,
  GameButton,
  GameChip,
  GameText,
  loginDesktopHeroSrc,
  ProfileIcon,
  RefreshIcon,
} from '@aispeaking/ui';
import { AnimatedOtpInput } from './AnimatedOtpInput.js';
import { AnimatedPhoneInput } from './AnimatedPhoneInput.js';
import type { LoginIntent, LoginStep, LoginUiState } from './loginContract.js';

export interface LoginScreenProps {
  readonly uiState: LoginUiState;
  readonly onIntent: (intent: LoginIntent) => void;
  readonly onNavigateBack?: () => void;
  readonly onOpenExternalUrl?: (url: string) => void;
}

const TERMS_URL = 'https://aispeaking.ir/terms/';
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
  onOpenExternalUrl,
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
      className="login-shell min-h-dvh w-full lg:grid lg:grid-cols-[minmax(400px,42%)_1fr]"
      style={{
        paddingTop: 'env(safe-area-inset-top)',
        paddingBottom: 'env(safe-area-inset-bottom)',
      }}
    >
      <style>{`
        .login-shell {
          background: radial-gradient(circle at 50% 0%, #151E3B 0%, #090C15 58%);
          color: var(--game-text-primary);
        }
        [data-theme="light"] .login-shell {
          background: linear-gradient(180deg, #EBF4FF 0%, #F4F6F9 50%, #FFFFFF 100%);
        }
        .login-mobile-card {
          background: radial-gradient(circle at 50% 0%, rgba(44, 72, 138, 0.28) 0%, rgba(15, 20, 35, 0.9) 62%);
          border: 1px solid rgba(255, 255, 255, 0.1);
          box-shadow: 0 24px 48px rgba(0, 0, 0, 0.45);
        }
        [data-theme="light"] .login-mobile-card {
          background: rgba(255, 255, 255, 0.88);
          border: 1px solid var(--game-stroke-strong);
          box-shadow: 0 20px 40px rgba(15, 23, 42, 0.08);
        }
        @media (min-width: 1024px) {
          .login-mobile-card {
            background: transparent;
            border: none;
            box-shadow: none;
          }
          [data-theme="light"] .login-mobile-card {
            background: transparent;
            border: none;
            box-shadow: none;
          }
        }
      `}</style>

      {/* Right Column (Start in RTL): Form Panel on Desktop, Full Column on Mobile */}
      <section className="flex min-h-dvh flex-col justify-between px-4 py-3 sm:px-6 lg:px-10 lg:py-6">
        {/* Mobile Header */}
        <header className="flex w-full items-center justify-between lg:hidden">
          <AppBackButton onClick={handleBack} />

          <div
            className="ai-glass-surface rounded-full border px-[18px] py-[7px]"
            style={{
              background: 'var(--ai-hud-glass-bg)',
              borderColor: 'var(--ai-hud-glass-border)',
              boxShadow: 'var(--ai-hud-glass-shadow)',
              backdropFilter: 'blur(14px) saturate(1.6)',
              WebkitBackdropFilter: 'blur(14px) saturate(1.6)',
            }}
          >
            <GameText size={16} lineHeight={22} bold align="center">
              ورود به حساب
            </GameText>
          </div>

          <div aria-hidden="true" className="h-[38px] w-[38px]" />
        </header>

        {/* Desktop Header */}
        <header className="hidden w-full items-center justify-between lg:flex">
          <AppBackButton onClick={handleBack} />

          <div className="flex items-center gap-2.5">
            <span
              dir="ltr"
              style={{
                unicodeBidi: 'isolate',
                fontFamily: 'var(--font-latin, "Poppins", sans-serif)',
              }}
              className="text-sm font-semibold tracking-tight"
            >
              AI Speaking
            </span>
            <img
              src={appLogoSrc}
              alt="AI Speaking"
              className="h-8 w-8 object-contain"
            />
          </div>
        </header>

        {/* Center Content */}
        <div className="mx-auto flex w-full max-w-[440px] flex-1 flex-col items-center justify-center gap-4 py-4 lg:max-w-[380px]">
          <MobileCharacterSpeech step={uiState.step} />

          <div className="login-mobile-card w-full rounded-[28px] p-5 sm:p-6 lg:rounded-none lg:p-0">
            {uiState.step === 'ENTER_PHONE' ? (
              <PhoneInputStep
                uiState={uiState}
                onIntent={onIntent}
                onOpenExternalUrl={onOpenExternalUrl}
              />
            ) : (
              <OtpInputStep uiState={uiState} onIntent={onIntent} />
            )}
          </div>
        </div>

        {/* Desktop Footer */}
        <footer className="hidden w-full items-center justify-between text-xs lg:flex">
          <GameText size={11} color="var(--game-text-muted)">
            مکالمه انگلیسی، مثل یک ماجراجویی
          </GameText>
          <GameText size={11} color="var(--game-text-muted)">
            آزمون تعیین سطح رایگان
          </GameText>
        </footer>

        {/* Mobile Bottom Spacer */}
        <div className="h-2 lg:hidden" aria-hidden="true" />
      </section>

      {/* Left Column (End in RTL): Desktop Hero Showcase Panel */}
      <aside className="relative hidden overflow-hidden p-4 lg:flex">
        <div className="relative flex h-full w-full flex-col justify-end overflow-hidden rounded-[28px] border border-white/10">
          <img
            src={loginDesktopHeroSrc}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 h-full w-full object-cover object-center"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#070A12] via-[#090C15]/45 to-[#090C15]/20"
          />

          <div className="relative z-10 flex flex-col gap-3 p-6 xl:p-8">
            <div className="flex items-center gap-4 rounded-2xl border border-white/15 bg-[#101626]/75 p-5 backdrop-blur-xl">
              <img
                src={
                  uiState.step === 'ENTER_PHONE'
                    ? authVectorSrc
                    : dialogMessageVectorSrc
                }
                alt=""
                aria-hidden="true"
                className="h-14 w-14 shrink-0 rounded-full border border-white/20 bg-white/5 object-cover"
              />
              <div className="flex flex-col gap-1.5">
                <h2 className="text-base font-bold text-white">
                  آماده یک گفتگوی واقعی به انگلیسی هستی؟
                </h2>
                <p className="text-xs leading-6 text-slate-300">
                  از سفارش قهوه در کافه تا مصاحبه شغلی؛ با تمرین روزانه و مرور هوشمند لغات، بدون استرس صحبت کن.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <FeaturePill label="مکالمه در موقعیت‌های روزمره" dotColor="#38BDF8" />
              <FeaturePill label="جعبه لایتنر هوشمند" dotColor="#A78BFA" />
              <FeaturePill label="ذخیره پیشرفت یادگیری" dotColor="#FBBF24" />
            </div>
          </div>
        </div>
      </aside>
    </main>
  );
}

function FeaturePill({
  label,
  dotColor,
}: {
  readonly label: string;
  readonly dotColor: string;
}) {
  return (
    <div className="inline-flex items-center gap-2 rounded-xl border border-white/12 bg-[#101626]/70 px-3.5 py-2 text-xs font-medium text-slate-200 backdrop-blur-md">
      <span
        aria-hidden="true"
        className="h-2 w-2 rounded-full"
        style={{ backgroundColor: dotColor }}
      />
      <span>{label}</span>
    </div>
  );
}

function MobileCharacterSpeech({ step }: { readonly step: LoginStep }) {
  const message =
    step === 'ENTER_PHONE'
      ? 'سلام دوست من! شماره موبایلت رو بنویس تا با هم شروع کنیم.'
      : 'عالیه! کدی که برات پیامک شد رو وارد کن.';

  return (
    <div className="flex w-full items-center gap-3 lg:hidden">
      <img
        src={step === 'ENTER_PHONE' ? authVectorSrc : dialogMessageVectorSrc}
        alt=""
        aria-hidden="true"
        className="h-12 w-12 shrink-0 rounded-full border object-cover"
        style={{
          borderColor: 'var(--game-stroke-strong)',
          background: 'var(--game-panel-raised)',
        }}
      />
      <div
        className="flex-1 rounded-2xl border px-4 py-3 backdrop-blur-md"
        style={{
          background: 'var(--game-panel)',
          borderColor: 'var(--game-stroke-strong)',
        }}
      >
        <GameText size={13} lineHeight={21} bold>
          {message}
        </GameText>
      </div>
    </div>
  );
}

function PhoneInputStep({
  uiState,
  onIntent,
  onOpenExternalUrl,
}: {
  readonly uiState: LoginUiState;
  readonly onIntent: (intent: LoginIntent) => void;
  readonly onOpenExternalUrl?: (url: string) => void;
}) {
  const canSubmit = !uiState.isLoading && uiState.phoneNumber.trim().length > 0;
  const error = uiState.phoneError ?? uiState.generalError;

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        if (canSubmit) {
          onIntent({ type: 'SEND_OTP_CLICKED' });
        }
      }}
      className="flex w-full flex-col items-center gap-3.5"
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

      <AnimatedPhoneInput
        value={uiState.phoneNumber}
        isError={uiState.phoneError !== null}
        disabled={uiState.isLoading}
        onChange={(phone) => onIntent({ type: 'ON_PHONE_CHANGED', phone })}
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

      <div className="flex w-full items-center gap-2.5">
        <div
          className="h-px flex-1"
          style={{ background: 'var(--game-stroke)' }}
        />
        <GameText size={12} color="var(--game-text-muted)">
          یا
        </GameText>
        <div
          className="h-px flex-1"
          style={{ background: 'var(--game-stroke)' }}
        />
      </div>

      <GameButton
        text="ورود به‌عنوان مهمان"
        icon={<ProfileIcon style={{ width: '16px', height: '16px' }} />}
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

      <p
        className="m-0 text-center text-[11px] leading-[18px]"
        style={{ color: 'var(--game-text-muted)' }}
      >
        ورود یا ثبت‌نام به منزله پذیرش{' '}
        <a
          href={TERMS_URL}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(event) => {
            if (onOpenExternalUrl) {
              event.preventDefault();
              onOpenExternalUrl(TERMS_URL);
            }
          }}
          className="inline-block px-0.5 font-medium underline underline-offset-4 transition-opacity active:opacity-75"
          style={{
            color: 'var(--game-blue, #38BDF8)',
            WebkitTapHighlightColor: 'transparent',
          }}
        >
          قوانین و مقررات
        </a>{' '}
        است.
      </p>
    </form>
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
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        if (canSubmit) {
          onIntent({ type: 'VERIFY_OTP_CLICKED' });
        }
      }}
      className="flex w-full flex-col items-center gap-3.5"
    >
      <GameText size={22} bold align="center">
        کد تایید رو وارد کن
      </GameText>

      <GameText size={13} color="var(--game-text-secondary)" align="center">
        کدی که برات پیامک کردیم رو بنویس:
      </GameText>

      <div className="flex flex-wrap items-center justify-center gap-2.5">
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

      <AnimatedOtpInput
        code={uiState.otpCode}
        length={5}
        isError={uiState.otpError !== null}
        disabled={uiState.isLoading}
        onCodeChanged={(otp) => {
          onIntent({ type: 'ON_OTP_CHANGED', otp });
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

      <div className="flex w-full justify-center">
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
    </form>
  );
}
