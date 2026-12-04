import { describe, expect, it, vi } from 'vitest';
import { SttApi } from '../api/sttApi.js';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('SttApi.buildLiveSocketUrl', () => {
  it('appends the URL-encoded token query parameter when authenticated', () => {
    const api = new SttApi({ getToken: () => 'jwt token/with+chars' });
    const url = api.buildLiveSocketUrl();
    expect(url).toContain('/api/v2/stt/live');
    expect(url).toContain('?token=jwt%20token%2Fwith%2Bchars');
  });

  it('omits the token query parameter for guests', () => {
    const api = new SttApi({ getToken: () => null });
    expect(api.buildLiveSocketUrl()).toBe('ws:///api/v2/stt/live');
  });

  it('honours an explicit socket URL override', () => {
    const api = new SttApi({ buildSocketUrl: () => 'wss://staging.aispeaking.ir/api/v2/stt/live' });
    expect(api.buildLiveSocketUrl()).toBe('wss://staging.aispeaking.ir/api/v2/stt/live');
  });
});

describe('SttApi.transcribe', () => {
  it('rejects empty audio without a network call', async () => {
    const fetchMock = vi.fn<typeof fetch>();
    const api = new SttApi({ fetchImpl: fetchMock });
    const result = await api.transcribe(new Uint8Array(0));
    expect(fetchMock).not.toHaveBeenCalled();
    expect(result.ok).toBe(false);
  });

  it('posts raw audio bytes and maps the transcribe response', async () => {
    const fetchMock = vi.fn<typeof fetch>(async () =>
      jsonResponse({ data: { text: 'hello world', durationMs: 1200 } }),
    );
    const api = new SttApi({ fetchImpl: fetchMock, getToken: () => 'jwt' });

    const result = await api.transcribe(new Uint8Array([1, 2, 3, 4]));

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/v2/stt/transcribe',
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({
          'Content-Type': 'audio/wav',
          Authorization: 'Bearer jwt',
        }),
      }),
    );
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.text).toBe('hello world');
      expect(result.data.durationMs).toBe(1200);
    }
  });

  it('maps a 400 error to a BAD_REQUEST app error', async () => {
    const fetchMock = vi.fn<typeof fetch>(async () =>
      jsonResponse({ errorMessage: 'داده نامعتبر' }, 400),
    );
    const api = new SttApi({ fetchImpl: fetchMock });
    const result = await api.transcribe(new Uint8Array([1]));
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.kind).toBe('BAD_REQUEST');
    }
  });
});
