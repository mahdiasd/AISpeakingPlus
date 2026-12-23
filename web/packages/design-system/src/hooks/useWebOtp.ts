import { useEffect, useRef } from 'react';

interface OtpCredential extends Credential {
  readonly code?: string;
}

interface OtpCredentialRequestOptions extends CredentialRequestOptions {
  readonly otp: {
    readonly transport: readonly ['sms'];
  };
}

function normalizeOtpDigits(input: string, maxLength: number): string {
  let out = '';
  for (let i = 0; i < input.length; i += 1) {
    const code = input.charCodeAt(i);
    if (code >= 0x06f0 && code <= 0x06f9) {
      out += String.fromCharCode(code - 0x06f0 + 0x30);
    } else if (code >= 0x0660 && code <= 0x0669) {
      out += String.fromCharCode(code - 0x0660 + 0x30);
    } else {
      out += input[i] ?? '';
    }
  }
  return out.replace(/\D/g, '').slice(0, maxLength);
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
        const normalized = normalizeOtpDigits(otpCredential.code, length);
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
