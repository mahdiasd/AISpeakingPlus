/**
 * Back-navigation guard bookkeeping for the chat route.
 *
 * The chat pushes one "guard" history entry (a copy of the chat entry carrying `chatBackGuard`) so the
 * browser/hardware back button opens the exit confirmation instead of leaving. If the user leaves the
 * chat by any other path (e.g. the Leitner reminder banner) and later comes back, the browser lands
 * on that stale guard entry and the route mounts again. Pushing a second guard there would make
 * `navigate(-2)` stop on a ghost chat entry, so an existing guard must be adopted instead.
 */
export interface ChatGuardInit {
  /** The current entry already is a guard entry; do not push another. */
  readonly adoptExistingGuard: boolean;
  /** React Router `idx` of the chat entry (guard entries copy it), 0 when unknown. */
  readonly initialIdx: number;
}

export function deriveChatGuardInit(historyState: unknown): ChatGuardInit {
  const state =
    typeof historyState === 'object' && historyState !== null
      ? (historyState as { idx?: unknown; chatBackGuard?: unknown })
      : null;
  return {
    adoptExistingGuard: state?.chatBackGuard === true,
    initialIdx: typeof state?.idx === 'number' ? state.idx : 0,
  };
}
