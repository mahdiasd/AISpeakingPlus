import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createAppError } from '@aispeaking/domain/models/error';
import { errResult, okResult } from '@aispeaking/domain/models/dataResult';
import type {
  JourneyLeaderboard,
  LeaderboardEntry,
} from '@aispeaking/domain/models/leaderboard';
import type { GetJourneyLeaderboardUseCase } from '@aispeaking/domain/usecases/leaderboardUseCases';
import { LeaderboardScreen } from '../LeaderboardScreen.js';
import {
  useLeaderboardController,
  type UseLeaderboardControllerDeps,
} from '../useLeaderboardController.js';

function makeEntry(rank: number, overrides: Partial<LeaderboardEntry> = {}): LeaderboardEntry {
  return {
    rank,
    userId: `user-${rank}`,
    displayName: `Learner ${rank}`,
    avatarUrl: null,
    totalStars: 120 - rank,
    completedStages: 12 - rank,
    ...overrides,
  };
}

function makeLeaderboard(
  items: readonly LeaderboardEntry[],
  currentUserRank: LeaderboardEntry | null = null,
): JourneyLeaderboard {
  return { currentUserRank, items, page: 1, pageSize: 50, totalCount: items.length };
}

function createDeps(execute: ReturnType<typeof vi.fn>, overrides: Partial<UseLeaderboardControllerDeps> = {}) {
  const onEffect = vi.fn();
  const onAnalyticsEvent = vi.fn();
  const deps: UseLeaderboardControllerDeps = {
    getJourneyLeaderboardUseCase: { execute } as unknown as GetJourneyLeaderboardUseCase,
    onEffect,
    onAnalyticsEvent,
    ...overrides,
  };
  return { deps, onEffect, onAnalyticsEvent };
}

function Harness({ deps }: { readonly deps: UseLeaderboardControllerDeps }) {
  const { uiState, processIntent } = useLeaderboardController(deps);
  return <LeaderboardScreen uiState={uiState} onIntent={processIntent} />;
}

describe('LeaderboardScreen', () => {
  it('renders the Top-3 podium and Rank 4+ list for authenticated learners ranked in the Top 3 (no standing bar)', async () => {
    const items = [
      makeEntry(1, { displayName: 'Ali_2026', avatarUrl: 'avatar_g5' }),
      makeEntry(2, { displayName: 'Sara' }),
      makeEntry(3, { displayName: 'Reza' }),
      makeEntry(4, { displayName: 'Mina' }),
      makeEntry(5, { displayName: 'Kian' }),
    ];
    const execute = vi.fn().mockResolvedValue(okResult(makeLeaderboard(items, items[0] ?? null)));
    const { deps } = createDeps(execute);

    render(<Harness deps={deps} />);

    await waitFor(() => {
      expect(screen.getByText('Mina')).toBeInTheDocument();
    });

    // Header + podium + list
    expect(screen.getByText('جدول برترین‌ها')).toBeInTheDocument();
    expect(screen.getByText('Ali_2026')).toBeInTheDocument();
    expect(screen.getByText('Sara')).toBeInTheDocument();
    expect(screen.getByText('Reza')).toBeInTheDocument();
    expect(screen.getByText('Kian')).toBeInTheDocument();
    expect(screen.getByTestId('leaderboard-row-user-5')).toBeInTheDocument();

    // Current user is inside the Top 3 -> standing bar hidden
    expect(screen.queryByTestId('leaderboard-standing-bar')).not.toBeInTheDocument();

    expect(execute).toHaveBeenCalledWith(1, 50);
  });

  it('shows the sticky standing bar and highlights the row only when the current user ranks outside the Top 3', async () => {
    const items = [
      makeEntry(1),
      makeEntry(2),
      makeEntry(3),
      makeEntry(4, { userId: 'me', displayName: 'Me Learner', totalStars: 40, completedStages: 8 }),
    ];
    const currentUserRank = makeEntry(4, {
      userId: 'me',
      displayName: 'Me Learner',
      totalStars: 40,
      completedStages: 8,
    });
    const execute = vi.fn().mockResolvedValue(okResult(makeLeaderboard(items, currentUserRank)));
    const { deps } = createDeps(execute);

    render(<Harness deps={deps} />);

    await waitFor(() => {
      expect(screen.getByTestId('leaderboard-standing-bar')).toBeInTheDocument();
    });

    expect(screen.getByText('جایگاه تو')).toBeInTheDocument();
    expect(screen.getByText(/رتبه ۴ مسافران/)).toBeInTheDocument();
    expect(screen.getByText('تو')).toBeInTheDocument();
    expect(screen.getByTestId('leaderboard-row-me').className).toContain('is-current-user');
  });

  it('hides the standing bar in guest mode (currentUserRank is null) and still renders rankings cleanly', async () => {
    const items = [makeEntry(1), makeEntry(2), makeEntry(3), makeEntry(4)];
    const execute = vi.fn().mockResolvedValue(okResult(makeLeaderboard(items, null)));
    const { deps } = createDeps(execute);

    render(<Harness deps={deps} />);

    await waitFor(() => {
      expect(screen.getByText('Learner 4')).toBeInTheDocument();
    });

    expect(screen.queryByTestId('leaderboard-standing-bar')).not.toBeInTheDocument();
    expect(screen.queryByText('جایگاه تو')).not.toBeInTheDocument();
  });

  it('renders 0/1/2/3+ entries gracefully (empty state + podium placeholders)', async () => {
    const emptyExecute = vi.fn().mockResolvedValue(okResult(makeLeaderboard([], null)));
    const emptyDeps = createDeps(emptyExecute).deps;
    const { unmount } = render(<Harness deps={emptyDeps} />);
    await waitFor(() => {
      expect(screen.getByText(/اولین مرحله را کامل کن/)).toBeInTheDocument();
    });
    unmount();

    // Two entries: Gold + Silver present, Bronze slot is a placeholder.
    const twoExecute = vi
      .fn()
      .mockResolvedValue(okResult(makeLeaderboard([makeEntry(1), makeEntry(2)], null)));
    render(<Harness deps={createDeps(twoExecute).deps} />);
    await waitFor(() => {
      expect(screen.getByText('Learner 1')).toBeInTheDocument();
    });
    expect(screen.getByText('Learner 2')).toBeInTheDocument();
    expect(screen.getByText('هنوز خالی')).toBeInTheDocument();
    expect(
      screen.getByText('رتبه‌های بعدی با پیوستن مسافران جدید تکمیل می‌شوند. برای حفظ جایگاهت مراحل را ادامه بده!'),
    ).toBeInTheDocument();
  });

  it('shows a Persian error state with a retry button that refetches', async () => {
    const execute = vi
      .fn()
      .mockResolvedValueOnce(errResult(createAppError('NETWORK_UNAVAILABLE', 'خطای شبکه آزمایشی')))
      .mockResolvedValueOnce(okResult(makeLeaderboard([makeEntry(1)], null)));
    const { deps } = createDeps(execute);

    render(<Harness deps={deps} />);

    await waitFor(() => {
      expect(screen.getByText('خطای شبکه آزمایشی')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'تلاش دوباره' }));

    await waitFor(() => {
      expect(screen.getByText('Learner 1')).toBeInTheDocument();
    });
    expect(execute).toHaveBeenCalledTimes(2);
  });

  it('isolates learner display names with dir=ltr + unicode-bidi isolate and wires header controls', async () => {
    const items = [
      makeEntry(1, { displayName: 'John Smith' }),
      makeEntry(2, { displayName: 'Sara' }),
      makeEntry(3, { displayName: 'Reza' }),
      makeEntry(4, { displayName: 'Mina Kahn' }),
    ];
    const execute = vi.fn().mockResolvedValue(okResult(makeLeaderboard(items, null)));
    const { deps, onEffect, onAnalyticsEvent } = createDeps(execute);

    render(<Harness deps={deps} />);

    await waitFor(() => {
      expect(screen.getByText('John Smith')).toBeInTheDocument();
    });

    for (const node of screen.getAllByText('John Smith')) {
      expect(node.getAttribute('dir')).toBe('ltr');
      expect(node.style.unicodeBidi).toBe('isolate');
    }

    // Back button -> NAVIGATE_BACK
    fireEvent.click(screen.getByRole('button', { name: 'بازگشت' }));
    expect(onEffect).toHaveBeenCalledWith({ type: 'NAVIGATE_BACK' });

    // Refresh button -> REFRESH + analytics
    fireEvent.click(screen.getByRole('button', { name: 'بروزرسانی جدول رده‌بندی' }));
    await waitFor(() => {
      expect(execute).toHaveBeenCalledTimes(2);
    });
    expect(onAnalyticsEvent).toHaveBeenCalledWith('leaderboard_opened');
  });

  it('shows the loading indicator before the first response resolves', async () => {
    let resolveLoad!: (value: ReturnType<typeof okResult<JourneyLeaderboard>>) => void;
    const pending = new Promise<ReturnType<typeof okResult<JourneyLeaderboard>>>((resolve) => {
      resolveLoad = resolve;
    });
    const execute = vi.fn().mockReturnValueOnce(pending);
    const { deps } = createDeps(execute);

    render(<Harness deps={deps} />);

    expect(screen.getByText('در حال بارگذاری جدول برترین‌ها…')).toBeInTheDocument();

    await act(async () => {
      resolveLoad(okResult(makeLeaderboard([makeEntry(1)], null)));
    });

    await waitFor(() => {
      expect(screen.getByText('Learner 1')).toBeInTheDocument();
    });
  });
});
