import type { TtsVoice, TtsVoiceAccent, TtsVoiceGender } from '@aispeaking/domain/models/tts';
import type { TtsVoiceDto } from '../dto/ttsDto.js';

function toGender(value: string): TtsVoiceGender {
  return value.toUpperCase() === 'MALE' ? 'MALE' : 'FEMALE';
}

function toAccent(value: string): TtsVoiceAccent {
  return value.toUpperCase() === 'BRITISH' ? 'BRITISH' : 'AMERICAN';
}

/** Maps a `TtsVoiceDto` to the domain `TtsVoice`. */
export function mapTtsVoiceDtoToDomain(dto: TtsVoiceDto): TtsVoice {
  return {
    id: dto.id,
    code: dto.code,
    name: dto.name,
    gender: toGender(dto.gender),
    accent: toAccent(dto.accent),
    language: dto.language ?? 'en-US',
    description: dto.description,
  };
}
