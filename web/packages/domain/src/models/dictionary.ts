/** Maximum character length for a dictionary lookup query (`WordInputValidator`). */
export const DICTIONARY_QUERY_MAX_LENGTH = 100;

/** Maximum word/token count for a dictionary lookup query (`WordInputValidator`). */
export const DICTIONARY_QUERY_MAX_WORDS = 12;

/**
 * Structured dictionary lookup result returned by `POST /api/v2/dictionary/lookup`
 * (`DictionaryLookupResponse` on the server).
 */
export interface DictionaryEntry {
  readonly id: string;
  readonly headword: string;
  readonly phonetic: string | null;
  readonly partOfSpeech: string | null;
  readonly contextMeaningFa: string;
  readonly otherMeaningsFa: readonly string[];
  readonly definitionEn: string | null;
  readonly sampleSentenceEn: string | null;
  readonly sampleSentenceFa: string | null;
  readonly audioUrl: string | null;
}

export interface DictionaryValidationResult {
  readonly isValid: boolean;
  readonly cleaned: string;
  readonly reasonFa: string | null;
}

const ALLOWED_CHARS_PATTERN = /^[a-zA-Z0-9\s'’\-.,!?/&]+$/;
const HAS_LETTER_PATTERN = /[a-zA-Z]/;
const REPEATED_CHAR_PATTERN = /([a-zA-Z])\1{3,}/;

/**
 * Client-side pre-validation aligned with `WordInputValidator` on the server.
 * Supports English single words, phrasal verbs, idioms, and short sentences.
 */
export function validateDictionaryQuery(raw: string): DictionaryValidationResult {
  const cleaned = raw.trim().replace(/\s+/g, ' ');
  if (cleaned.length === 0) {
    return {
      isValid: false,
      cleaned,
      reasonFa: 'لطفاً یک کلمه، اصطلاح یا جمله انگلیسی وارد کنید.',
    };
  }

  if (!ALLOWED_CHARS_PATTERN.test(cleaned)) {
    return {
      isValid: false,
      cleaned,
      reasonFa: 'لطفاً فقط حروف و عبارت انگلیسی وارد کنید.',
    };
  }

  if (!HAS_LETTER_PATTERN.test(cleaned)) {
    return {
      isValid: false,
      cleaned,
      reasonFa: 'عبارت واردشده باید شامل حروف انگلیسی باشد.',
    };
  }

  const lettersOnly = cleaned.replace(/[^a-zA-Z]/g, '');
  if (lettersOnly.length < 2 && lettersOnly.toLowerCase() !== 'a' && lettersOnly.toLowerCase() !== 'i') {
    return {
      isValid: false,
      cleaned,
      reasonFa: 'عبارت واردشده بیش از حد کوتاه است.',
    };
  }

  const tokens = cleaned.split(' ').filter((token) => token.length > 0);
  if (cleaned.length > DICTIONARY_QUERY_MAX_LENGTH || tokens.length > DICTIONARY_QUERY_MAX_WORDS) {
    return {
      isValid: false,
      cleaned,
      reasonFa: 'عبارت واردشده بیش از حد طولانی است (حداکثر ۱۲ واژه یا ۱۰۰ کاراکتر).',
    };
  }

  for (const token of tokens) {
    const hasLetter = /[a-zA-Z]/.test(token);
    const hasDigit = /[0-9]/.test(token);
    if (hasLetter && hasDigit) {
      return {
        isValid: false,
        cleaned,
        reasonFa: 'عبارت واردشده یک کلمه یا جمله معتبر انگلیسی نیست.',
      };
    }
  }

  if (REPEATED_CHAR_PATTERN.test(cleaned)) {
    return {
      isValid: false,
      cleaned,
      reasonFa: 'عبارت واردشده یک کلمه یا جمله معتبر انگلیسی نیست.',
    };
  }

  return { isValid: true, cleaned, reasonFa: null };
}
