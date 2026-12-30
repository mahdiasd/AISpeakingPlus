import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  isNativePlatform: vi.fn(() => false),
  isCapacitorDistribution: vi.fn(() => false),
  logEvent: vi.fn(),
  getTelemetryPlatform: vi.fn(() => 'web'),
}));

vi.mock('@capacitor/core', () => ({
  Capacitor: {
    isNativePlatform: mocks.isNativePlatform,
  },
}));

vi.mock('../../config/distribution.js', () => ({
  isCapacitorDistribution: mocks.isCapacitorDistribution,
}));

vi.mock('../../telemetry/telemetry.js', () => ({
  logEvent: mocks.logEvent,
  getTelemetryPlatform: mocks.getTelemetryPlatform,
}));

import { isStandaloneDisplay } from '../pushEnvironment.js';
import {
  PWA_INSTALLED_EVENT,
  __resetPwaInstallStateForTests,
  initPwaInstallListener,
  shouldSuggestAndroidInstall,
} from '../pwaInstall.js';

interface FakeWindow {
  matchMedia: (query: string) => { matches: boolean };
  addEventListener: (type: string, listener: EventListener) => void;
  removeEventListener: (type: string, listener: EventListener) => void;
  dispatchEvent: (event: Event) => boolean;
}

function createFakeWindow(matchedModes: readonly string[] = []): FakeWindow {
  const target = new EventTarget();
  return {
    matchMedia: (query: string) => ({
      matches: matchedModes.includes(query),
    }),
    addEventListener: target.addEventListener.bind(target),
    removeEventListener: target.removeEventListener.bind(target),
    dispatchEvent: target.dispatchEvent.bind(target),
  };
}

function stubBrowserEnv(options: {
  userAgent?: string;
  standalone?: boolean;
  referrer?: string;
  matchedModes?: readonly string[];
} = {}) {
  const fakeWindow = createFakeWindow(options.matchedModes ?? []);
  vi.stubGlobal('window', fakeWindow);
  vi.stubGlobal('navigator', {
    userAgent: options.userAgent ?? 'Mozilla/5.0 (Linux; Android 14; Pixel 8) Chrome/130.0.0.0 Mobile Safari/537.36',
    platform: 'Linux armv8l',
    maxTouchPoints: 5,
    standalone: options.standalone ?? false,
  });
  vi.stubGlobal('document', {
    referrer: options.referrer ?? '',
  });
  return fakeWindow;
}

describe('pwaInstall and pushEnvironment', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    __resetPwaInstallStateForTests();
    mocks.isNativePlatform.mockReturnValue(false);
    mocks.isCapacitorDistribution.mockReturnValue(false);
    stubBrowserEnv();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('hides install hint and reports standalone when running in Capacitor native platform', () => {
    mocks.isNativePlatform.mockReturnValue(true);

    expect(isStandaloneDisplay()).toBe(true);
    expect(shouldSuggestAndroidInstall()).toBe(false);
  });

  it('hides install hint when distribution channel is cafebazaar or myket', () => {
    mocks.isCapacitorDistribution.mockReturnValue(true);

    expect(isStandaloneDisplay()).toBe(true);
    expect(shouldSuggestAndroidInstall()).toBe(false);
  });

  it('suggests install on regular Android browser tab', () => {
    expect(isStandaloneDisplay()).toBe(false);
    expect(shouldSuggestAndroidInstall()).toBe(true);
  });

  it.each([
    '(display-mode: standalone)',
    '(display-mode: fullscreen)',
    '(display-mode: minimal-ui)',
    '(display-mode: window-controls-overlay)',
  ])('hides install hint when matchMedia matches %s', (mode) => {
    stubBrowserEnv({ matchedModes: [mode] });

    expect(isStandaloneDisplay()).toBe(true);
    expect(shouldSuggestAndroidInstall()).toBe(false);
  });

  it('hides install hint when document.referrer starts with android-app://', () => {
    stubBrowserEnv({ referrer: 'android-app://ir.aispeaking' });

    expect(isStandaloneDisplay()).toBe(true);
    expect(shouldSuggestAndroidInstall()).toBe(false);
  });

  it('reports standalone when iOS navigator.standalone is true', () => {
    stubBrowserEnv({
      userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Safari/604.1',
      standalone: true,
    });

    expect(isStandaloneDisplay()).toBe(true);
    expect(shouldSuggestAndroidInstall()).toBe(false);
  });

  it('hides install hint immediately after appinstalled fires in-session', () => {
    const fakeWindow = stubBrowserEnv();
    const onInstalled = vi.fn();
    fakeWindow.addEventListener(PWA_INSTALLED_EVENT, onInstalled);

    initPwaInstallListener();
    expect(shouldSuggestAndroidInstall()).toBe(true);

    fakeWindow.dispatchEvent(new Event('appinstalled'));

    expect(onInstalled).toHaveBeenCalledTimes(1);
    expect(shouldSuggestAndroidInstall()).toBe(false);
  });

  it('does not attach browser install listeners in native Capacitor builds', () => {
    const fakeWindow = stubBrowserEnv();
    const addSpy = vi.spyOn(fakeWindow, 'addEventListener');
    mocks.isNativePlatform.mockReturnValue(true);

    initPwaInstallListener();

    expect(addSpy).not.toHaveBeenCalled();
  });
});
