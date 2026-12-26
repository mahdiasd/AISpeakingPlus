import { App } from '@capacitor/app';
import { CapacitorUpdater } from '@capgo/capacitor-updater';
import {
  getAndroidVersionCode,
  getDistributionChannel,
  isCapacitorDistribution,
  resolveServerUrl,
} from '../config/distribution.js';

export const OTA_UPDATE_READY_EVENT = 'aispeaking:ota-update-ready';
export const MANDATORY_OTA_EVENT = 'aispeaking:mandatory-ota-ready';
export const OTA_CHECK_COOLDOWN_MS = 15 * 60 * 1000;
const OTA_FETCH_TIMEOUT_MS = 8_000;

export interface OtaUpdateEventDetail {
  readonly bundleId: string;
  readonly version: string;
  readonly mandatory: boolean;
  readonly releaseNotes?: string | null;
}

export type MandatoryOtaEventDetail = OtaUpdateEventDetail;

interface OtaReleasePayload {
  readonly id: number;
  readonly channel: string;
  readonly version: string;
  readonly url: string;
  readonly checksum: string;
  readonly sizeBytes: number;
  readonly mandatory: boolean;
  readonly minNativeVersionCode: number;
  readonly maxNativeVersionCode?: number | null;
  readonly releaseNotes?: string | null;
}

interface OtaApiResponse {
  readonly success?: boolean;
  readonly data?: {
    readonly updateAvailable: boolean;
    readonly release: OtaReleasePayload | null;
  };
}

let lastCheckTimestamp = 0;
let inFlightCheck: Promise<void> | null = null;

/** Testing helper to reset module-level throttle state. */
export function __resetOtaUpdaterStateForTests(): void {
  lastCheckTimestamp = 0;
  inFlightCheck = null;
}

/**
 * Signals to the native CapacitorUpdater plugin that the current bundle booted cleanly.
 * Must be called early at boot so a broken bundle rolls back automatically after timeout.
 */
export async function notifyOtaAppReady(): Promise<void> {
  if (!isCapacitorDistribution()) return;
  try {
    await CapacitorUpdater.notifyAppReady();
  } catch (err) {
    console.debug('[OTA] notifyAppReady skipped:', err);
  }
}

export async function resolveNativeVersionCode(): Promise<number> {
  try {
    const info = await App.getInfo();
    const parsed = Number.parseInt(String(info.build ?? ''), 10);
    if (Number.isFinite(parsed) && parsed > 0) {
      return parsed;
    }
  } catch (err) {
    console.debug('[OTA] App.getInfo fallback to env versionCode:', err);
  }
  return getAndroidVersionCode();
}

export async function getCurrentBundleVersion(): Promise<string> {
  try {
    const current = await CapacitorUpdater.current();
    const version = current?.bundle?.version?.trim();
    if (version && version !== 'builtin') {
      return version;
    }
  } catch (err) {
    console.debug('[OTA] CapacitorUpdater.current unavailable:', err);
  }
  const envVersion = import.meta.env.VITE_OTA_BUNDLE_VERSION?.trim();
  return envVersion && envVersion.length > 0 ? envVersion : 'builtin';
}

export interface CheckOtaOptions {
  readonly force?: boolean;
}

/**
 * Checks the self-hosted OTA endpoint in the background, downloads & SHA-256 verifies
 * compatible bundles, and either stages them for the next cold launch (`next`) or emits
 * a mandatory hotfix event so the user can reload immediately (`set`).
 */
export function checkAndStageOtaUpdate(options: CheckOtaOptions = {}): Promise<void> {
  if (!isCapacitorDistribution()) return Promise.resolve();

  const now = Date.now();
  if (!options.force && lastCheckTimestamp > 0 && now - lastCheckTimestamp < OTA_CHECK_COOLDOWN_MS) {
    return Promise.resolve();
  }
  if (inFlightCheck) {
    return inFlightCheck;
  }

  lastCheckTimestamp = now;
  inFlightCheck = runOtaCheck().finally(() => {
    inFlightCheck = null;
  });
  return inFlightCheck;
}

async function runOtaCheck(): Promise<void> {
  try {
    const channel = getDistributionChannel();
    if (channel !== 'cafebazaar' && channel !== 'myket') return;

    const [nativeVersionCode, currentBundleVersion] = await Promise.all([
      resolveNativeVersionCode(),
      getCurrentBundleVersion(),
    ]);

    const params = new URLSearchParams({
      channel,
      nativeVersionCode: String(nativeVersionCode),
      currentBundleVersion,
    });
    const endpoint = resolveServerUrl(`/api/v2/ota/latest?${params.toString()}`);

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), OTA_FETCH_TIMEOUT_MS);
    let response: Response;
    try {
      response = await fetch(endpoint, {
        method: 'GET',
        headers: { Accept: 'application/json' },
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timeoutId);
    }

    if (!response.ok) return;
    const payload = (await response.json()) as OtaApiResponse;
    const release = payload?.data?.updateAvailable ? payload.data.release : null;
    if (!release) return;

    const bundle = await CapacitorUpdater.download({
      url: release.url,
      version: release.version,
      checksum: release.checksum,
    });

    if (!release.mandatory) {
      await CapacitorUpdater.next({ id: bundle.id });
    }

    if (typeof window !== 'undefined') {
      const detail: OtaUpdateEventDetail = {
        bundleId: bundle.id,
        version: release.version,
        mandatory: release.mandatory,
        releaseNotes: release.releaseNotes ?? null,
      };
      window.dispatchEvent(new CustomEvent<OtaUpdateEventDetail>(OTA_UPDATE_READY_EVENT, { detail }));
      if (release.mandatory) {
        window.dispatchEvent(new CustomEvent<MandatoryOtaEventDetail>(MANDATORY_OTA_EVENT, { detail }));
      }
    }
  } catch (err) {
    // OTA failures (network timeout, checksum mismatch, corrupt zip) must never break the app.
    console.debug('[OTA] background update check/download skipped:', err);
  }
}

export async function applyOtaUpdate(bundleId: string): Promise<void> {
  if (!isCapacitorDistribution()) return;
  await CapacitorUpdater.set({ id: bundleId });
}

export async function applyMandatoryOtaUpdate(bundleId: string): Promise<void> {
  return applyOtaUpdate(bundleId);
}
