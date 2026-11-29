import type { DataResult } from '../models/dataResult.js';
import type { AccessTier } from '../models/stage.js';
import type { SubscriptionStatus } from '../models/subscription.js';
import type { AuthRepository } from '../repositories/authRepository.js';
import type { SubscriptionRepository } from '../repositories/subscriptionRepository.js';

export class GetCurrentAccessTierUseCase {
  constructor(
    private readonly authRepository: AuthRepository,
    private readonly subscriptionRepository: SubscriptionRepository,
  ) {}

  async execute(): Promise<AccessTier> {
    const token = await this.authRepository.getToken();
    if (!token || token.trim().length === 0) {
      return 'GUEST';
    }

    const subResult = await this.subscriptionRepository.getSubscriptionStatus();
    if (subResult.ok && subResult.data.isSubscriber) {
      return 'SUBSCRIBER';
    }

    if (!subResult.ok && subResult.error.kind === 'UNAUTHORIZED') {
      await this.authRepository.clearSession();
      return 'GUEST';
    }

    return 'REGISTERED_FREE';
  }
}

export class CheckSubscriptionStatusUseCase {
  constructor(private readonly subscriptionRepository: SubscriptionRepository) {}

  async execute(): Promise<DataResult<SubscriptionStatus>> {
    return this.subscriptionRepository.getSubscriptionStatus();
  }
}
