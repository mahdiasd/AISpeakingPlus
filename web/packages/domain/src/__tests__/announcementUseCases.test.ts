import { describe, expect, it, vi } from 'vitest';
import type { Announcement } from '../models/announcement.js';
import type { AnnouncementRepository } from '../repositories/announcementRepository.js';
import {
  GetActiveAnnouncementUseCase,
  SuppressAnnouncementUseCase,
} from '../usecases/announcementUseCases.js';

function createSampleAnnouncement(overrides: Partial<Announcement> = {}): Announcement {
  return {
    id: 'ann-1',
    title: 'اطلاعیه مهم',
    message: 'نسخه جدید منتشر شد.',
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
    createdAt: '2026-11-27T00:00:00Z',
    updatedAt: '2026-11-27T00:00:00Z',
    ...overrides,
  };
}

function createMockAnnouncementRepo(
  overrides: Partial<AnnouncementRepository> = {},
): AnnouncementRepository {
  return {
    getActiveAnnouncement: vi.fn(async () => null),
    isAnnouncementSuppressed: vi.fn(() => false),
    suppressAnnouncement: vi.fn(() => {}),
    ...overrides,
  };
}

describe('AnnouncementUseCases', () => {
  it('returns null when no active announcement exists', async () => {
    const repo = createMockAnnouncementRepo();
    const useCase = new GetActiveAnnouncementUseCase(repo);

    expect(await useCase.execute()).toBeNull();
  });

  it('always returns blocking announcement even if suppressed', async () => {
    const blocking = createSampleAnnouncement({ isBlocking: true });
    const repo = createMockAnnouncementRepo({
      getActiveAnnouncement: vi.fn(async () => blocking),
      isAnnouncementSuppressed: vi.fn(() => true),
    });
    const useCase = new GetActiveAnnouncementUseCase(repo);

    expect(await useCase.execute()).toEqual(blocking);
    expect(repo.isAnnouncementSuppressed).not.toHaveBeenCalled();
  });

  it('returns null for non-blocking suppressed announcement', async () => {
    const nonBlocking = createSampleAnnouncement({ isBlocking: false });
    const repo = createMockAnnouncementRepo({
      getActiveAnnouncement: vi.fn(async () => nonBlocking),
      isAnnouncementSuppressed: vi.fn(() => true),
    });
    const useCase = new GetActiveAnnouncementUseCase(repo);

    expect(await useCase.execute()).toBeNull();
    expect(repo.isAnnouncementSuppressed).toHaveBeenCalledWith('ann-1');
  });

  it('returns non-blocking announcement when not suppressed', async () => {
    const nonBlocking = createSampleAnnouncement({ isBlocking: false });
    const repo = createMockAnnouncementRepo({
      getActiveAnnouncement: vi.fn(async () => nonBlocking),
      isAnnouncementSuppressed: vi.fn(() => false),
    });
    const useCase = new GetActiveAnnouncementUseCase(repo);

    expect(await useCase.execute()).toEqual(nonBlocking);
  });

  it('SuppressAnnouncementUseCase defaults duration to 24 hours', () => {
    const repo = createMockAnnouncementRepo();
    const useCase = new SuppressAnnouncementUseCase(repo);

    useCase.execute('ann-1');
    expect(repo.suppressAnnouncement).toHaveBeenCalledWith('ann-1', 24);

    useCase.execute('ann-2', 48);
    expect(repo.suppressAnnouncement).toHaveBeenCalledWith('ann-2', 48);
  });
});
