# 11-profile-settings Specification

## Purpose

Defines user profile viewing and editing (nickname, avatar, language level), theme mode persistence (Light/Dark/System), achievement and subscription display, and account sign-out.

## Requirements

### Requirement: Detailed User Profile Retrieval
The system SHALL fetch `DetailedUserProfileResponse` via `GET /api/v2/user/profile` for authenticated users and render user identity, total stars, language level, subscription status, or a guest banner (`GuestBannerCard`) when in guest mode.

#### Scenario: Loading authenticated user profile
- **WHEN** a user opens `ProfileScreen` and `ProfileViewModel.loadProfile()` runs
- **THEN** the client fetches the profile, sets analytics properties (`languageLevel`, `accessTier`, `totalStars`), and displays profile, stats, and subscription cards

### Requirement: Nickname, Avatar, and Language Level Updates
The system SHALL validate nickname length between 2 and 50 characters on both client and server (`PUT /api/v2/user/profile`) and allow updating `nickName`, `avatar`, and `languageLevel` via `UpdateProfileRequest`.

#### Scenario: Submitting an invalid nickname length
- **WHEN** a user enters a nickname shorter than 2 or longer than 50 characters
- **THEN** the client (and server with `400 Bad Request` on direct calls) rejects the update with a validation error

#### Scenario: Updating avatar or language level
- **WHEN** a user selects a new avatar in `AvatarPickerDialog` or a new level in `LevelPickerBottomSheet`
- **THEN** the client sends the update via `UpdateUserProfileUseCase` and refreshes `ProfileUiState`

### Requirement: Theme Mode Persistence and Account Sign-Out
The system SHALL persist selected `ThemeMode` (Light, Dark, System) via `ThemeRepository` and `ThemeController`, and SHALL clear the active session via `authRepository.logout()` upon confirmation in `SignOutConfirmDialog`.

#### Scenario: Changing the application theme
- **WHEN** a user selects Light, Dark, or System in `ThemeSelectionCard`
- **THEN** `ThemeController` applies the theme immediately and `ThemeRepository` persists it

#### Scenario: Signing out of the account
- **WHEN** a user confirms sign-out in `SignOutConfirmDialog`
- **THEN** the client logs `EVENT_LOGOUT`, executes `authRepository.logout()`, and invokes the post-logout navigation callback

### Requirement: Grain Backdrop and Frosted GlassCard Presentation on Web
The web `ProfileScreen` SHALL render over the shared theme-aware grain backdrop (`NoiseBg`) used by StageList (transparent root background in both light and dark themes) and SHALL render all profile section cards (`ProfileHeaderCard`, `GuestBannerCard`, `SubscriptionCard`, `AchievementStatsCard`, `PlacementTestCard`, `ThemeSelectionCard`, `StoryVideoCard`, `SupportCard`) using the frosted `GlassCard` system with tone-based accents.

#### Scenario: Rendering Profile cards over NoiseBg
- **WHEN** a user opens `/profile` in light or dark theme
- **THEN** `ProfileScreen` renders `<NoiseBg />` behind the scrollable body and displays each profile card inside a translucent `GlassCard` with top specular hairline and tone-appropriate accent glow

### Requirement: Guest-Safe Local Profile Synthesis on Web
The system SHALL construct a local guest profile (`isGuest = true`) on the React web client without issuing authenticated `GET /api/v2/user/profile` requests when no active JWT session exists, aggregating locally stored guest stage stars and completed stage counts.

#### Scenario: Opening Profile screen as a guest user
- **WHEN** an unauthenticated user navigates to `/profile`
- **THEN** the client renders `GuestBannerCard`, local guest progress stats, theme selector, story video replay card, and support card without triggering a `401` network request and hides the sign-out button

#### Scenario: Handling an expired session on Profile load
- **WHEN** `GET /api/v2/user/profile` returns `401 Unauthorized`
- **THEN** the client clears the stale session and falls back to the guest profile state

### Requirement: Profile Action Entry Points and Supporting Dialogs on Web
The system SHALL provide interactive entry points on the Profile screen for subscription management, placement test launch via `PlacementTestIntroDialog`, intro story video replay, and support contact via `SupportDialog`.

#### Scenario: Replaying the intro story video from Profile
- **WHEN** a user activates `StoryVideoCard` on `/profile`
- **THEN** the client navigates to `/intro` with `source = 'profile'` so completing or skipping the video returns to `/profile`

#### Scenario: Opening support or placement test intro dialogs
- **WHEN** a user activates `SupportCard` or `PlacementTestCard`
- **THEN** the client opens `SupportDialog` (with Telegram and Rubika links) or `PlacementTestIntroDialog` (confirming navigation to `/placement-test`), respectively
