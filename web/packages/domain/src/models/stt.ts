/**
 * Speech-to-text domain models — mirrors the KMP `domain.model.stt` package.
 *
 * Pure TypeScript: no React or DOM types (audio frames are plain `Uint8Array`).
 */

/** Selectable speech engine. */
export type SttEngine = 'ON_DEVICE' | 'APP' | 'BROWSER';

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

/** Parses a persisted engine string, defaulting temporarily to the on-device Whistle engine. */
export function parseSttEngine(value: string | null | undefined): SttEngine {
  const normalized = value?.trim().toLowerCase();
  if (normalized === 'browser') return 'BROWSER';
  if (normalized === 'app') return 'APP';
  return 'ON_DEVICE';
}

/** Persisted representation of an engine (`"on_device"` / `"app"` / `"browser"`). */
export function serializeSttEngine(engine: SttEngine): string {
  if (engine === 'BROWSER') return 'browser';
  if (engine === 'APP') return 'app';
  return 'on_device';
}
