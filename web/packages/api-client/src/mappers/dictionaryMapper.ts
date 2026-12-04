import type { DictionaryEntry } from '@aispeaking/domain/models/dictionary';
import type { DictionaryLookupResponseDto } from '../dto/dictionaryDto.js';

/** Maps `DictionaryLookupResponseDto` to the domain `DictionaryEntry`. */
export function mapDictionaryLookupDtoToDomain(dto: DictionaryLookupResponseDto): DictionaryEntry {
  return {
    id: dto.id,
    headword: dto.headword,
    phonetic: dto.phonetic ?? null,
    partOfSpeech: dto.partOfSpeech ?? null,
    contextMeaningFa: dto.contextMeaningFa,
    otherMeaningsFa: dto.otherMeaningsFa ?? [],
    definitionEn: dto.definitionEn ?? null,
    sampleSentenceEn: dto.sampleSentenceEn ?? null,
    sampleSentenceFa: dto.sampleSentenceFa ?? null,
    audioUrl: dto.audioUrl ?? null,
  };
}
