import { useEffect, type RefObject } from 'react';

/**
 * Keeps a scroll container pinned to its bottom when its content changes height *without* a
 * React state change reaching the caller (typewriter reveal, action chips, images, keyboard resize).
 * Message-count/length effects alone miss this growth and leave the newest text below the fold.
 *
 * `shouldFollow` is read lazily so a user who scrolled away is never yanked back.
 * `observeKey` re-subscribes when rows are added so every row is observed.
 */
export function useStickToBottomOnResize(
  nodeRef: RefObject<HTMLElement | null>,
  shouldFollow: () => boolean,
  observeKey: unknown,
): void {
  useEffect(() => {
    const node = nodeRef.current;
    if (!node || typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(() => {
      if (!shouldFollow()) return;
      node.scrollTop = node.scrollHeight;
    });
    observer.observe(node);
    for (const child of Array.from(node.children)) observer.observe(child);
    return () => observer.disconnect();
    // `shouldFollow` is intentionally excluded: it reads a ref and must not resubscribe.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nodeRef, observeKey]);
}
