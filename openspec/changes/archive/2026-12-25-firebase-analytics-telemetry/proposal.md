# Proposal: Unified Firebase Analytics, User Properties & Error Telemetry

## Summary
Implement the full telemetry contract specified in `openspec/specs/22-firebase-analytics-telemetry/spec.md` across both the React Web/PWA client (`web/apps/client-app`) and the Capacitor Android distribution (`cafebazaar` / `myket`).

## Changes
- **Native Capacitor Bridge (`FirebaseTelemetryPlugin.kt` & `firebaseTelemetryPlugin.ts`)**: Added `setUserProperty(name, value)` syncing to both native `FirebaseAnalytics` and `FirebaseCrashlytics`, plus `platform` and `distributionChannel` parameters on `logScreenView`.
- **Core Telemetry Facade (`telemetry.ts`)**: Added `getTelemetryPlatform`, `isPwaStandalone`, GA4 sanitization with strict PII key stripping and 25-param cap, query/hash stripping on `page_path`, `setUserProperty`/`setUserProperties`, `initTelemetrySession`, `syncUserProfileTelemetry`, and `clearUserTelemetryOnLogout`.
- **HTTP Error Hook (`httpClient.ts` & `container.ts`)**: Added optional `onServerError` callback to `HttpClientOptions` to report `HTTP >= 500` responses as non-fatal `api_5xx` errors without leaking query strings.
- **Feature Controller Hooks**: Added optional `onAnalyticsEvent` callbacks across `splash`, `intro`, `auth`, `home`, `placement`, `subscription`, and `chat` controllers, and completed missing events (`leitner_review_completed`, `profile_updated`) in `leitner` and `profile` — keeping zero Firebase SDK imports inside feature packages.
- **App/Route Wiring**: Wired `onAnalyticsEvent`, user identity/properties sync, breadcrumbs, PWA install events, notification permission/open events, and session-expiry cleanup across all 11 routes and app-level bridges.
- **Tests**: Added unit tests for `sanitizeParams` (PII stripping, truncation, 25-param cap) and `stripPathQuery` in `telemetry.test.ts`.
