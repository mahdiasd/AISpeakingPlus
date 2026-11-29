import type { DataResult } from '@aispeaking/domain/models/dataResult';
import type { AnnouncementDto } from '../dto/announcementDto.js';
import type { HttpClient } from '../http/httpClient.js';

export class AnnouncementApi {
  constructor(private readonly client: HttpClient) {}

  getActiveAnnouncement(): Promise<DataResult<AnnouncementDto | null>> {
    return this.client.getNullable<AnnouncementDto>('/api/announcements/active', {
      skipAuth: true,
    });
  }
}
