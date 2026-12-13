import { Profiler } from 'react';
import { act, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AppGuideHost } from '../guide/AppGuideHost.js';

const steps = [{ key: 'mic', title: 'عنوان', description: 'توضیح' }];

function renderHost(visible: boolean, onRender: () => void) {
  return render(
    <>
      <button data-guide-target="mic">mic</button>
      <Profiler id="guide" onRender={onRender}>
        <AppGuideHost visible={visible} steps={steps} stepIndex={0} onNext={() => {}} onSkip={() => {}} />
      </Profiler>
    </>,
  );
}

afterEach(() => vi.restoreAllMocks());

describe('AppGuideHost scroll/resize handling', () => {
  it('does not re-render on scroll events when nothing moved', async () => {
    const onRender = vi.fn();
    renderHost(true, onRender);
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 20));
    });
    const baseline = onRender.mock.calls.length;

    await act(async () => {
      for (let i = 0; i < 25; i += 1) window.dispatchEvent(new Event('scroll'));
      await new Promise((resolve) => setTimeout(resolve, 40));
    });

    expect(onRender.mock.calls.length).toBe(baseline);
  });

  it('registers no scroll/resize listeners while the guide is hidden', () => {
    const add = vi.spyOn(window, 'addEventListener');
    renderHost(false, () => {});
    const types = add.mock.calls.map((call) => call[0]);
    expect(types).not.toContain('scroll');
    expect(types).not.toContain('resize');
  });
});
