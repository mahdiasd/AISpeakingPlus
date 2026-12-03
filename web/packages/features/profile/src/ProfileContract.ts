import type { DetailedUserProfile, ThemeMode } from '@aispeaking/domain/models/userProfile';

export interface ProfileUiState {
  readonly isLoading: boolean;
  readonly isSaving: boolean;
  readonly user: DetailedUserProfile | null;
  readonly errorMessage: string | null;
  readonly themeMode: ThemeMode;
  readonly showAvatarPicker: boolean;
  readonly showEditNameDialog: boolean;
  readonly editNameError: string | null;
  readonly showSignOutDialog: boolean;
  readonly showLevelPicker: boolean;
  readonly showPlacementIntroDialog: boolean;
  readonly showSupportDialog: boolean;
}

export type ProfileIntent =
  | { readonly type: 'LOAD_PROFILE' }
  | { readonly type: 'REFRESH' }
  | { readonly type: 'BACK_CLICKED' }
  | { readonly type: 'LOGIN_CLICKED' }
  | { readonly type: 'UPGRADE_CLICKED' }
  | { readonly type: 'AVATAR_PICKER_OPENED' }
  | { readonly type: 'AVATAR_SELECTED'; readonly avatarKey: string }
  | { readonly type: 'EDIT_NAME_OPENED' }
  | { readonly type: 'EDIT_NAME_CLEARED' }
  | { readonly type: 'SAVE_NICKNAME'; readonly nickName: string }
  | { readonly type: 'LEVEL_PICKER_OPENED' }
  | { readonly type: 'SELECT_LEVEL'; readonly level: string }
  | { readonly type: 'THEME_SELECTED'; readonly mode: ThemeMode }
  | { readonly type: 'PLACEMENT_CARD_CLICKED' }
  | { readonly type: 'PLACEMENT_CONFIRM' }
  | { readonly type: 'STORY_VIDEO_CLICKED' }
  | { readonly type: 'SUPPORT_CLICKED' }
  | { readonly type: 'SIGN_OUT_CLICKED' }
  | { readonly type: 'SIGN_OUT_CONFIRMED' }
  | { readonly type: 'DISMISS_DIALOGS' }
  | { readonly type: 'DISMISS_ERROR' };

export type ProfileEffect =
  | { readonly type: 'NAVIGATE_BACK' }
  | { readonly type: 'NAVIGATE_TO_LOGIN' }
  | { readonly type: 'NAVIGATE_TO_SUBSCRIPTION' }
  | { readonly type: 'NAVIGATE_TO_PLACEMENT_TEST' }
  | { readonly type: 'NAVIGATE_TO_INTRO_VIDEO' };

/** Fire-and-forget analytics hook for profile interactions. */
export type ProfileAnalyticsHandler = (
  eventName: string,
  params: Readonly<Record<string, string | number>>,
) => void;
