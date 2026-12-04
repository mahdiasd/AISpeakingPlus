import { useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ChatScreen, useChatController, type ChatEffect } from '@aispeaking/feature-chat';
import { appContainer } from '../di/container.js';

/**
 * Lazy-loaded `/chat/:stageId` route: wires the chat controller dependencies from the
 * app container and renders the Liquid Glass chat screen.
 */
export function ChatRoute() {
  const navigate = useNavigate();
  const { stageId } = useParams<{ stageId: string }>();

  const goBack = useCallback(() => {
    // In-app deep links (from /home or /stages) have history to pop; fall back to /home.
    if (window.history.length > 1) navigate(-1);
    else navigate('/home');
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
    onEffect: handleEffect,
  });

  if (!stageId) {
    return null;
  }

  return <ChatScreen uiState={uiState} actions={actions} onNavigateBack={goBack} />;
}

export default ChatRoute;
