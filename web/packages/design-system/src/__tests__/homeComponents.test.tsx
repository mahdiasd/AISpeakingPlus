import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import {
  GameAvatar,
  GameSheet,
  GameStars,
  GameStatPill,
  RubySubscriptionButton,
  StarIcon,
  toFaDigits,
} from '../index.js';

describe('Home design-system components', () => {
  it('renders GameStatPill with Persian text and handles click', () => {
    const onClick = vi.fn();
    render(<GameStatPill text={toFaDigits(17)} icon={<StarIcon />} onClick={onClick} />);
    const button = screen.getByRole('button');
    expect(button).toHaveTextContent('۱۷');
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('renders RubySubscriptionButton for free and subscriber modes', () => {
    const onClick = vi.fn();
    const { rerender } = render(<RubySubscriptionButton text="پلاس شو ✨" onClick={onClick} />);
    expect(screen.getByRole('button')).toHaveTextContent('پلاس شو ✨');

    rerender(<RubySubscriptionButton text="۴۰ روز اشتراک" isSubscriber onClick={onClick} />);
    expect(screen.getByRole('button')).toHaveTextContent('۴۰ روز اشتراک');
  });

  it('renders GameAvatar initial fallback and image', () => {
    const { rerender } = render(<GameAvatar name="Sarah Jenkins" />);
    expect(screen.getByText('J')).toBeInTheDocument();

    rerender(<GameAvatar name="Sarah Jenkins" imageUrl="https://example.com/avatar.png" />);
    const img = screen.getByAltText('Sarah Jenkins');
    expect(img).toHaveAttribute('src', 'https://example.com/avatar.png');
  });

  it('renders GameStars with accessible label', () => {
    render(<GameStars stars={2} total={3} />);
    expect(screen.getByLabelText('2 از 3 ستاره')).toBeInTheDocument();
  });

  it('renders GameSheet when visible and dismisses on Escape', () => {
    const onDismiss = vi.fn();
    const { rerender } = render(
      <GameSheet visible={false} onDismiss={onDismiss}>
        <div>محتوای شیت</div>
      </GameSheet>,
    );
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    rerender(
      <GameSheet visible onDismiss={onDismiss}>
        <div>محتوای شیت</div>
      </GameSheet>,
    );
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });
});
