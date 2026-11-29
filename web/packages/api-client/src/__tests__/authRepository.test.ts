import { describe, expect, it, vi } from 'vitest';
import { AuthApi } from '../api/authApi.js';
import { HttpClient } from '../http/httpClient.js';
import { AuthRepositoryImpl } from '../repositories/authRepositoryImpl.js';
import { MemoryStorageAdapter } from '../storage/storageAdapter.js';
import { StorageKeys } from '../storage/storageKeys.js';

function createJsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('AuthRepositoryImpl (OTP & Session)', () => {
  it('sends OTP and returns expiresInSeconds', async () => {
    const fetchMock = vi.fn<typeof fetch>(async () =>
      createJsonResponse({
        data: { expiresInSeconds: 120 },
        message: 'کد تایید ارسال شد',
        pagingMeta: null,
      }),
    );

    const client = new HttpClient({ fetchImpl: fetchMock });
    const repo = new AuthRepositoryImpl(new AuthApi(client), new MemoryStorageAdapter());

    const result = await repo.sendOtp('09152413498');

    expect(result).toEqual({ ok: true, data: 120, message: 'کد تایید ارسال شد' });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe('/api/v2/auth/otp/send');
    expect(init?.method).toBe('POST');
  });

  it('verifies OTP, persists token & user, and clears pending_otp_phone', async () => {
    const storage = new MemoryStorageAdapter();
    storage.setItem(StorageKeys.PENDING_OTP_PHONE, '09152413498');

    const fetchMock = vi.fn<typeof fetch>(async () =>
      createJsonResponse({
        data: {
          token: 'jwt-token-123',
          user: {
            id: 'u-1',
            phoneNumber: '09152413498',
            nickName: 'مهدی',
            languageLevel: 'B1',
            score: 50,
          },
        },
        message: 'خوش آمدید',
        pagingMeta: null,
      }),
    );

    const client = new HttpClient({ fetchImpl: fetchMock });
    const repo = new AuthRepositoryImpl(new AuthApi(client), storage);

    const result = await repo.verifyOtp('09152413498', '87799');

    expect(result.ok).toBe(true);
    expect(await repo.getToken()).toBe('jwt-token-123');
    expect((await repo.getCurrentUser())?.uid).toBe('u-1');
    expect(repo.getPendingOtpPhone()).toBeNull();
  });

  it('clears session on logout even if remote call fails', async () => {
    const storage = new MemoryStorageAdapter();
    storage.setItem(StorageKeys.TOKEN, 'jwt-token-123');
    storage.setItem(StorageKeys.USER, JSON.stringify({ uid: 'u-1', mobile: '09152413498' }));
    storage.setItem(StorageKeys.PENDING_OTP_PHONE, '09152413498');

    const fetchMock = vi.fn<typeof fetch>(async () => {
      throw new Error('Network error');
    });

    const client = new HttpClient({ fetchImpl: fetchMock });
    const repo = new AuthRepositoryImpl(new AuthApi(client), storage);

    const result = await repo.logout();

    expect(result.ok).toBe(true);
    expect(await repo.getToken()).toBeNull();
    expect(await repo.getCurrentUser()).toBeNull();
    expect(repo.getPendingOtpPhone()).toBeNull();
  });
});
