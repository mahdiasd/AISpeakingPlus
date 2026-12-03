# Tasks: Web Phase 8 — Leitner Box Screen (`14-leitner-box`)

## 1. Domain Layer (`@aispeaking/domain`)

- [x] 1.1 Extend `web/packages/domain/src/models/leitner.ts` with `LeitnerCard`, `LeitnerReminder`, `AddLeitnerCardInput`, `LeitnerCardsQuery`, `SetLeitnerReminderInput`, `LeitnerBox` / box-interval constants, and pure helpers (`resolveLeitnerBox`, `isLeitnerCardDue`, `formatLeitnerTime`, `parseLeitnerTime`); verify `@aispeaking/domain` typechecks.
- [x] 1.2 Extend `LeitnerRepository` (stats, cards, add, delete, review, reminder) and implement the use cases (`GetLeitnerStatsUseCase`, `GetLeitnerCardsUseCase`, `AddLeitnerCardUseCase`, `DeleteLeitnerCardUseCase`, `ReviewLeitnerCardUseCase`, `GetLeitnerReminderUseCase`, `SetLeitnerReminderUseCase`) with English-headword and `HH:mm` range validation; verify `src/__tests__/leitnerUseCases.test.ts` passes.

## 2. API Client (`@aispeaking/api`)

- [x] 2.1 Add the `DELETE` verb to `HttpClient` and expand `leitnerDto.ts` (`LeitnerCardDto`, `AddFlashcardRequestDto`, `ReviewCardRequestDto`, `SetReminderTimeRequestDto`, `ReminderTimeResponseDto`), `leitnerApi.ts` (`stats`, `cards`, `cards/{id}`, `review`, `reminder-time`), and `leitnerMapper.ts`.
- [x] 2.2 Implement the expanded `LeitnerRepositoryImpl` and verify `src/__tests__/leitnerRepository.test.ts` passes (query params, POST bodies, DELETE verb, reminder `HH:mm` formatting, error mapping).

## 3. Design System (`@aispeaking/ui`)

- [x] 3.1 Add and export `VolumeIcon`, `TrashIcon`, `PlusIcon`, `MinusIcon`, `ClockIcon`, `BellIcon`, `CalendarIcon`; verify `@aispeaking/ui` typecheck/test pass.

## 4. Feature Package (`@aispeaking/feature-leitner`)

- [x] 4.1 Scaffold `web/packages/features/leitner` (`package.json`, `tsconfig.json`, `vitest.config.ts`, `src/testSetup.ts`, `src/index.ts`) depending only on `@aispeaking/domain` and `@aispeaking/ui`.
- [x] 4.2 Implement `LeitnerContract.ts` (state/intents/effects, filter tabs, box labels/tones, due labels, statistics reducers) and `useLeitnerController.ts` (authenticated load, guest gating, filter, add, delete, review session, reminder save, concurrency guards).
- [x] 4.3 Implement the focused components (`LeitnerStatsSummary`, `LeitnerBoxTabs`, `LeitnerCardTile`, `LeitnerFlipCard`, `LeitnerAudioButton`, `LeitnerCardDetailModal`, `AddCardSheet`, `ReminderSheet`, `NumberStepper`, `ReviewSession`, `LeitnerGuestPrompt`) and `LeitnerScreen.tsx` / `LeitnerScreen.css`.
- [x] 4.4 Verify `LeitnerContract.test.ts`, `useLeitnerController.test.ts` and `LeitnerScreen.test.tsx` pass.

## 5. Client App Wiring (`@aispeaking/client-app`)

- [x] 5.1 Add `@aispeaking/feature-leitner` to `web/apps/client-app/package.json` and wire the Leitner use cases in `src/di/container.ts`.
- [x] 5.2 Create the lazy-loaded `web/apps/client-app/src/routes/LeitnerRoute.tsx` and replace `LeitnerPlaceholderPage` on `/leitner` in `src/App.tsx` (removing the dead placeholder).

## 6. Integration & Browser Verification

- [x] 6.1 Run `pnpm --dir web install --offline && pnpm --dir web typecheck && pnpm --dir web test && pnpm --dir web build` and verify zero TypeScript, test, or Vite build errors.
- [x] 6.2 Verify `/app/leitner` in Chrome at `1280x900` (desktop) and `390x844` (mobile) in both dark and light themes for guest mode (zero `401`, guest prompt visible) and populated data (tabs, grid, card modal flip, review coverflow, add sheet, reminder sheet), with zero `console.error` / `pageerror`.
