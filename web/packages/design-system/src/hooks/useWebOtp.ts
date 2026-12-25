import { useEffect, useRef } from 'react';

interface OtpCredential extends Credential {
  readonly code?: string;
}

interface OtpCredentialRequestOptions extends CredentialRequestOptions {
  readonly otp: {
    readonly transport: readonly ['sms'];
  };
}

export interface NativeSmsOtpBridge {
  startListening(options: {
    readonly length: number;
    readonly onOtpReceived: (code: string) => void;
  }): (() => void) | void;
}

let registeredNativeBridge: NativeSmsOtpBridge | null = null;

export function registerNativeSmsOtpBridge(bridge: NativeSmsOtpBridge | null): void {
  registeredNativeBridge = bridge;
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
 * Zero-permission SMS OTP auto-fill hook.
 * Uses the registered native SMS User Consent bridge on Capacitor Android,
 * and falls back to the Web OTP API on compatible mobile browsers while
 * silently no-oping on browsers that rely on native `autocomplete="one-time-code"`.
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

    if (registeredNativeBridge) {
      const cleanup = registeredNativeBridge.startListening({
        length,
        onOtpReceived: (code) => {
          const normalized = normalizeOtpDigits(code, length);
          if (normalized.length > 0) {
            onOtpReceivedRef.current(normalized);
          }
        },
      });
      return () => {
        if (typeof cleanup === 'function') {
          cleanup();
        }
      };
    }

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

    const timerId = window.setTimeout(() => {
      if (isCancelled) return;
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
    }, 0);

    return () => {
      isCancelled = true;
      window.clearTimeout(timerId);
      abortController.abort();
    };
  }, [enabled, length]);
}
