# Tasks: Web Phase 6 — Profile & Settings Screen (`11-profile-settings`)

## 1. Domain Layer (`@aispeaking/domain`)

- [x] 1.1 Add `DetailedUserProfile`, `SubscriptionSummary`, `UpdateProfileInput`, and `ThemeMode` (`'system' | 'dark' | 'light'`) in `web/packages/domain/src/models/userProfile.ts`, plus `UserProfileRepository` and `ThemeRepository` interfaces in `web/packages/domain/src/repositories/`, and export them from `web/packages/domain/src/index.ts`; verify `pnpm --dir web --filter @aispeaking/domain typecheck` passes.
- [x] 1.2 Implement `GetUserProfileUseCase`, `UpdateUserProfileUseCase` (validating trimmed `nickName` length between 2 and 50 characters), `GetThemeModeUseCase`, and `SetThemeModeUseCase` in `web/packages/domain/src/usecases/`, and verify unit tests in `web/packages/domain/src/__tests__/profileUseCases.test.ts` pass (profile retrieval, 2–50 char nickname validation, avatar/level updates, theme persistence).

## 2. API Client & Storage (`@aispeaking/api`)

- [x] 2.1 Add `userProfileDto.ts` (`DetailedUserProfileResponseDto`, `SubscriptionSummaryDto`, `UpdateProfileRequestDto`), `UserProfileApi` (`GET /api/v2/user/profile`, `PUT /api/v2/user/profile`), and `mapDetailedUserProfileDtoToDomain` in `web/packages/api-client/src/`, matching the OpenAPI 3.0.3 schema.
- [x] 2.2 Implement `UserProfileRepositoryImpl` (returning a local guest profile merged with `guestProgressStorage` when unauthenticated without issuing a `401` request, falling back to guest on `401`, and syncing `StorageKeys.USER` after `PUT /api/v2/user/profile`) and `ThemeRepositoryImpl` (`StorageKeys.THEME_MODE`), and verify unit tests in `web/packages/api-client/src/__tests__/userProfileRepository.test.ts` pass.

## 3. Design System Assets & Icons (`@aispeaking/ui`)

- [x] 3.1 Copy the 24 preset avatar PNGs (`avatar_g1.png`–`avatar_g12.png`, `avatar_b1.png`–`avatar_b12.png`) into `web/packages/design-system/src/assets/avatars/`, export `PROFILE_AVATARS` and `resolveProfileAvatarUrl` in `web/packages/design-system/src/utils/avatars.ts`, and verify unit tests confirm all 24 avatar keys (`G-1`..`G-12`, `B-1`..`B-12` and `avatar_*` variants) resolve cleanly.
- [x] 3.2 Verify/export Profile icons (`EditIcon`, `SunIcon`, `MoonIcon`, `SystemThemeIcon`, `SignOutIcon`, `VideoIcon`, `PlacementIcon`, `DoneIcon`, `SupportIcon`) in `web/packages/design-system/src/icons/Icons.tsx` and confirm `pnpm --dir web --filter @aispeaking/ui typecheck && pnpm --dir web --filter @aispeaking/ui test` pass.

## 4. Profile Feature Package (`@aispeaking/feature-profile`)

- [x] 4.1 Scaffold `web/packages/features/profile` (`package.json`, `tsconfig.json`, `vitest.config.ts`) depending only on `@aispeaking/domain` and `@aispeaking/ui`, and verify workspace resolution (`pnpm --dir web install --offline`).
- [x] 4.2 Implement `ProfileContract.ts` and `useProfileController.ts` (MVI state/intents/effects, profile loading, 2–50 char nickname validation, avatar/level updates, immediate theme switching, 3.5s error toast auto-dismiss, and sign-out confirmation calling `LogoutUseCase`).
- [x] 4.3 Implement responsive RTL/BiDi `ProfileScreen.tsx` and subcomponents with Apple Liquid Glass surfaces — `GlassPanel` for `ProfileHeaderCard`, `AchievementStatsCard`, and `ThemeSelectionCard`, and `GlassCard` (`tone` = `violet`/`gold`/`ruby`/`blue`/`sky`/`slate`) for `GuestBannerCard`, `SubscriptionCard`, `PlacementTestCard`, `StoryVideoCard`, and `SupportCard`, plus `AvatarPickerDialog`, `EditNickNameDialog`, `LevelPickerBottomSheet`, `PlacementTestIntroDialog`, and `SignOutConfirmDialog` matching `ProfileScreen.kt` — and verify unit tests in `web/packages/features/profile/src/__tests__/ProfileScreen.test.tsx` pass (guest vs authenticated rendering, nickname validation, avatar & CEFR level selection, theme switching, support & placement dialogs, and sign-out flow).

## 5. Client App Wiring (`@aispeaking/client-app`)

- [x] 5.1 Add `@aispeaking/feature-profile` to `web/apps/client-app/package.json` and wire `userProfileRepository`, `themeRepository`, `getUserProfileUseCase`, `updateUserProfileUseCase`, `getThemeModeUseCase`, and `setThemeModeUseCase` in `web/apps/client-app/src/di/container.ts`.
- [x] 5.2 Unify `useThemeSync` in `web/apps/client-app/src/theme/useThemeMode.ts` with `ThemeMode` updates so `data-theme` updates immediately on selection and on OS `prefers-color-scheme` changes.
- [x] 5.3 Create lazy-loaded `web/apps/client-app/src/routes/ProfileRoute.tsx` and replace `ProfilePlaceholderPage` at `/profile` in `web/apps/client-app/src/App.tsx` (routing `NAVIGATE_BACK`, `NAVIGATE_TO_LOGIN` -> `/login`, `NAVIGATE_TO_SUBSCRIPTION` -> `/subscription`, `NAVIGATE_TO_INTRO_VIDEO` -> `/intro` with `{ state: { source: 'profile' } }`, and `NAVIGATE_TO_PLACEMENT_TEST` -> `/placement-test`).

## 6. Integration & Browser Verification

- [x] 6.1 Run `pnpm --dir web typecheck && pnpm --dir web test && pnpm --dir web build` and verify zero TypeScript, test, or Vite build errors.
- [x] 6.2 Verify `/app/profile` in Playwright at `1280x900` (desktop) and `390x844` (mobile) in both dark and light themes for both guest mode (zero `401` calls, `GuestBannerCard` visible, sign-out hidden) and authenticated user (test phone `09152413498` / OTP `87799`: nickname edit + validation, avatar picker, CEFR level bottom sheet, theme switcher, story video replay return, support dialog, and sign-out), with zero `console.error` / `pageerror` and clean RTL/BiDi layout.
