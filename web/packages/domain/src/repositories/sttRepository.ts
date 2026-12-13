import type { SttEngine, SttStreamEvent } from '../models/stt.js';

/** Optional connection parameters when opening a live STT session. */
export interface SttConnectOptions {
  readonly engine?: SttEngine;
  readonly keywords?: string | null;
  readonly onDownloadProgress?: (loadedBytes: number, totalBytes: number) => void;
}

/**
 * A live, bidirectional speech-to-text session.
 *
 * Implementations forward captured mono-16kHz audio frames to the on-device
 * Cactus Whistle Web Worker and expose a merged async stream of recognition events.
 */
export interface SttSession {
  readonly events: AsyncIterable<SttStreamEvent>;
  /** Queues a raw mono-16kHz signed little-endian PCM16 frame. */
  sendAudioFrame(frame: Uint8Array): void;
  /** Optional zero-copy path for engines that consume normalized [-1, 1] Float32 samples directly. */
  sendFloatSamples?(samples: Float32Array): void;
  /** Signals end-of-speech so the engine flushes its final transcript. */
  stop(): void;
  /** Closes the session and releases resources. */
  close(): void;
}

/**
 * Speech-to-text repository: engine preference persistence and live on-device
 * Whistle streaming sessions.
 */
export interface SttRepository {
  /** Reads the persisted engine selection. */
  getSelectedEngine(): SttEngine;

  /** Persists the engine selection locally. */
  saveSelectedEngine(engine: SttEngine): void;

  /** Opens a new live on-device Whistle streaming session. */
  connect(options?: SttConnectOptions): SttSession;

  /** Returns true if the on-device speech model assets are already cached locally. */
  isOnDeviceCached?(): Promise<boolean>;

  /**
   * Frees the on-device inference engine (worker, WASM heap, in-memory model) once no screen
   * needs speech recognition. Cached model files are kept for the next session.
   */
  releaseOnDevice?(): void;
}
