# Proposal: Journey Map & Stages

## Why

The educational journey map and categorized stages list—including lock status evaluation, stage briefings, in-app registration prompts, and intro video—form the core progression experience and require an OpenSpec baseline.

## What Changes

- **Journey Map (`JourneyMapScreen`, `JourneyMapViewModel`)**: Tracks `currentStage`, `totalStarsEarned`, `pastStages` sheet, `viewingStage` preview, `dueLeitnerCardsCount` badge, and step-by-step guides (`IsGuideCompletedUseCase`).
- **Stages List (`StagesListScreen`, `StagesListViewModel`)**: Displays phases (`PhaseHeaderCard`), stats (`StagesHeaderStatsCard`), and stages (`StageListItemCard`) sorted by `orderIndex`.
- **Stage Access & Lock Control (`GET /api/v2/stages`, `GET /api/v2/stages/{stageId}`)**: Enforces suspension and stage access (`UNLOCKED`, `LOCKED_PREVIOUS_STAGE`, `LOCKED_SUBSCRIPTION` returning `401`/`402`), and triggers `StageBriefingDialog`, `RegisterBottomSheet`, or paywall prompts.

## Capabilities

### New Capabilities
- `04-journey-map-stages`: Journey map and categorized stages list, lock/subscription gating, stage briefing, and intro video.

### Modified Capabilities
<!-- Baseline documentation of existing implementation -->

## Impact

- **Client**: `feature/main/` (`JourneyMapScreen`, `JourneyMapViewModel`, `StageBriefingDialog`, `RegisterBottomSheet`, `IntroVideoScreen`), `feature/stages_list/`
- **Server**: `server/.../feature/stage/routing/stageRouting.kt`, `StageRepository`, `SubscriptionGate`
