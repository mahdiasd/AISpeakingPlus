import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { okResult } from '@aispeaking/domain/models/dataResult';
import type { DetailedUserProfile, UpdateProfileInput } from '@aispeaking/domain/models/userProfile';
import type {
  GetThemeModeUseCase,
  GetUserProfileUseCase,
  LogoutUseCase,
  SetThemeModeUseCase,
  UpdateUserProfileUseCase,
} from '@aispeaking/domain';
import { ProfileScreen } from '../ProfileScreen.js';
import { useProfileController, type UseProfileControllerDeps } from '../useProfileController.js';

function guestProfile(overrides: Partial<DetailedUserProfile> = {}): DetailedUserProfile {
  return {
    id: 'guest',
    phoneNumber: '',
    nickName: '',
    firstName: null,
    lastName: null,
    avatar: 'avatar_g1',
    score: 0,
    totalStars: 5,
    completedStagesCount: 2,
    languageLevel: 'A1',
    isGuest: true,
    subscription: {
      isSubscriber: false,
      planType: null,
      planTitleFa: null,
      startedAt: null,
      expiresAt: null,
      remainingDays: 0,
    },
    ...overrides,
  };
}

function authProfile(overrides: Partial<DetailedUserProfile> = {}): DetailedUserProfile {
  return guestProfile({
    id: 'u-1',
    phoneNumber: '09152413498',
    nickName: 'Sara',
    firstName: 'Sara',
    lastName: 'Karimi',
    avatar: 'avatar_g3',
    totalStars: 9,
    completedStagesCount: 4,
    score: 120,
    languageLevel: 'B2',
    isGuest: false,
    subscription: {
      isSubscriber: true,
      planType: 'PLUS',
      planTitleFa: 'PLUS',
      startedAt: '2026-11-01T00:00:00Z',
      expiresAt: '2026-12-01T00:00:00Z',
      remainingDays: 10,
    },
    ...overrides,
  });
}

interface HarnessSetup {
  readonly deps: UseProfileControllerDeps;
  readonly onEffect: ReturnType<typeof vi.fn>;
  readonly onAnalyticsEvent: ReturnType<typeof vi.fn>;
  readonly updateExecute: ReturnType<typeof vi.fn>;
  readonly setThemeExecute: ReturnType<typeof vi.fn>;
  readonly logoutExecute: ReturnType<typeof vi.fn>;
}

function createHarness(
  profile: DetailedUserProfile,
  overrides: Partial<UpdateProfileInput> = {},
): HarnessSetup {
  const onEffect = vi.fn();
  const onAnalyticsEvent = vi.fn();
  const updateExecute = vi.fn(async (input: UpdateProfileInput) =>
    okResult(guestProfile({ ...profile, ...overrides, ...input, isGuest: profile.isGuest })),
  );
  const setThemeExecute = vi.fn();
  const logoutExecute = vi.fn(async () => okResult(undefined));

  const deps: UseProfileControllerDeps = {
    getUserProfileUseCase: {
      execute: vi.fn(async () => okResult(profile)),
    } as unknown as GetUserProfileUseCase,
    updateUserProfileUseCase: {
      execute: updateExecute,
    } as unknown as UpdateUserProfileUseCase,
    getThemeModeUseCase: {
      execute: vi.fn(() => 'system'),
    } as unknown as GetThemeModeUseCase,
    setThemeModeUseCase: {
      execute: setThemeExecute,
    } as unknown as SetThemeModeUseCase,
    logoutUseCase: {
      execute: logoutExecute,
    } as unknown as LogoutUseCase,
    onEffect,
    onAnalyticsEvent,
  };

  return { deps, onEffect, onAnalyticsEvent, updateExecute, setThemeExecute, logoutExecute };
}

function Harness({ deps }: { readonly deps: UseProfileControllerDeps }) {
  const { uiState, processIntent } = useProfileController(deps);
  return <ProfileScreen uiState={uiState} onIntent={processIntent} />;
}

async function renderLoaded(deps: UseProfileControllerDeps) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: 60_000 } },
  });
  render(
    <QueryClientProvider client={queryClient}>
      <Harness deps={deps} />
    </QueryClientProvider>,
  );
  await waitFor(() => {
    expect(screen.queryByText('در حال دریافت اطلاعات کاربر…')).not.toBeInTheDocument();
  });
}

describe('ProfileScreen — guest mode', () => {
  afterEach(() => {
    cleanup();
  });

  it('renders the guest banner, local stats, theme + story + support cards without a sign-out button', async () => {
    const { deps } = createHarness(guestProfile());
    await renderLoaded(deps);

    expect(screen.getByText('ذخیره همیشگی پیشرفت و مراحل')).toBeInTheDocument();
    expect(screen.getByText('حالت مهمان')).toBeInTheDocument();
    expect(screen.getByText('پشتیبانی و ارتباط با ما')).toBeInTheDocument();
    expect(screen.getByText('ظاهر برنامه')).toBeInTheDocument();
    expect(screen.getByText('داستان بازی (ویدیوی افتتاحیه)')).toBeInTheDocument();
    expect(screen.getByText('۵')).toBeInTheDocument();
    expect(screen.queryByText('خروج از حساب کاربری')).not.toBeInTheDocument();
  });

  it('routes guest avatar/name edits to the login screen', async () => {
    const { deps, onEffect } = createHarness(guestProfile());
    await renderLoaded(deps);

    fireEvent.click(screen.getByRole('button', { name: 'ویرایش نام' }));
    expect(onEffect).toHaveBeenCalledWith({ type: 'NAVIGATE_TO_LOGIN' });
    expect(screen.queryByText('ویرایش نام کاربری')).not.toBeInTheDocument();
  });

  it('still persists theme changes locally for guests', async () => {
    const { deps, setThemeExecute } = createHarness(guestProfile());
    await renderLoaded(deps);

    fireEvent.click(screen.getByRole('radio', { name: 'تاریک' }));
    expect(setThemeExecute).toHaveBeenCalledWith('dark');
  });
});

describe('ProfileScreen — authenticated user', () => {
  afterEach(() => {
    cleanup();
  });

  it('renders subscription, phone pill and the destructive sign-out button', async () => {
    const { deps } = createHarness(authProfile());
    await renderLoaded(deps);

    expect(screen.getByText('PLUS')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /خروج از حساب کاربری/ })).toBeInTheDocument();
    expect(screen.queryByText('ذخیره همیشگی پیشرفت و مراحل')).not.toBeInTheDocument();
  });

  it('validates nickname length before saving', async () => {
    const { deps, updateExecute } = createHarness(authProfile());
    await renderLoaded(deps);

    fireEvent.click(screen.getByRole('button', { name: 'ویرایش نام' }));

    const input = await screen.findByLabelText('نام یا نام مستعار');
    fireEvent.change(input, { target: { value: 'A' } });
    fireEvent.click(screen.getByRole('button', { name: 'ذخیره تغییرات' }));

    expect(updateExecute).not.toHaveBeenCalled();
    expect(screen.getByText('نام مستعار باید بین ۲ تا ۵۰ نویسه باشد')).toBeInTheDocument();

    fireEvent.change(input, { target: { value: '  NewName  ' } });
    fireEvent.click(screen.getByRole('button', { name: 'ذخیره تغییرات' }));

    expect(updateExecute).toHaveBeenCalledWith({ nickName: 'NewName' });
  });

  it('opens the avatar picker and saves the selected avatar', async () => {
    const { deps, updateExecute } = createHarness(authProfile());
    await renderLoaded(deps);

    fireEvent.click(screen.getByRole('button', { name: 'ویرایش تصویر پروفایل' }));
    expect(await screen.findByText('انتخاب تصویر پروفایل')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('option', { name: 'B-3' }));
    await waitFor(() => expect(updateExecute).toHaveBeenCalledWith({ avatar: 'avatar_b3' }));
  });

  it('selects a CEFR level from the bottom sheet', async () => {
    const { deps, updateExecute } = createHarness(authProfile());
    await renderLoaded(deps);

    fireEvent.click(screen.getByRole('button', { name: 'تغییر سطح زبان انگلیسی' }));
    expect(await screen.findByText('سطح زبانت چیه؟')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'سطح B1' }));
    await waitFor(() => expect(updateExecute).toHaveBeenCalledWith({ languageLevel: 'B1' }));
  });

  it('opens the support dialog from the support card', async () => {
    const { deps } = createHarness(authProfile());
    await renderLoaded(deps);

    fireEvent.click(screen.getByRole('button', { name: 'پشتیبانی و ارتباط با ما' }));
    expect(await screen.findByText('ارتباط با پشتیبانی')).toBeInTheDocument();
  });

  it('confirms the placement test intro and emits a navigation effect', async () => {
    const { deps, onEffect } = createHarness(authProfile());
    await renderLoaded(deps);

    fireEvent.click(screen.getByRole('button', { name: 'آزمون تعیین سطح انگلیسی' }));
    expect(await screen.findByText('شروع آزمون')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'شروع آزمون' }));
    expect(onEffect).toHaveBeenCalledWith({ type: 'NAVIGATE_TO_PLACEMENT_TEST' });
  });

  it('replays the intro story video', async () => {
    const { deps, onEffect } = createHarness(authProfile());
    await renderLoaded(deps);

    fireEvent.click(screen.getByRole('button', { name: 'تماشای ویدیوی افتتاحیه' }));
    expect(onEffect).toHaveBeenCalledWith({ type: 'NAVIGATE_TO_INTRO_VIDEO' });
  });

  it('signs out through the confirmation dialog and navigates to login', async () => {
    const { deps, onEffect, logoutExecute, onAnalyticsEvent } = createHarness(authProfile());
    await renderLoaded(deps);

    fireEvent.click(screen.getByRole('button', { name: /خروج از حساب کاربری/ }));
    expect(await screen.findByText('می‌خوای از حساب خارج بشی؟')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'آره، خارج شو' }));

    await waitFor(() => expect(logoutExecute).toHaveBeenCalledTimes(1));
    expect(onAnalyticsEvent).toHaveBeenCalledWith('logout', {});
    expect(onEffect).toHaveBeenCalledWith({ type: 'NAVIGATE_TO_LOGIN' });
  });

  it('navigates back from the top bar', async () => {
    const { deps, onEffect } = createHarness(authProfile());
    await renderLoaded(deps);

    fireEvent.click(screen.getByRole('button', { name: 'بازگشت' }));
    expect(onEffect).toHaveBeenCalledWith({ type: 'NAVIGATE_BACK' });
  });
});
