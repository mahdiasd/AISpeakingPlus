import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { Announcement } from '@aispeaking/domain/models/announcement';
import type { AppConfig } from '@aispeaking/domain/models/config';
import { errResult, okResult } from '@aispeaking/domain/models/dataResult';
import { createAppError } from '@aispeaking/domain/models/error';
import type {
  GetActiveAnnouncementUseCase,
  SuppressAnnouncementUseCase,
} from '@aispeaking/domain/usecases/announcementUseCases';
import type {
  CheckAuthStatusUseCase,
  HasSeenIntroVideoUseCase,
} from '@aispeaking/domain/usecases/authUseCases';
import type { GetAppConfigUseCase } from '@aispeaking/domain/usecases/configUseCases';
import { SplashScreen } from '../SplashScreen.js';
import {
  useSplashController,
  type SplashDependencies,
} from '../useSplashController.js';

const SAMPLE_CONFIG: AppConfig = {
  update: {
    forceVersion: 10,
    lastVersion: 10,
    suggestVersion: 10,
    link: 'https://cafebazaar.ir/app/ir.aispeaking',
    message: 'بروزرسانی',
  },
  welcomeMessage: null,
  tokenAlive: true,
};

function createDeps(overrides: Partial<SplashDependencies> = {}): SplashDependencies {
  return {
    getAppConfigUseCase: {
      execute: vi.fn(async () => okResult(SAMPLE_CONFIG)),
    } as unknown as GetAppConfigUseCase,
    checkAuthStatusUseCase: {
      execute: vi.fn(async () => ({ status: 'unauthenticated' as const })),
    } as unknown as CheckAuthStatusUseCase,
    hasSeenIntroVideoUseCase: {
      execute: vi.fn(() => false),
    } as unknown as HasSeenIntroVideoUseCase,
    getActiveAnnouncementUseCase: {
      execute: vi.fn(async () => null),
    } as unknown as GetActiveAnnouncementUseCase,
    suppressAnnouncementUseCase: {
      execute: vi.fn(),
    } as unknown as SuppressAnnouncementUseCase,
    splashDelayMs: 0,
    onEffect: vi.fn(),
    ...overrides,
  };
}

function SplashHarness({ deps }: { deps: SplashDependencies }) {
  const { uiState, processIntent } = useSplashController(deps);
  return <SplashScreen uiState={uiState} onIntent={processIntent} />;
}

describe('Splash feature (MVI)', () => {
  it('navigates to intro video for first-time user when config succeeds', async () => {
    const onEffect = vi.fn();
    const deps = createDeps({ onEffect });

    render(<SplashHarness deps={deps} />);

    expect(screen.getByText('AI Speaking Plus')).toBeInTheDocument();
    expect(screen.getByText('مکالمه انگلیسی، مثل یک ماجراجویی')).toBeInTheDocument();

    await waitFor(() => {
      expect(onEffect).toHaveBeenCalledWith({ type: 'NAVIGATE_TO_INTRO_VIDEO' });
    });
  });

  it('navigates to main for returning user', async () => {
    const onEffect = vi.fn();
    const deps = createDeps({
      hasSeenIntroVideoUseCase: {
        execute: vi.fn(() => true),
      } as unknown as HasSeenIntroVideoUseCase,
      onEffect,
    });

    render(<SplashHarness deps={deps} />);

    await waitFor(() => {
      expect(onEffect).toHaveBeenCalledWith({ type: 'NAVIGATE_TO_MAIN', user: null });
    });
  });

  it('shows error card with Retry and SupportDialog when config fails, then recovers on Retry', async () => {
    const onEffect = vi.fn();
    const configExecute = vi
      .fn()
      .mockResolvedValueOnce(
        errResult(createAppError('NETWORK_UNAVAILABLE', 'خطا در اتصال به سرور')),
      )
      .mockResolvedValueOnce(okResult(SAMPLE_CONFIG));

    const deps = createDeps({
      getAppConfigUseCase: {
        execute: configExecute,
      } as unknown as GetAppConfigUseCase,
      onEffect,
    });

    render(<SplashHarness deps={deps} />);

    await waitFor(() => {
      expect(screen.getByText('اتصال برقرار نشد')).toBeInTheDocument();
    });
    expect(screen.getByText('خطا در اتصال به سرور')).toBeInTheDocument();

    // Open support dialog
    fireEvent.click(screen.getByText('ارتباط با پشتیبانی'));
    expect(screen.getByText('تلگرام (Telegram)')).toBeInTheDocument();
    fireEvent.click(screen.getByText('بستن'));

    // Retry
    await act(async () => {
      fireEvent.click(screen.getByText('تلاش دوباره'));
    });

    await waitFor(() => {
      expect(onEffect).toHaveBeenCalledWith({ type: 'NAVIGATE_TO_INTRO_VIDEO' });
    });
  });

  it('renders AnnouncementDialog and supports 24h suppression before navigating', async () => {
    const onEffect = vi.fn();
    const suppressExecute = vi.fn();
    const announcement: Announcement = {
      id: 'ann-99',
      title: 'اطلاعیه مهم',
      message: 'پیام اطلاعیه.',
      type: 'INFO',
      imageUrl: null,
      isBlocking: false,
      isActive: true,
      primaryButtonText: 'فهمیدم',
      primaryButtonAction: 'CLOSE',
      primaryButtonValue: null,
      secondaryButtonText: null,
      secondaryButtonAction: null,
      secondaryButtonValue: null,
      createdAt: '',
      updatedAt: '',
    };

    const deps = createDeps({
      getActiveAnnouncementUseCase: {
        execute: vi.fn(async () => announcement),
      } as unknown as GetActiveAnnouncementUseCase,
      suppressAnnouncementUseCase: {
        execute: suppressExecute,
      } as unknown as SuppressAnnouncementUseCase,
      onEffect,
    });

    render(<SplashHarness deps={deps} />);

    await waitFor(() => {
      expect(screen.getByText('اطلاعیه مهم')).toBeInTheDocument();
    });
    expect(onEffect).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.click(screen.getByText('فهمیدم'));

    expect(suppressExecute).toHaveBeenCalledWith('ann-99', 24);
    expect(onEffect).toHaveBeenCalledWith({ type: 'NAVIGATE_TO_INTRO_VIDEO' });
  });
});
