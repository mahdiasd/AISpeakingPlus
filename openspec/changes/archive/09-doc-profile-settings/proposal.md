# Proposal: Profile & Settings

## Why

The user profile and settings screen—covering achievement stats, nickname/avatar editing, language level selection, theme persistence, subscription status, support, and sign-out—is implemented across `feature/profile` and `UserRouting` and needs an OpenSpec baseline.

## What Changes

- **Profile Retrieval (`GET /api/v2/user/profile`, `ProfileViewModel`)**: Returns `DetailedUserProfileResponse` (`totalStars`, `languageLevel`, subscription status) and renders `GuestBannerCard` in guest mode.
- **Profile Updates (`PUT /api/v2/user/profile`)**: Validates nickname length (2–50 characters on client and server) and updates `nickName`, `avatar` (`AvatarPickerDialog`), and `languageLevel` (`LevelPickerBottomSheet`).
- **Theme & Sign-Out**: Persists `ThemeMode` (Light, Dark, System) via `ThemeRepository`/`ThemeController`, renders `SubscriptionCard` and `SupportCard`, and signs out via `SignOutConfirmDialog` and `authRepository.logout()`.

## Capabilities

### New Capabilities
- `09-profile-settings`: Profile retrieval/editing, avatar/level selection, theme persistence, stats/subscription display, and sign-out.

### Modified Capabilities
<!-- Baseline documentation of existing implementation -->

## Impact

- **Client**: `feature/profile/` (`ProfileScreen`, `ProfileViewModel`, `component/*`, unit tests)
- **Server**: `server/.../feature/user/routing/UserRouting.kt`, `UserRepo.kt`, `UserProfileDtos.kt`
