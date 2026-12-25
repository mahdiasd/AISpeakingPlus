import { useEffect, type RefObject } from 'react';

/**
 * Keeps a scroll container pinned to its bottom when its content changes height *without* a
 * React state change reaching the caller (typewriter reveal, action chips, images, keyboard resize).
 * Message-count/length effects alone miss this growth and leave the newest text below the fold.
 *
 * `shouldFollow` is read lazily so a user who scrolled away is never yanked back.
 * When `contentRef` is provided, only the scroll container and that single inner wrapper are
 * observed (no re-subscribing per message). Otherwise `observeKey` re-subscribes per direct child.
 */
export function useStickToBottomOnResize(
  nodeRef: RefObject<HTMLElement | null>,
  shouldFollow: () => boolean,
  observeKey: unknown,
  contentRef?: RefObject<HTMLElement | null>,
): void {
  useEffect(() => {
    const node = nodeRef.current;
    if (!node || typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(() => {
      if (!shouldFollow()) return;
      node.scrollTop = node.scrollHeight;
    });
    observer.observe(node);
    const contentNode = contentRef?.current;
    if (contentNode) {
      observer.observe(contentNode);
    } else {
      for (const child of Array.from(node.children)) observer.observe(child);
    }
    return () => observer.disconnect();
    // `shouldFollow` is intentionally excluded: it reads a ref and must not resubscribe.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nodeRef, contentRef, observeKey]);
}
