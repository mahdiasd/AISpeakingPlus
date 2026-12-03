import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  GetThemeModeUseCase,
  GetUserProfileUseCase,
  LogoutUseCase,
  SetThemeModeUseCase,
  UpdateUserProfileUseCase,
} from '@aispeaking/domain';
import {
  NICKNAME_MAX_LENGTH,
  NICKNAME_MIN_LENGTH,
  NICKNAME_VALIDATION_MESSAGE,
  type ThemeMode,
  type UpdateProfileInput,
} from '@aispeaking/domain/models/userProfile';
import type {
  ProfileAnalyticsHandler,
  ProfileEffect,
  ProfileIntent,
  ProfileUiState,
} from './ProfileContract.js';

const LOAD_ERROR = 'خطا در دریافت اطلاعات کاربر';
const SAVE_ERROR = 'خطا در ذخیره تغییرات';
const ERROR_TOAST_DISMISS_MS = 3500;

export interface UseProfileControllerDeps {
  readonly getUserProfileUseCase: GetUserProfileUseCase;
  readonly updateUserProfileUseCase: UpdateUserProfileUseCase;
  readonly getThemeModeUseCase: GetThemeModeUseCase;
  readonly setThemeModeUseCase: SetThemeModeUseCase;
  readonly logoutUseCase: LogoutUseCase;
  readonly onEffect: (effect: ProfileEffect) => void;
  readonly onAnalyticsEvent?: ProfileAnalyticsHandler;
}

function createInitialState(themeMode: ThemeMode): ProfileUiState {
  return {
    isLoading: true,
    isSaving: false,
    user: null,
    errorMessage: null,
    themeMode,
    showAvatarPicker: false,
    showEditNameDialog: false,
    editNameError: null,
    showSignOutDialog: false,
    showLevelPicker: false,
    showPlacementIntroDialog: false,
    showSupportDialog: false,
  };
}

/**
 * MVI controller for the Profile & Settings screen.
 *
 * Owns the immutable `ProfileUiState`, processes `ProfileIntent`s and emits one-shot
 * `ProfileEffect`s for navigation. Guest users never issue authenticated network calls:
 * profile edits route them to the login screen while theme selection persists locally.
 */
export function useProfileController(deps: UseProfileControllerDeps) {
  const depsRef = useRef(deps);
  depsRef.current = deps;

  const [state, setState] = useState<ProfileUiState>(() =>
    createInitialState(deps.getThemeModeUseCase.execute()),
  );
  const stateRef = useRef(state);
  stateRef.current = state;
  const isFetchingRef = useRef(false);

  const loadProfile = useCallback(async () => {
    if (isFetchingRef.current) return;
    isFetchingRef.current = true;
    setState((prev) => ({
      ...prev,
      isLoading: prev.user === null,
      errorMessage: null,
    }));

    try {
      const result = await depsRef.current.getUserProfileUseCase.execute();
      if (result.ok) {
        setState((prev) => ({
          ...prev,
          isLoading: false,
          user: result.data,
          errorMessage: null,
        }));
        return;
      }
      setState((prev) => ({
        ...prev,
        isLoading: false,
        errorMessage: result.error.message || LOAD_ERROR,
      }));
    } finally {
      isFetchingRef.current = false;
    }
  }, []);

  const refresh = useCallback(() => {
    setState((prev) => ({
      ...prev,
      themeMode: depsRef.current.getThemeModeUseCase.execute(),
    }));
    void loadProfile();
  }, [loadProfile]);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  // Auto-dismiss the in-content error toast 3.5s after a failed mutation when the user is loaded.
  useEffect(() => {
    if (state.errorMessage === null || state.user === null) return;
    const timer = setTimeout(() => {
      setState((prev) => ({ ...prev, errorMessage: null }));
    }, ERROR_TOAST_DISMISS_MS);
    return () => clearTimeout(timer);
  }, [state.errorMessage, state.user]);

  const updateProfile = useCallback(async (input: UpdateProfileInput) => {
    setState((prev) => ({ ...prev, isSaving: true }));
    const result = await depsRef.current.updateUserProfileUseCase.execute(input);
    if (result.ok) {
      setState((prev) => ({
        ...prev,
        isSaving: false,
        user: result.data,
        errorMessage: null,
        editNameError: null,
      }));
    } else {
      setState((prev) => ({
        ...prev,
        isSaving: false,
        errorMessage: result.error.message || SAVE_ERROR,
      }));
    }
  }, []);

  const saveNickName = useCallback(
    (raw: string) => {
      const trimmed = raw.trim();
      if (trimmed.length < NICKNAME_MIN_LENGTH || trimmed.length > NICKNAME_MAX_LENGTH) {
        setState((prev) => ({ ...prev, editNameError: NICKNAME_VALIDATION_MESSAGE }));
        return;
      }
      setState((prev) => ({ ...prev, showEditNameDialog: false, editNameError: null }));
      void updateProfile({ nickName: trimmed });
    },
    [updateProfile],
  );

  const selectAvatar = useCallback(
    (avatarKey: string) => {
      setState((prev) => ({ ...prev, showAvatarPicker: false }));
      void updateProfile({ avatar: avatarKey });
    },
    [updateProfile],
  );

  const selectLevel = useCallback(
    (level: string) => {
      setState((prev) => ({ ...prev, showLevelPicker: false }));
      depsRef.current.onAnalyticsEvent?.('user_level_changed', { new_level: level });
      void updateProfile({ languageLevel: level });
    },
    [updateProfile],
  );

  const selectTheme = useCallback((mode: ThemeMode) => {
    depsRef.current.onAnalyticsEvent?.('theme_changed', { theme: mode });
    depsRef.current.setThemeModeUseCase.execute(mode);
    setState((prev) => ({ ...prev, themeMode: mode }));
  }, []);

  const confirmSignOut = useCallback(async () => {
    setState((prev) => ({ ...prev, showSignOutDialog: false }));
    depsRef.current.onAnalyticsEvent?.('logout', {});
    try {
      await depsRef.current.logoutUseCase.execute();
    } catch {
      // Best-effort remote token invalidation; navigation proceeds regardless.
    }
    depsRef.current.onEffect({ type: 'NAVIGATE_TO_LOGIN' });
  }, []);

  const guardGuestEdit = useCallback((open: () => void) => {
    if (stateRef.current.user?.isGuest ?? true) {
      depsRef.current.onEffect({ type: 'NAVIGATE_TO_LOGIN' });
      return;
    }
    open();
  }, []);

  const processIntent = useCallback(
    (intent: ProfileIntent) => {
      switch (intent.type) {
        case 'LOAD_PROFILE':
          void loadProfile();
          break;
        case 'REFRESH':
          refresh();
          break;
        case 'BACK_CLICKED':
          depsRef.current.onEffect({ type: 'NAVIGATE_BACK' });
          break;
        case 'LOGIN_CLICKED':
          depsRef.current.onEffect({ type: 'NAVIGATE_TO_LOGIN' });
          break;
        case 'UPGRADE_CLICKED':
          depsRef.current.onEffect({ type: 'NAVIGATE_TO_SUBSCRIPTION' });
          break;
        case 'AVATAR_PICKER_OPENED':
          guardGuestEdit(() => setState((prev) => ({ ...prev, showAvatarPicker: true })));
          break;
        case 'AVATAR_SELECTED':
          selectAvatar(intent.avatarKey);
          break;
        case 'EDIT_NAME_OPENED':
          guardGuestEdit(() =>
            setState((prev) => ({ ...prev, showEditNameDialog: true, editNameError: null })),
          );
          break;
        case 'EDIT_NAME_CLEARED':
          setState((prev) => ({ ...prev, editNameError: null }));
          break;
        case 'SAVE_NICKNAME':
          saveNickName(intent.nickName);
          break;
        case 'LEVEL_PICKER_OPENED':
          guardGuestEdit(() => setState((prev) => ({ ...prev, showLevelPicker: true })));
          break;
        case 'SELECT_LEVEL':
          selectLevel(intent.level);
          break;
        case 'THEME_SELECTED':
          selectTheme(intent.mode);
          break;
        case 'PLACEMENT_CARD_CLICKED':
          setState((prev) => ({ ...prev, showPlacementIntroDialog: true }));
          break;
        case 'PLACEMENT_CONFIRM':
          setState((prev) => ({ ...prev, showPlacementIntroDialog: false }));
          depsRef.current.onEffect({ type: 'NAVIGATE_TO_PLACEMENT_TEST' });
          break;
        case 'STORY_VIDEO_CLICKED':
          depsRef.current.onEffect({ type: 'NAVIGATE_TO_INTRO_VIDEO' });
          break;
        case 'SUPPORT_CLICKED':
          setState((prev) => ({ ...prev, showSupportDialog: true }));
          break;
        case 'SIGN_OUT_CLICKED':
          setState((prev) => ({ ...prev, showSignOutDialog: true }));
          break;
        case 'SIGN_OUT_CONFIRMED':
          void confirmSignOut();
          break;
        case 'DISMISS_DIALOGS':
          setState((prev) => ({
            ...prev,
            showAvatarPicker: false,
            showEditNameDialog: false,
            editNameError: null,
            showSignOutDialog: false,
            showLevelPicker: false,
            showPlacementIntroDialog: false,
            showSupportDialog: false,
          }));
          break;
        case 'DISMISS_ERROR':
          setState((prev) => ({ ...prev, errorMessage: null }));
          break;
      }
    },
    [confirmSignOut, guardGuestEdit, loadProfile, refresh, saveNickName, selectAvatar, selectLevel, selectTheme],
  );

  return { uiState: state, processIntent };
}
