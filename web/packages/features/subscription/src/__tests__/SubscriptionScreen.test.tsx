import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import type { SubscriptionPlan } from '@aispeaking/domain';
import type { SubscriptionUiState } from '../SubscriptionContract.js';
import { SubscriptionScreen } from '../SubscriptionScreen.js';

const PLANS: readonly SubscriptionPlan[] = [
  {
    id: 'plan-1m',
    type: '1_MONTH',
    titleFa: 'اشتراک ۱ ماهه',
    durationDays: 30,
    priceTomans: 79_000,
    discountPercent: 39,
    originalPriceTomans: 129_000,
    badge: null,
  },
  {
    id: 'plan-3m',
    type: '3_MONTHS',
    titleFa: 'اشتراک ۳ ماهه ویژه',
    durationDays: 90,
    priceTomans: 195_000,
    discountPercent: 50,
    originalPriceTomans: 387_000,
    badge: 'محبوب‌ترین',
  },
  {
    id: 'plan-6m',
    type: '6_MONTHS',
    titleFa: 'اشتراک ۶ ماهه طلایی',
    durationDays: 180,
    priceTomans: 348_000,
    discountPercent: 55,
    originalPriceTomans: 774_000,
    badge: 'بهترین ارزش',
  },
];

function makeState(overrides: Partial<SubscriptionUiState> = {}): SubscriptionUiState {
  return {
    isLoading: false,
    plans: PLANS,
    selectedPlanId: 'plan-3m',
    currentStatus: null,
    promoCodeInput: '',
    appliedDiscountPercent: 0,
    promoBonusDays: 0,
    dynamicDiscountToken: null,
    promoFeedbackMessage: null,
    isPromoError: false,
    isPromoLoading: false,
    isPurchasing: false,
    purchaseProgressMessage: null,
    errorMessage: null,
    snackbarMessage: null,
    showRegisterSheet: false,
    isRegisterLoading: false,
    registerStep: 1,
    registerError: null,
    ...overrides,
  };
}

describe('SubscriptionScreen', () => {
  it('renders the RTL header, all 3 plans, and the 3-month ambient glow by default', () => {
    const { container } = render(<SubscriptionScreen uiState={makeState()} onIntent={vi.fn()} />);

    expect(screen.getByText('تعرفه‌های اشتراک')).toBeInTheDocument();
    expect(screen.getByTestId('plan-card-plan-1m')).toBeInTheDocument();
    expect(screen.getByTestId('plan-card-plan-3m')).toBeInTheDocument();
    expect(screen.getByTestId('plan-card-plan-6m')).toBeInTheDocument();
    expect(container.querySelector('.subscription-glow')?.getAttribute('data-active-accent')).toBe(
      '#22C55E',
    );
    expect(screen.getByText('محبوب‌ترین')).toBeInTheDocument();
  });

  it('dispatches SELECT_PLAN and updates the ambient accent when a card is clicked', () => {
    const onIntent = vi.fn();
    const { container, rerender } = render(
      <SubscriptionScreen uiState={makeState()} onIntent={onIntent} />,
    );

    fireEvent.click(screen.getByTestId('plan-card-plan-1m'));
    expect(onIntent).toHaveBeenCalledWith({ type: 'SELECT_PLAN', planId: 'plan-1m' });

    rerender(<SubscriptionScreen uiState={makeState({ selectedPlanId: 'plan-6m' })} onIntent={onIntent} />);
    expect(container.querySelector('.subscription-glow')?.getAttribute('data-active-accent')).toBe(
      '#0EA5E9',
    );
    expect(screen.getByTestId('plan-card-plan-6m').getAttribute('data-plan-selected')).toBe('true');
  });

  it('expands the promo row and applies a code', () => {
    const onIntent = vi.fn();
    const { rerender } = render(<SubscriptionScreen uiState={makeState()} onIntent={onIntent} />);

    fireEvent.click(screen.getByText('کد تخفیف دارید؟'));
    expect(onIntent).not.toHaveBeenCalled(); // collapsing/expanding is local UI state

    const input = screen.getByPlaceholderText('کد تخفیف را وارد کنید') as HTMLInputElement;
    fireEvent.change(input, { target: { value: 'gold20' } });
    expect(onIntent).toHaveBeenCalledWith({ type: 'ON_PROMO_CODE_CHANGED', code: 'GOLD20' });

    // Echo the controlled input back into the screen so the apply button becomes enabled.
    rerender(<SubscriptionScreen uiState={makeState({ promoCodeInput: 'GOLD20' })} onIntent={onIntent} />);
    fireEvent.click(screen.getByText('اعمال'));
    expect(onIntent).toHaveBeenCalledWith({ type: 'APPLY_PROMO_CODE' });
  });

  it('shows the applied promo pill and dispatches CLEAR_PROMO_CODE', () => {
    const onIntent = vi.fn();
    render(
      <SubscriptionScreen
        uiState={makeState({ appliedDiscountPercent: 20, promoCodeInput: 'GOLD20' })}
        onIntent={onIntent}
      />,
    );

    expect(screen.getByText(/کد تخفیف اعمال شد/)).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText('حذف تخفیف'));
    expect(onIntent).toHaveBeenCalledWith({ type: 'CLEAR_PROMO_CODE' });
  });

  it('shows active-plan badge on the active tier and add-to-subscription CTA on other tiers', () => {
    render(
      <SubscriptionScreen
        uiState={makeState({
          market: 'DIRECT_WEB',
          currentStatus: { isSubscriber: true, planType: '3_MONTHS', expiresAt: null, remainingDays: 45 },
        })}
        onIntent={vi.fn()}
      />,
    );
    expect(screen.getByText(/اشتراک فعال: پلن اشتراک ۳ ماهه ویژه/)).toBeInTheDocument();
    expect(screen.getByText(/اشتراک فعال \(۴۵ روز باقی‌مانده\)/)).toBeInTheDocument();
    expect(screen.getByText('افزودن ۱ ماه به اشتراک')).toBeInTheDocument();
    expect(screen.getByText('افزودن ۶ ماه به اشتراک')).toBeInTheDocument();
    expect(screen.getByText('کد تخفیف دارید؟')).toBeInTheDocument();
  });

  it('locks other plans and hides promo row for active CAFE_BAZAAR subscribers', () => {
    render(
      <SubscriptionScreen
        uiState={makeState({
          market: 'CAFE_BAZAAR',
          currentStatus: { isSubscriber: true, planType: '1_MONTH', expiresAt: null, remainingDays: 20 },
        })}
        onIntent={vi.fn()}
      />,
    );
    expect(screen.getByText(/اشتراک فعال: پلن اشتراک ۱ ماهه/)).toBeInTheDocument();
    expect(screen.getByText(/اشتراک فعال \(۲۰ روز باقی‌مانده\)/)).toBeInTheDocument();
    expect(screen.getAllByText('پس از پایان اشتراک فعلی قابل خرید است')).toHaveLength(2);
    expect(screen.queryByText('افزودن ۳ ماه به اشتراک')).not.toBeInTheDocument();
    expect(screen.queryByText('کد تخفیف دارید؟')).not.toBeInTheDocument();
  });

  it('opens the guest register sheet when requested', () => {
    render(<SubscriptionScreen uiState={makeState({ showRegisterSheet: true })} onIntent={vi.fn()} />);
    expect(screen.getByText('ورود یا ثبت‌نام برای خرید اشتراک')).toBeInTheDocument();
  });
});
