/** Data-transfer objects mirroring the Ktor TTS endpoints. */

/** A Kokoro voice entry (`TtsVoiceInfo`). */
export interface TtsVoiceDto {
  readonly id: number;
  readonly code: string;
  readonly name: string;
  readonly gender: string;
  readonly accent: string;
  readonly language?: string;
  readonly description: string;
}

/** Request body for `POST /api/v2/tts/synthesize` (`SynthesizeRequest`). */
export interface SynthesizeRequestDto {
  readonly text: string;
  readonly voiceId?: number | null;
  readonly speed?: number | null;
}

/** Response body for `POST /api/v2/tts/synthesize` (`SynthesizeResponse`). */
export interface SynthesizeResponseDto {
  readonly audioUrl: string;
  readonly durationMs: number;
  readonly sampleRate: number;
  readonly voiceId: number;
  readonly voiceName: string;
}
