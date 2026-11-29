# Design: Dictionary & Word Lookup

## Client (`feature/chat`)
- `WordTokenSelectorSheet` tokenizes `wordSelectorSentence` into tappable pills; `DictionaryDetailSheet` displays lemma, IPA phonetics, part of speech, contextual Persian meaning, and an Add-to-Leitner action.

## Server (`feature/dictionary`)
- `DictionaryRouting` registers `POST /lookup` under `/api/v2/dictionary` and `/api/dictionary` with optional JWT (`authenticate(USER_JWT_NAME, optional = true)`), plus `GET`/`HEAD` audio endpoints under `/audio/{filename}` and `/audio_cache/words/{filename}`.
- `DictionaryService` validates input with `WordInputValidator` (throwing `InvalidWordException` -> `400 Bad Request`) and queries `LexiconRepository` before calling the LLM combo.
