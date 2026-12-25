import { useCallback, useRef, useState } from 'react';
import type { SetHasSeenIntroVideoUseCase } from '@aispeaking/domain';
import {
  DEFAULT_INTRO_VIDEO_URL,
  type IntroEffect,
  type IntroEntrySource,
  type IntroIntent,
  type IntroUiState,
} from './introContract.js';

export interface IntroControllerDeps {
  readonly source: IntroEntrySource;
  readonly videoUrl?: string;
  readonly setHasSeenIntroVideoUseCase: SetHasSeenIntroVideoUseCase;
  readonly onEffect: (effect: IntroEffect) => void;
  readonly onAnalyticsEvent?: (
    name: string,
    params?: Readonly<Record<string, string | number | boolean>>,
  ) => void;
}

export function useIntroController(deps: IntroControllerDeps) {
  const depsRef = useRef(deps);
  depsRef.current = deps;
  const hasExitedRef = useRef(false);
  const startedAtRef = useRef<number | null>(null);

  const [uiState, setUiState] = useState<IntroUiState>({
    source: deps.source,
    isPlayingVideo: false,
    videoUrl: deps.videoUrl ?? DEFAULT_INTRO_VIDEO_URL,
  });

  const emitCompletionEffect = useCallback((source: IntroEntrySource) => {
    depsRef.current.onEffect({
      type: source === 'profile' ? 'NAVIGATE_BACK' : 'NAVIGATE_TO_MAIN',
    });
  }, []);

  const processIntent = useCallback(
    (intent: IntroIntent) => {
      const currentSource = depsRef.current.source;

      switch (intent.type) {
        case 'START_PLAYBACK':
          hasExitedRef.current = false;
          startedAtRef.current = Date.now();
          depsRef.current.onAnalyticsEvent?.('intro_started', {
            replay: currentSource === 'profile',
          });
          // Persist immediately so closing or refreshing mid-playback does not replay intro on next launch
          depsRef.current.setHasSeenIntroVideoUseCase.execute(true);
          setUiState((prev) => ({ ...prev, isPlayingVideo: true }));
          break;

        case 'VIDEO_ENDED':
        case 'VIDEO_ERROR':
          if (hasExitedRef.current) return;
          hasExitedRef.current = true;
          if (intent.type === 'VIDEO_ENDED') {
            const durationSec = startedAtRef.current
              ? Math.max(0, Math.round((Date.now() - startedAtRef.current) / 1000))
              : 0;
            depsRef.current.onAnalyticsEvent?.('intro_completed', {
              duration_sec: durationSec,
            });
          }
          depsRef.current.setHasSeenIntroVideoUseCase.execute(true);
          emitCompletionEffect(currentSource);
          break;

        case 'SKIP': {
          if (currentSource !== 'splash' || hasExitedRef.current) return;
          hasExitedRef.current = true;
          const elapsedSec = startedAtRef.current
            ? Math.max(0, Math.round((Date.now() - startedAtRef.current) / 1000))
            : 0;
          depsRef.current.onAnalyticsEvent?.('intro_skipped', {
            elapsed_sec: elapsedSec,
          });
          depsRef.current.setHasSeenIntroVideoUseCase.execute(true);
          depsRef.current.onEffect({ type: 'NAVIGATE_TO_MAIN' });
          break;
        }

        case 'BACK':
          if (currentSource !== 'profile' || hasExitedRef.current) return;
          hasExitedRef.current = true;
          depsRef.current.onEffect({ type: 'NAVIGATE_BACK' });
          break;
      }
    },
    [emitCompletionEffect],
  );

  return {
    uiState,
    processIntent,
  };
}
