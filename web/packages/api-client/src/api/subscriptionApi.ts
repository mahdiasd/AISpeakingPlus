import type { DataResult } from '@aispeaking/domain/models/dataResult';
import type { SubscriptionStatusResponseDto } from '../dto/subscriptionDto.js';
import type { HttpClient } from '../http/httpClient.js';

export class SubscriptionApi {
  constructor(private readonly http: HttpClient) {}

  async getSubscriptionStatus(): Promise<DataResult<SubscriptionStatusResponseDto>> {
    return this.http.get<SubscriptionStatusResponseDto>('/api/v2/subscriptions/status');
  }
}
