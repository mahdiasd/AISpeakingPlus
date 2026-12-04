/** `POST /api/v2/dictionary/lookup` request body (`DictionaryLookupRequest`). */
export interface DictionaryLookupRequestDto {
  readonly word: string;
  readonly contextSentence?: string | null;
}

/** `POST /api/v2/dictionary/lookup` response body (`DictionaryLookupResponse`). */
export interface DictionaryLookupResponseDto {
  readonly id: string;
  readonly headword: string;
  readonly phonetic?: string | null;
  readonly partOfSpeech?: string | null;
  readonly contextMeaningFa: string;
  readonly otherMeaningsFa?: readonly string[];
  readonly definitionEn?: string | null;
  readonly sampleSentenceEn?: string | null;
  readonly sampleSentenceFa?: string | null;
  readonly audioUrl?: string | null;
}
