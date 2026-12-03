import { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ProfileScreen,
  useProfileController,
  type ProfileEffect,
} from '@aispeaking/feature-profile';
import { appContainer } from '../di/container.js';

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

  const { uiState, processIntent } = useProfileController({
    getUserProfileUseCase: appContainer.getUserProfileUseCase,
    updateUserProfileUseCase: appContainer.updateUserProfileUseCase,
    getThemeModeUseCase: appContainer.getThemeModeUseCase,
    setThemeModeUseCase: appContainer.setThemeModeUseCase,
    logoutUseCase: appContainer.logoutUseCase,
    onEffect: handleEffect,
  });

  return <ProfileScreen uiState={uiState} onIntent={processIntent} />;
}

export default ProfileRoute;
