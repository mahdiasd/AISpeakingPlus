# 05-home Specification

## Purpose

Defines the main Home journey screen (`JourneyMapScreen` / `/home`), backed by a lightweight lookahead endpoint (`GET /api/v2/stages/home`) returning only the active stage plus the next 2 upcoming stages and aggregate HUD counters, alongside responsive mobile/desktop layout using a single portrait artwork without requiring separate landscape assets, end-of-curriculum completion handling, symmetrical RTL top HUD, floating Leitner edge pill, bottom glass stage card, stage briefing dialog, in-place guest registration sheet, past-stage preview, and first-time interactive guide.

## Requirements

### Requirement: Lightweight Home Lookahead Window, Buffer Promotion, and End-of-Curriculum Guard
Home SHALL fetch `GET /api/v2/stages/home?lookahead=2` to receive `currentTier`, aggregate counters (`totalStages`, `completedStagesCount`, `totalStarsEarned`), a `hasMoreUpcoming` boolean, and up to 3 stages (the active `currentStage` plus up to 2 upcoming stages), rejecting suspended users with `403 Forbidden` and halting further lookahead requests once all stages are completed.

#### Scenario: Initial Home load returns active stage plus 2 upcoming stages
- **WHEN** a user opens `/home`
- **THEN** the server returns `totalStages`, `completedStagesCount`, `totalStarsEarned`, `hasMoreUpcoming`, and `stages` containing only the current active stage (`stars == 0`, or last stage if all completed) plus up to 2 subsequent stages (`lookahead=2`)

#### Scenario: Local promotion from buffer after completing a stage
- **WHEN** the user completes the active stage in chat (`stars >= 1`) and returns to Home while upcoming stages remain in the buffered 3-stage window
- **THEN** Home advances to the next buffered stage immediately and increments `completedStagesCount` and `totalStarsEarned` without downloading the full catalog

#### Scenario: Refetching Home window only when lookahead buffer is exhausted and more stages exist
- **WHEN** the user advances past all buffered stages while `hasMoreUpcoming == true` (or after registration/subscription activation)
- **THEN** Home calls `GET /api/v2/stages/home?lookahead=2` once to fetch the next 3-stage window

#### Scenario: Reaching the end of all published stages without infinite refetch loops
- **WHEN** `hasMoreUpcoming == false` and all stages are completed (`completedStagesCount >= totalStages`, or no next stage exists after the final stage)
- **THEN** Home MUST NOT re-request `GET /api/v2/stages/home` repeatedly in a loop, and SHALL inform the user clearly that all currently available stages are completed (e.g., `"آفرین! تمام مراحل فعلی رو کامل کردی 🎉"`) while allowing replay or opening `/stages`

#### Scenario: Recovering from stale token on Home fetch
- **WHEN** `GET /api/v2/stages/home` fails with `401 Unauthorized`
- **THEN** the client clears the stale token and retries `GET /api/v2/stages/home` as a guest

### Requirement: Tier-Aware Guest Isolation and Authenticated HUD Enrichment
When `tier != GUEST`, Home SHALL additionally fetch subscription remaining days (`GET /api/v2/subscriptions/status`), due Leitner flashcards count (`GET /api/v2/leitner/cards?dueOnly=true` or `GET /api/v2/leitner/stats`), and user avatar (`GET /api/v2/auth/me` if uncached); when `tier == GUEST`, Home SHALL skip all authenticated endpoints and merge locally stored guest progress into the returned stage window.

#### Scenario: Guest opens Home without triggering 401 requests
- **WHEN** an unauthenticated guest opens `/home`
- **THEN** the client fetches `GET /api/v2/stages/home` without a Bearer token, merges local guest progress, skips subscription/Leitner/profile requests, and displays `"پلاس شو ✨"` in the top HUD

#### Scenario: Loading and retry error states on Home
- **WHEN** `isLoading` is true with `currentStage == null`, or fetching fails with `currentStage == null`
- **THEN** Home displays `"در حال آماده‌سازی ماجراجویی تو…"` while loading, or an error view with `"تلاش دوباره"` on failure

### Requirement: Responsive Web & Mobile Presentation Using Single Portrait Artwork
Home SHALL support both mobile (`< 768px`) and desktop/tablet (`>= 768px`) viewports seamlessly in RTL (`dir="rtl"`) using the single existing portrait `backgroundUrl` without requiring separate desktop image assets, preserving character framing and visual polish across all aspect ratios.

#### Scenario: Mobile viewport full-bleed portrait presentation
- **WHEN** Home is rendered on a mobile viewport (`< 768px`, e.g., `390x844`)
- **THEN** the portrait `backgroundUrl` fills `100dvh` edge-to-edge with top (`150px`) and bottom (`50%`) gradient scrims, Top HUD, floating Leitner edge pill, and bottom glass stage card

#### Scenario: Desktop and tablet adaptive presentation without generating a second image
- **WHEN** Home is rendered on a wide web viewport (`>= 768px`, e.g., `1280x900`)
- **THEN** Home renders an ambient blurred full-viewport backdrop derived from the same `backgroundUrl` (with theme-aware scrim) behind a balanced, responsive foreground layout (preserving the portrait artwork's aspect ratio and upper-center character focal point without cropping faces/heads, alongside the Top HUD, Leitner entry, and stage action card with zero horizontal overflow)

### Requirement: Symmetrical Top HUD and Floating Leitner Pill
Home SHALL render a symmetrical top HUD (top-right profile avatar to `/profile` resolving preset avatar keys via `resolveProfileAvatarUrl` or direct URLs when present, center `RubySubscriptionButton` to `/subscription`, top-left gold stars pill navigating directly to `/leaderboard` without opening an in-page sheet/dialog) and a floating Leitner edge pill with due-count badge navigating to `/leitner`.

#### Scenario: Rendering Top HUD for active subscriber vs non-subscriber
- **WHEN** `currentTier == SUBSCRIBER` with `remainingDays = 40` and `totalStarsEarned = 17`
- **THEN** the Top HUD renders the circular `40px` profile avatar on top-right (loading the resolved avatar image when available), `"۴۰ روز اشتراک"` (or `"اشتراک فعال"`) with gem icon in the center, and `"۱۷"` with star icon on top-left (navigating to `/leaderboard` on tap)

#### Scenario: Floating Leitner edge pill auto-collapse and badge
- **WHEN** Home renders `JourneyLeitnerEdgePill` with `dueLeitnerCardsCount = 5`
- **THEN** it shows the flashcard icon, a cyan `"۵"` badge, and `"جعبه لایتنر"` text that auto-collapses after 2 seconds, and navigates to `/leitner` on tap

#### Scenario: Tapping the gold stars pill on Home
- **WHEN** the user clicks the gold stars pill (`StarsBadgeButton`) in the Home Top HUD
- **THEN** Home navigates directly to `/leaderboard` and does NOT open an in-page leaderboard sheet or dialog

### Requirement: Bottom Glass Stage Card and Lock-Status CTA Handling
Home SHALL display a frosted `GlassPanel` card showing `"مرحله X از Y"` (`orderIndex` / `totalStages`), LTR-isolated `characterName`, `titleFa`, a lock-status-driven primary CTA button, and a secondary glass button (`"همه مرحله‌ها"`, without a completed count suffix) that navigates to StageList (`/stages`).

#### Scenario: Primary CTA behavior for UNLOCKED stage and briefing dialog
- **WHEN** the user taps `"شروع مرحله"` (or `"تکرار مرحله"`) on an `UNLOCKED` stage
- **THEN** Home opens `StageBriefingDialog` with character header (`characterName · AI Partner`), `"هدفت توی این مکالمه"`, `"ماجرا و موقعیت"`, `"فعلاً نه"`, and `"شروع گفتگو"` (navigating to `/chat/{stageId}`)

#### Scenario: Primary CTA behavior for locked stages
- **WHEN** the user taps the primary CTA on a locked stage
- **THEN** `LOCKED_REGISTRATION` (`"ورود و باز کردن مرحله"`) opens `RegisterBottomSheet`, `LOCKED_SUBSCRIPTION` (`"باز کردن با اشتراک"`) navigates to `/subscription`, and `LOCKED_PREVIOUS_STAGE` (`"اول مرحله قبل رو تموم کن"`) shows a 3.5-second toast `"برای باز شدن این مرحله، مرحله قبل را تکمیل کنید."`

#### Scenario: Navigating from Home to StageList
- **WHEN** the user taps `"همه مرحله‌ها"` on the bottom card
- **THEN** Home navigates to `/stages`

### Requirement: In-Place Guest Registration Sheet and Progress Synchronization
When a guest taps a `LOCKED_REGISTRATION` stage on Home, the client SHALL open `RegisterBottomSheet` with a 2-step mobile OTP flow (`POST /api/v2/auth/otp/send` and `POST /api/v2/auth/otp/verify`) normalizing Persian/Arabic digits, and SHALL invoke `SyncGuestProgressUseCase` (`POST /api/v2/progress/sync`) upon verification before reloading `GET /api/v2/stages/home`.

#### Scenario: Guest completes registration inside RegisterBottomSheet
- **WHEN** a guest enters a valid mobile number and OTP in `RegisterBottomSheet` and verification succeeds
- **THEN** the client calls `POST /api/v2/progress/sync`, refreshes access tier and `GET /api/v2/stages/home?lookahead=2`, closes the sheet, and displays `"ثبت‌نام با موفقیت انجام شد و مرحله ۲ باز شد!"`

### Requirement: On-Demand Past-Stage Preview and First-Time Interactive Guide
When previewing a specific past stage (`viewingStage != null`) not present in the buffered window, Home SHALL fetch only that stage via `GET /api/v2/stages/{stageId}` and display a top return chip; on first visit (`"journey_map"` guide uncompleted), Home SHALL show a 2-step spotlight guide for `"مرحله فعلی تو"` and `"فهرست مرحله‌ها"`.

#### Scenario: Returning from past-stage preview to active stage
- **WHEN** `isViewingPastStage` is true and the user taps `"داری مرحله‌های قبلی رو مرور می‌کنی · برگشت به مرحله فعلی"`
- **THEN** `viewingStage` resets to `null` and Home displays the current active stage from the Home window

### Requirement: Versioned Stage Artwork URLs Under 30-Day Edge Caching
Stage artwork URLs (`backgroundUrl` and `characterAvatarUrl`) served under `/resources/stages/*` and `/resources/avatars/*` are cached for 30 days (`expires 30d`, `Cache-Control: max-age=2592000`, `public, no-transform`) by Nginx and ArvanCloud CDN (1 day `max-age=86400, must-revalidate` at Ktor origin for `/resources/stages`). Stage seed URLs SHALL include the `?v=<version>` query parameter (`STAGE_ASSET_VERSION` in `StageSeedData.kt`) so updated artwork bypasses stale CDN/browser caches immediately on deployment.

#### Scenario: Serving updated stage artwork with versioned query string
- **WHEN** stage background or avatar assets are updated and `STAGE_ASSET_VERSION` is bumped in `StageSeedData.kt`
- **THEN** `/api/v2/stages/home` and `/api/v2/stages` return `/resources/.../*.webp?v=<version>`, causing browsers and ArvanCloud CDN to fetch the fresh image instead of the 30-day cached version

### Requirement: Backend Home Lookahead Endpoint (`GET /api/v2/stages/home`)
The Ktor server SHALL expose `GET /api/v2/stages/home` with optional JWT authentication, `enforceNotSuspended`, and `lookahead` query parameter (default `2`, clamped to `0..10`), returning `HomeStagesResponse` (`currentTier`, `totalStages`, `completedStagesCount`, `totalStarsEarned`, `hasMoreUpcoming`, and `stages` containing only the active stage plus up to `lookahead` subsequent stages) with OpenAPI 3.0.3 `.describe` metadata.

#### Scenario: Fetching Home lookahead window on backend
- **WHEN** a client requests `GET /api/v2/stages/home?lookahead=2`
- **THEN** the server returns `200 OK` with `totalStages`, `completedStagesCount`, `totalStarsEarned`, `hasMoreUpcoming`, and `stages` slice starting at the first stage with `stars == 0` (or the final stage when all are completed) with length `<= 3`

#### Scenario: End-of-curriculum flag when no upcoming stages remain
- **WHEN** the active or final stage is within the final `lookahead` window of published stages
- **THEN** the server sets `hasMoreUpcoming = false` so clients do not issue repeated refetch requests

### Requirement: React Home Package (`@aispeaking/feature-home`) and `/home` Route Standardization
The React web client SHALL implement `@aispeaking/feature-home` at `/home` matching `05-home` (`JourneyMapScreen.kt`), updating `SplashRoute`, `IntroRoute`, and `LoginRoute` to navigate to `/home` (with `/main` redirecting to `/home`), promoting stages locally from the 3-stage buffer, halting refetches when `hasMoreUpcoming == false` and all stages are complete, and rendering a responsive mobile/desktop single-image layout.

#### Scenario: Responsive mobile and desktop rendering from single portrait artwork
- **WHEN** `/home` is viewed on mobile (`390x844`) or desktop (`1280x900`)
- **THEN** mobile displays full-bleed `100dvh` portrait artwork while desktop displays a two-layer ambient blurred backdrop plus framed portrait character composition from the same `backgroundUrl` without cropping faces or causing horizontal overflow

#### Scenario: Preventing infinite loop when all stages are completed
- **WHEN** `hasMoreUpcoming == false` and `completedStagesCount >= totalStages`
- **THEN** `useHomeController` emits no further `/api/v2/stages/home` requests and `HomeScreen` displays a clear curriculum-completion banner allowing replay or navigation to `/stages`

### Requirement: Guest Next-Stage Registration Gate
After a guest finishes the active stage locally, Home SHALL show the next stage with its background image and a CTA labeled "ثبت‌نام / ورود" (instead of the start button) that opens the registration sheet. If the server window contains no unfinished stage, the client SHALL load the next stages from the stage catalog.

#### Scenario: Guest returns after stage 1
- **WHEN** a guest completes stage 1 and returns to Home
- **THEN** stage 2 is shown with its background and the "ثبت‌نام / ورود" CTA
