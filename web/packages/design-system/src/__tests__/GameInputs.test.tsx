import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { GameChip } from '../components/GameChip.js';
import { GameTextField } from '../components/GameTextField.js';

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
});
