# Proposal: Web Phase 6 — Profile & Settings Screen (`11-profile-settings`)

## Why
Phase 5 (`web-phase5-stage-list`) completed the stage timeline at `/stages`, leaving `/profile` in `web/apps/client-app` wired to a temporary `ProfilePlaceholderPage`. To deliver full parity with `ProfileScreen.kt` and `openspec/specs/11-profile-settings/spec.md`, the React web client needs a dedicated Profile & Settings experience where authenticated users and guests can view their identity, progress stats, and subscription status, edit their nickname, avatar, and CEFR language level, switch theme appearance (`system` / `dark` / `light`), replay the intro story video, contact support, launch placement test, and sign out.

## What Changes
- **Domain (`@aispeaking/domain`)**:
  - Add `DetailedUserProfile`, `SubscriptionSummary`, `UpdateProfileInput`, and `ThemeMode` (`'system' | 'dark' | 'light'`) models.
  - Add `UserProfileRepository` (`getProfile()`, `updateProfile(input)`) and `ThemeRepository` (`getThemeMode()`, `saveThemeMode(mode)`).
  - Add `GetUserProfileUseCase`, `UpdateUserProfileUseCase` (enforcing 2–50 character trimmed `nickName` validation), `GetThemeModeUseCase`, and `SetThemeModeUseCase`.
- **API Client (`@aispeaking/api`)**:
  - Add `UserProfileApi` (`GET /api/v2/user/profile`, `PUT /api/v2/user/profile`) and `userProfileDto.ts` (`DetailedUserProfileResponseDto`, `SubscriptionSummaryDto`, `UpdateProfileRequestDto`) matching the backend OpenAPI 3.0.3 schema.
  - Add `UserProfileRepositoryImpl` (handling guest mode locally without triggering `401` network calls, merging `guest_stage_progress` stats for guest users, and syncing updated `User` summary to `StorageKeys.USER` on profile updates).
  - Add `ThemeRepositoryImpl` backed by `StorageAdapter` (`StorageKeys.THEME_MODE`).
- **Design System (`@aispeaking/ui`)**:
  - Bundle the 24 preset profile avatars (`avatar_g1`–`avatar_g12`, `avatar_b1`–`avatar_b12`) and an avatar resolver helper (`resolveProfileAvatarUrl` / `PROFILE_AVATARS`) so both `GameAvatar` and `AvatarPickerDialog` render preset avatars cleanly.
  - Add/export any missing Profile UI icons (`EditIcon`, `SunIcon`, `MoonIcon`, `SystemThemeIcon`, `SignOutIcon`, `VideoIcon`, `PlacementIcon`, `DoneIcon` if needed).
- **Profile Feature Package (`@aispeaking/feature-profile`)**:
  - Create `web/packages/features/profile` with Clean Architecture + MVI (`ProfileContract.ts`, `useProfileController.ts`, `ProfileScreen.tsx`) and parity components: `ProfileHeaderCard`, `GuestBannerCard`, `SubscriptionCard`, `AchievementStatsCard`, `PlacementTestCard`, `ThemeSelectionCard`, `StoryVideoCard`, `SupportCard`, `AvatarPickerDialog`, `EditNickNameDialog`, `LevelPickerBottomSheet`, `PlacementTestIntroDialog`, and `SignOutConfirmDialog`.
- **Client App (`@aispeaking/client-app`)**:
  - Wire `UserProfileRepositoryImpl`, `ThemeRepositoryImpl`, and the new use cases in `web/apps/client-app/src/di/container.ts`.
  - Unify `useThemeSync` with `ThemeMode` (`system` / `dark` / `light`) so theme changes apply immediately to `document.documentElement[data-theme]`.
  - Replace `ProfilePlaceholderPage` at `/profile` in `App.tsx` with lazy-loaded `ProfileRoute.tsx` (and add a `/placement-test` placeholder route if not yet present).

## Capabilities

### New Capabilities
<!-- None — implements existing 11-profile-settings specification. -->

### Modified Capabilities
- `11-profile-settings`: Implement the React web client profile & settings feature (`@aispeaking/feature-profile`) at `/profile`, including guest-safe profile/stats aggregation, `GET`/`PUT /api/v2/user/profile` integration with nickname/avatar/CEFR level editing, `ThemeMode` persistence (`system` / `dark` / `light`), support & placement-test/story-video entry points, and sign-out confirmation.

## Impact
- **New package**: `web/packages/features/profile` (`@aispeaking/feature-profile`).
- **Updated web packages**: `web/packages/domain`, `web/packages/api-client`, `web/packages/design-system`, `web/apps/client-app`.
- **No backend changes required**: `GET /api/v2/user/profile` and `PUT /api/v2/user/profile` already exist in `server/src/main/kotlin/ir/speaking/feature/user/routing/UserRouting.kt`.
- **No changes** to Android/KMP Compose UI (`feature/profile/`).
