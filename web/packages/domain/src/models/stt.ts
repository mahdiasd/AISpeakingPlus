/**
 * Speech-to-text domain models — mirrors the KMP `domain.model.stt` package.
 *
 * Pure TypeScript: no React or DOM types (audio frames are plain `Uint8Array`).
 */

/** Selectable speech engine (web uses on-device Cactus Whistle exclusively). */
export type SttEngine = 'ON_DEVICE';

/** Real-time WebSocket / worker connection lifecycle for STT engines. */
export type SttConnectionStatus = 'CONNECTED' | 'CONNECTING' | 'DISCONNECTED' | 'ERROR';

/** Download & initialization progress for the on-device Whistle model. */
export interface OnDeviceSttDownloadState {
  readonly status: 'idle' | 'downloading' | 'ready' | 'error';
  readonly loadedBytes: number;
  readonly totalBytes: number;
  readonly errorMessage?: string | null;
}

/** Events emitted by a live STT session. */
export type SttStreamEvent =
  | { readonly type: 'ready'; readonly message: string }
  | { readonly type: 'partial'; readonly text: string }
  | { readonly type: 'final'; readonly text: string }
  | { readonly type: 'error'; readonly message: string }
  | { readonly type: 'disconnected' };

/** Result of the batch `POST /api/v2/stt/transcribe` fallback. */
export interface SttTranscribeResult {
  readonly text: string;
  readonly durationMs: number;
}

/** Local persistence key for the selected STT engine. */
export const STT_ENGINE_STORAGE_VALUE = 'stt_engine';

/** Parses a persisted engine string; web uses `ON_DEVICE` exclusively. */
export function parseSttEngine(_value: string | null | undefined): SttEngine {
  return 'ON_DEVICE';
}

/** Persisted representation of the on-device engine (`"on_device"`). */
export function serializeSttEngine(_engine: SttEngine): string {
  return 'on_device';
}
