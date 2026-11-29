import { useCallback } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  IntroScreen,
  useIntroController,
  type IntroEffect,
  type IntroEntrySource,
} from '@aispeaking/feature-intro';
import { appContainer } from '../di/container.js';

interface IntroLocationState {
  readonly source?: IntroEntrySource;
}

export function IntroRoute() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const stateSource = (location.state as IntroLocationState | null)?.source;
  const querySource = searchParams.get('source');
  const source: IntroEntrySource =
    stateSource === 'profile' || querySource === 'profile' ? 'profile' : 'splash';

  const handleEffect = useCallback(
    (effect: IntroEffect) => {
      switch (effect.type) {
        case 'NAVIGATE_TO_MAIN':
          navigate('/home', { replace: true });
          break;
        case 'NAVIGATE_BACK':
          if (window.history.length > 1) {
            navigate(-1);
          } else {
            navigate('/home', { replace: true });
          }
          break;
      }
    },
    [navigate],
  );

  const { uiState, processIntent } = useIntroController({
    source,
    setHasSeenIntroVideoUseCase: appContainer.setHasSeenIntroVideoUseCase,
    onEffect: handleEffect,
  });

  return <IntroScreen uiState={uiState} onIntent={processIntent} />;
}

export default IntroRoute;
