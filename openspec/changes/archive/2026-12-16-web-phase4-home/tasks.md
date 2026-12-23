# Tasks: Web Phase 4 — Home Journey Screen & `/home` Route (`05-home`)

## 1. Backend Home Lookahead Endpoint (`server/`)

- [x] 1.1 Add `HomeStagesResponse` DTO in `server/src/main/kotlin/ir/speaking/feature/stage/dto/StageResponse.kt` and implement `getHomeStages(userId, lookahead)` in `StageRepository.kt` returning aggregate totals (`totalStages`, `completedStagesCount`, `totalStarsEarned`), `hasMoreUpcoming`, and the active stage plus up to `lookahead` (default `2`, clamped `0..10`) upcoming stages.
- [x] 1.2 Expose `GET /api/v2/stages/home` in `server/src/main/kotlin/ir/speaking/feature/stage/routing/stageRouting.kt` with optional JWT auth, `enforceNotSuspended`, and OpenAPI 3.0.3 `.describe` metadata, add it to `OpenApiRoutingTest.kt`, and verify `./gradlew :server:test` passes for guest, authenticated, lookahead clamping, and `hasMoreUpcoming = false` end-of-curriculum scenarios.

## 2. Domain Layer (`@aispeaking/domain`)

- [x] 2.1 Add stage, subscription, leaderboard, and Leitner due-summary domain models (`AccessTier`, `StageLockStatus`, `Stage`, `StageProgress`, `LocalGuestProgress`, `HomeStagesWindow`, `SubscriptionStatus`, `JourneyLeaderboard`, `LeitnerDueSummary`) in `web/packages/domain/src/models/` and export from `index.ts`.
- [x] 2.2 Add/extend repository interfaces (`StageRepository`, `StageProgressRepository`, `SubscriptionRepository`, `LeaderboardRepository`, `LeitnerRepository`, `GuideRepository`) and implement use cases (`GetHomeStagesUseCase`, `GetStageDetailUseCase`, `GetCurrentAccessTierUseCase`, `CheckSubscriptionStatusUseCase`, `GetJourneyLeaderboardUseCase`, `GetDueCardsCountUseCase`, `SyncGuestProgressUseCase`) with unit tests in `web/packages/domain/src/__tests__/homeUseCases.test.ts` verifying guest 401 isolation and lookahead window contract.

## 3. API Client & Storage (`@aispeaking/api`)

- [x] 3.1 Add DTOs (`stageDto.ts`, `subscriptionDto.ts`, `leaderboardDto.ts`, `leitnerDto.ts`), mappers, and `StorageKeys` (`GUEST_PROGRESS`, `GUIDE_COMPLETED_PREFIX`) in `web/packages/api-client/src/`.
- [x] 3.2 Implement `StageApi`, `SubscriptionApi`, `LeaderboardApi`, `LeitnerApi`, `StageRepositoryImpl` (merging local guest progress, clearing stale token and retrying as guest on `401`), `StageProgressRepositoryImpl` (`POST /api/v2/progress/sync`), `SubscriptionRepositoryImpl`, `LeaderboardRepositoryImpl`, `LeitnerRepositoryImpl` (`/api/v2/leitner/stats`), and `GuideRepositoryImpl`, and verify unit tests in `web/packages/api-client/src/__tests__/stageRepositories.test.ts` pass.

## 4. Design System (`@aispeaking/ui`)

- [x] 4.1 Copy `ic_flashcard.png` from `sharedUI/src/commonMain/composeResources/drawable/` to `web/packages/design-system/src/assets/images/` and export Home icons (`StarIcon`, `CrownIcon`, `LockIcon`, `ProfileIcon`, `HistoryIcon`, `ScenarioIcon`, `DoneIcon`, `RoadmapIcon`, `flashcardIconSrc`) from `web/packages/design-system/src/icons/Icons.tsx`.
- [x] 4.2 Implement `GameStatPill`, `RubySubscriptionButton`, `GameAvatar`, `GameStars`, and `GameSheet` (bottom sheet on mobile `< 768px`, centered glass modal on desktop `>= 768px`) in `web/packages/design-system/src/components/`, export from `index.ts`, and verify component unit tests pass.

## 5. Home Feature Package (`@aispeaking/feature-home`)

- [x] 5.1 Scaffold `web/packages/features/home` (`package.json`, `tsconfig.json`, `vitest.config.ts`) depending only on `@aispeaking/domain` and `@aispeaking/ui`, and verify workspace resolution (`pnpm --dir web install --offline`).
- [x] 5.2 Implement `HomeContract.ts` and `useHomeController.ts` (fetching `GET /api/v2/stages/home?lookahead=2`, local 3-stage buffer promotion, refetching only when buffer is exhausted and `hasMoreUpcoming === true`, end-of-curriculum completion state with zero refetch loops, tier-aware authenticated enrichment, on-demand `GET /api/v2/stages/{stageId}` for `viewingStage`, in-place OTP + `SyncGuestProgressUseCase` registration, and `journey_map` guide state).
- [x] 5.3 Implement responsive `HomeScreen.tsx` (mobile full-bleed `100dvh` portrait + desktop/tablet two-layer ambient-blurred backdrop and framed un-cropped portrait showcase using the single `backgroundUrl`, symmetrical `TopHud`, auto-collapsing `JourneyLeitnerEdgePill`, bottom glass `StageCard`, completion banner, `StageBriefingDialog.tsx`, `RegisterBottomSheet.tsx`, `JourneyLeaderboardSheet.tsx`, and 2-step guide overlay), and verify unit tests in `web/packages/features/home/src/__tests__/HomeScreen.test.tsx` pass (guest isolation, 3-stage buffer promotion, end-of-curriculum non-refetch guard, lock-status CTAs, briefing dialog, and in-place registration sync).

## 6. Client App Wiring & `/home` Route Standardization (`@aispeaking/client-app`)

- [x] 6.1 Add `@aispeaking/feature-home` to `web/apps/client-app/package.json` and wire `stageRepository`, `stageProgressRepository`, `subscriptionRepository`, `leaderboardRepository`, `leitnerRepository`, `guideRepository`, and Home use cases in `web/apps/client-app/src/di/container.ts`.
- [x] 6.2 Create lazy-loaded `web/apps/client-app/src/routes/HomeRoute.tsx`, register `/home` (with `/main` -> `/home` redirect) plus placeholder routes (`/stages`, `/profile`, `/subscription`, `/leitner`, `/chat/:stageId`) in `App.tsx`, and update `SplashRoute.tsx`, `IntroRoute.tsx`, and `LoginRoute.tsx` to navigate to `/home`.

## 7. Integration & Verification

- [x] 7.1 Run `./gradlew :server:test` and `pnpm --dir web typecheck && pnpm --dir web test && pnpm --dir web build` and verify zero errors across backend and frontend.
- [x] 7.2 Verify `/home` in Playwright at `1280x900` (desktop) and `390x844` (mobile) in both dark and light themes: validate single-image responsive desktop layout (un-cropped portrait + ambient backdrop), guest mode zero-401 network check, `StageBriefingDialog`, `RegisterBottomSheet`, `JourneyLeaderboardSheet`, end-of-curriculum completion banner (zero repeated `/stages/home` requests), RTL/BiDi layout, and zero `console.error` / `pageerror`.
