import { useEffect, useState } from 'react';
import {
  filterNumericInput,
  isValidIranianMobile,
} from '@aispeaking/domain/utils/phoneUtils';
import type { Stage } from '@aispeaking/domain/models/stage';
import {
  GameButton,
  GameSheet,
  GameText,
  GameTextField,
  toFaDigits,
  useWebOtp,
} from '@aispeaking/ui';

export interface RegisterBottomSheetProps {
  readonly visible: boolean;
  readonly stage: Stage | null;
  readonly step: 1 | 2;
  readonly isLoading: boolean;
  readonly errorMessage: string | null;
  readonly onDismiss: () => void;
  readonly onSendOtp: (phone: string) => void;
  readonly onVerifyOtp: (phone: string, otp: string) => void;
  readonly onEditPhone: () => void;
}

export function RegisterBottomSheet({
  visible,
  stage,
  step,
  isLoading,
  errorMessage,
  onDismiss,
  onSendOtp,
  onVerifyOtp,
  onEditPhone,
}: RegisterBottomSheetProps) {
  const [phoneNumber, setPhoneNumber] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) {
      setPhoneNumber('');
      setOtpCode('');
      setLocalError(null);
    }
  }, [visible]);

  useWebOtp({
    enabled: visible && step === 2 && !isLoading,
    length: 5,
    onOtpReceived: (code) => {
      const filtered = filterNumericInput(code, 5);
      setOtpCode(filtered);
      setLocalError(null);
      if (filtered.length === 5 && !isLoading) {
        onVerifyOtp(phoneNumber, filtered);
      }
    },
  });

  const activeError = errorMessage ?? localError;

  const displayTitle =
    step !== 1
      ? 'کد تایید رو وارد کن'
      : stage
        ? 'برای ادامه ماجراجویی وارد شو'
        : 'ورود به حساب کاربری';

  const displaySubtitle =
    step !== 1
      ? `کدی که برات به شماره ${toFaDigits(phoneNumber)} پیامک کردیم رو بنویس.`
      : stage
        ? `با ورود به حساب، مرحله «${stage.titleFa}» باز میشه و پیشرفتت همیشه ذخیره می‌مونه.`
        : 'برای ذخیره همیشگی پیشرفتت، شماره همراهت رو وارد کن.';

  const confirmText = stage ? 'تایید و باز کردن مرحله' : 'تایید و ادامه';

  const handleSend = () => {
    if (!isValidIranianMobile(phoneNumber)) {
      setLocalError('شماره موبایل باید ۱۱ رقم و با ۰۹ شروع شود.');
      return;
    }
    setLocalError(null);
    onSendOtp(phoneNumber);
  };

  const handleVerify = () => {
    if (otpCode.length < 4) {
      setLocalError('کد تایید را کامل وارد کن.');
      return;
    }
    setLocalError(null);
    onVerifyOtp(phoneNumber, otpCode);
  };

  return (
    <GameSheet visible={visible} onDismiss={onDismiss} ariaLabel={displayTitle}>
      <div className="box-border flex w-full flex-col items-center gap-3.5 px-[22px] pt-3 pb-6">
        <GameText size={19} bold align="center">
          {displayTitle}
        </GameText>

        <GameText size={13} lineHeight={21} color="var(--game-text-secondary)" align="center">
          {displaySubtitle}
        </GameText>

        <div className="w-full">
          {step === 1 ? (
            <GameTextField
              label="شماره موبایل"
              placeholder="09123456789"
              value={phoneNumber}
              onChange={(raw) => {
                const filtered = filterNumericInput(raw, 11);
                setPhoneNumber(filtered);
                setLocalError(null);
              }}
              ltr
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              isError={activeError !== null}
              onSubmit={handleSend}
            />
          ) : (
            <GameTextField
              label="کد تایید"
              ariaLabel="کد تایید ۵ رقمی"
              placeholder="•••••"
              value={otpCode}
              onChange={(raw) => {
                const filtered = filterNumericInput(raw, 6);
                setOtpCode(filtered);
                setLocalError(null);
              }}
              ltr
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              isError={activeError !== null}
              onSubmit={handleVerify}
            />
          )}
        </div>

        {activeError ? (
          <GameText size={12} color="var(--game-coral)" align="center">
            {activeError}
          </GameText>
        ) : null}

        {step === 1 ? (
          <GameButton
            text="ارسال کد تایید"
            onClick={handleSend}
            fullWidth
            disabled={isLoading || phoneNumber.length === 0}
            loading={isLoading}
          />
        ) : (
          <div className="flex w-full flex-col gap-2.5">
            <GameButton
              text={confirmText}
              onClick={handleVerify}
              variant="gold"
              fullWidth
              disabled={isLoading || otpCode.length === 0}
              loading={isLoading}
            />
            <GameButton
              text="ویرایش شماره موبایل"
              onClick={() => {
                setLocalError(null);
                setOtpCode('');
                onEditPhone();
              }}
              variant="glass"
              height={44}
              textSize={13}
              fullWidth
            />
          </div>
        )}
      </div>
    </GameSheet>
  );
}
