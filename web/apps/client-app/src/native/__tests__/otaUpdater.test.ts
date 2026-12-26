import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  isCapacitorDistribution: vi.fn(() => true),
  getDistributionChannel: vi.fn(() => 'cafebazaar'),
  getAndroidVersionCode: vi.fn(() => 12),
  resolveServerUrl: vi.fn((path: string) => `https://aispeaking.ir${path}`),
  notifyAppReady: vi.fn(async () => undefined),
  current: vi.fn(async () => ({ bundle: { version: 'builtin' } })),
  download: vi.fn(async () => ({ id: 'bundle-123', version: '2.0.2' })),
  next: vi.fn(async () => undefined),
  set: vi.fn(async () => undefined),
  getInfo: vi.fn(async () => ({ build: '12' })),
}));

vi.mock('../../config/distribution.js', () => ({
  isCapacitorDistribution: mocks.isCapacitorDistribution,
  getDistributionChannel: mocks.getDistributionChannel,
  getAndroidVersionCode: mocks.getAndroidVersionCode,
  resolveServerUrl: mocks.resolveServerUrl,
}));

vi.mock('@capgo/capacitor-updater', () => ({
  CapacitorUpdater: {
    notifyAppReady: mocks.notifyAppReady,
    current: mocks.current,
    download: mocks.download,
    next: mocks.next,
    set: mocks.set,
  },
}));

vi.mock('@capacitor/app', () => ({
  App: {
    getInfo: mocks.getInfo,
  },
}));

import {
  MANDATORY_OTA_EVENT,
  OTA_UPDATE_READY_EVENT,
  __resetOtaUpdaterStateForTests,
  applyMandatoryOtaUpdate,
  applyOtaUpdate,
  checkAndStageOtaUpdate,
  notifyOtaAppReady,
} from '../otaUpdater.js';

describe('otaUpdater', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    __resetOtaUpdaterStateForTests();
    mocks.isCapacitorDistribution.mockReturnValue(true);
    mocks.getDistributionChannel.mockReturnValue('cafebazaar');
    mocks.getAndroidVersionCode.mockReturnValue(12);
    mocks.getInfo.mockResolvedValue({ build: '12' });
    mocks.current.mockResolvedValue({ bundle: { version: 'builtin' } });
    mocks.download.mockResolvedValue({ id: 'bundle-123', version: '2.0.2' });
    globalThis.fetch = vi.fn();
  });

  it('is a complete no-op on the web distribution channel', async () => {
    mocks.isCapacitorDistribution.mockReturnValue(false);
    mocks.getDistributionChannel.mockReturnValue('web');

    await notifyOtaAppReady();
    await checkAndStageOtaUpdate({ force: true });
    await applyMandatoryOtaUpdate('bundle-123');

    expect(mocks.notifyAppReady).not.toHaveBeenCalled();
    expect(globalThis.fetch).not.toHaveBeenCalled();
    expect(mocks.download).not.toHaveBeenCalled();
    expect(mocks.set).not.toHaveBeenCalled();
  });

  it('downloads non-mandatory updates silently, stages via next(), and emits optional ready event', async () => {
    const fakeWindow = new EventTarget();
    vi.stubGlobal('window', fakeWindow);
    const events: CustomEvent[] = [];
    const listener = (event: Event) => events.push(event as CustomEvent);
    fakeWindow.addEventListener(OTA_UPDATE_READY_EVENT, listener);

    vi.mocked(globalThis.fetch).mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          success: true,
          data: {
            updateAvailable: true,
            release: {
              id: 7,
              channel: 'cafebazaar',
              version: '2.0.2',
              url: 'https://aispeaking.ir/ota/cafebazaar/2.0.2.zip',
              checksum: 'a'.repeat(64),
              sizeBytes: 12345,
              mandatory: false,
              minNativeVersionCode: 12,
              releaseNotes: 'نسخه جدید',
            },
          },
        }),
        { status: 200 },
      ),
    );

    await checkAndStageOtaUpdate({ force: true });
    fakeWindow.removeEventListener(OTA_UPDATE_READY_EVENT, listener);
    vi.unstubAllGlobals();

    expect(mocks.download).toHaveBeenCalledWith({
      url: 'https://aispeaking.ir/ota/cafebazaar/2.0.2.zip',
      version: '2.0.2',
      checksum: 'a'.repeat(64),
    });
    expect(mocks.next).toHaveBeenCalledWith({ id: 'bundle-123' });
    expect(mocks.set).not.toHaveBeenCalled();
    expect(events).toHaveLength(1);
    expect(events[0]?.detail).toEqual({
      bundleId: 'bundle-123',
      version: '2.0.2',
      mandatory: false,
      releaseNotes: 'نسخه جدید',
    });

    await applyOtaUpdate('bundle-123');
    expect(mocks.set).toHaveBeenCalledWith({ id: 'bundle-123' });
  });

  it('emits mandatory and ready events instead of calling next() when mandatory is true', async () => {
    const fakeWindow = new EventTarget();
    vi.stubGlobal('window', fakeWindow);
    const mandatoryEvents: CustomEvent[] = [];
    const readyEvents: CustomEvent[] = [];
    const onMandatory = (event: Event) => mandatoryEvents.push(event as CustomEvent);
    const onReady = (event: Event) => readyEvents.push(event as CustomEvent);
    fakeWindow.addEventListener(MANDATORY_OTA_EVENT, onMandatory);
    fakeWindow.addEventListener(OTA_UPDATE_READY_EVENT, onReady);

    vi.mocked(globalThis.fetch).mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          success: true,
          data: {
            updateAvailable: true,
            release: {
              id: 8,
              channel: 'cafebazaar',
              version: '2.0.3',
              url: 'https://aispeaking.ir/ota/cafebazaar/2.0.3.zip',
              checksum: 'b'.repeat(64),
              sizeBytes: 23456,
              mandatory: true,
              minNativeVersionCode: 12,
              releaseNotes: 'اصلاح فوری',
            },
          },
        }),
        { status: 200 },
      ),
    );

    await checkAndStageOtaUpdate({ force: true });
    fakeWindow.removeEventListener(MANDATORY_OTA_EVENT, onMandatory);
    fakeWindow.removeEventListener(OTA_UPDATE_READY_EVENT, onReady);
    vi.unstubAllGlobals();

    expect(mocks.next).not.toHaveBeenCalled();
    expect(mandatoryEvents).toHaveLength(1);
    expect(readyEvents).toHaveLength(1);
    expect(readyEvents[0]?.detail).toEqual({
      bundleId: 'bundle-123',
      version: '2.0.3',
      mandatory: true,
      releaseNotes: 'اصلاح فوری',
    });

    await applyMandatoryOtaUpdate('bundle-123');
    expect(mocks.set).toHaveBeenCalledWith({ id: 'bundle-123' });
  });

  it('throttles repeated checks within the cooldown window', async () => {
    vi.mocked(globalThis.fetch).mockResolvedValue(
      new Response(JSON.stringify({ success: true, data: { updateAvailable: false, release: null } }), {
        status: 200,
      }),
    );

    await checkAndStageOtaUpdate({ force: true });
    await checkAndStageOtaUpdate();

    expect(globalThis.fetch).toHaveBeenCalledTimes(1);
  });

  it('fails silently on network or checksum errors', async () => {
    vi.mocked(globalThis.fetch).mockRejectedValueOnce(new Error('network down'));
    await expect(checkAndStageOtaUpdate({ force: true })).resolves.toBeUndefined();

    __resetOtaUpdaterStateForTests();
    vi.mocked(globalThis.fetch).mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          success: true,
          data: {
            updateAvailable: true,
            release: {
              id: 9,
              channel: 'cafebazaar',
              version: '2.0.4',
              url: 'https://aispeaking.ir/ota/cafebazaar/2.0.4.zip',
              checksum: 'c'.repeat(64),
              sizeBytes: 34567,
              mandatory: false,
              minNativeVersionCode: 12,
            },
          },
        }),
        { status: 200 },
      ),
    );
    mocks.download.mockRejectedValueOnce(new Error('checksum mismatch'));

    await expect(checkAndStageOtaUpdate({ force: true })).resolves.toBeUndefined();
    expect(mocks.next).not.toHaveBeenCalled();
  });
});
