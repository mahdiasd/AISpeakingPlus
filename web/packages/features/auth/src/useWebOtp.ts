import { useEffect, useRef } from 'react';
import { filterNumericInput } from '@aispeaking/domain/utils/phoneUtils';

interface OtpCredential extends Credential {
  readonly code?: string;
}

interface OtpCredentialRequestOptions extends CredentialRequestOptions {
  readonly otp: {
    readonly transport: readonly ['sms'];
  };
}

export interface UseWebOtpOptions {
  readonly enabled: boolean;
  readonly length?: number;
  readonly onOtpReceived: (code: string) => void;
}

/**
 * Zero-permission SMS OTP auto-fill hook using the Web OTP API.
 * Supported on Chrome Android and compatible browsers; silently no-ops
 * on browsers that rely on native `autocomplete="one-time-code"` (e.g., iOS Safari).
 */
export function useWebOtp({
  enabled,
  length = 5,
  onOtpReceived,
}: UseWebOtpOptions): void {
  const onOtpReceivedRef = useRef(onOtpReceived);
  onOtpReceivedRef.current = onOtpReceived;

  useEffect(() => {
    if (!enabled) return;
    if (
      typeof window === 'undefined' ||
      typeof navigator === 'undefined' ||
      !('OTPCredential' in window) ||
      !navigator.credentials?.get
    ) {
      return;
    }

    const abortController = new AbortController();
    let isCancelled = false;

    const requestOptions: OtpCredentialRequestOptions = {
      otp: { transport: ['sms'] },
      signal: abortController.signal,
    };

    navigator.credentials
      .get(requestOptions)
      .then((credential) => {
        if (isCancelled || !credential) return;
        const otpCredential = credential as OtpCredential;
        if (typeof otpCredential.code !== 'string') return;
        const normalized = filterNumericInput(otpCredential.code, length);
        if (normalized.length > 0) {
          onOtpReceivedRef.current(normalized);
        }
      })
      .catch(() => {
        // Ignore AbortError, user dismissal, or unsupported Web OTP environments
      });

    return () => {
      isCancelled = true;
      abortController.abort();
    };
  }, [enabled, length]);
}
