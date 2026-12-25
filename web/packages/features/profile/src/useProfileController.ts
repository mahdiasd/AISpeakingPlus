import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  queryKeys,
  type GetThemeModeUseCase,
  type GetUserProfileUseCase,
  type LogoutUseCase,
  type SetThemeModeUseCase,
  type UpdateUserProfileUseCase,
} from '@aispeaking/domain';
import {
  NICKNAME_MAX_LENGTH,
  NICKNAME_MIN_LENGTH,
  NICKNAME_VALIDATION_MESSAGE,
  type DetailedUserProfile,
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

interface ProfileLocalUiState {
  readonly isSaving: boolean;
  readonly mutationError: string | null;
  readonly themeMode: ThemeMode;
  readonly showAvatarPicker: boolean;
  readonly showEditNameDialog: boolean;
  readonly editNameError: string | null;
  readonly showSignOutDialog: boolean;
  readonly showLevelPicker: boolean;
  readonly showPlacementIntroDialog: boolean;
  readonly showSupportDialog: boolean;
}

function createInitialLocalState(themeMode: ThemeMode): ProfileLocalUiState {
  return {
    isSaving: false,
    mutationError: null,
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
  const queryClient = useQueryClient();
  const depsRef = useRef(deps);
  depsRef.current = deps;

  const [local, setLocal] = useState<ProfileLocalUiState>(() =>
    createInitialLocalState(deps.getThemeModeUseCase.execute()),
  );

  const profileQuery = useQuery<DetailedUserProfile>({
    queryKey: queryKeys.user.profile,
    queryFn: async () => {
      const result = await depsRef.current.getUserProfileUseCase.execute();
      if (!result.ok) {
        throw new Error(result.error.message || LOAD_ERROR);
      }
      return result.data;
    },
  });

  const user = profileQuery.data ?? null;
  const userRef = useRef(user);
  userRef.current = user;

  const errorMessage =
    local.mutationError ??
    (profileQuery.isError && user === null
      ? profileQuery.error instanceof Error && profileQuery.error.message
        ? profileQuery.error.message
        : LOAD_ERROR
      : null);

  const uiState: ProfileUiState = useMemo(
    () => ({
      isLoading: profileQuery.isPending,
      isSaving: local.isSaving,
      user,
      errorMessage,
      themeMode: local.themeMode,
      showAvatarPicker: local.showAvatarPicker,
      showEditNameDialog: local.showEditNameDialog,
      editNameError: local.editNameError,
      showSignOutDialog: local.showSignOutDialog,
      showLevelPicker: local.showLevelPicker,
      showPlacementIntroDialog: local.showPlacementIntroDialog,
      showSupportDialog: local.showSupportDialog,
    }),
    [profileQuery.isPending, user, errorMessage, local],
  );

  // Auto-dismiss the in-content error toast 3.5s after a failed mutation when the user is loaded.
  useEffect(() => {
    if (local.mutationError === null || user === null) return;
    const timer = setTimeout(() => {
      setLocal((prev) => ({ ...prev, mutationError: null }));
    }, ERROR_TOAST_DISMISS_MS);
    return () => clearTimeout(timer);
  }, [local.mutationError, user]);

  const refresh = useCallback(() => {
    setLocal((prev) => ({
      ...prev,
      mutationError: null,
      themeMode: depsRef.current.getThemeModeUseCase.execute(),
    }));
    void profileQuery.refetch();
  }, [profileQuery]);

  const updateProfile = useCallback(
    async (input: UpdateProfileInput) => {
      setLocal((prev) => ({ ...prev, isSaving: true }));
      const result = await depsRef.current.updateUserProfileUseCase.execute(input);
      if (result.ok) {
        const hasNickname = input.nickName !== undefined;
        const hasAvatar = input.avatar !== undefined;
        if (hasNickname || hasAvatar) {
          depsRef.current.onAnalyticsEvent?.('profile_updated', {
            changed_fields: hasNickname && hasAvatar ? 'both' : hasNickname ? 'nickname' : 'avatar',
          });
        }
        queryClient.setQueryData(queryKeys.user.profile, result.data);
        void queryClient.invalidateQueries({ queryKey: queryKeys.home.hud });
        if (input.languageLevel !== undefined) {
          void queryClient.invalidateQueries({ queryKey: queryKeys.home.all });
          void queryClient.invalidateQueries({ queryKey: queryKeys.stages.all });
        }
        setLocal((prev) => ({
          ...prev,
          isSaving: false,
          mutationError: null,
          editNameError: null,
        }));
      } else {
        setLocal((prev) => ({
          ...prev,
          isSaving: false,
          mutationError: result.error.message || SAVE_ERROR,
        }));
      }
    },
    [queryClient],
  );

  const saveNickName = useCallback(
    (raw: string) => {
      const trimmed = raw.trim();
      if (trimmed.length < NICKNAME_MIN_LENGTH || trimmed.length > NICKNAME_MAX_LENGTH) {
        setLocal((prev) => ({ ...prev, editNameError: NICKNAME_VALIDATION_MESSAGE }));
        return;
      }
      setLocal((prev) => ({ ...prev, showEditNameDialog: false, editNameError: null }));
      void updateProfile({ nickName: trimmed });
    },
    [updateProfile],
  );

  const selectAvatar = useCallback(
    (avatarKey: string) => {
      setLocal((prev) => ({ ...prev, showAvatarPicker: false }));
      void updateProfile({ avatar: avatarKey });
    },
    [updateProfile],
  );

  const selectLevel = useCallback(
    (level: string) => {
      setLocal((prev) => ({ ...prev, showLevelPicker: false }));
      depsRef.current.onAnalyticsEvent?.('user_level_changed', { new_level: level });
      void updateProfile({ languageLevel: level });
    },
    [updateProfile],
  );

  const selectTheme = useCallback((mode: ThemeMode) => {
    depsRef.current.onAnalyticsEvent?.('theme_changed', { theme: mode });
    depsRef.current.setThemeModeUseCase.execute(mode);
    setLocal((prev) => ({ ...prev, themeMode: mode }));
  }, []);

  const confirmSignOut = useCallback(async () => {
    setLocal((prev) => ({ ...prev, showSignOutDialog: false }));
    depsRef.current.onAnalyticsEvent?.('logout', {});
    try {
      await depsRef.current.logoutUseCase.execute();
    } catch {
      // Best-effort remote token invalidation; navigation proceeds regardless.
    }
    queryClient.clear();
    depsRef.current.onEffect({ type: 'NAVIGATE_TO_LOGIN' });
  }, [queryClient]);

  const guardGuestEdit = useCallback((open: () => void) => {
    if (userRef.current?.isGuest ?? true) {
      depsRef.current.onEffect({ type: 'NAVIGATE_TO_LOGIN' });
      return;
    }
    open();
  }, []);

  const processIntent = useCallback(
    (intent: ProfileIntent) => {
      switch (intent.type) {
        case 'LOAD_PROFILE':
          setLocal((prev) => ({ ...prev, mutationError: null }));
          void profileQuery.refetch();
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
          guardGuestEdit(() => setLocal((prev) => ({ ...prev, showAvatarPicker: true })));
          break;
        case 'AVATAR_SELECTED':
          selectAvatar(intent.avatarKey);
          break;
        case 'EDIT_NAME_OPENED':
          guardGuestEdit(() =>
            setLocal((prev) => ({ ...prev, showEditNameDialog: true, editNameError: null })),
          );
          break;
        case 'EDIT_NAME_CLEARED':
          setLocal((prev) => ({ ...prev, editNameError: null }));
          break;
        case 'SAVE_NICKNAME':
          saveNickName(intent.nickName);
          break;
        case 'LEVEL_PICKER_OPENED':
          guardGuestEdit(() => setLocal((prev) => ({ ...prev, showLevelPicker: true })));
          break;
        case 'SELECT_LEVEL':
          selectLevel(intent.level);
          break;
        case 'THEME_SELECTED':
          selectTheme(intent.mode);
          break;
        case 'PLACEMENT_CARD_CLICKED':
          setLocal((prev) => ({ ...prev, showPlacementIntroDialog: true }));
          break;
        case 'PLACEMENT_CONFIRM':
          setLocal((prev) => ({ ...prev, showPlacementIntroDialog: false }));
          depsRef.current.onEffect({ type: 'NAVIGATE_TO_PLACEMENT_TEST' });
          break;
        case 'STORY_VIDEO_CLICKED':
          depsRef.current.onEffect({ type: 'NAVIGATE_TO_INTRO_VIDEO' });
          break;
        case 'SUPPORT_CLICKED':
          setLocal((prev) => ({ ...prev, showSupportDialog: true }));
          break;
        case 'SIGN_OUT_CLICKED':
          setLocal((prev) => ({ ...prev, showSignOutDialog: true }));
          break;
        case 'SIGN_OUT_CONFIRMED':
          void confirmSignOut();
          break;
        case 'DISMISS_DIALOGS':
          setLocal((prev) => ({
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
          setLocal((prev) => ({ ...prev, mutationError: null }));
          break;
      }
    },
    [
      confirmSignOut,
      guardGuestEdit,
      profileQuery,
      refresh,
      saveNickName,
      selectAvatar,
      selectLevel,
      selectTheme,
    ],
  );

  return { uiState, processIntent };
}
