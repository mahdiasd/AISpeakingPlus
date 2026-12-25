import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { registerNativeSmsOtpBridge } from '@aispeaking/ui';
import { createAppError } from '@aispeaking/domain/models/error';
import { errResult, okResult } from '@aispeaking/domain/models/dataResult';
import type { User } from '@aispeaking/domain/models/user';
import type { AuthRepository } from '@aispeaking/domain/repositories/authRepository';
import type { StageProgressRepository } from '@aispeaking/domain/repositories/stageProgressRepository';
import {
  SendOtpUseCase,
  VerifyOtpUseCase,
} from '@aispeaking/domain/usecases/authUseCases';
import { SyncGuestProgressUseCase } from '@aispeaking/domain/usecases/stageUseCases';
import type { LoginEffect } from '../loginContract.js';
import { LoginScreen } from '../LoginScreen.js';
import { useLoginController } from '../useLoginController.js';

function createSampleUser(): User {
  return {
    uid: 'user-99',
    nickName: 'مهدی',
    firstName: 'مهدی',
    lastName: 'تست',
    mobile: '09152413498',
    gender: null,
    languageLevel: 'A2',
    score: 0,
    avatar: 'default_avatar',
  };
}

function createMocks(overrides: Partial<AuthRepository> = {}) {
  let pendingPhone: string | null = null;
  const authRepository: AuthRepository = {
    getToken: vi.fn(async () => null),
    saveToken: vi.fn(async () => {}),
    clearSession: vi.fn(async () => {}),
    isLoggedIn: vi.fn(async () => false),
    getCurrentUser: vi.fn(async () => null),
    saveUser: vi.fn(async () => {}),
    fetchCurrentUserRemote: vi.fn(async () =>
      errResult(createAppError('UNAUTHORIZED', 'Unauthorized', 401)),
    ),
    sendOtp: vi.fn(async () => okResult(60)),
    verifyOtp: vi.fn(async () => okResult(createSampleUser())),
    logout: vi.fn(async () => okResult(undefined)),
    hasSeenIntroVideo: vi.fn(() => false),
    setHasSeenIntroVideo: vi.fn(() => {}),
    getPendingOtpPhone: vi.fn(() => pendingPhone),
    setPendingOtpPhone: vi.fn((phone: string | null) => {
      pendingPhone = phone;
    }),
    ...overrides,
  };

  const stageRepo: StageProgressRepository = {
    syncGuestProgress: vi.fn(async () => okResult([])),
  };

  return {
    authRepository,
    stageRepo,
    sendOtpUseCase: new SendOtpUseCase(authRepository),
    verifyOtpUseCase: new VerifyOtpUseCase(authRepository),
    syncGuestProgressUseCase: new SyncGuestProgressUseCase(stageRepo),
  };
}

function TestHarness({
  mocks,
  onEffect = vi.fn(),
  onOpenExternalUrl,
}: {
  mocks: ReturnType<typeof createMocks>;
  onEffect?: (effect: LoginEffect) => void;
  onOpenExternalUrl?: (url: string) => void;
}) {
  const { uiState, processIntent } = useLoginController({
    sendOtpUseCase: mocks.sendOtpUseCase,
    verifyOtpUseCase: mocks.verifyOtpUseCase,
    syncGuestProgressUseCase: mocks.syncGuestProgressUseCase,
    authRepository: mocks.authRepository,
    onEffect,
  });

  return (
    <LoginScreen
      uiState={uiState}
      onIntent={processIntent}
      onOpenExternalUrl={onOpenExternalUrl}
    />
  );
}

describe('LoginScreen & useLoginController', () => {
  afterEach(() => {
    registerNativeSmsOtpBridge(null);
  });
  it('shows validation error for invalid phone without calling sendOtp', async () => {
    const mocks = createMocks();
    render(<TestHarness mocks={mocks} />);

    const input = screen.getByLabelText('شماره موبایل');
    fireEvent.change(input, { target: { value: '1234' } });
    fireEvent.click(screen.getByRole('button', { name: 'ارسال کد تایید' }));

    expect(
      await screen.findByText('شماره موبایل باید ۱۱ رقمی و معتبر باشه (مثلاً ۰۹۱۲۳۴۵۶۷۸۹)'),
    ).toBeInTheDocument();
    expect(mocks.authRepository.sendOtp).not.toHaveBeenCalled();
  });

  it('normalizes Persian digits, sends OTP, transitions to ENTER_OTP, and auto-verifies 5-digit code', async () => {
    const mocks = createMocks();
    const onEffect = vi.fn();
    render(<TestHarness mocks={mocks} onEffect={onEffect} />);

    const phoneInput = screen.getByLabelText('شماره موبایل');
    fireEvent.change(phoneInput, { target: { value: '۰۹۱۵۲۴۱۳۴۹۸' } });
    expect((phoneInput as HTMLInputElement).value).toBe('09152413498');

    fireEvent.click(screen.getByRole('button', { name: 'ارسال کد تایید' }));

    await waitFor(() => {
      expect(screen.getByText('کد تایید رو وارد کن')).toBeInTheDocument();
    });
    expect(mocks.authRepository.sendOtp).toHaveBeenCalledWith('09152413498');
    expect(mocks.authRepository.setPendingOtpPhone).toHaveBeenCalledWith('09152413498');

    const otpInput = screen.getByLabelText('کد تایید ۵ رقمی');
    fireEvent.change(otpInput, { target: { value: '۸۷۷۹۹' } });

    await waitFor(() => {
      expect(mocks.authRepository.verifyOtp).toHaveBeenCalledWith('09152413498', '87799');
    });
    await waitFor(() => {
      expect(mocks.stageRepo.syncGuestProgress).toHaveBeenCalledTimes(1);
    });
    expect(onEffect).toHaveBeenCalledWith({
      type: 'LOGIN_SUCCESS',
      user: expect.objectContaining({ uid: 'user-99' }),
    });
    expect(onEffect).toHaveBeenCalledWith({ type: 'NAVIGATE_TO_MAIN' });
  });

  it('restores ENTER_OTP step when pending_otp_phone exists and supports changing phone', async () => {
    const mocks = createMocks({
      getPendingOtpPhone: vi.fn(() => '09123456789'),
    });
    render(<TestHarness mocks={mocks} />);

    expect(screen.getByText('کد تایید رو وارد کن')).toBeInTheDocument();
    expect(screen.getByText('09123456789')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'ویرایش شماره' }));

    expect(screen.getByText('ورود / ثبت‌نام')).toBeInTheDocument();
    expect(mocks.authRepository.setPendingOtpPhone).toHaveBeenCalledWith(null);
  });

  it('navigates to main when clicking guest skip', () => {
    const mocks = createMocks();
    const onEffect = vi.fn();
    render(<TestHarness mocks={mocks} onEffect={onEffect} />);

    fireEvent.click(screen.getByRole('button', { name: 'ورود به‌عنوان مهمان' }));

    expect(onEffect).toHaveBeenCalledWith({ type: 'NAVIGATE_TO_MAIN' });
  });

  it('counts down resend timer and enables resend button when timer reaches zero', async () => {
    vi.useFakeTimers();
    try {
      const mocks = createMocks({
        sendOtp: vi.fn(async () => okResult(30)),
      });
      render(<TestHarness mocks={mocks} />);

      fireEvent.change(screen.getByLabelText('شماره موبایل'), {
        target: { value: '09152413498' },
      });

      await act(async () => {
        fireEvent.click(screen.getByRole('button', { name: 'ارسال کد تایید' }));
      });

      expect(screen.getByText(/ارسال دوباره کد تا/)).toBeInTheDocument();

      await act(async () => {
        vi.advanceTimersByTime(30_000);
      });

      expect(screen.getByRole('button', { name: 'ارسال دوباره کد' })).toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it('clears otpCode after verification failure and blocks duplicate auto-submit of the same failed code', async () => {
    const mocks = createMocks({
      getPendingOtpPhone: vi.fn(() => '09123456789'),
      verifyOtp: vi.fn(async () =>
        errResult(createAppError('UNAUTHORIZED', 'کد تایید نامعتبر است', 401)),
      ),
    });
    render(<TestHarness mocks={mocks} />);

    const otpInput = screen.getByLabelText('کد تایید ۵ رقمی') as HTMLInputElement;
    fireEvent.change(otpInput, { target: { value: '12345' } });

    await waitFor(() => {
      expect(screen.getByText('کد تایید نامعتبر است')).toBeInTheDocument();
    });
    expect(otpInput.value).toBe('');
    expect(mocks.authRepository.verifyOtp).toHaveBeenCalledTimes(1);

    // Repeating the exact same failed code should NOT auto-submit again
    fireEvent.change(otpInput, { target: { value: '12345' } });
    expect(mocks.authRepository.verifyOtp).toHaveBeenCalledTimes(1);

    // Entering a different code auto-submits once
    fireEvent.change(otpInput, { target: { value: '54321' } });
    await waitFor(() => {
      expect(mocks.authRepository.verifyOtp).toHaveBeenCalledTimes(2);
    });
  });

  it('auto-fills and verifies OTP via Web OTP API when supported', async () => {
    const originalOtpCredential = (window as unknown as Record<string, unknown>).OTPCredential;
    const originalCredentials = navigator.credentials;

    const getMock = vi.fn(async () => ({ code: '\u200E۸۷۷۹۹\u200F' }));
    (window as unknown as Record<string, unknown>).OTPCredential = function OTPCredential() {};
    Object.defineProperty(navigator, 'credentials', {
      configurable: true,
      value: { get: getMock },
    });

    try {
      const mocks = createMocks({
        getPendingOtpPhone: vi.fn(() => '09152413498'),
      });
      const onEffect = vi.fn();
      render(<TestHarness mocks={mocks} onEffect={onEffect} />);

      await waitFor(() => {
        expect(getMock).toHaveBeenCalledTimes(1);
      });
      await waitFor(() => {
        expect(mocks.authRepository.verifyOtp).toHaveBeenCalledWith('09152413498', '87799');
      });
      await waitFor(() => {
        expect(onEffect).toHaveBeenCalledWith({ type: 'NAVIGATE_TO_MAIN' });
      });
    } finally {
      if (originalOtpCredential === undefined) {
        delete (window as unknown as Record<string, unknown>).OTPCredential;
      } else {
        (window as unknown as Record<string, unknown>).OTPCredential = originalOtpCredential;
      }
      Object.defineProperty(navigator, 'credentials', {
        configurable: true,
        value: originalCredentials,
      });
    }
  });

  it('renders 11 grouped 4-3-4 phone slots and normalizes +98 and Persian digits', () => {
    const mocks = createMocks();
    const { container } = render(<TestHarness mocks={mocks} />);

    const slots = container.querySelectorAll('[data-slot="input-phone-slot"]');
    const groups = container.querySelectorAll('[data-slot="input-phone-group"]');
    expect(slots).toHaveLength(11);
    expect(groups).toHaveLength(3);

    const phoneInput = screen.getByLabelText('شماره موبایل') as HTMLInputElement;
    fireEvent.paste(phoneInput, {
      clipboardData: {
        getData: () => '+۹۸ ۹۱۵-۲۴۱-۳۴۹۸',
      },
    });
    expect(phoneInput.value).toBe('09152413498');
  });

  it('captures native DOM autofill input event and BiDi paste on AnimatedOtpInput', async () => {
    const mocks = createMocks({
      getPendingOtpPhone: vi.fn(() => '09152413498'),
    });
    const onEffect = vi.fn();
    render(<TestHarness mocks={mocks} onEffect={onEffect} />);

    const otpInput = screen.getByLabelText('کد تایید ۵ رقمی') as HTMLInputElement;
    // Simulate Android OS SMS Autofill writing directly to input.value and firing native input event
    Object.defineProperty(otpInput, 'value', {
      configurable: true,
      writable: true,
      value: '87799',
    });
    await act(async () => {
      otpInput.dispatchEvent(new Event('input', { bubbles: true }));
    });

    await waitFor(() => {
      expect(mocks.authRepository.verifyOtp).toHaveBeenCalledWith('09152413498', '87799');
    });
  });

  it('extracts 5 digits from pasted BiDi-wrapped OTP text', async () => {
    const mocks = createMocks({
      getPendingOtpPhone: vi.fn(() => '09152413498'),
    });
    render(<TestHarness mocks={mocks} />);

    const otpInput = screen.getByLabelText('کد تایید ۵ رقمی') as HTMLInputElement;
    fireEvent.paste(otpInput, {
      clipboardData: {
        getData: () => '\u200Eکد: ۸۷-۷۹۹\u200F',
      },
    });

    await waitFor(() => {
      expect(mocks.authRepository.verifyOtp).toHaveBeenCalledWith('09152413498', '87799');
    });
  });

  it('auto-fills and verifies OTP via registered native Android SMS bridge', async () => {
    let emitOtp: ((code: string) => void) | null = null;
    const cleanupMock = vi.fn();

    registerNativeSmsOtpBridge({
      startListening: ({ onOtpReceived }) => {
        emitOtp = onOtpReceived;
        return cleanupMock;
      },
    });

    const mocks = createMocks({
      getPendingOtpPhone: vi.fn(() => '09152413498'),
    });
    const onEffect = vi.fn();
    const { unmount } = render(<TestHarness mocks={mocks} onEffect={onEffect} />);

    expect(emitOtp).not.toBeNull();
    await act(async () => {
      emitOtp?.('\u200F۸۷۷۹۹\u200E');
    });

    await waitFor(() => {
      expect(mocks.authRepository.verifyOtp).toHaveBeenCalledWith('09152413498', '87799');
    });
    await waitFor(() => {
      expect(onEffect).toHaveBeenCalledWith({ type: 'NAVIGATE_TO_MAIN' });
    });

    unmount();
    expect(cleanupMock).toHaveBeenCalled();
  });

  it('renders terms and conditions link pointing to aispeaking.ir/terms/ in a new tab and delegates to onOpenExternalUrl', () => {
    const mocks = createMocks();
    const onOpenExternalUrl = vi.fn();
    render(<TestHarness mocks={mocks} onOpenExternalUrl={onOpenExternalUrl} />);

    const termsLink = screen.getByRole('link', { name: 'قوانین و مقررات' });
    expect(termsLink).toHaveAttribute('href', 'https://aispeaking.ir/terms/');
    expect(termsLink).toHaveAttribute('target', '_blank');
    expect(termsLink).toHaveAttribute('rel', 'noopener noreferrer');

    fireEvent.click(termsLink);
    expect(onOpenExternalUrl).toHaveBeenCalledWith('https://aispeaking.ir/terms/');
  });
});
