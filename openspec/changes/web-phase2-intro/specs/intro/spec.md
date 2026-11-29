# Delta Spec: 03-intro (Web Phase 2 Implementation)

## ADDED Requirements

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
