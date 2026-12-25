# 22-firebase-analytics-telemetry Specification

## Purpose

Defines the unified contract for Firebase Analytics (GA4), screen view tracking, user identity and properties, behavioral product events, and crash/error reporting across the React Web/PWA client (`web/apps/client-app`) and the Capacitor Android distribution (`cafebazaar` / `myket`).

## Requirements

### Requirement: Unified Cross-Platform Telemetry Architecture (Web & Capacitor Android)

The client SHALL send all analytics and error telemetry to Firebase project `aispeaking-132a3` through a single abstraction layer in `web/apps/client-app/src/telemetry/telemetry.ts`.

- **Web / PWA (`distribution_channel = web`)**: Uses lazy dynamic imports of `firebase/app` and `firebase/analytics` with Measurement ID `G-HDL6NK4RVB` (overridable via `VITE_FIREBASE_MEASUREMENT_ID`). Initialization MUST be non-blocking and gracefully no-op when `isSupported()` is `false` or when CDN requests are blocked.
- **Capacitor Android (`distribution_channel = cafebazaar | myket`)**: Routes all events, screen views, user IDs, user properties, breadcrumbs, and exceptions through the native `FirebaseTelemetryPlugin` bridge (`FirebaseAnalytics` + `FirebaseCrashlytics`).
- **Clean Architecture Boundary**: Vertical feature packages (`web/packages/features/*`) SHALL remain free of Firebase SDK imports and emit behavioral events via optional `onAnalyticsEvent` callbacks wired at the route/app layer (`web/apps/client-app/src/routes/*`).
- **Fire-and-Forget Guarantee**: Telemetry calls SHALL never throw synchronously, reject unhandled promises, or block UI rendering or navigation.
- **GA4 Sanitization Constraints**:
  - Event names and parameter keys SHALL be `snake_case`, matching `[a-z0-9_]`, truncated to at most **40** characters.
  - String parameter values SHALL be truncated to at most **100** characters.
  - Events SHALL contain at most **25** parameters.

#### Scenario: Sending an event on Web when analytics is blocked
- **WHEN** a user triggers a tracked action on Web and the Firebase SDK is blocked or unsupported
- **THEN** the telemetry call silently no-ops without throwing an error or affecting user navigation

#### Scenario: Sending an event on Capacitor Android
- **WHEN** a user triggers a tracked action inside the Cafe Bazaar or Myket Android app
- **THEN** the event is dispatched via `FirebaseTelemetryPlugin` to native `FirebaseAnalytics` without invoking the Web Analytics SDK

---

### Requirement: User Identity & User Properties

The client SHALL associate telemetry with an opaque backend user identifier (`userId`) only for authenticated sessions and SHALL keep the following user properties synchronized on both Web Analytics and Native Android (`FirebaseAnalytics.setUserProperty` + `FirebaseCrashlytics` custom keys).

> [!IMPORTANT]
> `FirebaseTelemetryPlugin` on Android MUST expose `setUserProperty(name, value)` so all user properties below are recorded in native Firebase Analytics (not only as Crashlytics custom keys).

#### User Identity Rules
- `setTelemetryUserId(userId)` SHALL be called with the opaque server `userId` after successful `login`, `sign_up`, or authenticated session restore.
- `setTelemetryUserId(null)` SHALL be called on `logout` or session expiration (`401`).
- Guest sessions SHALL NOT set a `userId`.

#### User Properties Catalog

| Property Name | Allowed Values / Type | When Updated | Notes |
| :--- | :--- | :--- | :--- |
| `platform` | `web` \| `android` | App boot | Distinguishes browser/PWA from Capacitor Android |
| `distribution_channel` | `web` \| `cafebazaar` \| `myket` | App boot | From `getDistributionChannel()` |
| `is_pwa` | `true` \| `false` | App boot | Standalone display-mode check on Web; `false` on Android |
| `auth_state` | `guest` \| `authenticated` | Boot, login, signup, logout, 401 | Enables guest vs. registered segmentation |
| `access_tier` | `GUEST` \| `FREE` \| `PREMIUM` | Boot, login, profile load, purchase | Aligned with `11-profile-settings` |
| `language_level` | `A1` \| `A2` \| `B1` \| `B2` \| `C1` \| `C2` | Profile load, placement result, level change | Aligned with `11-profile-settings` |
| `total_stars` | Integer / stringified integer | Profile load, stage completion | Aligned with `11-profile-settings` |
| `theme_mode` | `light` \| `dark` \| `system` | Boot, theme change | Helps correlate visual/UI issues by theme |

#### Scenario: Updating user properties after profile load
- **WHEN** an authenticated user loads their profile
- **THEN** the client calls `setTelemetryUserId(profile.id)` and updates `auth_state`, `access_tier`, `language_level`, and `total_stars` on both Analytics and Crashlytics (Android)

#### Scenario: Clearing identity on logout
- **WHEN** the user logs out or receives an unrecoverable `401` session expiration
- **THEN** the client calls `setTelemetryUserId(null)`, sets `auth_state = guest`, and sets `access_tier = GUEST`

---

### Requirement: Automatic Screen View Tracking (`screen_view`)

The client SHALL emit a single `screen_view` event on every route transition via `RouteTelemetryTracker`, deduplicated against the previously tracked `pathname`.

#### Canonical Screen Name Mapping

| Route Path | `screen_name` / `screen_class` |
| :--- | :--- |
| `/` | `splash` |
| `/intro` | `intro` |
| `/login` | `login` |
| `/home`, `/main` | `home` |
| `/stages` | `stages` |
| `/leaderboard` | `leaderboard` |
| `/profile` | `profile` |
| `/subscription` | `subscription` |
| `/payment-result` | `payment_result` |
| `/placement-test` | `placement_test` |
| `/leitner` | `leitner` |
| `/chat`, `/chat/:stageId` | `chat` |

#### Required `screen_view` Parameters

| Parameter | Type | Description |
| :--- | :--- | :--- |
| `screen_name` | `string` | Canonical screen name from table above |
| `screen_class` | `string` | Same canonical screen name (required by Firebase) |
| `page_path` | `string` | Normalized route path (without PII query params) |
| `distribution_channel` | `string` | `web` \| `cafebazaar` \| `myket` |
| `platform` | `string` | `web` \| `android` |

On Capacitor Android, each `screen_view` SHALL also update Crashlytics custom keys (`current_screen`, `current_path`) and append a breadcrumb (`screen_view: <screen_name> (<page_path>)`).

#### Scenario: Navigating from Home to Chat
- **WHEN** the user navigates from `/home` to `/chat/stage-12`
- **THEN** `screen_view` is logged once with `screen_name = chat`, `screen_class = chat`, `page_path = /chat/stage-12`, `distribution_channel`, and `platform`

---

### Requirement: Behavioral Event Taxonomy

The client SHALL implement the following canonical event catalog grouped by product area.

#### A. Lifecycle, Onboarding & PWA

| Event Name | Trigger | Parameters |
| :--- | :--- | :--- |
| `app_open` | Cold start once per session | `platform`, `distribution_channel`, `is_pwa`, `auth_state` |
| `intro_started` | Intro video/briefing starts | `replay` (`boolean`) |
| `intro_completed` | Intro video finishes naturally | `duration_sec` (`number`) |
| `intro_skipped` | User taps skip on intro | `elapsed_sec` (`number`) |
| `announcement_viewed` | Active announcement modal is shown | `announcement_id` (`string`) |
| `announcement_dismissed` | User closes announcement modal | `announcement_id` (`string`), `dont_show_again` (`boolean`) |
| `pwa_install_prompt_shown` | Browser install prompt is displayed | `platform` |
| `pwa_install_accepted` | User accepts PWA installation | `platform` |
| `pwa_install_dismissed` | User dismisses PWA installation | `platform` |

#### B. Auth & Guest Conversion

| Event Name | Trigger | Parameters |
| :--- | :--- | :--- |
| `otp_requested` | User submits phone number for OTP | `is_resend` (`boolean`) |
| `otp_failed` | OTP verification fails | `reason` (`invalid_code` \| `expired` \| `rate_limited` \| `network`) |
| `login` | Existing user completes login | `method` (`otp`), `platform`, `distribution_channel`, `access_tier`, `user_level` |
| `sign_up` | New user registers via OTP | `method` (`otp`), `platform`, `distribution_channel`, `user_level` |
| `guest_continue` | User enters app in guest mode | `platform`, `distribution_channel` |
| `guest_register_sheet_opened` | In-place registration sheet opens for a guest | `source_screen` (`string`) |
| `logout` | User logs out | `platform` |

#### C. Journey Discovery & Stages

Aligned with `06-stage-list`:

| Event Name | Trigger | Parameters |
| :--- | :--- | :--- |
| `stage_briefing_opened` | Stage briefing dialog opens from Home | `stage_id`, `stage_order`, `lock_status` |
| `stage_opened` | User enters an unlocked stage | `stage_id`, `stage_order`, `user_level`, `access_tier`, `source` (`home` \| `stages_list` \| `deep_link`) |
| `stage_locked_click` | User taps a locked stage | `stage_id`, `stage_order`, `lock_status` (`auth_required` \| `subscription_required` \| `prerequisite`) |
| `journey_subscription_cta_clicked` | User clicks subscription banner/CTA from Home | `source` (`home_header` \| `home_banner` \| `locked_stage`) |
| `leaderboard_opened` | Leaderboard screen/sheet loads or refreshes | `source` (`route` \| `home_sheet`), `is_refresh` (`boolean`) |

#### D. Core Learning Loop (Chat, STT, TTS, Dictionary)

| Event Name | Trigger | Parameters |
| :--- | :--- | :--- |
| `chat_session_started` | Chat screen initializes a stage session | `stage_id`, `stage_order`, `input_mode` (`voice` \| `text`) |
| `chat_message_sent` | User sends a turn in AI chat | `stage_id`, `input_mode` (`voice` \| `text`), `turn_index` (`number`) |
| `hint_requested` | User requests a hint in chat | `stage_id`, `turn_index` (`number`) |
| `chat_translation_toggled` | User toggles translation visibility | `stage_id`, `enabled` (`boolean`) |
| `stage_completed` | Evaluation completes after finishing a conversation | `stage_id`, `score`, `stars`, `turns_count`, `hints_used`, `passed` (`boolean`) |
| `chat_abandoned` | User leaves active chat before completion | `stage_id`, `turns_count` |
| `stt_recording_started` | User starts voice recording | `stage_id`, `stt_engine` (`native` \| `websocket` \| `http`) |
| `stt_recording_completed` | Recording stops and returns transcript | `stage_id`, `stt_engine`, `duration_ms` (`number`) |
| `stt_fallback_triggered` | STT falls back from WS/native to HTTP/text | `stage_id`, `fallback_reason` |
| `stt_failed` | STT fails without producing transcript | `stage_id`, `stt_engine`, `error_code` |
| `tts_playback_started` | Audio playback begins for AI message/word | `source` (`chat_message` \| `dictionary` \| `leitner`), `voice_id` (optional) |
| `tts_playback_failed` | Audio playback fails | `source`, `error_code` |
| `dictionary_word_opened` | User taps a word to open dictionary details | `stage_id` (optional), `source` (`chat` \| `leitner`) |

#### E. Placement Test

| Event Name | Trigger | Parameters |
| :--- | :--- | :--- |
| `placement_started` | User starts placement test | `source` (`home` \| `profile` \| `onboarding`) |
| `placement_completed` | Server returns placement evaluation | `recommended_level`, `answered_count`, `total_questions`, `score` |
| `placement_abandoned` | User exits placement test before finishing | `answered_count`, `total_questions` |

#### F. Leitner Box

| Event Name | Trigger | Parameters |
| :--- | :--- | :--- |
| `leitner_opened` | Leitner screen loads | `due_count` (optional), `total_cards` (optional) |
| `leitner_card_added` | Word is added to Leitner box | `source` (`dictionary` \| `manual`) |
| `leitner_review_started` | Review session begins | `count` (`number`) |
| `leitner_review_completed` | Review session finishes | `reviewed_count`, `correct_count`, `duration_sec` |
| `leitner_reminder_saved` | Daily reminder preference is saved | `enabled` (`boolean`), `hour` (`number`) |

#### G. Monetization & Subscriptions

| Event Name | Trigger | Parameters |
| :--- | :--- | :--- |
| `subscription_plans_viewed` | Subscription screen loads plans | `source` (`home` \| `profile` \| `locked_stage` \| `route`), `market` (`zarinpal` \| `cafebazaar` \| `myket`) |
| `promo_code_applied` | User attempts to apply a promo code | `success` (`boolean`), `discount_percent` (optional) |
| `subscription_purchase_started` | User initiates checkout / market billing | `plan_id`, `market`, `value` (`number`), `currency` (`IRR`) |
| `subscription_purchase_success` | Purchase verified by backend | `plan_id`, `market`, `value`, `currency`, `promo_applied` (`boolean`) |
| `purchase` | Standard GA4 e-commerce revenue event (fired alongside `subscription_purchase_success`) | `transaction_id`, `value`, `currency` (`IRR`), `items` / `item_id` (`plan_id`) |
| `subscription_purchase_failed` | Checkout or verification fails/cancels | `plan_id`, `market`, `error` (`cancelled` \| `verify_failed` \| `network` \| `billing_unavailable`) |

#### H. Profile, Settings & Notifications

| Event Name | Trigger | Parameters |
| :--- | :--- | :--- |
| `user_level_changed` | User manually changes language level | `new_level`, `previous_level` |
| `theme_changed` | User switches theme | `theme` (`light` \| `dark` \| `system`) |
| `profile_updated` | User saves display name or avatar | `changed_fields` (`nickname` \| `avatar` \| `both`) |
| `notification_permission_result` | Browser/OS permission prompt resolves | `status` (`granted` \| `denied` \| `default`), `platform` |
| `notification_opened` | User taps a push or local notification | `type` (`fcm` \| `leitner_reminder`), `target_screen` (optional) |

---

### Requirement: Crash & Error Tracking (Crashlytics & Web Exceptions)

The client SHALL automatically capture uncaught runtime errors and selectively report critical non-fatal operational errors.

- **Automatic Capture**:
  - Native Android crashes (automatically collected by `firebase-crashlytics`).
  - `window.error` (`source = window_error`, `fatal = true`).
  - `unhandledrejection` (`source = unhandled_rejection`, `fatal = false`).
  - React `AppErrorBoundary` (`source = react_error_boundary`, `fatal = true`, includes `componentStack`).
- **Structured Non-Fatal Error Sources** (explicitly reported via `recordError`):
  - `api_5xx`: Unexpected server errors (`HTTP >= 500`), excluding normal `401`/`402`/`404` business flows.
  - `ws_stt_disconnect`: Unexpected WebSocket STT drops during active recording.
  - `payment_verify_error`: Backend verification failures after a successful payment redirect/purchase.
  - `audio_decode_error`: Unrecoverable TTS/STT audio decoding failures.
- **Deduplication & Limits**:
  - Duplicate errors with the same `source:screen_name:message` signature within **2000ms** SHALL be suppressed.
  - `message` truncated to **300** chars; `stack` truncated to **2000** chars; Web Analytics `exception.description` truncated to **100** chars.
- **Breadcrumbs (Android Crashlytics)**:
  - `logBreadcrumb` SHALL record route transitions and key state milestones (login, stage enter, checkout start, STT fallback) to provide crash context.

#### Scenario: React ErrorBoundary catches a crash on Android Capacitor
- **WHEN** a component throws during render inside `AppErrorBoundary` on Android
- **THEN** `FirebaseTelemetryPlugin.recordException` logs `error_source = react_error_boundary`, `error_fatal = true`, `current_screen`, and records a `JsRuntimeException` with the component stack in Crashlytics

#### Scenario: Deduplicating repeated runtime errors
- **WHEN** the same error signature fires twice within `2000ms` on the same screen
- **THEN** only the first occurrence is sent to Firebase

---

### Requirement: Privacy & PII Protection

Telemetry payloads SHALL NEVER contain personally identifiable information or secrets.

- **Strictly Forbidden Fields**: phone numbers, OTP codes, JWT/access/refresh tokens, FCM push tokens, passwords, email addresses, real full names, raw user chat messages, raw audio data, or raw STT transcripts.
- Any `page_path` logged in `screen_view` or `exception` SHALL exclude query parameters containing sensitive tokens (such as ZarinPal `Authority` or auth callbacks).

#### Scenario: Sanitizing event parameters before dispatch
- **WHEN** a route or event triggers `logEvent` or `logScreenView`
- **THEN** only allowlisted non-PII identifiers (such as opaque `userId`, `stage_id`, `plan_id`, `screen_name`) are transmitted to Firebase
