import type { DataResult } from '@aispeaking/domain/models/dataResult';
import { errResult, okResult } from '@aispeaking/domain/models/dataResult';
import { createAppError } from '@aispeaking/domain/models/error';
import type { NetworkResponseDto, PagingMetaDto } from '../dto/networkResponse.js';
import { mapHttpStatusToAppError } from './httpErrorMapper.js';

export interface HttpClientOptions {
  readonly baseUrl?: string;
  readonly getToken?: () => string | null;
  readonly onUnauthorized?: () => void;
  readonly onServerError?: (status: number, path: string) => void;
  readonly timeoutMs?: number;
  readonly fetchImpl?: typeof fetch;
}

export interface RequestOptions {
  readonly skipAuth?: boolean;
  readonly headers?: Record<string, string>;
  readonly signal?: AbortSignal;
  /** Overrides the client-wide timeout (e.g. for LLM-backed endpoints). */
  readonly timeoutMs?: number;
}

export interface PagedResponse<T> {
  readonly data: T;
  readonly pagingMeta: PagingMetaDto | null;
}

interface EnvelopeResult<T> {
  readonly data: T;
  readonly pagingMeta: PagingMetaDto | null;
}

const DEFAULT_TIMEOUT_MS = 15_000;

export class HttpClient {
  private readonly baseUrl: string;
  private readonly getToken?: () => string | null;
  private readonly onUnauthorized?: () => void;
  private readonly onServerError?: (status: number, path: string) => void;
  private readonly timeoutMs: number;
  private readonly fetchImpl: typeof fetch;

  constructor(options: HttpClientOptions = {}) {
    this.baseUrl = (options.baseUrl ?? '').replace(/\/+$/, '');
    this.getToken = options.getToken;
    this.onUnauthorized = options.onUnauthorized;
    this.onServerError = options.onServerError;
    this.timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
    this.fetchImpl = options.fetchImpl ?? globalThis.fetch.bind(globalThis);
  }

  async get<T>(path: string, options?: RequestOptions): Promise<DataResult<T>> {
    const result = await this.request<T>('GET', path, undefined, false, options);
    if (!result.ok) return result;
    if (result.data === null) {
      return errResult(createAppError('UNKNOWN', 'پاسخ خالی از سرور دریافت شد.'));
    }
    return okResult(result.data, result.message);
  }

  async getPaged<T>(
    path: string,
    options?: RequestOptions,
  ): Promise<DataResult<PagedResponse<T>>> {
    const result = await this.requestEnvelope<T>('GET', path, undefined, false, options);
    if (!result.ok) return result;
    if (result.data.data === null) {
      return errResult(createAppError('UNKNOWN', 'پاسخ خالی از سرور دریافت شد.'));
    }
    return okResult(
      {
        data: result.data.data,
        pagingMeta: result.data.pagingMeta,
      },
      result.message,
    );
  }

  async getNullable<T>(path: string, options?: RequestOptions): Promise<DataResult<T | null>> {
    return this.request<T>('GET', path, undefined, true, options);
  }

  async post<T, TBody = unknown>(
    path: string,
    body?: TBody,
    options?: RequestOptions,
  ): Promise<DataResult<T>> {
    const result = await this.request<T>('POST', path, body, false, options);
    if (!result.ok) return result;
    if (result.data === null) {
      return errResult(createAppError('UNKNOWN', 'پاسخ خالی از سرور دریافت شد.'));
    }
    return okResult(result.data, result.message);
  }

  async put<T, TBody = unknown>(
    path: string,
    body?: TBody,
    options?: RequestOptions,
  ): Promise<DataResult<T>> {
    const result = await this.request<T>('PUT', path, body, false, options);
    if (!result.ok) return result;
    if (result.data === null) {
      return errResult(createAppError('UNKNOWN', 'پاسخ خالی از سرور دریافت شد.'));
    }
    return okResult(result.data, result.message);
  }

  async delete<T>(path: string, options?: RequestOptions): Promise<DataResult<T>> {
    const result = await this.request<T>('DELETE', path, undefined, false, options);
    if (!result.ok) return result;
    if (result.data === null) {
      return errResult(createAppError('UNKNOWN', 'پاسخ خالی از سرور دریافت شد.'));
    }
    return okResult(result.data, result.message);
  }

  private async request<T>(
    method: 'GET' | 'POST' | 'PUT' | 'DELETE',
    path: string,
    body: unknown,
    allowNullData: boolean,
    options?: RequestOptions,
  ): Promise<DataResult<T | null>> {
    const result = await this.requestEnvelope<T>(method, path, body, allowNullData, options);
    if (!result.ok) return result;
    return okResult<T | null>(result.data.data, result.message);
  }

  private async requestEnvelope<T>(
    method: 'GET' | 'POST' | 'PUT' | 'DELETE',
    path: string,
    body: unknown,
    allowNullData: boolean,
    options?: RequestOptions,
  ): Promise<DataResult<EnvelopeResult<T | null>>> {
    const url = this.resolveUrl(path);
    const headers: Record<string, string> = {
      Accept: 'application/json',
      ...options?.headers,
    };

    if (body !== undefined) {
      headers['Content-Type'] = 'application/json';
    }

    if (!options?.skipAuth) {
      const token = this.getToken?.()?.trim();
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), options?.timeoutMs ?? this.timeoutMs);

    const onExternalAbort = () => controller.abort();
    if (options?.signal) {
      if (options.signal.aborted) {
        clearTimeout(timeoutId);
        return errResult(createAppError('TIMEOUT', 'درخواست لغو شد.'));
      }
      options.signal.addEventListener('abort', onExternalAbort, { once: true });
    }

    try {
      const response = await this.fetchImpl(url, {
        method,
        headers,
        body: body !== undefined ? JSON.stringify(body) : undefined,
        signal: controller.signal,
      });

      const rawText = await response.text();
      const parsed = this.tryParseJson<NetworkResponseDto<T>>(rawText);

      if (response.status === 401) {
        this.onUnauthorized?.();
      }

      if (response.status >= 500 && this.onServerError) {
        try {
          const cleanPath = (path.split(/[?#]/)[0] ?? path) || '/';
          this.onServerError(response.status, cleanPath);
        } catch {
          // Telemetry callbacks must never interfere with HTTP error handling.
        }
      }

      if (!response.ok) {
        const errMsg =
          parsed?.errorMessage?.trim() ||
          parsed?.message?.trim() ||
          rawText.trim() ||
          response.statusText;
        return errResult(mapHttpStatusToAppError(response.status, errMsg));
      }

      if (!parsed) {
        return errResult(createAppError('UNKNOWN', 'قالب پاسخ سرور نامعتبر است.'));
      }

      if (parsed.errorCode !== undefined && parsed.errorCode !== null) {
        if (parsed.errorCode === 401) {
          this.onUnauthorized?.();
        }
        return errResult(
          mapHttpStatusToAppError(parsed.errorCode, parsed.errorMessage ?? parsed.message),
        );
      }

      if (parsed.data === undefined || parsed.data === null) {
        if (allowNullData) {
          return okResult<EnvelopeResult<T | null>>(
            { data: null, pagingMeta: parsed.pagingMeta ?? null },
            parsed.message ?? undefined,
          );
        }
        return errResult(
          createAppError('UNKNOWN', parsed.errorMessage ?? 'پاسخ معتبری از سرور دریافت نشد.'),
        );
      }

      return okResult<EnvelopeResult<T | null>>(
        { data: parsed.data, pagingMeta: parsed.pagingMeta ?? null },
        parsed.message ?? undefined,
      );
    } catch (error: unknown) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        return errResult(createAppError('TIMEOUT', 'زمان اتصال به سرور به پایان رسید.'));
      }
      if (error instanceof Error && error.name === 'AbortError') {
        return errResult(createAppError('TIMEOUT', 'زمان اتصال به سرور به پایان رسید.'));
      }
      return errResult(
        createAppError(
          'NETWORK_UNAVAILABLE',
          'خطا در برقراری ارتباط با سرور. لطفاً اتصال اینترنت را بررسی کنید.',
        ),
      );
    } finally {
      clearTimeout(timeoutId);
      options?.signal?.removeEventListener('abort', onExternalAbort);
    }
  }

  resolveUrl(path: string): string {
    if (path.startsWith('http://') || path.startsWith('https://')) {
      return path;
    }
    const normalizedPath = path.startsWith('/') ? path : `/${path}`;
    return `${this.baseUrl}${normalizedPath}`;
  }

  private tryParseJson<T>(raw: string): T | null {
    if (!raw || raw.trim().length === 0) return null;
    try {
      return JSON.parse(raw) as T;
    } catch {
      return null;
    }
  }
}
