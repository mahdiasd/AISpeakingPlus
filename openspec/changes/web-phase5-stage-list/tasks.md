# Tasks: Web Phase 5 — StageList Screen & Paginated Stages API (`06-stage-list`)

## 1. Backend Paginated Stages Endpoint (`server/`)

- [x] 1.1 Update `StageCatalogResponse` in `server/src/main/kotlin/ir/speaking/feature/stage/dto/StageResponse.kt` with `totalStages`, `completedStagesCount`, `totalStarsEarned`, and `activeStageOrderIndex` (with backward-compatible defaults), and update `StageRepository.getStageCatalog(userId, page, pageSize)` in `StageRepository.kt` to slice by `page` and `pageSize` (default `40`, clamped `1..100`) and return `PagingMeta` metadata.
- [x] 1.2 Update `GET /api/v2/stages` in `server/src/main/kotlin/ir/speaking/feature/stage/routing/stageRouting.kt` to accept `page` and `pageSize` query parameters with OpenAPI 3.0.3 `.describe` metadata, add pagination & clamping tests in `StageRoutingTest.kt`, and verify `./gradlew :server:test` passes.

## 2. Domain Layer (`@aispeaking/domain`)

- [x] 2.1 Add `StageCatalogPage` model in `web/packages/domain/src/models/stage.ts` and export it from `web/packages/domain/src/index.ts`.
- [x] 2.2 Extend `StageRepository` with `getStagesPage(tier, page, pageSize)` and add `GetStagesPageUseCase` in `web/packages/domain/src/usecases/stageUseCases.ts` with unit tests in `web/packages/domain/src/__tests__/stageListUseCases.test.ts` verifying page/pageSize forwarding and output contract.

## 3. API Client (`@aispeaking/api`)

- [x] 3.1 Add `HttpClient.getPaged<T>()` (returning `data` and `pagingMeta`) in `web/packages/api-client/src/http/httpClient.ts` and extend `StageCatalogResponseDto` + `StageApi.getStagesPage(page, pageSize)` in `stageDto.ts` and `stageApi.ts`.
- [x] 3.2 Implement `mapStageCatalogPageDtoToDomain` in `stageMapper.ts` and `StageRepositoryImpl.getStagesPage(tier, page, pageSize)` in `stageRepositoryImpl.ts` (merging local guest progress and retrying as guest on `401`), and verify unit tests in `web/packages/api-client/src/__tests__/stageListRepository.test.ts` pass.

## 4. Design System Verification & Additions (`@aispeaking/ui`)

- [x] 4.1 Verify all StageList components and icons (`AppBackButton`, `GameStatPill`, `GameAvatar`, `GameStars`, `GameChip`, `GameButton`, `GameText`, `GlassPanel`, `AppLoadingIndicator`, `StarIcon`, `CrownIcon`, `LockIcon`, `PlayIcon`, `DoneIcon`, `RefreshIcon`, `toFaDigits`) in `web/packages/design-system/src/` and add any missing variant/helper needed for `StageListItemCard` with unit test verification.

## 5. StageList Feature Package (`@aispeaking/feature-stage-list`)

- [x] 5.1 Scaffold `web/packages/features/stage-list` (`package.json`, `tsconfig.json`, `vitest.config.ts`) depending only on `@aispeaking/domain` and `@aispeaking/ui`, and verify workspace resolution (`pnpm --dir web install --offline`).
- [x] 5.2 Implement `StageListContract.ts` and `useStageListController.ts` (initial `page=1, pageSize=40`, automatic `LOAD_MORE` with in-flight guard & deduplication, lock-status routing effects, and 3.5s `LOCKED_PREVIOUS_STAGE` toast).
- [x] 5.3 Implement responsive `StageListScreen.tsx` and subcomponents (`StagesHeaderStatsCard.tsx`, `PhaseHeaderCard.tsx`, `StageListItemCard.tsx`) matching `StagesListScreen.kt` (frosted ambient backdrop, symmetrical RTL top bar, timeline nodes with pulsing active stage, IntersectionObserver bottom sentinel, auto-scroll to active stage), and verify unit tests in `web/packages/features/stage-list/src/__tests__/StageListScreen.test.tsx` pass (initial 40-item page, automatic load-more append without duplicates, end-of-list stop, phase grouping, lock-status click routing, and prerequisite toast).

## 6. Client App Wiring (`@aispeaking/client-app`)

- [x] 6.1 Add `@aispeaking/feature-stage-list` to `web/apps/client-app/package.json` and wire `getStagesPageUseCase` in `web/apps/client-app/src/di/container.ts`.
- [x] 6.2 Create lazy-loaded `web/apps/client-app/src/routes/StageListRoute.tsx` and replace `StagesPlaceholderPage` at `/stages` in `web/apps/client-app/src/App.tsx` (routing `NAVIGATE_BACK` -> `/home`, `NAVIGATE_TO_CHAT` -> `/chat/:stageId`, `NAVIGATE_TO_SUBSCRIPTION` -> `/subscription`, `NAVIGATE_TO_LOGIN` -> `/login`).

## 7. Integration & Browser Verification

- [x] 7.1 Run `./gradlew :server:test` and `pnpm --dir web typecheck && pnpm --dir web test && pnpm --dir web build` and verify zero errors across backend and frontend.
- [x] 7.2 Verify `/app/stages` in Playwright at `1280x900` (desktop) and `390x844` (mobile) in both dark and light themes: test initial page load, automatic infinite scroll loading page 2 (`page=2&pageSize=40`), `AppBackButton` return to `/home`, lock-status click behavior, RTL/BiDi alignment, zero horizontal overflow, and zero `console.error` / `pageerror`.
