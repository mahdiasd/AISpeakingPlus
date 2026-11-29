import type { Announcement } from '../models/announcement.js';

export interface AnnouncementRepository {
  getActiveAnnouncement(): Promise<Announcement | null>;
  isAnnouncementSuppressed(announcementId: string): boolean;
  suppressAnnouncement(announcementId: string, durationHours: number): void;
}
