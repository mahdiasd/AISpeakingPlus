import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { GameChip } from '../components/GameChip.js';
import { GameTextField } from '../components/GameTextField.js';
import {
  CheckIcon,
  CrownIcon,
  DoneIcon,
  LockIcon,
  PlayIcon,
  RefreshIcon,
  StarIcon,
} from '../icons/Icons.js';

describe('GameTextField & GameChip', () => {
  it('renders GameTextField with 16px+ font size, ltr isolation, and submit on Enter', () => {
    const onChange = vi.fn();
    const onSubmit = vi.fn();

    render(
      <GameTextField
        label="شماره موبایل"
        placeholder="09123456789"
        value="09152413498"
        onChange={onChange}
        onSubmit={onSubmit}
        ltr
        isError
      />,
    );

    const input = screen.getByLabelText('شماره موبایل') as HTMLInputElement;
    expect(input.getAttribute('dir')).toBe('ltr');
    expect(parseFloat(input.style.fontSize)).toBeGreaterThanOrEqual(16);

    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it('renders GameChip and triggers onClick', () => {
    const onClick = vi.fn();
    render(<GameChip text="ویرایش شماره" accent="sky" onClick={onClick} />);

    fireEvent.click(screen.getByRole('button', { name: 'ویرایش شماره' }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('supports violet and secondary accents and non-button static mode for StageListItemCard', () => {
    const { container } = render(
      <div>
        <GameChip text="ورود به حساب" accent="violet" active />
        <GameChip
          text="قفل"
          accent="secondary"
          active={false}
          icon={<LockIcon data-testid="lock-icon" />}
        />
        <GameChip
          text="شروع"
          accent="sky"
          active={false}
          icon={<PlayIcon data-testid="play-icon" />}
        />
        <CheckIcon data-testid="check-icon" />
        <CrownIcon data-testid="crown-icon" />
        <DoneIcon data-testid="done-icon" />
        <RefreshIcon data-testid="refresh-icon" />
        <StarIcon data-testid="star-icon" />
      </div>,
    );

    expect(container.querySelectorAll('button')).toHaveLength(0);
    expect(screen.getByText('ورود به حساب')).toBeInTheDocument();
    expect(screen.getByText('قفل')).toBeInTheDocument();
    expect(screen.getByText('شروع')).toBeInTheDocument();
    expect(screen.getByTestId('check-icon')).toBeInTheDocument();
    expect(screen.getByTestId('crown-icon')).toBeInTheDocument();
    expect(screen.getByTestId('done-icon')).toBeInTheDocument();
    expect(screen.getByTestId('refresh-icon')).toBeInTheDocument();
    expect(screen.getByTestId('star-icon')).toBeInTheDocument();
  });
});
