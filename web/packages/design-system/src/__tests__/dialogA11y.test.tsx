import { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { GameModal } from '../components/GameModal.js';
import { GameSheet } from '../components/GameSheet.js';

afterEach(() => {
  document.body.style.overflow = '';
});

describe('GameModal accessibility', () => {
  it('moves focus into the dialog and restores it to the trigger on close', () => {
    function Host() {
      const [open, setOpen] = useState(false);
      return (
        <>
          <button onClick={() => setOpen(true)}>open</button>
          <GameModal visible={open} onDismiss={() => setOpen(false)} ariaLabel="d">
            <button>inside</button>
          </GameModal>
        </>
      );
    }
    render(<Host />);
    const trigger = screen.getByText('open');
    trigger.focus();
    fireEvent.click(trigger);
    expect(document.activeElement).toBe(screen.getByRole('dialog'));
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it('locks page scroll while open and restores it afterwards', () => {
    document.body.style.overflow = 'auto';
    const { rerender } = render(<GameModal visible onDismiss={() => {}}>x</GameModal>);
    expect(document.body.style.overflow).toBe('hidden');
    rerender(<GameModal visible={false} onDismiss={() => {}}>x</GameModal>);
    expect(document.body.style.overflow).toBe('auto');
  });

  it('traps Tab inside the dialog', () => {
    render(
      <>
        <button>outside</button>
        <GameModal visible onDismiss={() => {}}>
          <button>first</button>
          <button>last</button>
        </GameModal>
      </>,
    );
    screen.getByText('last').focus();
    fireEvent.keyDown(window, { key: 'Tab' });
    expect(document.activeElement).toBe(screen.getByText('first'));
    fireEvent.keyDown(window, { key: 'Tab', shiftKey: true });
    expect(document.activeElement).toBe(screen.getByText('last'));
  });

  it('calls the latest onDismiss on Escape even when the callback identity changes every render', () => {
    const first = vi.fn();
    const second = vi.fn();
    const { rerender } = render(<GameModal visible onDismiss={first}>x</GameModal>);
    rerender(<GameModal visible onDismiss={second}>x</GameModal>);
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledTimes(1);
  });

  it('ignores Escape when the dialog is not dismissible', () => {
    const onDismiss = vi.fn();
    render(<GameModal visible dismissOnScrimClick={false} onDismiss={onDismiss}>x</GameModal>);
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onDismiss).not.toHaveBeenCalled();
  });

  it('only the topmost of stacked dialogs handles Escape', () => {
    const modal = vi.fn();
    const sheet = vi.fn();
    render(
      <>
        <GameModal visible onDismiss={modal}>a</GameModal>
        <GameSheet visible onDismiss={sheet}>b</GameSheet>
      </>,
    );
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(sheet).toHaveBeenCalledTimes(1);
    expect(modal).not.toHaveBeenCalled();
  });
});
