import type { DataResult } from '@aispeaking/domain/models/dataResult';
import { errResult, okResult } from '@aispeaking/domain/models/dataResult';
import type {
  EvaluationSession,
  HintSuggestion,
  StageChatStreamEvent,
  StageChatTurnResult,
} from '@aispeaking/domain/models/chat';
import type {
  EvaluationRequestDto,
  EvaluationResponseDto,
  HintRequestDto,
  HintResponseDto,
  StageChatRequestDto,
  StageChatResponseDto,
  StageChatStreamServerEventDto,
} from '../dto/chatDto.js';
import type { HttpClient } from '../http/httpClient.js';
import { SseParser } from '../http/sseParser.js';
import {
  mapEvaluationResponseToDomain,
  mapHintResponseToDomain,
  mapStageChatResponseToDomain,
  mapStreamDonePayloadToDomain,
} from '../mappers/chatMapper.js';

/** Raw (non-envelope) fetch hooks used by the SSE stream and token auth. */
export interface RawFetchOptions {
  readonly fetchImpl?: typeof fetch;
  readonly getToken?: () => string | null;
  /** Invoked when the stream endpoint answers `401` (expired / invalid token). */
  readonly onUnauthorized?: () => void;
  /** Max silence (ms) tolerated on an open SSE stream before it is treated as dead. */
  readonly sseIdleTimeoutMs?: number;
}

/** LLM-backed endpoints are slower than the generic 15 s HTTP timeout. */
export const HINT_TIMEOUT_MS = 30_000;
export const EVALUATE_TIMEOUT_MS = 45_000;
/** Default silence tolerated on an SSE stream (LLM first token can be slow). */
export const SSE_IDLE_TIMEOUT_MS = 30_000;

/** Persian messages for the HTTP statuses the user can act on. */
export function describeStreamHttpError(status: number): string {
  switch (status) {
    case 401:
      return 'نشست تو منقضی شده. دوباره وارد شو.';
    case 402:
      return 'برای ادامه‌ی گفتگو به اشتراک نیاز داری.';
    case 429:
      return 'درخواست‌هات زیاد شده. کمی صبر کن و دوباره امتحان کن.';
    default:
      return `خطا در ارتباط با سرور (${status})`;
  }
}

function isAbortError(error: unknown): boolean {
  return (
    (error instanceof DOMException && error.name === 'AbortError') ||
    (error instanceof Error && error.name === 'AbortError')
  );
}

/**
 * Typed client for the AI stage chat endpoints, including the incremental
 * Server-Sent-Events stream (`POST /api/v2/stages/{stageId}/chat/stream`),
 * the non-streaming turn, hint generation, and rubric evaluation.
 */
export class ChatApi {
  constructor(
    private readonly http: HttpClient,
    private readonly raw: RawFetchOptions = {},
  ) {}

  /** `POST /api/v2/stages/{stageId}/chat/stream` — streaming AI turn (SSE). */
  async *streamChatTurn(
    stageId: string,
    request: StageChatRequestDto,
    signal?: AbortSignal,
  ): AsyncGenerator<StageChatStreamEvent, void, void> {
    const url = this.http.resolveUrl(`/api/v2/stages/${encodeURIComponent(stageId)}/chat/stream`);
    const headers: Record<string, string> = {
      Accept: 'text/event-stream',
      'Content-Type': 'application/json',
    };
    const token = this.raw.getToken?.()?.trim();
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const fetchImpl = this.raw.fetchImpl ?? globalThis.fetch.bind(globalThis);

    // Internal controller = caller abort OR idle watchdog; only the latter is reported as an error.
    const internal = new AbortController();
    const onExternalAbort = () => internal.abort();
    if (signal) {
      if (signal.aborted) internal.abort();
      else signal.addEventListener('abort', onExternalAbort, { once: true });
    }
    const idleMs = this.raw.sseIdleTimeoutMs ?? SSE_IDLE_TIMEOUT_MS;
    let idleTimedOut = false;
    let idleTimer: ReturnType<typeof setTimeout> | null = null;
    const armIdle = () => {
      if (idleTimer !== null) clearTimeout(idleTimer);
      idleTimer = setTimeout(() => {
        idleTimedOut = true;
        internal.abort();
      }, idleMs);
    };
    const disarmIdle = () => {
      if (idleTimer !== null) clearTimeout(idleTimer);
      idleTimer = null;
    };
    const idleError = (): StageChatStreamEvent => ({
      type: 'error',
      code: 408,
      message: 'پاسخی از سرور نرسید. دوباره تلاش کن.',
    });

    try {
      armIdle();
      let response: Response;
      try {
        response = await fetchImpl(url, {
          method: 'POST',
          headers,
          body: JSON.stringify(request),
          signal: internal.signal,
        });
      } catch (error) {
        if (isAbortError(error)) {
          if (idleTimedOut) {
            yield idleError();
            return;
          }
          throw error;
        }
        yield { type: 'error', message: 'ارتباط با سرور برقرار نشد.' };
        return;
      }

      if (!response.ok) {
        if (response.status === 401) this.raw.onUnauthorized?.();
        yield {
          type: 'error',
          code: response.status,
          message: describeStreamHttpError(response.status),
        };
        return;
      }
      if (!response.body) {
        yield { type: 'error', message: 'پاسخ سرور قابل خواندن نیست.' };
        return;
      }

      yield { type: 'connected' };

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      const parser = new SseParser();

      try {
        for (;;) {
          armIdle();
          const { done, value } = await reader.read();
          if (done) break;
          const text = decoder.decode(value, { stream: true });
          for (const frame of parser.push(text)) {
            const event = decodeStreamFrame(frame);
            if (event) yield event;
          }
        }
        for (const frame of parser.flush()) {
          const event = decodeStreamFrame(frame);
          if (event) yield event;
        }
      } catch (error) {
        if (isAbortError(error)) {
          if (idleTimedOut) {
            yield idleError();
            return;
          }
          throw error;
        }
        yield { type: 'error', message: 'ارتباط با سرور قطع شد.' };
      }
    } finally {
      disarmIdle();
      signal?.removeEventListener('abort', onExternalAbort);
    }
  }

  /** `POST /api/v2/stages/{stageId}/chat` — full AI turn in one request. */
  async sendChatTurn(
    stageId: string,
    request: StageChatRequestDto,
  ): Promise<DataResult<StageChatTurnResult>> {
    const result = await this.http.post<StageChatResponseDto, StageChatRequestDto>(
      `/api/v2/stages/${encodeURIComponent(stageId)}/chat`,
      request,
    );
    if (!result.ok) return errResult(result.error);
    return okResult(mapStageChatResponseToDomain(result.data), result.message);
  }

  /** `POST /api/v2/stages/{stageId}/hint` — conversational suggestion. */
  async requestHint(
    stageId: string,
    request: HintRequestDto,
  ): Promise<DataResult<HintSuggestion>> {
    const result = await this.http.post<HintResponseDto, HintRequestDto>(
      `/api/v2/stages/${encodeURIComponent(stageId)}/hint`,
      request,
      { timeoutMs: HINT_TIMEOUT_MS },
    );
    if (!result.ok) return errResult(result.error);
    return okResult(mapHintResponseToDomain(result.data), result.message);
  }

  /** `POST /api/v2/stages/{stageId}/evaluate` — rubric scoring. */
  async submitEvaluation(
    stageId: string,
    request: EvaluationRequestDto,
  ): Promise<DataResult<EvaluationSession>> {
    const result = await this.http.post<EvaluationResponseDto, EvaluationRequestDto>(
      `/api/v2/stages/${encodeURIComponent(stageId)}/evaluate`,
      request,
      { timeoutMs: EVALUATE_TIMEOUT_MS },
    );
    if (!result.ok) return errResult(result.error);
    return okResult(mapEvaluationResponseToDomain(result.data), result.message);
  }
}

/** Decodes one SSE `data:` payload into a domain stream event (or `null`). */
function decodeStreamFrame(payload: string): StageChatStreamEvent | null {
  let dto: StageChatStreamServerEventDto;
  try {
    dto = JSON.parse(payload) as StageChatStreamServerEventDto;
  } catch {
    return null;
  }
  switch (dto.type) {
    case 'connected':
      return { type: 'connected' };
    case 'chunk':
      return { type: 'chunk', delta: dto.delta ?? '' };
    case 'text_done':
      return {
        type: 'text_done',
        payload: mapStreamDonePayloadToDomain(dto.payload ?? { message: '' }),
      };
    case 'done':
      return { type: 'done', payload: mapStreamDonePayloadToDomain(dto.payload ?? { message: '' }) };
    case 'error':
      return { type: 'error', message: dto.message ?? '', ...(typeof dto.code === 'number' ? { code: dto.code } : {}) };
    default:
      return null;
  }
}
