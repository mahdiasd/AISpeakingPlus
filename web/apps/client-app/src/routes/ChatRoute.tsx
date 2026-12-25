import { useCallback, useEffect, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ChatScreen, useChatController, type ChatEffect } from '@aispeaking/feature-chat';
import { appContainer } from '../di/container.js';
import {
  appQueryClient,
  invalidateAfterStageComplete,
  invalidateLeitnerHud,
} from '../query/queryClient.js';
import { deriveChatGuardInit } from './chatHistoryGuard.js';
import { logEvent } from '../telemetry/telemetry.js';

/**
 * Lazy-loaded `/chat/:stageId` route: wires the chat controller dependencies from the
 * app container, intercepts browser/hardware back navigation to trigger the finish
 * confirmation dialog, and renders the Liquid Glass chat screen.
 */
export function ChatRoute() {
  const navigate = useNavigate();
  const { stageId } = useParams<{ stageId: string }>();

  const sentinelPushedRef = useRef(false);
  const allowExitRef = useRef(false);
  const initialIdxRef = useRef(0);

  const goBack = useCallback(() => {
    allowExitRef.current = true;
    if (sentinelPushedRef.current) {
      sentinelPushedRef.current = false;
      if (initialIdxRef.current > 0) {
        navigate(-2);
      } else {
        navigate('/home', { replace: true });
      }
      return;
    }
    if (window.history.length > 1) navigate(-1);
    else navigate('/home', { replace: true });
  }, [navigate]);

  const handleEffect = useCallback(
    (effect: ChatEffect) => {
      if (effect.type === 'NAVIGATE_BACK') goBack();
    },
    [goBack],
  );

  const { uiState, actions } = useChatController({
    stageId: stageId ?? '',
    getStageDetailUseCase: appContainer.getStageDetailUseCase,
    getCurrentAccessTierUseCase: appContainer.getCurrentAccessTierUseCase,
    getUserProfileUseCase: appContainer.getUserProfileUseCase,
    sendStageChatMessageStreamUseCase: appContainer.sendStageChatMessageStreamUseCase,
    requestStageHintUseCase: appContainer.requestStageHintUseCase,
    submitStageEvaluationUseCase: appContainer.submitStageEvaluationUseCase,
    lookupDictionaryUseCase: appContainer.lookupDictionaryUseCase,
    addLeitnerCardUseCase: appContainer.addLeitnerCardUseCase,
    getSttEngineUseCase: appContainer.getSttEngineUseCase,
    saveSttEngineUseCase: appContainer.saveSttEngineUseCase,
    sttRepository: appContainer.sttRepository,
    ttsRepository: appContainer.ttsRepository,
    guideRepository: appContainer.guideRepository,
    saveLocalGuestProgressUseCase: appContainer.saveLocalGuestProgressUseCase,
    onEffect: handleEffect,
    onAnalyticsEvent: logEvent,
  });

  const uiStateRef = useRef(uiState);
  uiStateRef.current = uiState;
  const actionsRef = useRef(actions);
  actionsRef.current = actions;
  const prevEvaluationRef = useRef(uiState.evaluationSession);

  useEffect(() => {
    if (prevEvaluationRef.current === null && uiState.evaluationSession !== null) {
      void invalidateAfterStageComplete(appQueryClient);
    }
    prevEvaluationRef.current = uiState.evaluationSession;
  }, [uiState.evaluationSession]);

  useEffect(
    () => () => {
      void invalidateLeitnerHud(appQueryClient);
    },
    [],
  );

  useEffect(() => {
    if (!stageId) return undefined;

    if (!sentinelPushedRef.current) {
      const guard = deriveChatGuardInit(window.history.state);
      initialIdxRef.current = guard.initialIdx;
      if (!guard.adoptExistingGuard) {
        const historyState = window.history.state as unknown;
        window.history.pushState(
          { ...(typeof historyState === 'object' && historyState !== null ? historyState : {}), chatBackGuard: true },
          '',
          window.location.href,
        );
      }
      sentinelPushedRef.current = true;
    }

    const handlePopState = () => {
      if (allowExitRef.current) return;

      const current = uiStateRef.current;
      if (current.stageLoadError != null || current.stage == null) {
        allowExitRef.current = true;
        sentinelPushedRef.current = false;
        if (initialIdxRef.current > 0) {
          navigate(-1);
        } else {
          navigate('/home', { replace: true });
        }
        return;
      }

      const historyState = window.history.state as Record<string, unknown> | null;
      window.history.pushState(
        { ...(typeof historyState === 'object' && historyState !== null ? historyState : {}), chatBackGuard: true },
        '',
        window.location.href,
      );

      if (!current.isSubmittingEvaluation && current.evaluationSession == null) {
        actionsRef.current.openExitConfirmDialog(false);
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
    };
  }, [stageId, navigate]);

  if (!stageId) {
    return null;
  }

  return <ChatScreen uiState={uiState} actions={actions} onNavigateBack={goBack} />;
}

export default ChatRoute;
