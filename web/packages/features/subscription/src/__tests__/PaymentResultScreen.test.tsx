import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { PaymentResultScreen } from '../PaymentResultScreen.js';

function renderScreen(props: Partial<Parameters<typeof PaymentResultScreen>[0]> = {}) {
  const onNavigateHome = vi.fn();
  const onNavigateProfile = vi.fn();
  const onRetryPayment = vi.fn();
  render(
    <PaymentResultScreen
      status="success"
      refId={null}
      orderId={null}
      planTitle={null}
      plan={null}
      error={null}
      market={null}
      onNavigateHome={onNavigateHome}
      onNavigateProfile={onNavigateProfile}
      onRetryPayment={onRetryPayment}
      {...props}
    />,
  );
  return { onNavigateHome, onNavigateProfile, onRetryPayment };
}

describe('PaymentResultScreen', () => {
  it('renders the success state with a Persian tracking code and copy feedback', async () => {
    renderScreen({ status: 'success', refId: '123456', planTitle: 'اشتراک ۳ ماهه ویژه', market: 'ZARINPAL' });

    expect(screen.getByText('پرداخت با موفقیت انجام شد!')).toBeInTheDocument();
    expect(screen.getByText('۱۲۳۴۵۶')).toBeInTheDocument();
    expect(screen.getByText('اشتراک ۳ ماهه ویژه')).toBeInTheDocument();
    expect(screen.getByText(/زرین/)).toBeInTheDocument();

    fireEvent.click(screen.getByLabelText('کپی شناسه پیگیری'));
    await waitFor(() => expect(screen.getByText('کپی شد')).toBeInTheDocument());
  });

  it('navigates home and to profile from the success CTAs', () => {
    const { onNavigateHome, onNavigateProfile } = renderScreen({ status: 'success', planTitle: 'X' });

    fireEvent.click(screen.getByText('شروع مکالمه و ورود به نقشه'));
    expect(onNavigateHome).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByText('مشاهده جزئیات در پروفایل'));
    expect(onNavigateProfile).toHaveBeenCalledTimes(1);
  });

  it('renders the failure state with the error and support dialog', () => {
    const { onRetryPayment, onNavigateHome } = renderScreen({
      status: 'failed',
      error: 'تراکنش توسط بانک تایید نشد',
      planTitle: 'اشتراک ۱ ماهه',
      market: 'ZARINPAL',
    });

    expect(screen.getByText('پرداخت انجام نشد')).toBeInTheDocument();
    expect(screen.getAllByText('تراکنش توسط بانک تایید نشد').length).toBeGreaterThanOrEqual(1);

    fireEvent.click(screen.getByText('ارتباط با پشتیبانی'));
    expect(screen.getByText('تلگرام (Telegram)')).toBeInTheDocument();

    fireEvent.click(screen.getByText('تلاش مجدد و مشاهده پلن‌ها'));
    expect(onRetryPayment).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByText('بازگشت به صفحه اصلی'));
    expect(onNavigateHome).toHaveBeenCalledTimes(1);
  });

  it('renders the cancelled state copy', () => {
    renderScreen({ status: 'cancelled', market: 'ZARINPAL' });
    expect(screen.getByText('تراکنش لغو شد')).toBeInTheDocument();
    expect(screen.getByText(/۷۲ ساعت/)).toBeInTheDocument();
  });

  it('localizes a raw backend error code into a Persian message', () => {
    renderScreen({ status: 'failed', error: 'verification_failed', market: 'ZARINPAL' });

    // The raw code must never be shown to the user.
    expect(screen.queryByText('verification_failed')).not.toBeInTheDocument();
    // Both the subtitle and the "علت خطا" row render the localized message.
    expect(
      screen.getAllByText('تایید تراکنش توسط درگاه پرداخت انجام نشد.').length,
    ).toBeGreaterThanOrEqual(2);
  });

  it('maps cancelled_by_user to its Persian message while preserving localized Persian text', () => {
    renderScreen({ status: 'cancelled', error: 'cancelled_by_user', market: 'ZARINPAL' });
    expect(screen.queryByText('cancelled_by_user')).not.toBeInTheDocument();
    expect(screen.getAllByText('پرداخت توسط شما لغو شد.').length).toBeGreaterThanOrEqual(1);
  });

  it('keeps alphanumeric tracking codes intact instead of converting digits', () => {
    renderScreen({ status: 'failed', refId: 'AUTHFAIL99', error: 'missing_authority', market: 'ZARINPAL' });
    expect(screen.getByText('AUTHFAIL99')).toBeInTheDocument();
    expect(screen.queryByText('AUTHFAIL۹۹')).not.toBeInTheDocument();
  });

  it('still converts a purely numeric tracking code to Persian digits', () => {
    renderScreen({ status: 'failed', refId: '987654', error: 'tx_not_found', market: 'ZARINPAL' });
    expect(screen.getByText('۹۸۷۶۵۴')).toBeInTheDocument();
  });

  it('renders the manual recovery button in failed state and invokes onCheckPaymentStatus on click', () => {
    const onCheckPaymentStatus = vi.fn();
    renderScreen({
      status: 'failed',
      market: 'CAFE_BAZAAR',
      onCheckPaymentStatus,
    });

    const button = screen.getByRole('button', { name: 'بررسی مجدد وضعیت پرداخت' });
    expect(button).toBeEnabled();
    fireEvent.click(button);
    expect(onCheckPaymentStatus).toHaveBeenCalledTimes(1);
  });

  it('disables the recovery button and displays loading text while isRecovering is true', () => {
    const onCheckPaymentStatus = vi.fn();
    renderScreen({
      status: 'failed',
      market: 'CAFE_BAZAAR',
      isRecovering: true,
      onCheckPaymentStatus,
    });

    const button = screen.getByRole('button', { name: /در حال بررسی وضعیت پرداخت/ });
    expect(button).toBeDisabled();
    fireEvent.click(button);
    expect(onCheckPaymentStatus).not.toHaveBeenCalled();
  });

  it('renders recoveryFeedback text when provided in failed state', () => {
    renderScreen({
      status: 'failed',
      market: 'CAFE_BAZAAR',
      recoveryFeedback: 'خرید تاییدنشده‌ای در کافه‌بازار یافت نشد.',
      onCheckPaymentStatus: vi.fn(),
    });

    expect(screen.getByText('خرید تاییدنشده‌ای در کافه‌بازار یافت نشد.')).toBeInTheDocument();
  });
});
