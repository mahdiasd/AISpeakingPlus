import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { GlassCard, GlassCardCta } from '../components/GlassCard.js';

describe('GlassCard', () => {
  afterEach(() => {
    cleanup();
  });

  it('renders tone class, specular hairline, ambient glow, and children', () => {
    const { container } = render(
      <GlassCard tone="violet" aria-label="کارت شیشه‌ای">
        <span>محتوای تست</span>
        <GlassCardCta label="شروع" tone="violet" />
      </GlassCard>,
    );

    const card = screen.getByLabelText('کارت شیشه‌ای');
    expect(card.classList.contains('ai-glass-card')).toBe(true);
    expect(card.classList.contains('ai-glass-card--violet')).toBe(true);
    expect(container.querySelector('.ai-glass-card-glow')).not.toBeNull();
    expect(container.querySelector('.ai-glass-card-specular')).not.toBeNull();
    expect(screen.getByText('محتوای تست')).toBeInTheDocument();
    expect(screen.getByText('شروع')).toBeInTheDocument();
  });

  it('renders as an interactive button when onClick is provided', () => {
    const handleClick = vi.fn();
    render(
      <GlassCard tone="blue" onClick={handleClick}>
        <span>کلیک</span>
      </GlassCard>,
    );

    const button = screen.getByRole('button', { name: 'کلیک' });
    fireEvent.click(button);
    expect(handleClick).toHaveBeenCalledTimes(1);
  });

  it('renders the subscription peach and emerald plan tones', () => {
    const { container } = render(
      <>
        <GlassCard tone="peach" aria-label="پلن ۱ ماهه">
          <span>۱ ماهه</span>
        </GlassCard>
        <GlassCard tone="emerald" aria-label="پلن ۳ ماهه">
          <span>۳ ماهه</span>
        </GlassCard>
      </>,
    );

    expect(screen.getByLabelText('پلن ۱ ماهه').classList.contains('ai-glass-card--peach')).toBe(true);
    expect(screen.getByLabelText('پلن ۳ ماهه').classList.contains('ai-glass-card--emerald')).toBe(true);
    expect(container.querySelectorAll('.ai-glass-card-glow').length).toBe(2);
  });
});
