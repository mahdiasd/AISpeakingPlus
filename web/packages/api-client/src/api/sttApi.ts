import type { DataResult } from '@aispeaking/domain/models/dataResult';
import { errResult, okResult } from '@aispeaking/domain/models/dataResult';
import { createAppError } from '@aispeaking/domain/models/error';
import type { SttTranscribeResult } from '@aispeaking/domain/models/stt';
import type { NetworkResponseDto } from '../dto/networkResponse.js';
import type { SttTranscribeResponseDto } from '../dto/sttDto.js';
import { mapHttpStatusToAppError } from '../http/httpErrorMapper.js';

export interface SttApiOptions {
  readonly fetchImpl?: typeof fetch;
  readonly getToken?: () => string | null;
  /** Overrides socket URL resolution (used in tests). */
  readonly buildSocketUrl?: () => string;
}

const LIVE_PATH = '/api/v2/stt/live';

/**
 * Typed client for the Ktor STT endpoints: the live streaming WebSocket URL builder
 * (`WS /api/v2/stt/live`) and the batch `POST /api/v2/stt/transcribe` fallback.
 */
export class SttApi {
  constructor(private readonly options: SttApiOptions = {}) {}

  /**
   * Builds the `ws://` / `wss://` live-stream URL from `window.location`, appending
   * `?token=<JWT>` when a token exists (browsers cannot set WebSocket headers).
   */
  buildLiveSocketUrl(): string {
    const explicit = this.options.buildSocketUrl?.();
    if (explicit) return explicit;

    const loc = globalThis.location;
    const protocol = loc && loc.protocol === 'https:' ? 'wss:' : 'ws:';
    const host = loc ? loc.host : '';
    const base = `${protocol}//${host}${LIVE_PATH}`;
    const token = this.options.getToken?.()?.trim();
    return token ? `${base}?token=${encodeURIComponent(token)}` : base;
  }

  /** `POST /api/v2/stt/transcribe` — uploads a mono-16kHz WAV/PCM16 recording. */
  async transcribe(audio: Uint8Array): Promise<DataResult<SttTranscribeResult>> {
    if (audio.byteLength === 0) {
      return errResult(createAppError('BAD_REQUEST', 'داده صوتی خالی است.', 400));
    }

    const headers: Record<string, string> = {
      Accept: 'application/json',
      'Content-Type': 'audio/wav',
    };
    const token = this.options.getToken?.()?.trim();
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const fetchImpl = this.options.fetchImpl ?? globalThis.fetch.bind(globalThis);

    try {
      const arrayBuffer = new ArrayBuffer(audio.byteLength);
      new Uint8Array(arrayBuffer).set(audio);
      const response = await fetchImpl('/api/v2/stt/transcribe', {
        method: 'POST',
        headers,
        body: arrayBuffer,
      });
      const rawText = await response.text();
      const parsed = parseJson<NetworkResponseDto<SttTranscribeResponseDto>>(rawText);

      if (!response.ok) {
        const message =
          parsed?.errorMessage?.trim() || parsed?.message?.trim() || rawText.trim() || response.statusText;
        return errResult(mapHttpStatusToAppError(response.status, message));
      }
      if (!parsed || parsed.data === undefined || parsed.data === null) {
        return errResult(createAppError('UNKNOWN', 'پاسخ سرور نامعتبر است.'));
      }
      return okResult(
        { text: parsed.data.text, durationMs: parsed.data.durationMs },
        parsed.message ?? undefined,
      );
    } catch {
      return errResult(
        createAppError('NETWORK_UNAVAILABLE', 'خطا در برقراری ارتباط با سرور صوتی.'),
      );
    }
  }
}

function parseJson<T>(raw: string): T | null {
  if (!raw || raw.trim().length === 0) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}
