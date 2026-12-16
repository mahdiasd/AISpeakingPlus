import type {
  BillingGateway,
  BillingPurchaseOutcome,
  BillingPurchaseRequest,
  CreateDirectCheckoutUseCase,
} from '@aispeaking/domain';

export class DirectWebBillingGateway implements BillingGateway {
  readonly market = 'DIRECT_WEB' as const;

  constructor(private readonly createDirectCheckoutUseCase: CreateDirectCheckoutUseCase) {}

  async purchase(request: BillingPurchaseRequest): Promise<BillingPurchaseOutcome> {
    const result = await this.createDirectCheckoutUseCase.execute(
      request.plan.id,
      request.promoCode,
    );
    if (result.ok) {
      return { status: 'redirect', url: result.data.paymentUrl };
    }
    if (result.error.kind === 'UNAUTHORIZED') {
      return { status: 'unauthorized' };
    }
    return {
      status: 'error',
      message: result.error.message || 'خطا در برقراری ارتباط با درگاه پرداخت مستقیم',
    };
  }
}
