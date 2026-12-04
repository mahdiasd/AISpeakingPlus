# Tasks: Web Phase 10 — English Placement Test (`12-placement-test`)

## 1. Domain Layer (`@aispeaking/domain`)

- [ ] 1.1 Create `web/packages/domain/src/models/placement.ts` defining `LanguageLevel` (`'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2'`), `PlacementQuestion`, `PlacementQuestionsResponse`, `PlacementSubmission`, `QuestionReviewItem`, `PlacementEvaluationResult`, and CEFR badge/color/title helpers; export them from `web/packages/domain/src/index.ts`. Verify `pnpm --dir web --filter @aispeaking/domain typecheck` passes.
- [ ] 1.2 Create `web/packages/domain/src/repositories/placementTestRepository.ts` (`PlacementTestRepository`) and `web/packages/domain/src/usecases/placementUseCases.ts` (`GetPlacementQuestionsUseCase`, `SubmitPlacementTestUseCase`), add unit tests in `web/packages/domain/src/__tests__/placementUseCases.test.ts`, and verify `pnpm --dir web --filter @aispeaking/domain test` passes.

## 2. API Client (`@aispeaking/api`)

- [ ] 2.1 Create `web/packages/api-client/src/dto/placementDto.ts`, `web/packages/api-client/src/mappers/placementMapper.ts`, and `web/packages/api-client/src/api/placementApi.ts` for `GET /api/v2/placement/questions` and `POST /api/v2/placement/evaluate` (compatible with `SuccessResponse<T>` and optional JWT auth). Verify `@aispeaking/api` typecheck passes.
- [ ] 2.2 Create `web/packages/api-client/src/repositories/placementTestRepositoryImpl.ts`, export it from `web/packages/api-client/src/index.ts`, add unit tests in `web/packages/api-client/src/__tests__/placementRepository.test.ts` verifying payload serialization, mapper normalization, and error propagation, and verify `pnpm --dir web --filter @aispeaking/api test` passes.

## 3. Feature Package (`@aispeaking/feature-placement`)

- [ ] 3.1 Scaffold `web/packages/features/placement` (`package.json`, `tsconfig.json`, `vitest.config.ts`, `src/testSetup.ts`, `src/index.ts`) depending only on `@aispeaking/domain` and `@aispeaking/ui` (zero cross-feature imports). Verify package typecheck succeeds.
- [ ] 3.2 Implement `PlacementTestContract.ts` and `usePlacementTestController.ts` (MVI state/events/effects: initial question load, retry, option selection, previous/next/page-change navigation, exit confirmation guard, early-finish confirmation, evaluation submission preserving `selectedAnswers` on failure, retake reset, and review modal toggle) with unit tests in `usePlacementTestController.test.ts`; verify tests pass.
- [ ] 3.3 Implement Compose-parity UI components and styles (`PlacementTestScreen.tsx`, `PlacementTestScreen.css`, `PlacementProgressBar.tsx`, `QuestionSlideCard.tsx`, `OptionSelectableCard.tsx`, `PlacementExitConfirmDialog.tsx`, `PlacementEarlyFinishDialog.tsx`, `PlacementResultView.tsx`, `QuestionReviewDialog.tsx`) using frosted `GlassCard`/`GlassPanel` over `NoiseBg`, `AppBackButton` at top-right, `dir="ltr"` + `unicode-bidi: isolate` on English prompts/options, touch-swipe & arrow-key navigation, and Persian digits (`toFaDigits`); verify component tests in `PlacementTestScreen.test.tsx` pass.

## 4. Client App Wiring (`@aispeaking/client-app`)

- [ ] 4.1 Add `@aispeaking/feature-placement` to `web/apps/client-app/package.json` and wire `GetPlacementQuestionsUseCase` and `SubmitPlacementTestUseCase` in `web/apps/client-app/src/di/container.ts`.
- [ ] 4.2 Create lazy-loaded `web/apps/client-app/src/routes/PlacementTestRoute.tsx`, replace `PlacementTestPlaceholderPage` on `/placement-test` in `web/apps/client-app/src/App.tsx`, and remove the unused `PlacementTestPlaceholderPage` export from `PlaceholderScreens.tsx`.

## 5. Integration & Browser Verification

- [ ] 5.1 Run `pnpm --dir web install --offline && pnpm --dir web typecheck && pnpm --dir web test && pnpm --dir web build` and verify zero errors.
- [ ] 5.2 Verify `/app/placement-test` in Chrome (Playwright) at `1280x900` (desktop) and `390x844` (mobile) in both dark and light themes: guest & logged-in load (zero `401` and zero `console.error`/`pageerror`), option selection & next/prev navigation, BiDi LTR isolation on English text, `PlacementExitConfirmDialog`, `PlacementEarlyFinishDialog`, `PlacementResultView` stats/badges, `QuestionReviewDialog`, and retake flow.

## Workflow follow-up

- Review the generated artifacts (`proposal.md`, `specs/12-placement-test/spec.md`, `design.md`, `tasks.md`), then start implementation with `openspec-apply-change`.
- Archive the change with `openspec-archive-change` once implementation and verification pass.
