import { renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useStickToBottomOnResize } from '../useStickToBottomOnResize.js';

/** Minimal controllable ResizeObserver so layout growth can be simulated in jsdom. */
class FakeResizeObserver {
  static instances: FakeResizeObserver[] = [];
  readonly observed = new Set<Element>();
  disconnected = false;
  constructor(private readonly callback: ResizeObserverCallback) {
    FakeResizeObserver.instances.push(this);
  }
  observe(target: Element) {
    this.observed.add(target);
  }
  unobserve(target: Element) {
    this.observed.delete(target);
  }
  disconnect() {
    this.disconnected = true;
    this.observed.clear();
  }
  fire() {
    this.callback([], this as unknown as ResizeObserver);
  }
}

function makeScroller(childCount: number, scrollHeight: number): HTMLDivElement {
  const node = document.createElement('div');
  for (let i = 0; i < childCount; i += 1) node.appendChild(document.createElement('div'));
  Object.defineProperty(node, 'scrollHeight', { configurable: true, value: scrollHeight });
  node.scrollTop = 0;
  return node;
}

describe('useStickToBottomOnResize', () => {
  beforeEach(() => {
    FakeResizeObserver.instances = [];
    vi.stubGlobal('ResizeObserver', FakeResizeObserver);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('follows the bottom when content grows after the last message update (typewriter/action chips)', () => {
    const node = makeScroller(2, 500);
    const ref = { current: node };
    renderHook(() => useStickToBottomOnResize(ref, () => true, 2));

    // Content grows later without any new message (no state change reaches React).
    Object.defineProperty(node, 'scrollHeight', { configurable: true, value: 720 });
    FakeResizeObserver.instances[0]!.fire();

    expect(node.scrollTop).toBe(720);
  });

  it('does not yank the viewport while the user has scrolled away', () => {
    const node = makeScroller(1, 500);
    node.scrollTop = 40;
    const ref = { current: node };
    renderHook(() => useStickToBottomOnResize(ref, () => false, 1));

    Object.defineProperty(node, 'scrollHeight', { configurable: true, value: 900 });
    FakeResizeObserver.instances[0]!.fire();

    expect(node.scrollTop).toBe(40);
  });

  it('observes newly added rows and disconnects the previous observer', () => {
    const node = makeScroller(1, 300);
    const ref = { current: node };
    const { rerender } = renderHook(({ key }) => useStickToBottomOnResize(ref, () => true, key), {
      initialProps: { key: 1 },
    });
    const first = FakeResizeObserver.instances[0]!;
    expect(first.observed.size).toBe(2); // container + 1 row

    node.appendChild(document.createElement('div'));
    rerender({ key: 2 });

    expect(first.disconnected).toBe(true);
    const second = FakeResizeObserver.instances[1]!;
    expect(second.observed.size).toBe(3); // container + 2 rows
  });

  it('observes only container and content wrapper when contentRef is provided', () => {
    const node = makeScroller(0, 300);
    const content = document.createElement('div');
    content.appendChild(document.createElement('div'));
    node.appendChild(content);
    const nodeRef = { current: node };
    const contentRef = { current: content };

    const { rerender } = renderHook(
      ({ key }) => useStickToBottomOnResize(nodeRef, () => true, key, contentRef),
      { initialProps: { key: 'ready' } },
    );

    const observer = FakeResizeObserver.instances[0]!;
    expect(observer.observed.size).toBe(2);
    expect(observer.observed.has(node)).toBe(true);
    expect(observer.observed.has(content)).toBe(true);

    // Adding a message inside the wrapper keeps the same observer without resubscribing.
    content.appendChild(document.createElement('div'));
    rerender({ key: 'ready' });
    expect(observer.disconnected).toBe(false);
    expect(FakeResizeObserver.instances).toHaveLength(1);

    Object.defineProperty(node, 'scrollHeight', { configurable: true, value: 640 });
    observer.fire();
    expect(node.scrollTop).toBe(640);
  });

  it('is a no-op when ResizeObserver is unavailable', () => {
    vi.stubGlobal('ResizeObserver', undefined);
    const node = makeScroller(1, 300);
    expect(() => renderHook(() => useStickToBottomOnResize({ current: node }, () => true, 1))).not.toThrow();
  });
});
