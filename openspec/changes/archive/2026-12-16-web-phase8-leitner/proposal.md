# Proposal: Web Phase 8 — Leitner Box Screen (`14-leitner-box`)

## Why
The React web client (`web/`) already ships a minimal Leitner slice (due-count summary used by the Journey Map edge pill on `/home`), but the full 5-box spaced-repetition experience defined in `openspec/specs/14-leitner-box/spec.md` and the KMP reference (`openspec/changes/add-leitner-and-dictionary/`) is missing on web: `/leitner` still renders `LeitnerPlaceholderPage`. Implementing `@aispeaking/feature-leitner` completes the `14-leitner-box` capability on the React web client.

## What Changes
- **Domain (`@aispeaking/domain`)**: extend `models/leitner.ts` (`LeitnerCard`, `LeitnerReminder`, `AddLeitnerCardInput`, box helpers, due/overdue labels, `HH:mm` formatting) and `LeitnerRepository` (`getStats`, `getCards`, `addCard`, `deleteCard`, `reviewCard`, `getReminderTime`, `setReminderTime`), plus use cases (`GetLeitnerStatsUseCase`, `GetLeitnerCardsUseCase`, `AddLeitnerCardUseCase`, `DeleteLeitnerCardUseCase`, `ReviewLeitnerCardUseCase`, `Get/SetLeitnerReminderUseCase`) with English-headword validation.
- **API Client (`@aispeaking/api`)**: typed DTOs/mappers and `LeitnerApi` for every `/api/v2/leitner/*` route (`stats`, `cards`, `cards/{id}`, `review`, `reminder-time`), a `DELETE` verb on `HttpClient`, and an expanded `LeitnerRepositoryImpl`.
- **Design System (`@aispeaking/ui`)**: export `VolumeIcon`, `TrashIcon`, `PlusIcon`, `MinusIcon`, `ClockIcon`, `BellIcon`, `CalendarIcon`.
- **Feature Package (`@aispeaking/feature-leitner`)**: isolated vertical package (MVI: `LeitnerContract.ts`, `useLeitnerController.ts`, focused components) delivering the deck screen, box tabs with live counts, responsive glossy grid, card flip inspection, custom-card sheet, full-screen 3D coverflow review, daily reminder sheet, and a guest prompt — no cross-feature imports.
- **Client App (`@aispeaking/client-app`)**: wire the Leitner use cases in `src/di/container.ts`, add a lazy-loaded `LeitnerRoute.tsx`, and replace `LeitnerPlaceholderPage` on `/leitner` in `src/App.tsx`.

## Capabilities

### New Capabilities
<!-- None — implements the existing 14-leitner-box specification on the React web client. -->

### Modified Capabilities
- `14-leitner-box`: add the React web client deck screen (`@aispeaking/feature-leitner`) at `/leitner` with box filtering, card creation/deletion, 5-box review progression, statistics, and daily reminder configuration, matching the Ktor `/api/v2/leitner/*` contract exactly.

## Impact
- **New package**: `web/packages/features/leitner` (`@aispeaking/feature-leitner`).
- **Updated web packages**: `web/packages/domain`, `web/packages/api-client`, `web/packages/design-system`, `web/apps/client-app`.
- **No backend changes required**: all Leitner routes already exist in Ktor (`LeitnerRouting.kt`).
- **No changes** to Android/KMP Compose UI (`feature/leitner`).
