# Design: Web Phase 6 — Profile & Settings Screen (`11-profile-settings`)

## Context
See `proposal.md` for motivation and scope. Currently:
- Backend `UserRouting.kt` already exposes `GET /api/v2/user/profile` (`DetailedUserProfileResponse`) and `PUT /api/v2/user/profile` (`UpdateProfileRequest` with 2–50 character trimmed `nickName` validation).
- `@aispeaking/domain` defines `User` and `AuthRepository` (with `logout()`), while `@aispeaking/api` has `AuthApi` and `guestProgressStorage`, but no `UserProfileApi`, `UserProfileRepository`, or `ThemeRepository`.
- `@aispeaking/client-app` currently renders `ProfilePlaceholderPage` at `/profile` and syncs `data-theme` via `useThemeSync` in `src/theme/useThemeMode.ts`.
- `IntroRoute.tsx` already supports `source = 'profile'` via `location.state.source` or `?source=profile` to return back to `/profile` after replay.
- `SupportDialog.tsx` is already implemented in `@aispeaking/ui`.

## Goals / Non-Goals

**Goals:**
- Implement Clean Architecture + MVI parity with `ProfileScreen.kt` and `ProfileViewModel.kt` across `@aispeaking/domain`, `@aispeaking/api`, `@aispeaking/ui`, `@aispeaking/feature-profile`, and `@aispeaking/client-app`.
- Prevent any `401 Unauthorized` network call when opening `/profile` in guest mode by synthesizing a local guest `DetailedUserProfile` merged with `guestProgressStorage` stars and completed stages.
- Provide instant, persisted `ThemeMode` (`'system' | 'dark' | 'light'`) switching synchronized with `document.documentElement[data-theme]` and OS `prefers-color-scheme` changes.
- Bundle the 24 preset profile avatars (`avatar_g1`–`avatar_g12`, `avatar_b1`–`avatar_b12`) in `@aispeaking/ui` for `ProfileHeaderCard` and `AvatarPickerDialog`.
- Maintain strict RTL/BiDi layout (`AppBackButton` at top-right with `>` chevron, centered `"پروفایل کاربری"` title, LTR-isolated phone number and CEFR codes).

**Non-Goals:**
- Modifying backend Ktor routes or DTOs (`GET/PUT /api/v2/user/profile` already match the spec).
- Implementing the full Placement Test feature (`12-placement-test`) — `/placement-test` will route to a placeholder screen until its dedicated phase.
- Modifying Android/KMP Compose UI (`feature/profile/`).

## Decisions

### 1. Separate `UserProfileRepository` & `DetailedUserProfile` (`@aispeaking/domain` & `@aispeaking/api`)
- **Models (`web/packages/domain/src/models/userProfile.ts`)**:
  - `SubscriptionSummary`: `{ isSubscriber, planType, planTitleFa, startedAt, expiresAt, remainingDays }`
  - `DetailedUserProfile`: `{ id, phoneNumber, nickName, firstName, lastName, avatar, score, totalStars, completedStagesCount, languageLevel, isGuest, subscription }`
  - `UpdateProfileInput`: `{ nickName?, avatar?, firstName?, lastName?, languageLevel? }`
  - `ThemeMode`: `'system' | 'dark' | 'light'`
- **Why separate from `AuthRepository`?** Keeps `AuthRepository` focused on session/OTP lifecycle (`04-auth-guest-session`) while `UserProfileRepositoryImpl` handles `/api/v2/user/profile`, guest progress aggregation (`guestProgressStorage`), and `StorageKeys.USER` synchronization after `PUT /api/v2/user/profile`.
- **Guest & `401` handling**:
  - `getProfile()` checks `StorageKeys.TOKEN` first. If absent, it immediately returns a guest `DetailedUserProfile` (`isGuest: true`, `languageLevel: 'A1'`, `totalStars` and `completedStagesCount` computed from `guestProgressStorage`) with zero network calls.
  - If `GET /api/v2/user/profile` returns `UNAUTHORIZED`, `UserProfileRepositoryImpl` clears stale session keys (`TOKEN`, `USER`) and returns the guest profile fallback so the user is never stuck on an error screen.

### 2. Unified `ThemeRepository` & `useThemeSync` (`@aispeaking/domain`, `@aispeaking/api`, `@aispeaking/client-app`)
- `ThemeRepositoryImpl` reads/writes `StorageKeys.THEME_MODE` (`'system' | 'dark' | 'light'`, defaulting to `'system'`).
- `SetThemeModeUseCase` persists the choice and invokes an optional `applyTheme(mode)` callback (or dispatches a custom `aispeaking-theme-change` event / direct `document.documentElement.setAttribute('data-theme', resolved)`), so `useThemeSync` and `ProfileView` stay in sync across tabs and immediately on click.
- **Alternative considered**: Keeping theme state only inside `client-app` React context. Rejected because `ThemeRepository` in `@aispeaking/domain` keeps Clean Architecture parity with `ProfileViewModel.kt` and allows unit testing `SetThemeModeUseCase` without DOM dependencies.

### 3. Avatar Assets & Resolution (`@aispeaking/ui`)
- Copy the 24 PNGs (`avatar_g1.png`–`avatar_g12.png`, `avatar_b1.png`–`avatar_b12.png`) from `sharedUI` into `web/packages/design-system/src/assets/avatars/` and export `PROFILE_AVATARS` + `resolveProfileAvatarUrl(avatarKey)` from `@aispeaking/ui`.
- Match keys case-insensitively and normalize hyphenated vs underscored keys (`"G-1"`, `"avatar_g1"`, `"g1"`), matching `AvatarPickerDialog.kt` (`AvatarUtils.provideProfileAvatars()`).

### 4. MVI Feature Package (`@aispeaking/feature-profile`)
- **`ProfileContract.ts`**:
  - `ProfileUiState`: `{ isLoading, isSaving, user, errorMessage, themeMode, showAvatarPicker, showEditNameDialog, editNameError, showSignOutDialog, showLevelPicker, showPlacementIntroDialog, showSupportDialog }`
  - `ProfileIntent`: `'LOAD_PROFILE' | 'REFRESH' | 'BACK_CLICKED' | 'LOGIN_CLICKED' | 'UPGRADE_CLICKED' | 'AVATAR_PICKER_OPENED' | 'AVATAR_SELECTED' | 'EDIT_NAME_OPENED' | 'EDIT_NAME_CLEARED' | 'SAVE_NICKNAME' | 'LEVEL_PICKER_OPENED' | 'SELECT_LEVEL' | 'THEME_SELECTED' | 'PLACEMENT_CARD_CLICKED' | 'PLACEMENT_CONFIRM' | 'STORY_VIDEO_CLICKED' | 'SUPPORT_CLICKED' | 'SIGN_OUT_CLICKED' | 'SIGN_OUT_CONFIRMED' | 'DISMISS_DIALOGS' | 'DISMISS_ERROR'`
  - `ProfileEffect`: `'NAVIGATE_BACK' | 'NAVIGATE_TO_LOGIN' | 'NAVIGATE_TO_SUBSCRIPTION' | 'NAVIGATE_TO_PLACEMENT_TEST' | 'NAVIGATE_TO_INTRO_VIDEO'`
- **Client-side validation**: `UpdateUserProfileUseCase` trims `nickName` and rejects `< 2` or `> 50` characters with `'نام مستعار باید بین ۲ تا ۵۰ نویسه باشد'` before any network call.
- **Toast/Snackbar error auto-dismiss**: When `user` is already loaded and a mutation fails (`errorMessage !== null`), auto-dismiss after `3500ms` (matching `ProfileScreen.kt`).

### 5. Responsive Layout & Apple Liquid Glass Styling (`ProfileScreen.tsx`)
- Centered single-column scroll container (`max-width: 680px` on desktop, full width with `16px` horizontal padding on mobile) over `var(--game-screen-bg)` (`#0F1015` dark / `#F2F4F7` light) with subtle ambient radial blooms.
- Sticky translucent top bar with `AppBackButton` at top-right (`>`), `"پروفایل کاربری"` centered, and a `38px` symmetry spacer at top-left.
- Cards rendered in exact vertical order from `ProfileScreen.kt`, split cleanly between `GlassCard` (interactive, specular hairline + tone radial glow + optional desktop tilt) and `GlassPanel` (`ai-glass-surface` structural frosted glass):
  1. `ProfileHeaderCard` (`GlassPanel`): avatar with edit badge, display name + edit button, LTR-isolated phone number or guest badge
  2. `GuestBannerCard` (`GlassCard`, `tone="violet"`, `interactive`): only when `user.isGuest`
  3. `SubscriptionCard` (`GlassCard`, `tone="gold"` when `isSubscriber` else `tone="ruby"`, `interactive`): active plan badge + remaining days or upgrade CTA
  4. `AchievementStatsCard` (`GlassPanel`): stars, completed stages, score, and clickable CEFR language level pill
  5. `PlacementTestCard` (`GlassCard`, `tone="blue"`, `interactive`)
  6. `ThemeSelectionCard` (`GlassPanel`): 3-way segmented control (`سیستم` / `تاریک` / `روشن`)
  7. `StoryVideoCard` (`GlassCard`, `tone="sky"`, `interactive`)
  8. `SupportCard` (`GlassCard`, `tone="slate"`, `interactive`)
  9. `AppleSignOutButton`: translucent crimson destructive action button, only when `!user.isGuest`

## Risks / Trade-offs
- **Vite bundle size from 24 avatar PNGs** → Keep PNGs imported as static assets in `avatars.ts` (Vite serves them as hashed URLs with `assetsInlineLimit` handling, or lazy-loads the picker if needed) and verify `pnpm --dir web build` bundle output stays lean.
- **Guest profile mutation attempts** → In guest mode, `ProfileHeaderCard` and `AchievementStatsCard` can either prompt login or disable server-persisted profile edits (`nickName`/`avatar`/`languageLevel`) cleanly; only `ThemeSelectionCard` persists locally for guests.
