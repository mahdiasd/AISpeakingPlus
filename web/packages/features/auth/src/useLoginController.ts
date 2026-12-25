import { useCallback, useEffect, useRef, useState } from 'react';
import type { AuthRepository } from '@aispeaking/domain/repositories/authRepository';
import type {
  SendOtpUseCase,
  VerifyOtpUseCase,
} from '@aispeaking/domain/usecases/authUseCases';
import type { SyncGuestProgressUseCase } from '@aispeaking/domain/usecases/stageUseCases';
import {
  filterNumericInput,
  isValidIranianMobile,
} from '@aispeaking/domain/utils/phoneUtils';
import type {
  LoginEffect,
  LoginIntent,
  LoginUiState,
} from './loginContract.js';
import { useWebOtp } from './useWebOtp.js';

export interface UseLoginControllerDeps {
  readonly sendOtpUseCase: SendOtpUseCase;
  readonly verifyOtpUseCase: VerifyOtpUseCase;
  readonly syncGuestProgressUseCase: SyncGuestProgressUseCase;
  readonly authRepository: AuthRepository;
  readonly onEffect: (effect: LoginEffect) => void;
  readonly onAnalyticsEvent?: (
    name: string,
    params?: Readonly<Record<string, string | number | boolean>>,
  ) => void;
}

const INVALID_PHONE_MESSAGE =
  'شماره موبایل باید ۱۱ رقمی و معتبر باشه (مثلاً ۰۹۱۲۳۴۵۶۷۸۹)';
const INCOMPLETE_OTP_MESSAGE = 'کد تایید رو کامل وارد کن.';
const DEFAULT_SEND_ERROR = 'خطا در ارسال کد تایید';
const DEFAULT_VERIFY_ERROR =
  'کد تایید اشتباهه یا منقضی شده، لطفاً دوباره چک کن.';

export function useLoginController({
  sendOtpUseCase,
  verifyOtpUseCase,
  syncGuestProgressUseCase,
  authRepository,
  onEffect,
  onAnalyticsEvent,
}: UseLoginControllerDeps) {
  const [uiState, setUiState] = useState<LoginUiState>(() => {
    const pendingPhone = authRepository.getPendingOtpPhone();
    if (pendingPhone && pendingPhone.trim().length > 0) {
      return {
        step: 'ENTER_OTP',
        phoneNumber: pendingPhone,
        otpCode: '',
        isLoading: false,
        phoneError: null,
        otpError: null,
        generalError: null,
        countdownSeconds: 0,
        canResendOtp: true,
      };
    }
    return {
      step: 'ENTER_PHONE',
      phoneNumber: '',
      otpCode: '',
      isLoading: false,
      phoneError: null,
      otpError: null,
      generalError: null,
      countdownSeconds: 0,
      canResendOtp: false,
    };
  });

  const stateRef = useRef(uiState);
  stateRef.current = uiState;

  const isBusyRef = useRef(false);
  const lastFailedOtpRef = useRef<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const onEffectRef = useRef(onEffect);
  onEffectRef.current = onEffect;
  const onAnalyticsEventRef = useRef(onAnalyticsEvent);
  onAnalyticsEventRef.current = onAnalyticsEvent;

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      clearTimer();
    };
  }, [clearTimer]);

  const startCountdown = useCallback(
    (totalSeconds: number) => {
      clearTimer();
      timerRef.current = setInterval(() => {
        setUiState((prev) => {
          const next = Math.max(0, prev.countdownSeconds - 1);
          if (next === 0) {
            clearTimer();
          }
          return {
            ...prev,
            countdownSeconds: next,
            canResendOtp: next === 0,
          };
        });
      }, 1000);
      setUiState((prev) => ({
        ...prev,
        countdownSeconds: totalSeconds,
        canResendOtp: totalSeconds === 0,
      }));
    },
    [clearTimer],
  );

  const sendOtp = useCallback(async (isResend = false) => {
    if (isBusyRef.current) return;
    const phone = stateRef.current.phoneNumber.trim();
    if (!isValidIranianMobile(phone)) {
      setUiState((prev) => ({ ...prev, phoneError: INVALID_PHONE_MESSAGE }));
      return;
    }

    onAnalyticsEventRef.current?.('otp_requested', { is_resend: isResend });

    isBusyRef.current = true;
    setUiState((prev) => ({
      ...prev,
      isLoading: true,
      phoneError: null,
      generalError: null,
    }));

    try {
      const result = await sendOtpUseCase.execute(phone);
      if (result.ok) {
        lastFailedOtpRef.current = null;
        authRepository.setPendingOtpPhone(phone);
        const cooldownSeconds = Math.max(30, Math.min(result.data, 60));
        setUiState((prev) => ({
          ...prev,
          isLoading: false,
          step: 'ENTER_OTP',
          otpCode: '',
          otpError: null,
          countdownSeconds: cooldownSeconds,
          canResendOtp: false,
        }));
        startCountdown(cooldownSeconds);
      } else {
        setUiState((prev) => ({
          ...prev,
          isLoading: false,
          generalError: result.error.message || DEFAULT_SEND_ERROR,
        }));
      }
    } finally {
      isBusyRef.current = false;
    }
  }, [authRepository, sendOtpUseCase, startCountdown]);

  const verifyOtp = useCallback(
    async (otpOverride?: string) => {
      if (isBusyRef.current) return;
      const phone = stateRef.current.phoneNumber.trim();
      const otp = (otpOverride ?? stateRef.current.otpCode).trim();

      if (otp.length < 4) {
        setUiState((prev) => ({ ...prev, otpError: INCOMPLETE_OTP_MESSAGE }));
        return;
      }

      isBusyRef.current = true;
      setUiState((prev) => ({
        ...prev,
        isLoading: true,
        otpError: null,
        generalError: null,
      }));

      try {
        const result = await verifyOtpUseCase.execute(phone, otp);
        if (result.ok) {
          lastFailedOtpRef.current = null;
          clearTimer();
          authRepository.setPendingOtpPhone(null);
          try {
            await syncGuestProgressUseCase.execute();
          } catch {
            // Guest sync is best-effort; never block login
          }
          setUiState((prev) => ({ ...prev, isLoading: false }));
          onAnalyticsEventRef.current?.('login', {
            method: 'otp',
            user_level: result.data.languageLevel || 'A1',
          });
          onEffectRef.current({ type: 'LOGIN_SUCCESS', user: result.data });
          onEffectRef.current({ type: 'NAVIGATE_TO_MAIN' });
        } else {
          lastFailedOtpRef.current = otp;
          const kind = result.error.kind;
          const reason =
            kind === 'NETWORK_UNAVAILABLE' || kind === 'TIMEOUT'
              ? 'network'
              : kind === 'TOO_MANY_REQUESTS'
                ? 'rate_limited'
                : 'invalid_code';
          onAnalyticsEventRef.current?.('otp_failed', { reason });
          setUiState((prev) => ({
            ...prev,
            isLoading: false,
            otpCode: '',
            otpError: result.error.message || DEFAULT_VERIFY_ERROR,
          }));
        }
      } finally {
        isBusyRef.current = false;
      }
    },
    [authRepository, clearTimer, syncGuestProgressUseCase, verifyOtpUseCase],
  );

  const processIntent = useCallback(
    (intent: LoginIntent) => {
      switch (intent.type) {
        case 'ON_PHONE_CHANGED': {
          const filtered = filterNumericInput(intent.phone, 11);
          setUiState((prev) => ({
            ...prev,
            phoneNumber: filtered,
            phoneError: null,
            generalError: null,
          }));
          break;
        }
        case 'ON_OTP_CHANGED': {
          const filtered = filterNumericInput(intent.otp, 5);
          if (filtered.length < 5) {
            lastFailedOtpRef.current = null;
          }
          setUiState((prev) => ({
            ...prev,
            otpCode: filtered,
            otpError: null,
            generalError: null,
          }));
          if (
            filtered.length === 5 &&
            !isBusyRef.current &&
            filtered !== lastFailedOtpRef.current
          ) {
            void verifyOtp(filtered);
          }
          break;
        }
        case 'SEND_OTP_CLICKED':
          void sendOtp(false);
          break;
        case 'RESEND_OTP_CLICKED':
          if (stateRef.current.canResendOtp) {
            void sendOtp(true);
          }
          break;
        case 'VERIFY_OTP_CLICKED':
          void verifyOtp(intent.otpOverride);
          break;
        case 'CHANGE_PHONE_CLICKED':
          lastFailedOtpRef.current = null;
          clearTimer();
          authRepository.setPendingOtpPhone(null);
          setUiState((prev) => ({
            ...prev,
            step: 'ENTER_PHONE',
            otpCode: '',
            otpError: null,
            generalError: null,
            countdownSeconds: 0,
            canResendOtp: false,
          }));
          break;
        case 'SKIP_GUEST_CLICKED':
          clearTimer();
          authRepository.setPendingOtpPhone(null);
          onAnalyticsEventRef.current?.('guest_continue', {});
          onEffectRef.current({ type: 'NAVIGATE_TO_MAIN' });
          break;
        case 'DISMISS_ERROR':
          setUiState((prev) => ({
            ...prev,
            phoneError: null,
            otpError: null,
            generalError: null,
          }));
          break;
      }
    },
    [authRepository, clearTimer, sendOtp, verifyOtp],
  );

  const handleWebOtpReceived = useCallback(
    (code: string) => {
      processIntent({ type: 'ON_OTP_CHANGED', otp: code });
    },
    [processIntent],
  );

  useWebOtp({
    enabled: uiState.step === 'ENTER_OTP' && !uiState.isLoading,
    length: 5,
    onOtpReceived: handleWebOtpReceived,
  });

  return { uiState, processIntent };
}
