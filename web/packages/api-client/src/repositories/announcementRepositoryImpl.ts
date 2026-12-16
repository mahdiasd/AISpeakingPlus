import type { Announcement } from '@aispeaking/domain/models/announcement';
import type { AnnouncementRepository } from '@aispeaking/domain/repositories/announcementRepository';
import type { AnnouncementApi } from '../api/announcementApi.js';
import { mapAnnouncementDtoToDomain } from '../mappers/announcementMapper.js';
import { resolveMediaUrl } from '../http/mediaUrl.js';
import type { StorageAdapter } from '../storage/storageAdapter.js';
import { StorageKeys } from '../storage/storageKeys.js';

const MS_PER_HOUR = 60 * 60 * 1000;

export class AnnouncementRepositoryImpl implements AnnouncementRepository {
  constructor(
    private readonly announcementApi: AnnouncementApi,
    private readonly storage: StorageAdapter,
    private readonly now: () => number = Date.now,
    private readonly mediaBaseUrl = '',
  ) {}

  async getActiveAnnouncement(): Promise<Announcement | null> {
    try {
      const result = await this.announcementApi.getActiveAnnouncement();
      if (!result.ok || result.data === null) {
        return null;
      }
      const mapped = mapAnnouncementDtoToDomain(result.data);
      return {
        ...mapped,
        imageUrl: resolveMediaUrl(mapped.imageUrl, this.mediaBaseUrl),
      };
    } catch {
      return null;
    }
  }

  isAnnouncementSuppressed(announcementId: string): boolean {
    const key = `${StorageKeys.ANNOUNCEMENT_SUPPRESS_PREFIX}${announcementId}`;
    const raw = this.storage.getItem(key);
    if (!raw) return false;

    const expiresAt = Number(raw);
    if (!Number.isFinite(expiresAt) || expiresAt <= 0) {
      return false;
    }

    return this.now() < expiresAt;
  }

  suppressAnnouncement(announcementId: string, durationHours: number): void {
    const key = `${StorageKeys.ANNOUNCEMENT_SUPPRESS_PREFIX}${announcementId}`;
    const expiresAt = this.now() + durationHours * MS_PER_HOUR;
    this.storage.setItem(key, String(expiresAt));
  }
}
