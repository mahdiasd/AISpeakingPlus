import type { DataResult } from '../models/dataResult.js';
import type { SttEngine, SttStreamEvent, SttTranscribeResult } from '../models/stt.js';

/**
 * A live, bidirectional speech-to-text session.
 *
 * Implementations forward captured mono-16kHz PCM16 frames to the server and expose
 * a merged async stream of recognition events.
 */
export interface SttSession {
  readonly events: AsyncIterable<SttStreamEvent>;
  /** Queues a raw mono-16kHz signed little-endian PCM16 frame. */
  sendAudioFrame(frame: Uint8Array): void;
  /** Signals end-of-speech so the server flushes its final transcript. */
  stop(): void;
  /** Closes the socket and releases resources. */
  close(): void;
}

/**
 * Speech-to-text repository: engine preference persistence, live streaming sessions,
 * and the batch HTTP transcribe fallback. Mirrors `WS /api/v2/stt/live` and
 * `POST /api/v2/stt/transcribe`.
 */
export interface SttRepository {
  /** Reads the persisted engine selection. */
  getSelectedEngine(): SttEngine;

  /** Persists the engine selection locally. */
  saveSelectedEngine(engine: SttEngine): void;

  /** Opens a new live streaming session (WebSocket). */
  connect(): SttSession;

  /** Transcribes a complete mono-16kHz PCM16 recording (WAV container accepted). */
  transcribe(audio: Uint8Array): Promise<DataResult<SttTranscribeResult>>;
}
