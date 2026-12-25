import { useCallback, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ProfileScreen,
  useProfileController,
  type ProfileEffect,
} from '@aispeaking/feature-profile';
import { appContainer } from '../di/container.js';
import {
  clearUserTelemetryOnLogout,
  logEvent,
  setUserProperty,
  syncUserProfileTelemetry,
} from '../telemetry/telemetry.js';

export function ProfileRoute() {
  const navigate = useNavigate();

  const handleEffect = useCallback(
    (effect: ProfileEffect) => {
      switch (effect.type) {
        case 'NAVIGATE_BACK':
          navigate('/home');
          break;
        case 'NAVIGATE_TO_LOGIN':
          navigate('/login');
          break;
        case 'NAVIGATE_TO_SUBSCRIPTION':
          navigate('/subscription');
          break;
        case 'NAVIGATE_TO_PLACEMENT_TEST':
          navigate('/placement-test');
          break;
        case 'NAVIGATE_TO_INTRO_VIDEO':
          navigate('/intro', { state: { source: 'profile' } });
          break;
      }
    },
    [navigate],
  );

  const handleAnalyticsEvent = useCallback(
    (name: string, params?: Readonly<Record<string, string | number>>) => {
      logEvent(name, params);
      if (name === 'theme_changed' && params?.theme) {
        setUserProperty('theme_mode', params.theme);
      } else if (name === 'user_level_changed' && params?.new_level) {
        setUserProperty('language_level', params.new_level);
      } else if (name === 'logout') {
        clearUserTelemetryOnLogout();
      }
    },
    [],
  );

  const { uiState, processIntent } = useProfileController({
    getUserProfileUseCase: appContainer.getUserProfileUseCase,
    updateUserProfileUseCase: appContainer.updateUserProfileUseCase,
    getThemeModeUseCase: appContainer.getThemeModeUseCase,
    setThemeModeUseCase: appContainer.setThemeModeUseCase,
    logoutUseCase: appContainer.logoutUseCase,
    onEffect: handleEffect,
    onAnalyticsEvent: handleAnalyticsEvent,
  });

  useEffect(() => {
    const user = uiState.user;
    if (!user || user.isGuest || !user.id) return;
    syncUserProfileTelemetry({
      userId: user.id,
      accessTier: user.subscription.isSubscriber ? 'PREMIUM' : 'FREE',
      languageLevel: user.languageLevel,
      totalStars: user.totalStars,
    });
  }, [uiState.user]);

  return <ProfileScreen uiState={uiState} onIntent={processIntent} />;
}

export default ProfileRoute;
