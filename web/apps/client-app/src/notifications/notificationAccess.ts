/**
 * Coordinates asking the user for notification access. The UI lives in
 * `NotificationAccessDialog`; this module only brokers the request/response.
 */
export type AccessDialogMode = 'explain' | 'blocked' | 'install' | 'unsupported';

export type NotificationAccessOutcome =
  | 'granted'
  | 'denied'
  | 'dismissed'
  | 'install-required'
  | 'unsupported';

export interface AccessDialogRequest {
  readonly mode: AccessDialogMode;
  readonly resolve: (outcome: NotificationAccessOutcome) => void;
}

export const ACCESS_DIALOG_EVENT = 'aispeaking:notification-access-dialog';

/** Opens the dialog for [mode] and resolves with what the user decided. */
export function openAccessDialog(mode: AccessDialogMode): Promise<NotificationAccessOutcome> {
  return new Promise((resolve) => {
    window.dispatchEvent(
      new CustomEvent<AccessDialogRequest>(ACCESS_DIALOG_EVENT, { detail: { mode, resolve } }),
    );
  });
}
