import { describe, expect, it, vi } from 'vitest';
import { act, renderHook, waitFor } from '@testing-library/react';
import { okResult } from '@aispeaking/domain';
import { useSplashController, type SplashDependencies } from '../useSplashController.js';

function createDeps(overrides: Partial<SplashDependencies> = {}): SplashDependencies {
  return {
    getAppConfigUseCase: {
      execute: vi.fn(async () =>
        okResult({
          update: {
            forceVersion: 10,
            lastVersion: 11,
            suggestVersion: 11,
            link: 'https://cafebazaar.ir/app/ir.aispeaking',
            message: 'نسخه جدید منتشر شد',
          },
          welcomeMessage: null,
          tokenAlive: true,
          isNonIranIp: false,
        }),
      ),
    } as unknown as SplashDependencies['getAppConfigUseCase'],
    checkAuthStatusUseCase: {
      execute: vi.fn(async () => ({ status: 'guest' as const })),
    } as unknown as SplashDependencies['checkAuthStatusUseCase'],
    hasSeenIntroVideoUseCase: {
      execute: vi.fn(() => true),
    } as unknown as SplashDependencies['hasSeenIntroVideoUseCase'],
    getActiveAnnouncementUseCase: {
      execute: vi.fn(async () => null),
    } as unknown as SplashDependencies['getActiveAnnouncementUseCase'],
    suppressAnnouncementUseCase: {
      execute: vi.fn(),
    } as unknown as SplashDependencies['suppressAnnouncementUseCase'],
    splashDelayMs: 0,
    onEffect: vi.fn(),
    ...overrides,
  };
}

describe('useSplashController', () => {
  it('blocks navigation and opens force update dialog when appVersionCode < forceVersion', async () => {
    const onEffect = vi.fn();
    const deps = createDeps({
      appVersionCode: 11,
      getAppConfigUseCase: {
        execute: vi.fn(async () =>
          okResult({
            update: {
              forceVersion: 12,
              lastVersion: 12,
              suggestVersion: 12,
              link: 'https://cafebazaar.ir/app/ir.aispeaking',
              message: 'آپدیت اجباری',
            },
            welcomeMessage: null,
            tokenAlive: true,
            isNonIranIp: false,
          }),
        ),
      } as unknown as SplashDependencies['getAppConfigUseCase'],
      onEffect,
    });

    const { result } = renderHook(() => useSplashController(deps));
    await waitFor(() => expect(result.current.uiState.isLoading).toBe(false));

    expect(result.current.uiState.showUpdateDialog).toBe('force');
    expect(onEffect).not.toHaveBeenCalled();

    act(() => result.current.processIntent({ type: 'ACCEPT_UPDATE' }));
    expect(onEffect).toHaveBeenCalledWith({
      type: 'OPEN_URL',
      url: 'https://cafebazaar.ir/app/ir.aispeaking',
    });
    // Force update keeps the dialog open and blocks dismissal
    act(() => result.current.processIntent({ type: 'DISMISS_UPDATE' }));
    expect(result.current.uiState.showUpdateDialog).toBe('force');
    expect(onEffect).toHaveBeenCalledTimes(1);
  });

  it('shows suggest update dialog and navigates to main when dismissed', async () => {
    const onEffect = vi.fn();
    const deps = createDeps({
      appVersionCode: 11,
      marketStoreUrl: 'https://myket.ir/app/ir.aispeaking',
      getAppConfigUseCase: {
        execute: vi.fn(async () =>
          okResult({
            update: {
              forceVersion: 10,
              lastVersion: 12,
              suggestVersion: 12,
              link: '',
              message: '',
            },
            welcomeMessage: null,
            tokenAlive: true,
            isNonIranIp: false,
          }),
        ),
      } as unknown as SplashDependencies['getAppConfigUseCase'],
      onEffect,
    });

    const { result } = renderHook(() => useSplashController(deps));
    await waitFor(() => expect(result.current.uiState.isLoading).toBe(false));

    expect(result.current.uiState.showUpdateDialog).toBe('suggest');
    expect(onEffect).not.toHaveBeenCalled();

    act(() => result.current.processIntent({ type: 'DISMISS_UPDATE' }));
    expect(result.current.uiState.showUpdateDialog).toBeNull();
    expect(onEffect).toHaveBeenCalledWith({ type: 'NAVIGATE_TO_MAIN', user: null });
  });
});
