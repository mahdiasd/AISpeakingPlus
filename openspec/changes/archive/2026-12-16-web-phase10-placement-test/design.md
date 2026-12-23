# Design: Web Phase 10 — English Placement Test (`12-placement-test`)

## Context
See [proposal.md](./proposal.md) for motivation.
On KMP Compose (`feature/profile/placement/`), `PlacementTestScreen`, `PlacementTestViewModel`, `PlacementProgressBar`, `QuestionSlideCard`, `OptionSelectableCard`, `PlacementExitConfirmDialog`, `PlacementEarlyFinishDialog`, `PlacementResultView`, and `QuestionReviewDialog` define the complete 20-question placement test UX. On Ktor (`server/src/main/kotlin/ir/speaking/feature/placement/routing/placementRouting.kt`), `GET /api/v2/placement/questions` and `POST /api/v2/placement/evaluate` already exist with optional JWT auth (`optional = true`), supporting both logged-in users (persisting `UserTable.languageLevel`) and guests. On React Web (`web/`), `@aispeaking/feature-profile` already renders `PlacementTestCard` and `PlacementTestIntroDialog` that navigate to `/placement-test`, which currently renders `PlacementTestPlaceholderPage`.

## Goals / Non-Goals

**Goals:**
- Deliver full feature parity with Compose `PlacementTestScreen` in an isolated `@aispeaking/feature-placement` package following MVI (`PlacementTestContract.ts`, `usePlacementTestController.ts`).
- Reuse `@aispeaking/ui` frosted glass primitives (`GlassCard`, `GlassPanel`, `NoiseBg`, `AppBackButton`, `GameButton`, `GameModal`, `ScreenLoadingState`, `ScreenErrorState`) with full dark/light theme support and mobile-native (`100dvh`, safe-area insets, `prefers-reduced-motion`, touch + desktop responsiveness).
- Strictly isolate English question prompts and option rows (`dir="ltr"`, `unicode-bidi: isolate`) inside the RTL Persian shell.
- Support guest and authenticated sessions seamlessly without triggering `401` errors.

**Non-Goals:**
- Modifying Ktor backend (`placementRouting.kt`, `PlacementEvaluationService.kt`)—all required API endpoints and OpenAPI 3.0.3 contracts already exist.
- Modifying Android/KMP Compose UI (`feature/profile/placement`).
- Importing components across `@aispeaking/feature-*` packages.

## Decisions

### 1. Isolated Feature Package (`@aispeaking/feature-placement`)
- **Decision**: Create `web/packages/features/placement` (`@aispeaking/feature-placement`) depending only on `@aispeaking/domain` and `@aispeaking/ui`.
- **Rationale**: Matches `AGENTS.md` vertical feature isolation rules (zero cross-feature imports) and keeps `PlacementTestRoute` lazy-loaded via `React.lazy` in `client-app/src/App.tsx`.
- **Alternatives considered**: Placing placement components inside `@aispeaking/feature-profile`—rejected to keep bundle size small (code-split `/placement-test` independently) and maintain single-responsibility feature packages.

### 2. Question Pager Interaction on Web
- **Decision**: Render the active question inside an animated slide container (`QuestionSlideCard`) with `transform`/`opacity` transitions (`prefers-reduced-motion` aware), plus horizontal touch-swipe detection (pointer/touch delta threshold) and Left/Right arrow keyboard navigation, synchronized with `currentQuestionIndex` in `PlacementTestContract`.
- **Rationale**: Mirrors Compose `HorizontalPager` ergonomics on mobile while remaining lightweight (zero third-party carousel dependencies) and accessible on desktop keyboards.
- **Alternatives considered**: Rendering all 20 slides simultaneously in a horizontal scroll-snap track—simpler, but complicates dynamic height per question and focus management for keyboard/screen-reader users.

### 3. BiDi Isolation & Typography
- **Decision**: Apply `dir="ltr"` and `unicode-bidi: isolate` on English `questionText`, `OptionSelectableCard` row, and `QuestionReviewDialog` answer comparisons, using `Poppins, system-ui, sans-serif` (`--font-en` / sans-serif) while keeping all Persian headers, badges, and stats in `dir="rtl"` with `Vazirmatn` and Persian digits (`toFaDigits`).
- **Rationale**: Prevents English punctuation (e.g. `... ?`, `'`, `(blank)`) and `A`/`B`/`C`/`D` option badges from reordering inside the RTL layout.

### 4. Profile Level Refresh After Completion
- **Decision**: When an authenticated user completes the placement test, the backend updates `UserTable.languageLevel` during `POST /api/v2/placement/evaluate`. Navigating back to `/profile` triggers `ProfileRoute`'s mount fetch (`getUserProfileUseCase.execute()`), automatically reflecting the new `languageLevel` in `PlacementTestCard` and profile level selector.
- **Rationale**: Zero extra client-side cross-feature state synchronization needed.

## Risks / Trade-offs
- **Accidental Back Navigation / Browser Refresh Mid-Quiz** → Mitigation: In-app `AppBackButton` opens `PlacementExitConfirmDialog` when `questions.isNotEmpty() && evaluationResult === null`. (Browser tab close/refresh is left unblocked to avoid intrusive `beforeunload` prompts unless needed later.)
- **Submission Failure on Last Question** → Mitigation: Keep `questions` and `selectedAnswers` in state when `evaluate` fails, showing a dismissible/retryable inline error banner rather than replacing the quiz with a full-screen error state.
