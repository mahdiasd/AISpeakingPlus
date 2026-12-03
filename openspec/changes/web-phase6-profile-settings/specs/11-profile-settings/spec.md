# Spec Delta: `11-profile-settings`

## ADDED Requirements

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
