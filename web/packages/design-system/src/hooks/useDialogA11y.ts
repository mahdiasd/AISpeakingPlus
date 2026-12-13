import { useEffect, useRef, type RefObject } from 'react';

const FOCUSABLE =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** Open dialogs, topmost last: only the topmost one reacts to Escape / Tab. */
const dialogStack: symbol[] = [];
let scrollLockCount = 0;
let savedBodyOverflow = '';

function lockScroll(): void {
  if (scrollLockCount === 0) {
    savedBodyOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
  }
  scrollLockCount += 1;
}

function unlockScroll(): void {
  scrollLockCount = Math.max(0, scrollLockCount - 1);
  if (scrollLockCount === 0) document.body.style.overflow = savedBodyOverflow;
}

export interface UseDialogA11yOptions {
  readonly visible: boolean;
  readonly containerRef: RefObject<HTMLElement | null>;
  readonly onDismiss: () => void;
  /** Escape closes the dialog only when it is dismissible. */
  readonly dismissible: boolean;
}

/**
 * Shared modal accessibility: moves focus into the dialog, traps Tab inside it, restores the
 * previously focused element on close, locks page scroll, and handles Escape for the topmost
 * dialog. `onDismiss` is read through a ref so an inline callback never re-subscribes listeners.
 */
export function useDialogA11y({ visible, containerRef, onDismiss, dismissible }: UseDialogA11yOptions): void {
  const onDismissRef = useRef(onDismiss);
  onDismissRef.current = onDismiss;

  useEffect(() => {
    if (!visible) return undefined;
    const container = containerRef.current;
    const token = Symbol('dialog');
    dialogStack.push(token);
    const previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    lockScroll();
    container?.focus({ preventScroll: true });

    const handleKeyDown = (event: KeyboardEvent) => {
      if (dialogStack[dialogStack.length - 1] !== token) return;
      if (event.key === 'Escape') {
        if (dismissible) {
          event.stopPropagation();
          onDismissRef.current();
        }
        return;
      }
      if (event.key !== 'Tab' || !container) return;
      const focusable = Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
        (node) => !node.hasAttribute('inert'),
      );
      if (focusable.length === 0) {
        event.preventDefault();
        container.focus({ preventScroll: true });
        return;
      }
      const first = focusable[0] as HTMLElement;
      const last = focusable[focusable.length - 1] as HTMLElement;
      const active = document.activeElement;
      if (event.shiftKey && (active === first || active === container || !container.contains(active))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (active === last || !container.contains(active))) {
        event.preventDefault();
        first.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown, true);

    return () => {
      window.removeEventListener('keydown', handleKeyDown, true);
      const index = dialogStack.indexOf(token);
      if (index !== -1) dialogStack.splice(index, 1);
      unlockScroll();
      if (previouslyFocused && document.contains(previouslyFocused)) {
        previouslyFocused.focus({ preventScroll: true });
      }
    };
  }, [visible, dismissible, containerRef]);
}
