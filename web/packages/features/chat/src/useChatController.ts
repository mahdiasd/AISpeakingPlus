import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  buildChatHistory,
  collectLocalGrammarErrors,
  createAiMessage,
  createChatUid,
  createUserMessage,
  lastUserMessage,
  type AiVoiceState,
  type ChatMessage,
  type ChatUserMessage,
  type EvaluationSubmission,
} from '@aispeaking/domain';
import type { DictionaryEntry } from '@aispeaking/domain/models/dictionary';
import type { SttConnectionStatus, SttEngine } from '@aispeaking/domain/models/stt';
import type { EvaluationSession } from '@aispeaking/domain';
import {
  buildGuideSteps,
  CHAT_GUIDE_KEY,
  createInitialChatState,
  DEFAULT_USER_LEVEL,
  type ChatInputMode,
  type ChatUiState,
  type UseChatControllerDeps,
} from './ChatContract.js';
import { WebAudioPlaybackEngine } from './audio/WebAudioPlaybackEngine.js';
import { WebSpeechRecorder } from './audio/WebSpeechRecorder.js';

/** Named intents exposed to the view layer. */
export interface ChatActions {
  readonly onMessageTextChanged: (text: string) => void;
  readonly setInputMode: (mode: ChatInputMode) => void;
  readonly clearMessageText: () => void;
  readonly sendMessage: () => void;
  readonly retrySendMessage: () => void;
  readonly toggleRecording: (start: boolean) => void;
  readonly requestHint: () => void;
  readonly dismissHint: () => void;
  readonly reconnectSttSocket: () => void;
  readonly setSttEngine: (engine: SttEngine) => void;
  readonly setSettingsSheetVisible: (visible: boolean) => void;
  readonly startOnDeviceModelDownload: () => void;
  readonly cancelOnDeviceModelDownload: () => void;
  readonly requestMicrophonePermission: () => void;
  readonly dismissMicPermissionDialog: () => void;
  readonly playAiVoice: (uid: string) => void;
  readonly stopAiVoice: (uid: string) => void;
  readonly openObjectiveSheet: () => void;
  readonly closeObjectiveSheet: () => void;
  readonly openLanguageLevelSheet: () => void;
  readonly closeLanguageLevelSheet: () => void;
  readonly openHintConfirmDialog: () => void;
  readonly closeHintConfirmDialog: () => void;
  readonly openExitConfirmDialog: (isFinishAction: boolean) => void;
  readonly closeExitConfirmDialog: () => void;
  readonly confirmFinish: () => void;
  readonly confirmExitWithoutSave: () => void;
  readonly submitEvaluation: () => void;
  readonly dismissFinishConfirmDialog: () => void;
  readonly continueChattingAfterFinish: () => void;
  readonly replayStage: () => void;
  readonly openWordSelector: (sentence: string) => void;
  readonly closeWordSelector: () => void;
  readonly lookupWord: (word: string, context: string | null) => void;
  readonly retryDictionaryLookup: () => void;
  readonly closeDictionarySheet: () => void;
  readonly playDictionaryAudio: (url: string) => void;
  readonly stopDictionaryAudio: () => void;
  readonly addCardToLeitner: (entry: DictionaryEntry) => void;
  readonly startGuide: () => void;
  readonly nextGuideStep: () => void;
  readonly dismissGuide: () => void;
  readonly retryLoadStage: () => void;
  readonly showToast: (message: string) => void;
}

/** Maximum number of conversation turns before auto-finishing. */
/** Persian/Arabic script ranges, rejected in chat input. */
const NON_ENGLISH_SCRIPT = /[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/g;

const FALLBACK_MAX_TURNS = 12;

/** Delay after an AI voice finishes before auto-submitting the evaluation. */
const AUTO_EVAL_DELAY_MS = 500;
/** Safety timeout if TTS playback hangs. */
const AUTO_EVAL_AUDIO_TIMEOUT_MS = 25_000;
/** Delay before auto-evaluating when the AI turn has no audio. */
const AUTO_EVAL_NO_AUDIO_DELAY_MS = 900;

/**
 * MVI controller for the AI stage chat screen. Owns the immutable {@link ChatUiState},
 * the SSE chat-turn lifecycle, live STT streaming, Kokoro TTS playback, dictionary
 * lookup, rubric evaluation, and the first-visit spotlight guide.
 */
export function useChatController(deps: UseChatControllerDeps): {
  readonly uiState: ChatUiState;
  readonly actions: ChatActions;
} {
  const [state, setState] = useState<ChatUiState>(() => createInitialChatState());
  const stateRef = useRef(state);
  stateRef.current = state;

  const depsRef = useRef(deps);
  depsRef.current = deps;

  const mountedRef = useRef(true);
  const stageLoadedRef = useRef(false);
  const recorderRef = useRef<WebSpeechRecorder | null>(null);
  const playbackRef = useRef<WebAudioPlaybackEngine | null>(null);
  const sessionRef = useRef<import('@aispeaking/domain/repositories/sttRepository').SttSession | null>(null);
  const finalizedTranscriptRef = useRef('');
  const acceptFinalTranscriptRef = useRef(false);
  const streamAbortRef = useRef<AbortController | null>(null);
  const autoEvalTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const recordingPrepTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const patch = useCallback((partial: Partial<ChatUiState>) => {
    if (!mountedRef.current) return;
    setState((prev) => ({ ...prev, ...partial }));
  }, []);

  const update = useCallback((updater: (prev: ChatUiState) => Partial<ChatUiState>) => {
    if (!mountedRef.current) return;
    setState((prev) => ({ ...prev, ...updater(prev) }));
  }, []);

  const recorder = useCallback((): WebSpeechRecorder => {
    if (!recorderRef.current) {
      recorderRef.current =
        depsRef.current.createRecorder?.() ?? new WebSpeechRecorder();
    }
    return recorderRef.current;
  }, []);

  const playback = useCallback((): WebAudioPlaybackEngine => {
    if (!playbackRef.current) {
      playbackRef.current =
        depsRef.current.createPlaybackEngine?.() ?? new WebAudioPlaybackEngine();
    }
    return playbackRef.current;
  }, []);

  const clearAutoEvalTimer = useCallback(() => {
    if (autoEvalTimerRef.current !== null) {
      clearTimeout(autoEvalTimerRef.current);
      autoEvalTimerRef.current = null;
    }
  }, []);

  const clearRecordingPrepTimer = useCallback(() => {
    if (recordingPrepTimerRef.current !== null) {
      clearTimeout(recordingPrepTimerRef.current);
      recordingPrepTimerRef.current = null;
    }
  }, []);

  const showToast = useCallback(
    (message: string) => {
      patch({ toastMessage: message });
      if (toastTimerRef.current !== null) clearTimeout(toastTimerRef.current);
      toastTimerRef.current = setTimeout(() => patch({ toastMessage: null }), 2000);
    },
    [patch],
  );

  /* ----------------------------- STT socket ----------------------------- */

  const stopRecordingSession = useCallback(() => {
    clearRecordingPrepTimer();
    recorder().stop();
    sessionRef.current?.stop();
  }, [clearRecordingPrepTimer, recorder]);

  const closeSttSession = useCallback(() => {
    recorder().stop();
    const session = sessionRef.current;
    sessionRef.current = null;
    if (session) {
      session.stop();
      session.close();
    }
  }, [recorder]);

  const connectSttSocket = useCallback(
    (force = false) => {
      const current = stateRef.current;
      if (
        !force &&
        (current.sttConnectionStatus === 'CONNECTED' || current.sttConnectionStatus === 'CONNECTING')
      ) {
        return;
      }
      sessionRef.current?.close();
      let hadConnected = false;
      patch({
        sttConnectionStatus: 'CONNECTING',
        sttError: null,
        onDeviceDownloadState: {
          status: 'downloading',
          loadedBytes: 0,
          totalBytes: 0,
          errorMessage: null,
        },
      });

      let session: import('@aispeaking/domain/repositories/sttRepository').SttSession | null = null;
      session = depsRef.current.sttRepository.connect({
        engine: 'ON_DEVICE',
        onDownloadProgress: (loadedBytes, totalBytes) => {
          if (!mountedRef.current || sessionRef.current !== session) return;
          patch({
            onDeviceDownloadState: {
              status: 'downloading',
              loadedBytes,
              totalBytes,
              errorMessage: null,
            },
          });
        },
      });
      sessionRef.current = session;

      void (async () => {
        try {
          for await (const event of session.events) {
            if (!mountedRef.current || sessionRef.current !== session) break;
            switch (event.type) {
              case 'ready':
                hadConnected = true;
                patch({
                  sttConnectionStatus: 'CONNECTED',
                  sttError: null,
                  showModelDownloadDialog: false,
                  onDeviceDownloadState: {
                    status: 'ready',
                    loadedBytes: 1,
                    totalBytes: 1,
                    errorMessage: null,
                  },
                });
                if (!stageLoadedRef.current) {
                  stageLoadedRef.current = true;
                  loadStage(depsRef.current.stageId);
                }
                break;
              case 'partial':
                if (stateRef.current.isRecording && !stateRef.current.isModelSpeaking && event.text) {
                  const prefix = finalizedTranscriptRef.current;
                  patch({ messageText: prefix ? `${prefix} ${event.text}` : event.text });
                }
                break;
              case 'final':
                if (acceptFinalTranscriptRef.current && !stateRef.current.isModelSpeaking && event.text) {
                  finalizedTranscriptRef.current = finalizedTranscriptRef.current
                    ? `${finalizedTranscriptRef.current} ${event.text}`
                    : event.text;
                  patch({ messageText: finalizedTranscriptRef.current });
                }
                break;
              case 'error':
                if (!hadConnected) {
                  const errMsg = event.message || 'خطای نامشخص در راه‌اندازی موتور تشخیص گفتار.';
                  patch({
                    sttConnectionStatus: 'ERROR',
                    sttError: errMsg,
                    onDeviceDownloadState: {
                      status: 'error',
                      loadedBytes: 0,
                      totalBytes: 0,
                      errorMessage: errMsg,
                    },
                  });
                  return;
                }
                if (stateRef.current.isRecording) {
                  stopRecordingSession();
                }
                patch({
                  sttConnectionStatus: 'ERROR' as SttConnectionStatus,
                  sttError: event.message || 'موتور تشخیص گفتار آماده نیست. لطفاً دوباره تلاش کن.',
                  isRecording: false,
                  isRecordingPreparing: false,
                });
                break;
              case 'disconnected':
                if (stateRef.current.isRecording) {
                  stopRecordingSession();
                }
                patch({
                  sttConnectionStatus: 'DISCONNECTED' as SttConnectionStatus,
                  sttError:
                    stateRef.current.sttError ??
                    'موتور تشخیص گفتار متوقف شد. لطفاً دوباره تلاش کن.',
                  isRecording: false,
                  isRecordingPreparing: false,
                });
                break;
            }
          }
        } catch (err) {
          const detail = err instanceof Error ? `${err.name}: ${err.message}` : String(err);
          if (!hadConnected || !stateRef.current.sttError) {
            patch({
              sttConnectionStatus: 'ERROR' as SttConnectionStatus,
              sttError: detail,
              onDeviceDownloadState: !hadConnected
                ? {
                    status: 'error',
                    loadedBytes: 0,
                    totalBytes: 0,
                    errorMessage: detail,
                  }
                : stateRef.current.onDeviceDownloadState,
            });
          }
        }
      })();
    },
    [patch, stopRecordingSession],
  );

  /* --------------------------- Stage init ------------------------------ */

  const requestInitialAiGreeting = useCallback(
    (stageId: string) => {
      const level = stateRef.current.userLevel;
      const aiUid = createChatUid('ai_init');
      let accumulated = '';
      let isDone = false;
      let starterError: string | null = null;

      update(() => ({
        messages: [createAiMessage(aiUid, '', { voiceState: 'Loading' })],
        isModelSpeaking: true,
      }));

      const controller = new AbortController();
      streamAbortRef.current = controller;

      void (async () => {
        try {
          const stream = depsRef.current.sendStageChatMessageStreamUseCase.execute(
            { stageId, userMessage: null, history: [], userLevel: level },
            controller.signal,
          );
          for await (const event of stream) {
            if (!mountedRef.current) return;
            if (event.type === 'chunk') {
              accumulated += event.delta;
              update((prev) => ({
                messages: upsertAiMessage(prev.messages, aiUid, { message: accumulated }),
                isModelSpeaking: true,
              }));
            } else if (event.type === 'text_done') {
              const payload = event.payload;
              update((prev) => ({
                messages: upsertAiMessage(prev.messages, aiUid, {
                  message: payload.message.trim().length > 0 ? payload.message : accumulated,
                  translatedMessage: payload.translatedMessage,
                  objectiveCompleted: payload.objectiveCompleted,
                }),
                isModelSpeaking: false,
              }));
            } else if (event.type === 'done') {
              isDone = true;
              const payload = event.payload;
              const hasAudio = payload.audioUrl != null && payload.audioUrl.length > 0;
              update((prev) => ({
                messages: upsertAiMessage(prev.messages, aiUid, {
                  message: payload.message.trim().length > 0 ? payload.message : accumulated,
                  translatedMessage: payload.translatedMessage,
                  audioUrl: payload.audioUrl,
                  voiceState: hasAudio ? 'Playing' : 'Failed',
                  objectiveCompleted: payload.objectiveCompleted,
                }),
                isModelSpeaking: false,
                currentlyPlayingUid: hasAudio ? aiUid : null,
                isObjectiveCompleted:
                  payload.objectiveCompleted || prev.isObjectiveCompleted,
              }));
              if (hasAudio) {
                const engine = playback();
                void engine.play(payload.audioUrl as string, () => {
                  update((prev) => ({
                    messages: setVoiceState(prev.messages, aiUid, 'Stopped'),
                    currentlyPlayingUid: prev.currentlyPlayingUid === aiUid ? null : prev.currentlyPlayingUid,
                  }));
                });
              }
            } else if (event.type === 'error') {
              starterError = event.message;
            }
          }
        } catch {
          starterError = 'نتونستیم مکالمه رو شروع کنیم. لطفاً دوباره تلاش کن.';
        }

        if (!isDone && accumulated.trim().length === 0) {
          patch({
            messages: [],
            isModelSpeaking: false,
            stageLoadError: starterError ?? 'نتونستیم مکالمه رو شروع کنیم. لطفاً دوباره تلاش کن.',
          });
        } else if (!isDone && mountedRef.current) {
          update((prev) => ({
            messages: setVoiceState(prev.messages, aiUid, 'Failed'),
            isModelSpeaking: false,
          }));
        }
      })();
    },
    [patch, playback, update],
  );

  const loadStage = useCallback(
    (stageId: string) => {
      patch({ stageLoadError: null });
      void (async () => {
        const tier = await depsRef.current.getCurrentAccessTierUseCase.execute();
        let userLevel = DEFAULT_USER_LEVEL;
        if (tier !== 'GUEST') {
          const profile = await depsRef.current.getUserProfileUseCase.execute();
          if (profile.ok && profile.data.languageLevel.trim().length > 0) {
            userLevel = profile.data.languageLevel;
          }
        }
        patch({ userLevel });

        const result = await depsRef.current.getStageDetailUseCase.execute(stageId, tier);
        if (!mountedRef.current) return;
        if (!result.ok) {
          patch({
            stage: null,
            stageLoadError:
              'نتونستیم اطلاعات این مرحله رو بارگذاری کنیم. اینترنتت رو چک کن و دوباره امتحان کن.',
          });
          return;
        }
        const stage = result.data;
        patch({
          stage,
          stageLoadError: null,
          messages: [],
          turnsCount: 0,
          hintsUsedCount: 0,
          isObjectiveCompleted: false,
          isSubmittingEvaluation: false,
          evaluationSession: null,
          hintSuggestion: null,
          hintError: null,
          hasDismissedAutoFinishDialog: false,
        });
        if (stage.initialSpeaker === 'Model') {
          requestInitialAiGreeting(stageId);
        }
        // Silently sync the microphone permission without showing a modal on screen enter.
        void recorder()
          .checkMicrophonePermission()
          .then((granted) => patch({ isMicPermissionGranted: granted }));
      })();
    },
    [patch, recorder, requestInitialAiGreeting],
  );

  /* --------------------------- Init effect ----------------------------- */

  useEffect(() => {
    mountedRef.current = true;
    patch({
      sttEngine: 'ON_DEVICE',
      sttConnectionStatus: 'DISCONNECTED',
    });
    if (!stageLoadedRef.current) {
      stageLoadedRef.current = true;
      loadStage(depsRef.current.stageId);
    }
    void (async () => {
      const cached = await (depsRef.current.sttRepository.isOnDeviceCached?.() ?? Promise.resolve(false));
      if (!mountedRef.current) return;
      if (cached) {
        connectSttSocket();
      }
    })();

    return () => {
      mountedRef.current = false;
      stageLoadedRef.current = false;
      streamAbortRef.current?.abort();
      clearAutoEvalTimer();
      clearRecordingPrepTimer();
      if (toastTimerRef.current !== null) clearTimeout(toastTimerRef.current);
      closeSttSession();
      playbackRef.current?.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Connectivity drop: stop active capture/streaming cleanly and surface an inline message.
  useEffect(() => {
    const handleOffline = () => {
      const current = stateRef.current;
      if (!current.isRecording && !current.isRecordingPreparing && !current.isModelSpeaking) return;
      stopRecordingSession();
      streamAbortRef.current?.abort();
      clearAutoEvalTimer();
      patch({
        isRecording: false,
        isRecordingPreparing: false,
        isModelSpeaking: false,
        sttError: 'اتصال اینترنت قطع شد. لطفاً دوباره متصل شو.',
      });
      showToast('اتصال اینترنت قطع شد.');
    };
    window.addEventListener('offline', handleOffline);
    return () => window.removeEventListener('offline', handleOffline);
  }, [clearAutoEvalTimer, patch, showToast, stopRecordingSession]);

  /* --------------------------- Recording ------------------------------- */

  const pauseAllAudio = useCallback(() => {
    playback().stop();
    update((prev) => ({
      messages: prev.messages.map((m) =>
        m.kind === 'ai' && m.voiceState === 'Playing' ? { ...m, voiceState: 'Stopped' as const } : m,
      ),
      currentlyPlayingUid: null,
      isDictionaryAudioPlaying: false,
    }));
  }, [playback, update]);

  const beginRecording = useCallback(() => {
    if (stateRef.current.isModelSpeaking || stateRef.current.isSubmittingEvaluation) return;
    finalizedTranscriptRef.current = '';
    acceptFinalTranscriptRef.current = true;
    patch({
      isRecording: true,
      isRecordingPreparing: true,
      messageText: '',
      sttError: null,
      hintError: null,
    });
    pauseAllAudio();
    playback().primeAudioPlayback();

    void recorder().start({
      onReady: () => patch({ isRecordingPreparing: false }),
      onFloatSamples: (samples) => sessionRef.current?.sendFloatSamples?.(samples),
      onSilence: () => {
        stopRecordingSession();
        patch({ isRecording: false, isRecordingPreparing: false });
      },
      onError: (message) => {
        stopRecordingSession();
        patch({ isRecording: false, isRecordingPreparing: false, sttError: message });
      },
    });

    // Safety: clear the preparing state after 1.8s even if the hardware is slow.
    clearRecordingPrepTimer();
    recordingPrepTimerRef.current = setTimeout(() => {
      recordingPrepTimerRef.current = null;
      if (stateRef.current.isRecording && stateRef.current.isRecordingPreparing) {
        patch({ isRecordingPreparing: false });
      }
    }, 1800);
  }, [clearRecordingPrepTimer, patch, pauseAllAudio, playback, recorder, stopRecordingSession]);

  const toggleRecording = useCallback(
    (start: boolean) => {
      if (!start) {
        stopRecordingSession();
        patch({ isRecording: false, isRecordingPreparing: false });
        return;
      }
      if (stateRef.current.isModelSpeaking || stateRef.current.isSubmittingEvaluation) return;
      pauseAllAudio();
      if (stateRef.current.onDeviceDownloadState.status !== 'ready') {
        patch({ showModelDownloadDialog: true });
        return;
      }
      playback().primeAudioPlayback();
      if (!stateRef.current.isMicPermissionGranted) {
        // Mirror the Compose flow: re-check silently first, only prompt from the dialog.
        void recorder()
          .checkMicrophonePermission()
          .then((granted) => {
            if (granted) {
              patch({ isMicPermissionGranted: true, showMicPermissionDialog: false });
              beginRecording();
            } else {
              patch({
                isMicPermissionGranted: false,
                showMicPermissionDialog: true,
                isMicPermissionPermanentlyDenied: false,
              });
            }
          });
        return;
      }
      beginRecording();
    },
    [beginRecording, patch, pauseAllAudio, playback, recorder, stopRecordingSession],
  );

  /* ---------------------------- Sending -------------------------------- */

  const runChatTurn = useCallback(
    (content: string, userUid: string, aiUid: string) => {
      void (async () => {
        const history = buildChatHistory(
          stateRef.current.messages.filter((m) => m.uid !== userUid && m.uid !== aiUid),
        );
        let accumulated = '';
        let hasTextDone = false;
        let isDone = false;

        const controller = new AbortController();
        streamAbortRef.current = controller;

        try {
          const stream = depsRef.current.sendStageChatMessageStreamUseCase.execute(
            {
              stageId: depsRef.current.stageId,
              userMessage: content,
              history,
              userLevel: stateRef.current.userLevel,
            },
            controller.signal,
          );
          for await (const event of stream) {
            if (!mountedRef.current) return;
            if (event.type === 'chunk') {
              accumulated += event.delta;
              update((prev) => ({
                messages: upsertAiMessage(prev.messages, aiUid, { message: accumulated }),
                isModelSpeaking: true,
              }));
            } else if (event.type === 'text_done') {
              hasTextDone = true;
              const payload = event.payload;
              update((prev) => ({
                messages: upsertAiMessage(
                  markUserAnswered(prev.messages, userUid, payload),
                  aiUid,
                  {
                    message: payload.message.trim().length > 0 ? payload.message : accumulated,
                    translatedMessage: payload.translatedMessage,
                    objectiveCompleted: payload.objectiveCompleted,
                  },
                ),
                isModelSpeaking: false,
              }));
            } else if (event.type === 'done') {
              isDone = true;
              const payload = event.payload;
              const hasAudio = payload.audioUrl != null && payload.audioUrl.length > 0;
              const goalCompleted = payload.objectiveCompleted || stateRef.current.isObjectiveCompleted;
              const maxTurns = stateRef.current.stage?.maxTurns ?? FALLBACK_MAX_TURNS;
              update((prev) => ({
                messages: upsertAiMessage(
                  markUserAnswered(prev.messages, userUid, payload),
                  aiUid,
                  {
                    message: payload.message.trim().length > 0 ? payload.message : accumulated,
                    translatedMessage: payload.translatedMessage,
                    audioUrl: payload.audioUrl,
                    voiceState: hasAudio ? 'Playing' : 'Failed',
                    objectiveCompleted: payload.objectiveCompleted,
                  },
                ),
                isModelSpeaking: false,
                currentlyPlayingUid: hasAudio ? aiUid : null,
                isObjectiveCompleted: goalCompleted,
              }));

              const shouldAutoComplete =
                !stateRef.current.hasDismissedAutoFinishDialog &&
                (goalCompleted || stateRef.current.turnsCount >= maxTurns);

              if (hasAudio) {
                const engine = playback();
                void engine.preload(payload.audioUrl as string);
                const finish = () => {
                  update((prev) => ({
                    messages: setVoiceState(prev.messages, aiUid, 'Stopped'),
                    currentlyPlayingUid:
                      prev.currentlyPlayingUid === aiUid ? null : prev.currentlyPlayingUid,
                  }));
                  if (shouldAutoComplete) {
                    clearAutoEvalTimer();
                    autoEvalTimerRef.current = setTimeout(() => submitRef.current(), AUTO_EVAL_DELAY_MS);
                  }
                };
                void engine.play(payload.audioUrl as string, finish);
                if (shouldAutoComplete) {
                  clearAutoEvalTimer();
                  autoEvalTimerRef.current = setTimeout(() => submitRef.current(), AUTO_EVAL_AUDIO_TIMEOUT_MS);
                }
              } else if (shouldAutoComplete) {
                clearAutoEvalTimer();
                autoEvalTimerRef.current = setTimeout(
                  () => submitRef.current(),
                  AUTO_EVAL_NO_AUDIO_DELAY_MS,
                );
              }
            }
          }
        } catch {
          // handled below
        }

        if (!isDone && mountedRef.current) {
          if (hasTextDone) {
            update((prev) => ({
              messages: setVoiceState(prev.messages, aiUid, 'Failed'),
              isModelSpeaking: false,
            }));
          } else {
            update((prev) => ({
              messages: prev.messages
                .map((message) =>
                  message.uid === userUid && message.kind === 'user'
                    ? { ...message, status: { kind: 'failed' } as const }
                    : message,
                )
                .filter((message) => message.uid !== aiUid),
              isModelSpeaking: false,
              turnsCount: Math.max(0, prev.turnsCount - 1),
            }));
          }
        }
      })();
    },
    [clearAutoEvalTimer, playback, update],
  );

  const sendMessage = useCallback(() => {
    const snapshot = stateRef.current;
    if (snapshot.isSubmittingEvaluation || snapshot.isModelSpeaking) return;
    const maxTurns = snapshot.stage?.maxTurns ?? FALLBACK_MAX_TURNS;
    if (!snapshot.hasDismissedAutoFinishDialog && snapshot.turnsCount >= maxTurns) {
      submitRef.current();
      return;
    }
    const content = snapshot.messageText.trim();
    if (content.length === 0) return;
    playback().primeAudioPlayback();
    acceptFinalTranscriptRef.current = false;
    stopRecordingSession();

    const userUid = createChatUid('user');
    const aiUid = createChatUid('ai');
    update((prev) => ({
      messages: [
        ...prev.messages,
        createUserMessage(userUid, content, { kind: 'sending' }),
        createAiMessage(aiUid, '', { voiceState: 'Loading' }),
      ],
      messageText: '',
      isRecording: false,
      isRecordingPreparing: false,
      turnsCount: prev.turnsCount + 1,
      isModelSpeaking: true,
    }));
    runChatTurn(content, userUid, aiUid);
  }, [playback, runChatTurn, stopRecordingSession, update]);

  const retrySendMessage = useCallback(() => {
    const failed = [...stateRef.current.messages].reverse().find(
      (m): m is ChatUserMessage => m.kind === 'user' && m.status.kind === 'failed',
    );
    if (!failed) return;
    update((prev) => ({
      messages: prev.messages.filter((m) => m.uid !== failed.uid),
      messageText: failed.message,
    }));
    sendMessage();
  }, [sendMessage, update]);

  /* --------------------------- Evaluation ------------------------------ */

  const submitRef = useRef<() => void>(() => {});

  const submitEvaluation = useCallback(() => {
    playback().stop();
    const stageId = stateRef.current.stage?.id;
    if (!stageId) return;
    if (stateRef.current.isSubmittingEvaluation) return;
    clearAutoEvalTimer();
    patch({ isSubmittingEvaluation: true });

    void (async () => {
      const snapshot = stateRef.current;
      const hasAiCompletion = snapshot.messages.some(
        (m) => m.kind === 'ai' && m.objectiveCompleted,
      );
      const isGoalDone = snapshot.isObjectiveCompleted || hasAiCompletion;
      const localErrors = collectLocalGrammarErrors(snapshot.messages);
      const submission: EvaluationSubmission = {
        stageId,
        objectiveCompleted: isGoalDone,
        hintsUsedCount: snapshot.hintsUsedCount,
        turnsCount: snapshot.turnsCount,
        grammarErrorsCount: localErrors.length,
        grammarErrors: localErrors,
        transcript: buildChatHistory(snapshot.messages),
      };
      const result = await depsRef.current.submitStageEvaluationUseCase.execute(submission);
      if (!mountedRef.current) return;
      const session: EvaluationSession | null = result.ok ? result.data : null;
      patch({
        isSubmittingEvaluation: false,
        evaluationSession: session,
      });
    })();
  }, [clearAutoEvalTimer, patch, playback]);
  submitRef.current = submitEvaluation;

  /* ------------------------------ Hints -------------------------------- */

  const requestHint = useCallback(() => {
    if (stateRef.current.isModelSpeaking || stateRef.current.isSubmittingEvaluation) return;
    const stageId = stateRef.current.stage?.id;
    if (!stageId) return;
    patch({ isRequestingHint: true, hintError: null });
    void (async () => {
      const result = await depsRef.current.requestStageHintUseCase.execute(
        stageId,
        stateRef.current.messages,
        stateRef.current.userLevel,
      );
      if (!mountedRef.current) return;
      if (result.ok) {
        patch({
          isRequestingHint: false,
          hintsUsedCount: stateRef.current.hintsUsedCount + 1,
          hintSuggestion: result.data,
          hintError: null,
        });
      } else {
        patch({
          isRequestingHint: false,
          hintSuggestion: null,
          hintError:
            result.error.message.trim().length > 0
              ? result.error.message
              : 'نتونستیم راهنمایی رو دریافت کنیم. اینترنتت رو چک کن و دوباره امتحان کن.',
        });
      }
    })();
  }, [patch]);

  const dismissHint = useCallback(() => {
    patch({ hintSuggestion: null, hintError: null, sttError: null });
  }, [patch]);

  /* ---------------------------- Dictionary ----------------------------- */

  const lookupWord = useCallback(
    (word: string, context: string | null) => {
      const clean = word.trim();
      if (clean.length === 0) return;
      patch({
        showWordSelectorSheet: false,
        showDictionarySheet: true,
        dictionaryTargetWord: clean,
        dictionaryTargetContext: context,
        dictionaryEntry: null,
        isDictionaryLoading: true,
        dictionaryError: null,
        isDictionaryInvalidWord: false,
        isCardAddedToLeitner: false,
        isAddingCardToLeitner: false,
        isDictionaryAudioPlaying: false,
      });
      void (async () => {
        const result = await depsRef.current.lookupDictionaryUseCase.execute(clean, context);
        if (!mountedRef.current) return;
        if (result.ok) {
          patch({ isDictionaryLoading: false, dictionaryEntry: result.data, dictionaryError: null });
        } else {
          patch({
            isDictionaryLoading: false,
            dictionaryError: result.error.message,
            isDictionaryInvalidWord: result.error.kind === 'BAD_REQUEST',
          });
        }
      })();
    },
    [patch],
  );

  const addCardToLeitner = useCallback(
    (entry: DictionaryEntry) => {
      if (stateRef.current.isCardAddedToLeitner || stateRef.current.isAddingCardToLeitner) return;
      patch({ isAddingCardToLeitner: true });
      void (async () => {
        const result = await depsRef.current.addLeitnerCardUseCase.execute({
          lexiconId: entry.id,
          customWord: entry.headword,
          customMeaning: entry.contextMeaningFa,
          customExample: entry.sampleSentenceEn,
        });
        if (!mountedRef.current) return;
        if (result.ok) {
          patch({ isAddingCardToLeitner: false, isCardAddedToLeitner: true });
        } else if (result.error.kind === 'BAD_REQUEST') {
          patch({
            isAddingCardToLeitner: false,
            isDictionaryInvalidWord: true,
            dictionaryError: result.error.message,
          });
        } else {
          patch({ isAddingCardToLeitner: false });
        }
      })();
    },
    [patch],
  );

  /* ------------------------------ Audio -------------------------------- */

  const playAiVoice = useCallback(
    (uid: string) => {
      const message = stateRef.current.messages.find((m) => m.uid === uid);
      if (!message || message.kind !== 'ai' || message.voiceState === 'Loading') return;
      if (!message.audioUrl) {
        if (message.voiceState !== 'Failed' || message.message.trim().length === 0) return;
        const parsedVoiceId = Number(stateRef.current.stage?.voiceId);
        const voiceId = Number.isFinite(parsedVoiceId) ? parsedVoiceId : undefined;
        update((prev) => ({
          messages: setVoiceState(prev.messages, uid, 'Loading'),
        }));
        void depsRef.current.ttsRepository.synthesize(message.message, voiceId).then((res) => {
          if (!mountedRef.current) return;
          if (!res.ok || !res.data.audioUrl) {
            update((prev) => ({
              messages: setVoiceState(prev.messages, uid, 'Failed'),
            }));
            return;
          }
          const resolvedUrl = res.data.audioUrl;
          update((prev) => ({
            messages: prev.messages.map((m) =>
              m.kind === 'ai'
                ? m.uid === uid
                  ? { ...m, audioUrl: resolvedUrl, voiceState: 'Playing' as const }
                  : { ...m, voiceState: m.voiceState === 'Playing' ? ('Stopped' as const) : m.voiceState }
                : m,
            ),
            currentlyPlayingUid: uid,
          }));
          playback().stop();
          void playback().play(resolvedUrl, () => {
            update((prev) => ({
              messages: setVoiceState(prev.messages, uid, 'Stopped'),
              currentlyPlayingUid: prev.currentlyPlayingUid === uid ? null : prev.currentlyPlayingUid,
            }));
          });
        });
        return;
      }
      if (message.voiceState === 'Playing') {
        playback().stop();
        update((prev) => ({
          messages: setVoiceState(prev.messages, uid, 'Stopped'),
          currentlyPlayingUid: null,
        }));
        return;
      }
      update((prev) => ({
        messages: prev.messages.map((m) =>
          m.kind === 'ai'
            ? { ...m, voiceState: m.uid === uid ? ('Playing' as const) : ('Stopped' as const) }
            : m,
        ),
        currentlyPlayingUid: uid,
      }));
      void playback().play(message.audioUrl, () => {
        update((prev) => ({
          messages: setVoiceState(prev.messages, uid, 'Stopped'),
          currentlyPlayingUid: prev.currentlyPlayingUid === uid ? null : prev.currentlyPlayingUid,
        }));
      });
    },
    [playback, update],
  );

  const stopAiVoice = useCallback(
    (uid: string) => {
      playback().stop();
      update((prev) => ({
        messages: setVoiceState(prev.messages, uid, 'Stopped'),
        currentlyPlayingUid: null,
      }));
    },
    [playback, update],
  );

  const playDictionaryAudio = useCallback(
    (url: string) => {
      if (!url) return;
      const playingUid = stateRef.current.currentlyPlayingUid;
      if (playingUid) {
        // Stop the active AI message and clear its equalizer state before dictionary audio.
        playback().stop();
        update((prev) => ({
          messages: setVoiceState(prev.messages, playingUid, 'Stopped'),
          currentlyPlayingUid: null,
        }));
      }
      patch({ isDictionaryAudioPlaying: true });
      void playback().play(url, () => patch({ isDictionaryAudioPlaying: false }));
    },
    [patch, playback, update],
  );

  const stopDictionaryAudio = useCallback(() => {
    playback().stop();
    patch({ isDictionaryAudioPlaying: false });
  }, [patch, playback]);

  /* ----------------------------- Actions ------------------------------- */

  const actions = useMemo<ChatActions>(
    () => ({
      onMessageTextChanged: (text) => {
        if (stateRef.current.isModelSpeaking || stateRef.current.isSubmittingEvaluation) return;
        // English-only input: drop Persian/Arabic script characters.
        const sanitized = text.replace(NON_ENGLISH_SCRIPT, '');
        patch({
          messageText: sanitized,
          ...(sanitized !== text ? { sttError: 'فقط انگلیسی بنویس.' } : {}),
        });
      },
      setInputMode: (mode) => {
        if (stateRef.current.isModelSpeaking || stateRef.current.isSubmittingEvaluation) return;
        if (mode === 'TEXT' && stateRef.current.isRecording) {
          stopRecordingSession();
          patch({ isRecording: false, isRecordingPreparing: false, inputMode: mode });
        } else {
          patch({ inputMode: mode });
        }
      },
      clearMessageText: () => {
        if (stateRef.current.isRecording || stateRef.current.isRecordingPreparing) {
          stopRecordingSession();
          patch({ isRecording: false, isRecordingPreparing: false, messageText: '' });
        } else {
          patch({ messageText: '' });
        }
      },
      sendMessage,
      retrySendMessage,
      toggleRecording,
      requestHint,
      dismissHint,
      reconnectSttSocket: () => connectSttSocket(true),
      setSttEngine: (engine) => {
        depsRef.current.saveSttEngineUseCase.execute(engine);
        patch({ sttEngine: engine });
        connectSttSocket(true);
      },
      setSettingsSheetVisible: (visible) => patch({ showSettingsSheet: visible }),
      startOnDeviceModelDownload: () => {
        connectSttSocket(true);
      },
      cancelOnDeviceModelDownload: () => {
        patch({ showModelDownloadDialog: false });
        if (!stageLoadedRef.current) {
          stageLoadedRef.current = true;
          loadStage(depsRef.current.stageId);
        }
      },
      requestMicrophonePermission: () => {
        void recorder()
          .requestMicrophonePermission()
          .then((granted) => {
            patch(
              granted
                ? { isMicPermissionGranted: true, showMicPermissionDialog: false, isMicPermissionPermanentlyDenied: false }
                : { showMicPermissionDialog: true, isMicPermissionPermanentlyDenied: true },
            );
          });
      },
      dismissMicPermissionDialog: () => patch({ showMicPermissionDialog: false }),
      playAiVoice,
      stopAiVoice,
      openObjectiveSheet: () => patch({ showObjectiveSheet: true }),
      closeObjectiveSheet: () => patch({ showObjectiveSheet: false }),
      openLanguageLevelSheet: () => patch({ showLanguageLevelSheet: true }),
      closeLanguageLevelSheet: () => patch({ showLanguageLevelSheet: false }),
      openHintConfirmDialog: () => patch({ showHintConfirmDialog: true }),
      closeHintConfirmDialog: () => patch({ showHintConfirmDialog: false }),
      openExitConfirmDialog: (isFinishAction) =>
        patch({ showExitConfirmDialog: true, exitConfirmIsFinishAction: isFinishAction }),
      closeExitConfirmDialog: () => patch({ showExitConfirmDialog: false }),
      confirmFinish: () => {
        const turns = stateRef.current.turnsCount;
        patch({ showExitConfirmDialog: false });
        if (turns > 0) submitEvaluation();
        else depsRef.current.onEffect({ type: 'NAVIGATE_BACK' });
      },
      confirmExitWithoutSave: () => {
        patch({ showExitConfirmDialog: false });
        depsRef.current.onEffect({ type: 'NAVIGATE_BACK' });
      },
      submitEvaluation,
      dismissFinishConfirmDialog: () =>
        patch({ evaluationSession: null, hasDismissedAutoFinishDialog: true }),
      continueChattingAfterFinish: () =>
        patch({ evaluationSession: null, hasDismissedAutoFinishDialog: true }),
      replayStage: () => {
        patch({
          evaluationSession: null,
          hasDismissedAutoFinishDialog: false,
          messages: [],
          isObjectiveCompleted: false,
          turnsCount: 0,
          hintsUsedCount: 0,
        });
        finalizedTranscriptRef.current = '';
        loadStage(depsRef.current.stageId);
      },
      openWordSelector: (sentence) =>
        patch({ showWordSelectorSheet: true, wordSelectorSentence: sentence }),
      closeWordSelector: () => patch({ showWordSelectorSheet: false }),
      lookupWord,
      retryDictionaryLookup: () =>
        lookupWord(
          stateRef.current.dictionaryTargetWord,
          stateRef.current.dictionaryTargetContext,
        ),
      closeDictionarySheet: () => {
        stopDictionaryAudio();
        patch({ showDictionarySheet: false, isDictionaryAudioPlaying: false });
      },
      playDictionaryAudio,
      stopDictionaryAudio,
      addCardToLeitner,
      startGuide: () => patch({ isGuideActive: true, guideStepIndex: 0 }),
      nextGuideStep: () => {
        const next = stateRef.current.guideStepIndex + 1;
        if (next >= buildGuideSteps().length) {
          depsRef.current.guideRepository.markGuideCompleted(CHAT_GUIDE_KEY);
          patch({ isGuideActive: false, guideStepIndex: 0 });
        } else {
          patch({ guideStepIndex: next });
        }
      },
      dismissGuide: () => {
        depsRef.current.guideRepository.markGuideCompleted(CHAT_GUIDE_KEY);
        patch({ isGuideActive: false, guideStepIndex: 0 });
      },
      retryLoadStage: () => loadStage(depsRef.current.stageId),
      showToast,
    }),
    [
      addCardToLeitner,
      connectSttSocket,
      lookupWord,
      patch,
      playAiVoice,
      playback,
      playDictionaryAudio,
      recorder,
      requestHint,
      retrySendMessage,
      sendMessage,
      showToast,
      stopAiVoice,
      stopDictionaryAudio,
      stopRecordingSession,
      submitEvaluation,
      toggleRecording,
      loadStage,
      dismissHint,
    ],
  );

  /* --------------------------- Guide effect ---------------------------- */

  useEffect(() => {
    if (state.stage != null && !depsRef.current.guideRepository.isGuideCompleted(CHAT_GUIDE_KEY)) {
      const timer = setTimeout(() => patch({ isGuideActive: true }), 500);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [state.stage, patch]);

  const uiState = useMemo(() => state, [state]);
  return { uiState, actions };
}

/* ------------------------------- helpers ------------------------------- */

function setVoiceState(
  messages: readonly ChatMessage[],
  uid: string,
  voiceState: AiVoiceState,
): ChatMessage[] {
  return messages.map((message) =>
    message.kind === 'ai' && message.uid === uid ? { ...message, voiceState } : message,
  );
}

function upsertAiMessage(
  messages: readonly ChatMessage[],
  uid: string,
  partial: Partial<Omit<import('@aispeaking/domain').ChatAiMessage, 'kind' | 'uid'>>,
): ChatMessage[] {
  const withoutWaiting = messages.filter((message) => message.kind !== 'waiting');
  const index = withoutWaiting.findIndex((message) => message.uid === uid);
  if (index === -1) {
    const seeded = createAiMessage(uid, partial.message ?? '', partial);
    return [...withoutWaiting, seeded];
  }
  return withoutWaiting.map((message, i) =>
    i === index && message.kind === 'ai' ? { ...message, ...partial } : message,
  );
}

function markUserAnswered(
  messages: readonly ChatMessage[],
  uid: string,
  payload: {
    grammarFeedbackFa: string;
    correctedSentence: string | null;
    hasGrammarError: boolean;
  },
): ChatMessage[] {
  return messages.map((message) =>
    message.uid === uid && message.kind === 'user'
      ? {
          ...message,
          status: {
            kind: 'answered' as const,
            grammar: payload.grammarFeedbackFa,
            correctedSentence: payload.correctedSentence,
            hasGrammarError: payload.hasGrammarError || payload.grammarFeedbackFa.trim().length > 0,
          },
        }
      : message,
  );
}

export { lastUserMessage };
