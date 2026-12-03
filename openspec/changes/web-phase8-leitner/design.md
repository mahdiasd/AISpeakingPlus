# Design: Web Phase 8 — Leitner Box Screen (`14-leitner-box`)

## Context
See `proposal.md`. The Ktor backend exposes the complete Leitner contract (`LeitnerRouting.kt`, `LeitnerDtos.kt`, `UserFlashcard`): `GET/POST /api/v2/leitner/cards`, `DELETE /api/v2/leitner/cards/{cardId}`, `POST /api/v2/leitner/review`, `GET /api/v2/leitner/stats`, `GET/POST /api/v2/leitner/reminder-time`. All are behind `USER_JWT_NAME` authentication. The web client already has a `LeitnerDueSummary` slice used by the Journey Map pill; the full deck screen (matching `feature/leitner` on KMP) is missing.

## Goals / Non-Goals

**Goals:**
- Deliver `@aispeaking/feature-leitner` (`web/packages/features/leitner`) following Clean Architecture + MVI (`LeitnerContract.ts`, `useLeitnerController.ts`, focused UI components, `vitest` tests).
- Behavioural parity with the KMP reference:
  - Box filter tabs (`همه`, `آماده مرور`, `جعبه ۱`..`جعبه ۵`) with live counts.
  - Responsive card grid with per-box ambient glow (`GlassCard` tone by box tier).
  - Focused card inspection: 3D flip between English prompt and Persian definition, box badge, next-review label, audio playback (when `audioUrl` exists) and delete.
  - Custom flashcard creation sheet with English-headword validation.
  - Full-screen 3D coverflow review session with «بلدم» / «بلد نیستم» actions posting `POST /api/v2/leitner/review` and updating box counts + progress, ending on a celebration summary.
  - Daily reminder sheet with a keyboardless hour/minute stepper and enable toggle.
- Loading, error-with-retry, and empty states; guest mode never issues a `401`.

**Non-Goals:**
- Dictionary lookup / in-chat word-token selection (separate capability).
- Backend changes.
- SuperMemo/FSRS ease factors (the server owns the 5-box interval table).

## Decisions

1. **Isolated feature package** (`@aispeaking/feature-leitner`) depending only on `@aispeaking/domain` and `@aispeaking/ui`, code-split via `React.lazy` at `/leitner`.
   - *Rationale*: enforces the `AGENTS.md` no-cross-feature-import rule and keeps the Leitner bundle out of the main chunk.

2. **Reuse `@aispeaking/ui` primitives** — `AppBackButton`, `GlassCard`, `GameButton`, `GameText`, `GameTextField`, `GameSheet`, `NoiseBg`, `AppLoadingIndicator`, `toFaDigits`, and the new Leitner icons.
   - *Rationale*: avoids duplicating glass surfaces, RTL header patterns, sheet/modal behaviour and Persian digit formatting.

3. **Client-side filtering over the single `GET /cards` fetch**, with the review queue fetched authoritatively via `GET /cards?dueOnly=true` when a session starts.
   - *Rationale*: tab switching is instant and count-consistent, while the review queue honours the server's own due ordering and 20-card cap.

4. **Native `DELETE` verb on `HttpClient`**.
   - *Rationale*: the server uses `DELETE /cards/{cardId}`; the client previously only supported GET/POST/PUT.

5. **Optimistic stats reconciliation** (`applyLeitnerReviewToStats`, `applyLeitnerCardAddedToStats`, `applyLeitnerCardRemovedFromStats`) plus a soft refresh after the review session closes.
   - *Rationale*: box counts and progress update live during review without extra round-trips, then reconcile with the server.

6. **Guest gating via `AuthRepository.isLoggedIn()`** in the mount effect; `ADD_CARD_OPENED` / `REMINDER_OPENED` route guests to `/login`.
   - *Rationale*: the Leitner endpoints require authentication; a guest must never trigger a `401`.

7. **RTL & BiDi safety** — root `<main dir="rtl">`, `AppBackButton` at top-right, English words / `/IPA/` / `HH:mm` wrapped with `dir="ltr"` + `unicode-bidi: isolate`.

## Risks / Trade-offs
- **Coverflow positioning** relies on explicit `left/top: 50%` + `translate(-50%, -50%)` centering so the 3D fan renders identically across engines (verified symmetric in Chrome at desktop and mobile widths).
- **Guest mode with no data**: the deck body is replaced by a glass guest prompt; header actions still route to `/login` rather than opening sheets.
- **Audio playback** is best-effort via the native `Audio` element; a failed play degrades silently without any console error.
