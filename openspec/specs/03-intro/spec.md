# 03-intro Specification

## Purpose

Defines the onboarding intro story briefing screen (`IntroVideoScreen` / `/intro`), fullscreen intro video playback across platforms (Android native `VideoView`, Web HTML5 `<video>`), entry-source-aware back/skip controls, immediate persistence of the `has_seen_intro_video` flag upon playback start, and replay access from the user profile.

## Requirements

### Requirement: Intro Entry and Replay Routing
The system SHALL route first-time users from `SplashScreen` to `IntroVideoRoute` (`/intro`) when `HasSeenIntroVideoUseCase()` returns `false`, and SHALL allow returning users to replay the intro anytime from `ProfileScreen` via `StoryVideoCard`.

#### Scenario: First-time user routed to intro from splash
- **WHEN** `SplashViewModel` completes initialization and `HasSeenIntroVideoUseCase()` returns `false`
- **THEN** the system navigates to `IntroVideoRoute` (`/intro`) with `source = "splash"` and removes `SplashRoute` from the back stack

#### Scenario: Returning user replays intro from profile
- **WHEN** the user taps `StoryVideoCard` («داستان بازی (ویدیوی افتتاحیه)») on `ProfileScreen`
- **THEN** the system pushes `IntroVideoRoute` (`/intro`) onto the navigation stack with `source = "profile"`

### Requirement: Minimalist RTL Briefing Screen UI and Source-Aware Controls
`IntroVideoScreen` SHALL render an uncluttered, theme-aware RTL briefing layout with a symmetrical top bar, a glowing circular play preview badge, the Tehran-to-London story motivation copy, and a primary `"تماشای داستان بازی"` CTA button. Top-bar and skip controls SHALL depend on the navigation source:
- `AppBackButton` (top-right start anchor) SHALL be shown **only** when entered from `ProfileScreen`.
- Skip controls (`"رد کردن"` at the top-left end anchor, `"ورود مستقیم به مراحل"` secondary CTA, and `"رد کردن و ورود به مراحل ›"` during playback) SHALL be shown **only** when entered from `SplashScreen`.

#### Scenario: Entering from splash (first-time onboarding)
- **WHEN** `IntroVideoScreen` is opened from `SplashScreen`
- **THEN** `AppBackButton` is hidden, and the `"رد کردن"` top-bar button and `"ورود مستقیم به مراحل"` secondary button are visible alongside the `"تماشای داستان بازی"` primary CTA

#### Scenario: Entering from profile (replay)
- **WHEN** `IntroVideoScreen` is opened from `ProfileScreen`
- **THEN** `AppBackButton` is visible at the top-right start anchor, and the skip controls (`"رد کردن"` and `"ورود مستقیم به مراحل"`) are hidden

#### Scenario: Rendering briefing layout in light and dark themes
- **WHEN** `IntroVideoScreen` is displayed in the briefing state (`isPlayingVideo == false`)
- **THEN** it renders the RTL layout with a light (`#F4F6FB`–`#EAF0FC`) or dark (`#090A10`–`#141726`) vertical gradient backdrop, the centered `"داستان بازی"` header, the `108dp` glowing play badge (`#007AFF` inner circle), the `"داستان بازی چطور شروع می‌شود؟"` heading, the Tehran-to-London description, and the `"تماشای داستان بازی"` primary button

### Requirement: Cross-Platform Video Playback and Autoplay Fallback
When the user taps the glowing circular play badge or `"تماشای داستان بازی"`, `isPlayingVideo` SHALL transition to `true`, the client SHALL immediately persist `SetHasSeenIntroVideoUseCase(true)` (`has_seen_intro_video = "true"`), display a dark ambient backdrop (`"در حال پخش داستان بازی..."`), and invoke the platform video player (`AndroidVideoBridge` on Android, HTML5 `<video>` overlay / React player on Web) for `videoUrl` (default `"/resources/video/intro.mp4?v=3"`) with mute/unmute toggle, tap-to-pause/resume, and browser autoplay fallback.

#### Scenario: Immediate persistence when intro playback begins
- **WHEN** the user starts playing the intro video (tapping the play badge or `"تماشای داستان بازی"`)
- **THEN** the system immediately calls `SetHasSeenIntroVideoUseCase(true)` before or as playback starts so the user will not be shown the intro again on future launches

#### Scenario: Web autoplay with sound blocked by browser policy
- **WHEN** the web player attempts unmuted `video.play()` and the browser rejects autoplay with sound
- **THEN** the player automatically mutes the video, starts playback muted, updates the sound toggle button to muted (`🔇`), and displays the `"🔊 برای شنیدن صدا لمس کنید"` unmute hint

#### Scenario: Playback error or user cancellation
- **WHEN** video playback fails with an error or the user presses the system back button during playback
- **THEN** the player stops and cleans up playback resources and returns the user to the appropriate destination (`MainRoute` if from splash, `ProfileScreen` if from profile)

### Requirement: Completion, Skip Persistence, and Post-Intro Navigation
Upon video completion (`onFinished`), skipping from splash (`onSkip`), or pressing `AppBackButton` from profile, the system SHALL ensure `SetHasSeenIntroVideoUseCase(true)` is persisted and navigate to the main screen or pop back to profile.

#### Scenario: Completing or skipping intro during first-time onboarding
- **WHEN** `onFinished` or `onSkip` is triggered while entered from `SplashScreen`
- **THEN** the system ensures `SetHasSeenIntroVideoUseCase(true)` is persisted and replaces the route with `MainRoute` (`/home`)

#### Scenario: Completing or navigating back when replayed from profile
- **WHEN** `onFinished` or `AppBackButton` is triggered while entered from `ProfileScreen`
- **THEN** the system pops `IntroVideoRoute` back to `ProfileScreen`

### Requirement: React Intro Feature Package and Source-Aware Controls
The React web client SHALL implement `@aispeaking/feature-intro` at `/intro` matching `openspec/specs/03-intro/spec.md`, determining entry source (`"splash"` default on first-time redirect vs `"profile"` when opened from Profile) so that `AppBackButton` is rendered only when `source === "profile"` and skip controls (`"رد کردن"`, `"ورود مستقیم به مراحل"`, `"رد کردن و ورود به مراحل ›"`) are rendered only when `source === "splash"`.

#### Scenario: First-time user enters /intro from SplashRoute
- **WHEN** `SplashRoute` navigates to `/intro` with `source = "splash"`
- **THEN** `IntroScreen` hides `AppBackButton` and renders the `"رد کردن"` top-bar button and `"ورود مستقیم به مراحل"` secondary button alongside `"تماشای داستان بازی"`

#### Scenario: Returning user opens /intro from Profile
- **WHEN** `IntroRoute` is opened with `source = "profile"`
- **THEN** `IntroScreen` renders `AppBackButton` at the top-right start anchor and hides all skip controls

#### Scenario: Immediate persistence on video playback start
- **WHEN** the user clicks the glowing play badge or `"تماشای داستان بازی"`
- **THEN** `useIntroController` immediately calls `setHasSeenIntroVideoUseCase.execute(true)` and starts HTML5 `<video>` playback of `/resources/video/intro.mp4?v=3`

#### Scenario: Browser blocks unmuted autoplay on Web
- **WHEN** `video.play()` rejects due to browser autoplay policy
- **THEN** the player sets `video.muted = true`, retries playback, shows the muted toggle (`🔇`), and renders the `"🔊 برای شنیدن صدا لمس کنید"` unmute hint pill
