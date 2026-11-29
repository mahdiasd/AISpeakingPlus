# Proposal: Dictionary & Word Lookup

## Why

In-chat word and phrase lookup—with interactive word-token selection, context-aware LLM definitions, PostgreSQL/Redis lexicon caching, and cached pronunciation audio—is implemented across `feature/chat` and `server/.../dictionary` and needs an official OpenSpec baseline.

## What Changes

- **In-Chat Word Selection (`WordTokenSelectorSheet`, `DictionaryDetailSheet`)**: Splits AI message text into selectable word chips for single-word or multi-word phrase lookup.
- **Lookup & Validation (`POST /api/v2/dictionary/lookup`, `/api/dictionary/lookup`)**: Validates input via `WordInputValidator` (rejecting blank/non-English/inappropriate inputs with `400 Bad Request`), queries `LexiconRepository`/Redis cache, and routes misses to `DictionaryService`.
- **Pronunciation Audio Streaming (`/audio/{filename}`, `/audio_cache/words/{filename}`)**: Serves cached `.mp3`/`.wav` pronunciation files with `Cache-Control: public, max-age=31536000, immutable` and `Accept-Ranges: bytes` (supporting both `GET` and `HEAD`).

## Capabilities

### New Capabilities
- `11-dictionary`: Interactive word-token selection, context-aware dictionary lookup with caching, and cached word pronunciation audio serving.

### Modified Capabilities
<!-- Baseline documentation of existing implementation -->

## Impact

- **Client**: `feature/chat/` (`WordTokenSelectorSheet.kt`, `DictionaryDetailSheet.kt`, `ChatViewModel.kt`, `LookupWordUseCase`)
- **Server**: `server/.../feature/dictionary/` (`DictionaryRouting.kt`, `DictionaryService.kt`, `LexiconRepository.kt`, `LexiconTable.kt`, `WordInputValidator.kt`)
