import type { DataResult } from '@aispeaking/domain/models/dataResult';
import type { SynthesizeResponseDto, TtsVoiceDto } from '../dto/ttsDto.js';
import type { SynthesizeRequestDto } from '../dto/ttsDto.js';
import type { HttpClient } from '../http/httpClient.js';

const BASE_PATH = '/api/v2/tts';

/** Speech synthesis is slower than the generic 15 s HTTP timeout. */
const SYNTHESIZE_TIMEOUT_MS = 30_000;

/**
 * Typed client for the Ktor TTS endpoints (`/api/v2/tts/*`), matching `TtsRouting.kt`.
 */
export class TtsApi {
  constructor(private readonly http: HttpClient) {}

  /** `GET /api/v2/tts/voices` */
  getVoices(): Promise<DataResult<readonly TtsVoiceDto[]>> {
    return this.http.get<TtsVoiceDto[]>(`${BASE_PATH}/voices`);
  }

  /** `POST /api/v2/tts/synthesize` */
  synthesize(body: SynthesizeRequestDto): Promise<DataResult<SynthesizeResponseDto>> {
    return this.http.post<SynthesizeResponseDto, SynthesizeRequestDto>(
      `${BASE_PATH}/synthesize`,
      body,
      { timeoutMs: SYNTHESIZE_TIMEOUT_MS },
    );
  }
}
