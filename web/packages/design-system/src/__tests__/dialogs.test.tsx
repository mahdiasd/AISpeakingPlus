import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { Announcement } from '@aispeaking/domain/models/announcement';
import { AnnouncementDialog } from '../dialogs/AnnouncementDialog.js';
import { SupportDialog } from '../dialogs/SupportDialog.js';

function makeAnnouncement(overrides: Partial<Announcement> = {}): Announcement {
  return {
    id: 'ann-1',
    title: 'اطلاعیه آزمایشی',
    message: 'متن اطلاعیه برای بررسی دیالوگ.',
    type: 'INFO',
    imageUrl: null,
    isBlocking: false,
    isActive: true,
    primaryButtonText: 'فهمیدم',
    primaryButtonAction: 'CLOSE',
    primaryButtonValue: null,
    secondaryButtonText: null,
    secondaryButtonAction: null,
    secondaryButtonValue: null,
    createdAt: '',
    updatedAt: '',
    ...overrides,
  };
}

describe('SupportDialog', () => {
  it('renders Telegram, Rubika, and Instagram channels and calls onOpenUrl', () => {
    const onDismiss = vi.fn();
    const onOpenUrl = vi.fn();
    render(<SupportDialog visible onDismiss={onDismiss} onOpenUrl={onOpenUrl} />);

    expect(screen.getByText('ارتباط با پشتیبانی')).toBeInTheDocument();
    expect(screen.getByText('تلگرام (Telegram)')).toBeInTheDocument();
    expect(screen.getByText('روبیکا (Rubika)')).toBeInTheDocument();
    expect(screen.getByText('اینستاگرام (Instagram)')).toBeInTheDocument();
    expect(screen.getByText('@aispeaking.ir')).toBeInTheDocument();

    fireEvent.click(screen.getByText('تلگرام (Telegram)'));
    expect(onOpenUrl).toHaveBeenCalledWith('https://t.me/ai_speaking_support');
    expect(onDismiss).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByText('اینستاگرام (Instagram)'));
    expect(onOpenUrl).toHaveBeenCalledWith('https://instagram.com/aispeaking.ir');
    expect(onDismiss).toHaveBeenCalledTimes(2);
  });
});

describe('AnnouncementDialog', () => {
  it('allows 24h suppression on non-blocking announcement', () => {
    const onDismiss = vi.fn();
    const onPrimaryClick = vi.fn();
    const onSuppressionToggle = vi.fn();

    render(
      <AnnouncementDialog
        visible
        announcement={makeAnnouncement()}
        onDismiss={onDismiss}
        onPrimaryClick={onPrimaryClick}
        onSuppressionToggle={onSuppressionToggle}
      />,
    );

    const checkbox = screen.getByRole('checkbox');
    fireEvent.click(checkbox);
    fireEvent.click(screen.getByText('فهمیدم'));

    expect(onSuppressionToggle).toHaveBeenCalledWith(true);
    expect(onPrimaryClick).toHaveBeenCalledTimes(1);
  });

  it('hides close button and 24h checkbox when blocking', () => {
    const onDismiss = vi.fn();
    render(
      <AnnouncementDialog
        visible
        announcement={makeAnnouncement({ isBlocking: true })}
        onDismiss={onDismiss}
        onPrimaryClick={vi.fn()}
      />,
    );

    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
    expect(screen.queryByLabelText('بستن')).not.toBeInTheDocument();

    fireEvent.click(screen.getByLabelText('بستن کادر'));
    expect(onDismiss).not.toHaveBeenCalled();
  });
});
