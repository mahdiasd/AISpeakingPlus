# Tasks

## 1. Backend OTA Module (Ktor, PostgreSQL, Redis, OpenAPI)

- [x] 1.1 Create `OtaReleasesTable.kt` and `OtaDtos.kt` under `server/src/main/kotlin/ir/speaking/feature/ota/`, register `OtaReleasesTable` in `server/src/main/kotlin/ir/speaking/core/Databases.kt`, and verify compilation with `./gradlew :server:compileKotlin`.
- [x] 1.2 Implement `OtaReleaseRepository.kt` (non-blocking `Dispatchers.IO` queries with transactional activate/deactivate) and `OtaReleaseService.kt` (Redis caching on `ota:active:<channel>`, immediate invalidation on writes, URL/SHA-256/channel/version validation, and `minNativeVersionCode`/`maxNativeVersionCode` filtering); verify with unit tests in `./gradlew :server:test`.
- [x] 1.3 Implement `OtaRouting.kt` (`GET /api/v2/ota/latest`) and `AdminOtaRouting.kt` (`GET /api/admin/ota/releases`, `POST /api/admin/ota/releases`, `POST /api/admin/ota/releases/{id}/activate`, `POST /api/admin/ota/releases/{id}/deactivate` under `ADMIN_JWT_NAME` with `AuditLogService` logging), declare full OpenAPI 3.0.3 `.describe` metadata on every route, and wire them in `server/src/main/kotlin/ir/speaking/core/Routing.kt` and `server/src/main/kotlin/ir/speaking/di/`. Verify with Ktor `testApplication` integration tests covering `200`, `400`, `401`, channel isolation, compatibility bounds, and cache invalidation.

## 2. Client OTA Integration (`web/apps/client-app/`)

- [x] 2.1 Add `@capgo/capacitor-updater` (`^9.1.9`) to `web/apps/client-app/package.json`, configure `CapacitorUpdater: { autoUpdate: false, resetWhenUpdate: true, appReadyTimeout: 10000 }` in `capacitor.config.ts`, update `vite.config.ts` to support `VITE_OTA_BUNDLE_VERSION` and disable sourcemaps for OTA builds, and verify `pnpm --dir web install` and `npx cap sync android` succeed cleanly.
- [x] 2.2 Implement `web/apps/client-app/src/native/otaUpdater.ts` with hard web-channel guard (`!isCapacitorDistribution()`), `notifyOtaAppReady()`, dynamic native `versionCode` lookup via `@capacitor/app` (`App.getInfo().build` with fallback to `getAndroidVersionCode()`), 15-minute resume cooldown, background download + SHA-256 checksum passing, `next()` staging for non-mandatory updates, silent error handling, and mandatory event emission. Add unit tests covering web no-op, cooldown throttling, mandatory vs non-mandatory flow, and error fallback; verify with `pnpm --dir web test`.
- [x] 2.3 Create `web/apps/client-app/src/components/MandatoryOtaDialog.tsx` (non-dismissible RTL Persian frosted-glass modal triggering `CapacitorUpdater.set()` on user confirmation), call `notifyOtaAppReady()` at boot in `src/main.tsx`, and mount `OtaUpdateManager` + `MandatoryOtaDialog` inside `src/App.tsx` (deferred post-mount check + `appStateChange` listener). Verify with `pnpm --dir web typecheck && pnpm --dir web test && pnpm --dir web build`.

## 3. Infrastructure & CLI Publish/Rollback Pipeline

- [x] 3.1 Document and add the Nginx `location /ota/` block (`/var/www/aispeaking.ir/html/ota/`, `autoindex off`, `Cache-Control: public, max-age=31536000, immutable`) and verify `nginx -t` passes on staging.
- [x] 3.2 Create `scripts/deploy-ota.sh` supporting `--channel (cafebazaar|myket)`, `--version`, `--min-native`, `--max-native`, `--mandatory`, `--notes`, `--rollback <id>`, and `--deactivate <id>` (builds isolated channel bundle without `.map` files, zips with `index.html` at root, computes SHA-256 and byte size, uploads via `rsync`, and calls the admin API). Verify with `bash -n scripts/deploy-ota.sh` and a dry-run zip structure check (`unzip -l`) confirming `index.html` is at the archive root and no `.map` files are included.

## 4. Verification Gates & Staging E2E

- [x] 4.1 Run full backend and web verification gates: `./gradlew :server:test` and `pnpm --dir web typecheck && pnpm --dir web test && pnpm --dir web build` with zero errors.
- [x] 4.2 Run Playwright smoke test on the web channel (`1280x900` and `390x844`, dark and light themes) confirming zero `console.error`/`pageerror`, zero `/api/v2/ota/latest` requests on `web`, and clean RTL/BiDi layout.
- [x] 4.3 Verify OpenAPI 3.0.3 schema output includes `/api/v2/ota/latest` and `/api/admin/ota/releases*` cleanly, and confirm Android flavor builds (`cafebazaar` and `myket`) compile with `@capgo/capacitor-updater` integrated.
- [ ] 4.4 Perform staging E2E verification: publish a test OTA bundle with `scripts/deploy-ota.sh`, confirm silent download and next-launch activation on device/emulator, verify mandatory dialog flow, and verify rollback via `--deactivate`/`--rollback` immediately invalidates the Redis cache.
