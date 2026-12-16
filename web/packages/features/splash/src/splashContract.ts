import type { Announcement } from '@aispeaking/domain/models/announcement';
import type { AppUpdateConfig } from '@aispeaking/domain/models/config';
import type { User } from '@aispeaking/domain/models/user';

export interface SplashUiState {
  readonly isLoading: boolean;
  readonly errorMessage: string | null;
  readonly activeAnnouncement: Announcement | null;
  readonly showAnnouncementDialog: boolean;
  readonly updateConfig: AppUpdateConfig | null;
  readonly showUpdateDialog: 'force' | 'suggest' | null;
}

export const INITIAL_SPLASH_UI_STATE: SplashUiState = {
  isLoading: true,
  errorMessage: null,
  activeAnnouncement: null,
  showAnnouncementDialog: false,
  updateConfig: null,
  showUpdateDialog: null,
};

export type SplashIntent =
  | { readonly type: 'CHECK_AUTH' }
  | { readonly type: 'RETRY' }
  | { readonly type: 'DISMISS_ANNOUNCEMENT' }
  | { readonly type: 'SUPPRESS_ANNOUNCEMENT'; readonly announcementId: string }
  | { readonly type: 'ANNOUNCEMENT_PRIMARY_ACTION' }
  | { readonly type: 'ANNOUNCEMENT_SECONDARY_ACTION' }
  | { readonly type: 'ACCEPT_UPDATE' }
  | { readonly type: 'DISMISS_UPDATE' };

export type SplashEffect =
  | { readonly type: 'NAVIGATE_TO_MAIN'; readonly user: User | null }
  | { readonly type: 'NAVIGATE_TO_INTRO_VIDEO' }
  | { readonly type: 'NAVIGATE_TO_LOGIN' }
  | { readonly type: 'OPEN_URL'; readonly url: string }
  | { readonly type: 'NAVIGATE_ROUTE'; readonly route: string };
