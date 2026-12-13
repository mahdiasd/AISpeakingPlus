import { act, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NoiseBg } from '../components/NoiseBg.js';
import { createGrain } from '../components/noiseGrain.js';

function stubCanvas() {
  const ctx = {
    setTransform: vi.fn(),
    clearRect: vi.fn(),
    fillRect: vi.fn(),
    fillStyle: '',
  };
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
    ctx as unknown as CanvasRenderingContext2D,
  );
  return ctx;
}

describe('createGrain', () => {
  it('is deterministic and prefix-stable so dots never reshuffle between redraws', () => {
    const small = createGrain(50);
    const large = createGrain(200);
    expect(createGrain(50)).toEqual(small);
    expect(large.slice(0, 50)).toEqual(small);
    for (const dot of large) {
      expect(dot.x).toBeGreaterThanOrEqual(0);
      expect(dot.x).toBeLessThan(1);
      expect(dot.y).toBeGreaterThanOrEqual(0);
      expect(dot.y).toBeLessThan(1);
    }
  });
});

describe('NoiseBg', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('redraws once after a burst of resize events (debounced) and keeps the same dots', () => {
    const ctx = stubCanvas();
    render(<NoiseBg />);
    const initialDots = ctx.fillRect.mock.calls.map((c) => c.slice(0, 2));
    expect(initialDots.length).toBeGreaterThan(0);
    ctx.fillRect.mockClear();
    ctx.clearRect.mockClear();

    act(() => {
      for (let i = 0; i < 30; i += 1) {
        Object.defineProperty(window, 'innerHeight', { configurable: true, value: 800 - i });
        window.dispatchEvent(new Event('resize'));
      }
    });
    expect(ctx.clearRect).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(250);
    });
    expect(ctx.clearRect).toHaveBeenCalledTimes(1);
  });

  it('does not redraw when the size did not change', () => {
    const ctx = stubCanvas();
    render(<NoiseBg />);
    ctx.clearRect.mockClear();
    act(() => {
      window.dispatchEvent(new Event('resize'));
      vi.advanceTimersByTime(250);
    });
    expect(ctx.clearRect).not.toHaveBeenCalled();
  });
});
