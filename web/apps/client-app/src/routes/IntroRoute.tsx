import { useCallback, useEffect } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  DEFAULT_INTRO_VIDEO_URL,
  IntroScreen,
  useIntroController,
  type IntroEffect,
  type IntroEntrySource,
} from '@aispeaking/feature-intro';
import { resolveServerUrl } from '../config/distribution.js';
import { appContainer } from '../di/container.js';
import { logEvent } from '../telemetry/telemetry.js';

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

  useEffect(() => {
    if (source === 'splash') {
      void import('./HomeRoute.js');
    }
  }, [source]);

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
    videoUrl: resolveServerUrl(DEFAULT_INTRO_VIDEO_URL),
    setHasSeenIntroVideoUseCase: appContainer.setHasSeenIntroVideoUseCase,
    onEffect: handleEffect,
    onAnalyticsEvent: logEvent,
  });

  return <IntroScreen uiState={uiState} onIntent={processIntent} />;
}

export default IntroRoute;
