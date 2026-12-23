import { useEffect, useState } from 'react';
import { filterNumericInput, isValidIranianMobile } from '@aispeaking/domain/utils/phoneUtils';
import { GameButton, GameSheet, GameText, GameTextField, toFaDigits, useWebOtp } from '@aispeaking/ui';
import {
  SUBSCRIPTION_REGISTER_CONFIRM,
  SUBSCRIPTION_REGISTER_SUBTITLE,
  SUBSCRIPTION_REGISTER_TITLE,
} from './SubscriptionContract.js';

export interface SubscriptionRegisterSheetProps {
  readonly visible: boolean;
  readonly step: 1 | 2;
  readonly isLoading: boolean;
  readonly errorMessage: string | null;
  readonly onDismiss: () => void;
  readonly onSendOtp: (phone: string) => void;
  readonly onVerifyOtp: (phone: string, otp: string) => void;
  readonly onEditPhone: () => void;
}

/**
 * In-place guest OTP login/registration sheet used to gate subscription checkout
 * without importing any other feature package.
 */
export function SubscriptionRegisterSheet({
  visible,
  step,
  isLoading,
  errorMessage,
  onDismiss,
  onSendOtp,
  onVerifyOtp,
  onEditPhone,
}: SubscriptionRegisterSheetProps) {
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
    <GameSheet visible={visible} onDismiss={onDismiss} ariaLabel={SUBSCRIPTION_REGISTER_TITLE}>
      <div className="subscription-register-sheet">
        <GameText size={19} bold align="center">
          {step === 2 ? 'کد تایید رو وارد کن' : SUBSCRIPTION_REGISTER_TITLE}
        </GameText>

        <GameText size={13} lineHeight={21} color="var(--game-text-secondary)" align="center">
          {step === 2
            ? `کدی که برات به شماره ${toFaDigits(phoneNumber)} پیامک کردیم رو بنویس.`
            : SUBSCRIPTION_REGISTER_SUBTITLE}
        </GameText>

        <div style={{ width: '100%' }}>
          {step === 1 ? (
            <GameTextField
              label="شماره موبایل"
              placeholder="09123456789"
              value={phoneNumber}
              onChange={(raw) => {
                setPhoneNumber(filterNumericInput(raw, 11));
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
              placeholder="•••••"
              value={otpCode}
              onChange={(raw) => {
                setOtpCode(filterNumericInput(raw, 6));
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
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', width: '100%' }}>
            <GameButton
              text={SUBSCRIPTION_REGISTER_CONFIRM}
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
