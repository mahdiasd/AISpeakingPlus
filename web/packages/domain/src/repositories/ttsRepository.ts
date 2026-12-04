import type { DataResult } from '../models/dataResult.js';
import type { SynthesizeAudioResult, TtsVoice } from '../models/tts.js';

/**
 * Kokoro text-to-speech repository. Mirrors `GET /api/v2/tts/voices`,
 * `POST /api/v2/tts/synthesize`, and `GET /api/v2/tts/speak`.
 */
export interface TtsRepository {
  /** Lists the available Kokoro voices. */
  getVoices(): Promise<DataResult<readonly TtsVoice[]>>;

  /** Synthesizes English text and returns the cached audio URL + metadata. */
  synthesize(text: string, voiceId?: number): Promise<DataResult<SynthesizeAudioResult>>;

  /**
   * Resolves a server-provided audio path (absolute URL or `/api/...` /
   * `/audio_cache/...`) against the current origin. Returns `null` for blank input.
   */
  resolveAudioUrl(path: string | null | undefined): string | null;
}
