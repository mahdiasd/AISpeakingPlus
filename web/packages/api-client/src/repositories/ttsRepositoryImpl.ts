import type { DataResult } from '@aispeaking/domain/models/dataResult';
import { errResult, okResult } from '@aispeaking/domain/models/dataResult';
import type { SynthesizeAudioResult, TtsVoice } from '@aispeaking/domain/models/tts';
import type { TtsRepository } from '@aispeaking/domain/repositories/ttsRepository';
import type { TtsApi } from '../api/ttsApi.js';
import { mapTtsVoiceDtoToDomain } from '../mappers/ttsMapper.js';

/** Resolves the runtime origin used to qualify relative audio paths. */
function defaultOrigin(): string {
  return typeof globalThis.location !== 'undefined' ? globalThis.location.origin : '';
}

/** Data-layer implementation of {@link TtsRepository} over the Ktor TTS endpoints. */
export class TtsRepositoryImpl implements TtsRepository {
  constructor(
    private readonly ttsApi: TtsApi,
    private readonly resolveOrigin: () => string = defaultOrigin,
  ) {}

  async getVoices(): Promise<DataResult<readonly TtsVoice[]>> {
    const result = await this.ttsApi.getVoices();
    if (!result.ok) return errResult(result.error);
    return okResult(result.data.map(mapTtsVoiceDtoToDomain), result.message);
  }

  async synthesize(text: string, voiceId?: number): Promise<DataResult<SynthesizeAudioResult>> {
    const result = await this.ttsApi.synthesize({
      text,
      voiceId: voiceId ?? null,
      speed: null,
    });
    if (!result.ok) return errResult(result.error);
    return okResult(
      {
        audioUrl: result.data.audioUrl,
        durationMs: result.data.durationMs,
        sampleRate: result.data.sampleRate,
        voiceId: result.data.voiceId,
        voiceName: result.data.voiceName,
      },
      result.message,
    );
  }

  resolveAudioUrl(path: string | null | undefined): string | null {
    const trimmed = (path ?? '').trim();
    if (trimmed.length === 0) return null;
    if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) return trimmed;
    const normalized = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
    return `${this.resolveOrigin()}${normalized}`;
  }
}
