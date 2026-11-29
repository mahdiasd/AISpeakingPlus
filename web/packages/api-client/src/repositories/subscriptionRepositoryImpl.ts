import type { DataResult } from '@aispeaking/domain/models/dataResult';
import { errResult, okResult } from '@aispeaking/domain/models/dataResult';
import type { SubscriptionStatus } from '@aispeaking/domain/models/subscription';
import type { SubscriptionRepository } from '@aispeaking/domain/repositories/subscriptionRepository';
import type { SubscriptionApi } from '../api/subscriptionApi.js';
import { mapSubscriptionStatusDtoToDomain } from '../mappers/subscriptionMapper.js';

export class SubscriptionRepositoryImpl implements SubscriptionRepository {
  constructor(private readonly subscriptionApi: SubscriptionApi) {}

  async getSubscriptionStatus(): Promise<DataResult<SubscriptionStatus>> {
    const result = await this.subscriptionApi.getSubscriptionStatus();
    if (!result.ok) {
      return errResult(result.error);
    }
    return okResult(mapSubscriptionStatusDtoToDomain(result.data), result.message);
  }
}
