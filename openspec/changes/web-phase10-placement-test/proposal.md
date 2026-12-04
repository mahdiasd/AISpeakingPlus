# Proposal: Web Phase 10 — English Placement Test (`12-placement-test`)

## Why
The React web client (`web/apps/client-app`) currently renders a placeholder on `/placement-test` (`PlacementTestPlaceholderPage`), even though the Profile screen (`@aispeaking/feature-profile`) already exposes `PlacementTestCard` and `PlacementTestIntroDialog` that navigate to `/placement-test`. Meanwhile, the KMP Compose app (`feature/profile/placement/`) already defines the complete 20-question stratified English placement test experience (A1–C1), and the Ktor backend (`placementRouting.kt`) already provides `GET /api/v2/placement/questions` and `POST /api/v2/placement/evaluate` for both authenticated users and guests (`optional = true`). Implementing this feature on React web brings full parity with Compose without requiring backend changes.

## What Changes
- **Backend (`server/`)**: No code changes required. Existing `GET /api/v2/placement/questions` and `POST /api/v2/placement/evaluate` endpoints already support optional JWT authentication (guest and logged-in), return `SuccessResponse<T>`, and include OpenAPI 3.0.3 `.describe {}` metadata.
- **Domain (`@aispeaking/domain`)**:
  - Add `models/placement.ts` (`PlacementQuestion`, `PlacementQuestionsResponse`, `PlacementSubmission`, `QuestionReviewItem`, `PlacementEvaluationResult`, plus CEFR level badge/color helpers and `LanguageLevel` type).
  - Add `repositories/placementTestRepository.ts` (`PlacementTestRepository`) and `usecases/placementUseCases.ts` (`GetPlacementQuestionsUseCase`, `SubmitPlacementTestUseCase`).
- **API Client (`@aispeaking/api`)**:
  - Add `dto/placementDto.ts`, `mappers/placementMapper.ts`, `api/placementApi.ts`, and `repositories/placementTestRepositoryImpl.ts` for `GET /api/v2/placement/questions` and `POST /api/v2/placement/evaluate`.
- **Feature Package (`@aispeaking/feature-placement`)**:
  - Create an isolated vertical feature package (MVI: `PlacementTestContract.ts`, `usePlacementTestController.ts`) delivering full Compose parity:
    1. Symmetrical RTL header with `AppBackButton` at top-right (triggering `PlacementExitConfirmDialog` during an active quiz or immediate back navigation when finished/empty), centered title `"آزمون تعیین سطح انگلیسی"`, and `"اتمام آزمون"` early-finish pill at top-left.
    2. `PlacementProgressBar` showing `"سوال {n} از {total}"`, `"{answeredCount} پاسخ‌داده‌شده"` pill, and animated gradient progress bar.
    3. Paged/slideable `QuestionSlideCard` with CEFR level pill (`A1`–`C1`), English question prompt (`dir="ltr"`, `unicode-bidi: isolate`), and 4 `OptionSelectableCard` options (`A`/`B`/`C`/`D` badges in LTR).
    4. Bottom navigation (`"قبلی"`, `"بعدی"`, `"ثبت و مشاهده نتیجه"`, plus `"نمی‌تونی به بقیه سوالات جواب بدی؟ اتمام آزمون"` helper link).
    5. `PlacementExitConfirmDialog` and `PlacementEarlyFinishDialog`.
    6. `PlacementResultView` with circular CEFR gradient badge, `"سطحت مشخص شد! 🎉"`, Persian level title/description, 3-column stats (`scorePercent٪`, `correctCount از totalCount`, `wrongCount`), `"مرور سوالات و پاسخ‌ها"`, `"آزمون دوباره"`, and `"ثبت و بازگشت"`.
    7. `QuestionReviewDialog` listing every evaluated question with `"پاسخ صحیح"` / `"پاسخ اشتباه"` badge, user answer, and correct option.
- **Client App (`@aispeaking/client-app`)**:
  - Wire `GetPlacementQuestionsUseCase` and `SubmitPlacementTestUseCase` in `src/di/container.ts`, add lazy-loaded `PlacementTestRoute.tsx` in `src/App.tsx`, and replace `PlacementTestPlaceholderPage`.

## Capabilities

### New Capabilities
<!-- None — implements the existing 12-placement-test specification on React web. -->

### Modified Capabilities
- `12-placement-test`: specify the React web implementation (`@aispeaking/feature-placement` at `/placement-test`) with Compose UI/UX parity, frosted glass surfaces over `NoiseBg`, RTL/BiDi isolation for English prompts and options, and keyboard/touch navigation.

## Impact
- **New web package**: `web/packages/features/placement` (`@aispeaking/feature-placement`).
- **Updated web packages**: `web/packages/domain`, `web/packages/api-client`, `web/apps/client-app`.
- **No changes** to `server/` (backend already complete), Android/KMP Compose UI (`feature/profile/placement`), or other feature packages.
