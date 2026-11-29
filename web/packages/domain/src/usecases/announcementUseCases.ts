import type { Announcement } from '../models/announcement.js';
import type { AnnouncementRepository } from '../repositories/announcementRepository.js';

export class GetActiveAnnouncementUseCase {
  constructor(private readonly announcementRepository: AnnouncementRepository) {}

  async execute(): Promise<Announcement | null> {
    const active = await this.announcementRepository.getActiveAnnouncement();
    if (active === null) {
      return null;
    }

    // Blocking announcements can never be suppressed
    if (active.isBlocking) {
      return active;
    }

    if (this.announcementRepository.isAnnouncementSuppressed(active.id)) {
      return null;
    }

    return active;
  }
}

export class SuppressAnnouncementUseCase {
  constructor(private readonly announcementRepository: AnnouncementRepository) {}

  execute(announcementId: string, durationHours = 24): void {
    this.announcementRepository.suppressAnnouncement(announcementId, durationHours);
  }
}
