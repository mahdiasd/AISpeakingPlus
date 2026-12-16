import { describe, expect, it, vi } from 'vitest';
import { HttpClient } from '../http/httpClient.js';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('HttpClient', () => {
  it('attaches Bearer token when present', async () => {
    const fetchMock = vi.fn<typeof fetch>(async () =>
      jsonResponse({ data: { ok: true }, message: 'ok' }),
    );
    const client = new HttpClient({
      baseUrl: 'https://staging.aispeaking.ir',
      getToken: () => 'jwt-token-123',
      fetchImpl: fetchMock,
    });

    const res = await client.get<{ ok: boolean }>('/api/v2/auth/me');

    expect(res).toEqual({ ok: true, data: { ok: true }, message: 'ok' });
    const [, init] = fetchMock.mock.calls[0] ?? [];
    const headers = init?.headers as Record<string, string>;
    expect(headers['Authorization']).toBe('Bearer jwt-token-123');
  });

  it('omits Authorization header in Guest mode or when skipAuth is true', async () => {
    const fetchMock = vi.fn<typeof fetch>(async () =>
      jsonResponse({ data: { alive: true } }),
    );
    const guestClient = new HttpClient({
      getToken: () => '   ',
      fetchImpl: fetchMock,
    });

    await guestClient.get('/api/v2/config');
    const [, guestInit] = fetchMock.mock.calls[0] ?? [];
    expect((guestInit?.headers as Record<string, string>)['Authorization']).toBeUndefined();

    const authedClient = new HttpClient({
      getToken: () => 'secret-token',
      fetchImpl: fetchMock,
    });
    await authedClient.get('/api/announcements/active', { skipAuth: true });
    const [, skipInit] = fetchMock.mock.calls[1] ?? [];
    expect((skipInit?.headers as Record<string, string>)['Authorization']).toBeUndefined();
  });

  it('handles 401 Unauthorized, triggers onUnauthorized, and extracts errorMessage', async () => {
    const onUnauthorized = vi.fn();
    const fetchMock = vi.fn<typeof fetch>(async () =>
      jsonResponse({ errorCode: 401, errorMessage: 'توکن نامعتبر است' }, 401),
    );
    const client = new HttpClient({
      getToken: () => 'expired-token',
      onUnauthorized,
      fetchImpl: fetchMock,
    });

    const res = await client.get('/api/v2/auth/me');

    expect(onUnauthorized).toHaveBeenCalledTimes(1);
    expect(res).toEqual({
      ok: false,
      error: {
        kind: 'UNAUTHORIZED',
        message: 'توکن نامعتبر است',
        httpStatus: 401,
      },
    });
  });

  it('getNullable returns okResult(null) when server returns data: null', async () => {
    const fetchMock = vi.fn<typeof fetch>(async () =>
      jsonResponse({ data: null, message: 'هیچ اطلاعیه فعالی وجود ندارد' }),
    );
    const client = new HttpClient({ fetchImpl: fetchMock });

    const res = await client.getNullable('/api/announcements/active');

    expect(res).toEqual({
      ok: true,
      data: null,
      message: 'هیچ اطلاعیه فعالی وجود ندارد',
    });
  });

  it('maps AbortError to TIMEOUT and network TypeError to NETWORK_UNAVAILABLE', async () => {
    const abortErr = new Error('Aborted');
    abortErr.name = 'AbortError';
    const timeoutClient = new HttpClient({
      fetchImpl: vi.fn(async () => {
        throw abortErr;
      }),
    });

    const timeoutRes = await timeoutClient.get('/api/v2/config');
    expect(timeoutRes.ok).toBe(false);
    if (!timeoutRes.ok) {
      expect(timeoutRes.error.kind).toBe('TIMEOUT');
    }

    const netClient = new HttpClient({
      fetchImpl: vi.fn(async () => {
        throw new TypeError('Failed to fetch');
      }),
    });

    const netRes = await netClient.get('/api/v2/config');
    expect(netRes.ok).toBe(false);
    if (!netRes.ok) {
      expect(netRes.error.kind).toBe('NETWORK_UNAVAILABLE');
    }
  });

  it('getPaged returns data and pagingMeta from NetworkResponseDto', async () => {
    const fetchMock = vi.fn<typeof fetch>(async () =>
      jsonResponse({
        data: { items: ['a', 'b'] },
        message: 'ok',
        pagingMeta: { page: 1, totalPages: 3, totalItems: 6 },
      }),
    );
    const client = new HttpClient({
      getToken: () => 'jwt-token',
      fetchImpl: fetchMock,
    });

    const res = await client.getPaged<{ items: string[] }>('/api/v2/stages?page=1&pageSize=2');

    expect(res).toEqual({
      ok: true,
      data: {
        data: { items: ['a', 'b'] },
        pagingMeta: { page: 1, totalPages: 3, totalItems: 6 },
      },
      message: 'ok',
    });
  });

  it('getPaged returns pagingMeta: null when server omits pagingMeta and fails when data is null', async () => {
    const fetchNoMeta = vi.fn<typeof fetch>(async () =>
      jsonResponse({ data: { items: [] } }),
    );
    const clientNoMeta = new HttpClient({ fetchImpl: fetchNoMeta });

    const okRes = await clientNoMeta.getPaged<{ items: string[] }>('/api/v2/stages');
    expect(okRes).toEqual({
      ok: true,
      data: {
        data: { items: [] },
        pagingMeta: null,
      },
    });

    const fetchNullData = vi.fn<typeof fetch>(async () =>
      jsonResponse({ data: null, message: 'empty' }),
    );
    const clientNullData = new HttpClient({ fetchImpl: fetchNullData });
    const errRes = await clientNullData.getPaged('/api/v2/stages');
    expect(errRes.ok).toBe(false);
    if (!errRes.ok) {
      expect(errRes.error.kind).toBe('UNKNOWN');
    }
  });

  it('resolves relative and absolute paths against normalized baseUrl', () => {
    const client = new HttpClient({ baseUrl: 'https://aispeaking.ir///' });
    expect(client.resolveUrl('/api/v2/config')).toBe('https://aispeaking.ir/api/v2/config');
    expect(client.resolveUrl('api/v2/config')).toBe('https://aispeaking.ir/api/v2/config');
    expect(client.resolveUrl('https://cdn.aispeaking.ir/file.mp3')).toBe(
      'https://cdn.aispeaking.ir/file.mp3',
    );
  });
});
