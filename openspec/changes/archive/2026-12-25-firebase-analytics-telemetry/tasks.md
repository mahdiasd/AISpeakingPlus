# Tasks: Firebase Analytics & Error Telemetry

- [x] Add `setUserProperty` and `platform`/`distributionChannel` support to `FirebaseTelemetryPlugin.kt` and `firebaseTelemetryPlugin.ts`
- [x] Enhance `telemetry.ts` with PII stripping, GA4 limits, query-string stripping, `initTelemetrySession`, `setUserProperty(ies)`, `syncUserProfileTelemetry`, and `clearUserTelemetryOnLogout`
- [x] Call `initTelemetrySession` in `main.tsx` on boot
- [x] Add unit tests in `telemetry.test.ts` for PII stripping, truncation, 25-param cap, and query stripping
- [x] Add optional `onServerError` hook in `HttpClient` and wire `api_5xx` reporting in `container.ts`
- [x] Add optional `onAnalyticsEvent` callbacks to `splash`, `intro`, `auth`, `home`, `placement`, `subscription`, and `chat` controllers
- [x] Add `leitner_review_completed` in `useLeitnerController.ts` and `profile_updated` in `useProfileController.ts`
- [x] Wire telemetry across all 11 routes, `SessionExpiredHandler.tsx`, `pwaInstall.ts`, `requestNotificationAccess.ts`, `capacitorPush.ts`, and `PushBridge.tsx`
- [x] Verify `pnpm --dir web typecheck && pnpm --dir web test && pnpm --dir web build` pass cleanly
- [x] Archive OpenSpec change and mark `22-firebase-analytics-telemetry` as `[x]` in `OPENSPEC_FEATURES.md`
