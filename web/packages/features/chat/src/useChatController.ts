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
import type { AccessTier, EvaluationSession } from '@aispeaking/domain';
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
  /** Re-sends a failed bubble's own text (the latest failed one when `uid` is omitted). */
  readonly retrySendMessage: (uid?: string) => void;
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
  readonly prevGuideStep: () => void;
  readonly dismissGuide: () => void;
  readonly retryLoadStage: () => void;
  readonly showToast: (message: string, isError?: boolean) => void;
}

/** Persian/Arabic script ranges, rejected in chat input. */
const NON_ENGLISH_SCRIPT = /[؀-ۿݐ-ݿﭐ-﷿ﹰ-﻿]/g;

/** Maximum number of conversation turns before auto-finishing. */
const FALLBACK_MAX_TURNS = 12;

/** Delay after an AI voice finishes before auto-submitting the evaluation. */
const AUTO_EVAL_DELAY_MS = 500;
/** Safety timeout if TTS playback hangs. */
const AUTO_EVAL_AUDIO_TIMEOUT_MS = 25_000;
/** Delay before auto-evaluating when the AI turn has no audio. */
const AUTO_EVAL_NO_AUDIO_DELAY_MS = 900;
/** How long the inline input notice stays visible. */
const INPUT_NOTICE_MS = 4000;
/** Minimum interval between download-progress UI updates while fetching the STT model. */
const DOWNLOAD_PROGRESS_THROTTLE_MS = 100;

function scheduleAnimationFrame(callback: () => void): () => void {
  if (typeof requestAnimationFrame === 'function' && typeof cancelAnimationFrame === 'function') {
    const id = requestAnimationFrame(callback);
    return () => cancelAnimationFrame(id);
  }
  const timer = setTimeout(callback, 16);
  return () => clearTimeout(timer);
}

const GENERIC_STREAM_FAILURE_FA = 'نتونستیم مکالمه رو شروع کنیم. لطفاً دوباره تلاش کن.';
const OFFLINE_FAILURE_FA = 'اتصال اینترنت قطع شد.';
const EVALUATION_NOT_SENT_FA = 'ثبت نتیجه انجام نشد. دوباره تلاش کن.';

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
  const recorderRef = useRef<WebSpeechRecorder | null>(null);
  const playbackRef = useRef<WebAudioPlaybackEngine | null>(null);
  const sessionRef = useRef<import('@aispeaking/domain/repositories/sttRepository').SttSession | null>(null);
  const finalizedTranscriptRef = useRef('');
  const acceptFinalTranscriptRef = useRef(false);
  const streamAbortRef = useRef<AbortController | null>(null);
  /** True from send until the stream's terminal event; unlike `isModelSpeaking` it spans the text_done→done gap. */
  const turnInFlightRef = useRef(false);
  /** Bumped by every stage (re)load / unmount so superseded async work can detect it is stale. */
  const loadGenerationRef = useRef(0);
  const lookupRequestRef = useRef(0);
  const hintInFlightRef = useRef(false);
  const autoEvalTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const noticeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const recordingPrepTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const recordingStartedAtRef = useRef<number | null>(null);
  const lastDownloadProgressAtRef = useRef(-Infinity);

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
        depsRef.current.createPlaybackEngine?.() ??
        new WebAudioPlaybackEngine({
          resolveUrl: (url) => depsRef.current.ttsRepository.resolveAudioUrl(url) ?? url,
        });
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
    (message: string, isError = false) => {
      patch({ toastMessage: message, toastIsError: isError });
      if (toastTimerRef.current !== null) clearTimeout(toastTimerRef.current);
      toastTimerRef.current = setTimeout(() => patch({ toastMessage: null, toastIsError: false }), 2000);
    },
    [patch],
  );

  const showInputNotice = useCallback(
    (message: string) => {
      patch({ inputNotice: message });
      if (noticeTimerRef.current !== null) clearTimeout(noticeTimerRef.current);
      noticeTimerRef.current = setTimeout(() => patch({ inputNotice: null }), INPUT_NOTICE_MS);
    },
    [patch],
  );

  const setTurnInFlight = useCallback(
    (value: boolean) => {
      turnInFlightRef.current = value;
      patch({ isTurnInFlight: value });
    },
    [patch],
  );

  /* ----------------------------- Audio helpers --------------------------- */

  /** Stops everything that is playing and resets every playing indicator. */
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

  /**
   * Starts playing an AI message. Because a stopped playback no longer reports `ended`,
   * every other playing indicator is reset here before the new playback begins.
   */
  const startAiPlayback = useCallback(
    (uid: string, url: string, onFinished?: () => void) => {
      const engine = playback();
      engine.stop();
      update((prev) => ({
        messages: prev.messages.map((m) =>
          m.kind === 'ai'
            ? {
                ...m,
                voiceState:
                  m.uid === uid
                    ? ('Playing' as const)
                    : m.voiceState === 'Playing'
                      ? ('Stopped' as const)
                      : m.voiceState,
              }
            : m,
        ),
        currentlyPlayingUid: uid,
        isDictionaryAudioPlaying: false,
      }));
      void engine.play(url, () => {
        update((prev) => ({
          messages: setVoiceState(prev.messages, uid, 'Stopped'),
          currentlyPlayingUid: prev.currentlyPlayingUid === uid ? null : prev.currentlyPlayingUid,
        }));
        onFinished?.();
      });
    },
    [playback, update],
  );

  /** Whether the user is mid-input (recording, dictated or typed text) — never talk over them. */
  const isUserBusy = useCallback((): boolean => {
    const current = stateRef.current;
    return (
      current.isRecording ||
      current.isRecordingPreparing ||
      current.messageText.trim().length > 0
    );
  }, []);

  const accessTierRef = useRef<AccessTier>('GUEST');
  const submitRef = useRef<() => void>(() => {});

  /**
   * Schedules the automatic evaluation. The conditions are re-checked when the timer fires,
   * so a user who started recording / typing in the meantime is never interrupted.
   */
  const scheduleAutoEval = useCallback(
    (delayMs: number) => {
      clearAutoEvalTimer();
      autoEvalTimerRef.current = setTimeout(() => {
        autoEvalTimerRef.current = null;
        const current = stateRef.current;
        if (
          current.isRecording ||
          current.isRecordingPreparing ||
          current.messageText.trim().length > 0 ||
          current.isSubmittingEvaluation ||
          current.hasDismissedAutoFinishDialog ||
          current.evaluationSession !== null ||
          current.isModelSpeaking ||
          turnInFlightRef.current
        ) {
          return;
        }
        submitRef.current();
      }, delayMs);
    },
    [clearAutoEvalTimer],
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

  /** Closes a session that can no longer be used and forgets it if it is still the active one. */
  const abandonSession = useCallback(
    (session: import('@aispeaking/domain/repositories/sttRepository').SttSession | null) => {
      if (!session) return;
      if (sessionRef.current === session) sessionRef.current = null;
      session.close();
    },
    [],
  );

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
      lastDownloadProgressAtRef.current = -Infinity;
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
          const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
          const isFirst = lastDownloadProgressAtRef.current === -Infinity;
          const isComplete = totalBytes > 0 && loadedBytes >= totalBytes;
          if (
            !isFirst &&
            !isComplete &&
            now - lastDownloadProgressAtRef.current < DOWNLOAD_PROGRESS_THROTTLE_MS
          ) {
            return;
          }
          lastDownloadProgressAtRef.current = now;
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
                  // A session that never became ready is dead: release it so listeners/worker state are cleared.
                  abandonSession(session);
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
          if (!hadConnected) abandonSession(session);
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
    [abandonSession, patch, stopRecordingSession],
  );

  /* --------------------------- Stage init ------------------------------- */

  const requestInitialAiGreeting = useCallback(
    (stageId: string, level: string, generation: number) => {
      const aiUid = createChatUid('ai_init');
      let accumulated = '';
      let isDone = false;
      let starterError: string | null = null;

      streamAbortRef.current?.abort();
      const controller = new AbortController();
      streamAbortRef.current = controller;
      /** False once a newer load, a replay, or unmount took over this greeting. */
      const isCurrent = () =>
        mountedRef.current &&
        loadGenerationRef.current === generation &&
        streamAbortRef.current === controller;

      turnInFlightRef.current = true;
      update(() => ({
        messages: [createAiMessage(aiUid, '', { voiceState: 'Loading' })],
        isModelSpeaking: true,
        isTurnInFlight: true,
      }));

      void (async () => {
        let cancelPendingChunk: (() => void) | null = null;
        let hasPendingChunk = false;
        const cancelChunk = () => {
          if (cancelPendingChunk) {
            cancelPendingChunk();
            cancelPendingChunk = null;
          }
          hasPendingChunk = false;
        };
        const flushChunk = (keepSpeaking = true) => {
          if (!hasPendingChunk) return;
          cancelChunk();
          if (!isCurrent() || (keepSpeaking && controller.signal.aborted)) return;
          update((prev) => ({
            messages: upsertAiMessage(prev.messages, aiUid, { message: accumulated }),
            isModelSpeaking: keepSpeaking,
          }));
        };

        try {
          try {
            const stream = depsRef.current.sendStageChatMessageStreamUseCase.execute(
              { stageId, userMessage: null, history: [], userLevel: level },
              controller.signal,
            );
            for await (const event of stream) {
              if (!isCurrent()) return;
              if (event.type === 'chunk') {
                accumulated += event.delta;
                hasPendingChunk = true;
                if (!cancelPendingChunk) {
                  cancelPendingChunk = scheduleAnimationFrame(() => {
                    cancelPendingChunk = null;
                    if (!hasPendingChunk) return;
                    hasPendingChunk = false;
                    if (!isCurrent() || controller.signal.aborted) return;
                    update((prev) => ({
                      messages: upsertAiMessage(prev.messages, aiUid, { message: accumulated }),
                      isModelSpeaking: true,
                    }));
                  });
                }
              } else if (event.type === 'text_done') {
                cancelChunk();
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
                cancelChunk();
                isDone = true;
                const payload = event.payload;
                const hasAudio = payload.audioUrl != null && payload.audioUrl.length > 0;
                const autoPlay = hasAudio && !isUserBusy();
                setTurnInFlight(false);
                update((prev) => ({
                  messages: upsertAiMessage(prev.messages, aiUid, {
                    message: payload.message.trim().length > 0 ? payload.message : accumulated,
                    translatedMessage: payload.translatedMessage,
                    audioUrl: payload.audioUrl,
                    voiceState: hasAudio ? 'Stopped' : 'Failed',
                    objectiveCompleted: payload.objectiveCompleted,
                  }),
                  isModelSpeaking: false,
                  isObjectiveCompleted:
                    payload.objectiveCompleted || prev.isObjectiveCompleted,
                }));
                if (hasAudio) {
                  void playback().preload(payload.audioUrl as string);
                  if (autoPlay) startAiPlayback(aiUid, payload.audioUrl as string);
                }
              } else if (event.type === 'error') {
                flushChunk(false);
                starterError = event.message;
              }
            }
          } catch {
            starterError = GENERIC_STREAM_FAILURE_FA;
          }

          if (!isCurrent()) return;
          if (!isDone && accumulated.trim().length === 0) {
            cancelChunk();
            patch({
              messages: [],
              isModelSpeaking: false,
              stageLoadError: starterError ?? GENERIC_STREAM_FAILURE_FA,
            });
          } else if (!isDone) {
            flushChunk(false);
            update((prev) => ({
              messages: setVoiceState(prev.messages, aiUid, 'Failed'),
              isModelSpeaking: false,
            }));
          } else {
            cancelChunk();
          }
        } finally {
          cancelChunk();
          if (streamAbortRef.current === controller) {
            streamAbortRef.current = null;
            setTurnInFlight(false);
          }
        }
      })();
    },
    [isUserBusy, patch, playback, setTurnInFlight, startAiPlayback, update],
  );

  const loadStage = useCallback(
    (stageId: string) => {
      loadGenerationRef.current += 1;
      const generation = loadGenerationRef.current;
      // A newer load supersedes any greeting/turn still streaming from the previous one.
      streamAbortRef.current?.abort();
      streamAbortRef.current = null;
      turnInFlightRef.current = false;
      patch({ stageLoadError: null });
      const isStale = () => !mountedRef.current || loadGenerationRef.current !== generation;

      void (async () => {
        const tier = await depsRef.current.getCurrentAccessTierUseCase.execute();
        if (isStale()) return;
        accessTierRef.current = tier;
        // The profile (registered users only) and the stage detail are independent.
        const [profile, result] = await Promise.all([
          tier !== 'GUEST'
            ? depsRef.current.getUserProfileUseCase.execute()
            : Promise.resolve(null),
          depsRef.current.getStageDetailUseCase.execute(stageId, tier),
        ]);
        if (isStale()) return;

        let userLevel = DEFAULT_USER_LEVEL;
        if (profile && profile.ok && profile.data.languageLevel.trim().length > 0) {
          userLevel = profile.data.languageLevel;
        }
        patch({ userLevel });

        if (!result.ok) {
          patch({
            stage: null,
            stageLoadError:
              'نتونستیم اطلاعات این مرحله رو بارگذاری کنیم. اینترنتت رو چک کن و دوباره امتحان کن.',
          });
          return;
        }
        const stage = result.data;
        depsRef.current.onAnalyticsEvent?.('chat_session_started', {
          stage_id: stage.id,
          stage_order: stage.orderIndex,
          input_mode: stateRef.current.inputMode.toLowerCase(),
        });
        patch({
          stage,
          stageLoadError: null,
          messages: [],
          turnsCount: 0,
          hintsUsedCount: 0,
          isObjectiveCompleted: false,
          isSubmittingEvaluation: false,
          isModelSpeaking: false,
          isTurnInFlight: false,
          evaluationSession: null,
          hintSuggestion: null,
          hintError: null,
          hasDismissedAutoFinishDialog: false,
        });
        if (stage.initialSpeaker === 'Model') {
          requestInitialAiGreeting(stageId, userLevel, generation);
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
    let cancelled = false;
    patch({
      sttEngine: 'ON_DEVICE',
      sttConnectionStatus: 'DISCONNECTED',
    });
    loadStage(depsRef.current.stageId);
    void (async () => {
      const cached = await (depsRef.current.sttRepository.isOnDeviceCached?.() ?? Promise.resolve(false));
      if (cancelled || !mountedRef.current) return;
      if (cached) {
        connectSttSocket();
      }
    })();

    return () => {
      cancelled = true;
      mountedRef.current = false;
      // Invalidates any in-flight stage load / greeting (StrictMode re-mounts run this cleanup).
      loadGenerationRef.current += 1;
      streamAbortRef.current?.abort();
      streamAbortRef.current = null;
      turnInFlightRef.current = false;
      clearAutoEvalTimer();
      clearRecordingPrepTimer();
      if (toastTimerRef.current !== null) clearTimeout(toastTimerRef.current);
      if (noticeTimerRef.current !== null) clearTimeout(noticeTimerRef.current);
      closeSttSession();
      // Free the model worker/heap once the chat is gone (model files stay cached on disk).
      depsRef.current.sttRepository.releaseOnDevice?.();
      playbackRef.current?.dispose();
      // Never keep a disposed engine: the re-mounted effect would reuse a dead AudioContext.
      playbackRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Connectivity drop: stop active capture/streaming cleanly and surface an inline message.
  useEffect(() => {
    const handleOffline = () => {
      const current = stateRef.current;
      if (
        !current.isRecording &&
        !current.isRecordingPreparing &&
        !current.isModelSpeaking &&
        !turnInFlightRef.current
      ) {
        return;
      }
      stopRecordingSession();
      streamAbortRef.current?.abort();
      clearAutoEvalTimer();
      patch({
        isRecording: false,
        isRecordingPreparing: false,
        isModelSpeaking: false,
      });
      showInputNotice('اتصال اینترنت قطع شد. لطفاً دوباره متصل شو.');
      showToast(OFFLINE_FAILURE_FA, true);
    };
    window.addEventListener('offline', handleOffline);
    return () => window.removeEventListener('offline', handleOffline);
  }, [clearAutoEvalTimer, patch, showInputNotice, showToast, stopRecordingSession]);

  /* --------------------------- Recording ------------------------------- */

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

    const failRecording = (message: string) => {
      stopRecordingSession();
      depsRef.current.onAnalyticsEvent?.('stt_failed', {
        stage_id: stateRef.current.stage?.id ?? depsRef.current.stageId,
        stt_engine: stateRef.current.sttEngine.toLowerCase(),
        error_code: 'recorder_error',
      });
      patch({ isRecording: false, isRecordingPreparing: false, sttError: message });
    };

    recordingStartedAtRef.current = Date.now();
    depsRef.current.onAnalyticsEvent?.('stt_recording_started', {
      stage_id: stateRef.current.stage?.id ?? depsRef.current.stageId,
      stt_engine: stateRef.current.sttEngine.toLowerCase(),
    });

    void Promise.resolve(
      recorder().start({
        onReady: () => patch({ isRecordingPreparing: false }),
        onFloatSamples: (samples) => sessionRef.current?.sendFloatSamples?.(samples),
        onSilence: () => {
          stopRecordingSession();
          patch({ isRecording: false, isRecordingPreparing: false });
        },
        onError: failRecording,
      }),
    ).catch((error: unknown) => {
      failRecording(
        error instanceof Error && error.message
          ? `خطا در شروع ضبط صدا (${error.message}).`
          : 'خطا در شروع ضبط صدا. لطفاً دوباره تلاش کن.',
      );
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
        const durationMs = recordingStartedAtRef.current
          ? Math.max(0, Date.now() - recordingStartedAtRef.current)
          : 0;
        recordingStartedAtRef.current = null;
        depsRef.current.onAnalyticsEvent?.('stt_recording_completed', {
          stage_id: stateRef.current.stage?.id ?? depsRef.current.stageId,
          stt_engine: stateRef.current.sttEngine.toLowerCase(),
          duration_ms: durationMs,
        });
        patch({ isRecording: false, isRecordingPreparing: false });
        return;
      }
      if (stateRef.current.isModelSpeaking || stateRef.current.isSubmittingEvaluation) return;
      pauseAllAudio();
      if (stateRef.current.onDeviceDownloadState.status !== 'ready') {
        patch({ showModelDownloadDialog: true });
        return;
      }
      // The engine session may have died (`disconnected`/`error`) while the model is still cached:
      // never start capturing into a dead session. Reconnect and ask the user to tap again.
      const connection = stateRef.current.sttConnectionStatus;
      if (connection !== 'CONNECTED') {
        if (connection !== 'CONNECTING') connectSttSocket(true);
        showInputNotice('در حال آماده‌سازی دوباره‌ی موتور صدا… چند لحظه‌ی دیگر دوباره بزن.');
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
    [beginRecording, connectSttSocket, patch, pauseAllAudio, playback, recorder, showInputNotice, stopRecordingSession],
  );

  /* ---------------------------- Sending -------------------------------- */

  const runChatTurn = useCallback(
    (content: string, userUid: string, aiUid: string) => {
      streamAbortRef.current?.abort();
      const controller = new AbortController();
      streamAbortRef.current = controller;
      /** False once a replay / new load / unmount took over this turn. */
      const isCurrent = () => mountedRef.current && streamAbortRef.current === controller;

      void (async () => {
        let accumulated = '';
        let cancelPendingChunk: (() => void) | null = null;
        let hasPendingChunk = false;
        const cancelChunk = () => {
          if (cancelPendingChunk) {
            cancelPendingChunk();
            cancelPendingChunk = null;
          }
          hasPendingChunk = false;
        };
        const flushChunk = (keepSpeaking = true) => {
          if (!hasPendingChunk) return;
          cancelChunk();
          if (!isCurrent() || (keepSpeaking && controller.signal.aborted)) return;
          update((prev) => ({
            messages: upsertAiMessage(prev.messages, aiUid, { message: accumulated }),
            isModelSpeaking: keepSpeaking,
          }));
        };

        try {
          const history = buildChatHistory(
            stateRef.current.messages.filter((m) => m.uid !== userUid && m.uid !== aiUid),
          );
          let hasTextDone = false;
          let isDone = false;
          let streamError: { message: string; code?: number } | null = null;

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
              if (!isCurrent()) return;
              if (event.type === 'chunk') {
                accumulated += event.delta;
                hasPendingChunk = true;
                if (!cancelPendingChunk) {
                  cancelPendingChunk = scheduleAnimationFrame(() => {
                    cancelPendingChunk = null;
                    if (!hasPendingChunk) return;
                    hasPendingChunk = false;
                    if (!isCurrent() || controller.signal.aborted) return;
                    update((prev) => ({
                      messages: upsertAiMessage(prev.messages, aiUid, { message: accumulated }),
                      isModelSpeaking: true,
                    }));
                  });
                }
              } else if (event.type === 'text_done') {
                cancelChunk();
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
                cancelChunk();
                isDone = true;
                const payload = event.payload;
                const hasAudio = payload.audioUrl != null && payload.audioUrl.length > 0;
                const goalCompleted = payload.objectiveCompleted || stateRef.current.isObjectiveCompleted;
                const maxTurns = stateRef.current.stage?.maxTurns ?? FALLBACK_MAX_TURNS;
                // Evaluate the user's *current* activity: they may have started recording or typing
                // while the audio was being synthesized.
                const autoPlay = hasAudio && !isUserBusy();
                const shouldAutoComplete =
                  !stateRef.current.hasDismissedAutoFinishDialog &&
                  (goalCompleted || stateRef.current.turnsCount >= maxTurns);

                setTurnInFlight(false);
                update((prev) => ({
                  messages: upsertAiMessage(
                    markUserAnswered(prev.messages, userUid, payload),
                    aiUid,
                    {
                      message: payload.message.trim().length > 0 ? payload.message : accumulated,
                      translatedMessage: payload.translatedMessage,
                      audioUrl: payload.audioUrl,
                      voiceState: hasAudio ? 'Stopped' : 'Failed',
                      objectiveCompleted: payload.objectiveCompleted,
                    },
                  ),
                  isModelSpeaking: false,
                  isObjectiveCompleted: goalCompleted,
                }));

                if (hasAudio) {
                  void playback().preload(payload.audioUrl as string);
                }
                if (autoPlay) {
                  if (shouldAutoComplete) scheduleAutoEval(AUTO_EVAL_AUDIO_TIMEOUT_MS);
                  startAiPlayback(aiUid, payload.audioUrl as string, () => {
                    if (shouldAutoComplete) scheduleAutoEval(AUTO_EVAL_DELAY_MS);
                  });
                } else if (shouldAutoComplete) {
                  scheduleAutoEval(AUTO_EVAL_NO_AUDIO_DELAY_MS);
                }
              } else if (event.type === 'error') {
                flushChunk(false);
                streamError = { message: event.message, code: event.code };
              }
            }
          } catch {
            // handled below
          }

          if (!isCurrent()) return;
          if (!isDone) {
            if (hasTextDone) {
              flushChunk(false);
              update((prev) => ({
                messages: setVoiceState(prev.messages, aiUid, 'Failed'),
                isModelSpeaking: false,
              }));
            } else {
              cancelChunk();
              const reason =
                streamError?.message.trim() ||
                (typeof navigator !== 'undefined' && navigator.onLine === false
                  ? OFFLINE_FAILURE_FA
                  : undefined);
              update((prev) => ({
                messages: prev.messages
                  .map((message) =>
                    message.uid === userUid && message.kind === 'user'
                      ? {
                          ...message,
                          status: { kind: 'failed', ...(reason ? { reason } : {}) } as const,
                        }
                      : message,
                  )
                  .filter((message) => message.uid !== aiUid),
                isModelSpeaking: false,
                turnsCount: Math.max(0, prev.turnsCount - 1),
              }));
            }
          }
        } finally {
          cancelChunk();
          if (streamAbortRef.current === controller) {
            streamAbortRef.current = null;
            setTurnInFlight(false);
          }
        }
      })();
    },
    [isUserBusy, playback, scheduleAutoEval, setTurnInFlight, startAiPlayback, update],
  );

  /** Sends `content` as a new turn; `replaceUid` swaps a failed bubble instead of leaving a duplicate. */
  const sendContent = useCallback(
    (content: string, replaceUid?: string): boolean => {
      const snapshot = stateRef.current;
      if (turnInFlightRef.current || snapshot.isSubmittingEvaluation || snapshot.isModelSpeaking) {
        return false;
      }
      if (replaceUid && (snapshot.isRecording || snapshot.isRecordingPreparing)) return false;
      playback().primeAudioPlayback();
      acceptFinalTranscriptRef.current = false;
      stopRecordingSession();

      const userUid = createChatUid('user');
      const aiUid = createChatUid('ai');
      const nextTurnIndex = snapshot.turnsCount + 1;
      depsRef.current.onAnalyticsEvent?.('chat_message_sent', {
        stage_id: snapshot.stage?.id ?? depsRef.current.stageId,
        input_mode: snapshot.inputMode.toLowerCase(),
        turn_index: nextTurnIndex,
      });
      turnInFlightRef.current = true;
      update((prev) => ({
        messages: [
          ...prev.messages.filter((m) => m.uid !== replaceUid),
          createUserMessage(userUid, content, { kind: 'sending' }),
          createAiMessage(aiUid, '', { voiceState: 'Loading' }),
        ],
        // A retry must not touch whatever the user is composing in the input box.
        ...(replaceUid ? {} : { messageText: '' }),
        isRecording: false,
        isRecordingPreparing: false,
        turnsCount: prev.turnsCount + 1,
        isModelSpeaking: true,
        isTurnInFlight: true,
        inputNotice: null,
      }));
      runChatTurn(content, userUid, aiUid);
      return true;
    },
    [playback, runChatTurn, stopRecordingSession, update],
  );

  const sendMessage = useCallback(() => {
    const snapshot = stateRef.current;
    if (turnInFlightRef.current || snapshot.isSubmittingEvaluation || snapshot.isModelSpeaking) return;
    const maxTurns = snapshot.stage?.maxTurns ?? FALLBACK_MAX_TURNS;
    if (!snapshot.hasDismissedAutoFinishDialog && snapshot.turnsCount >= maxTurns) {
      submitRef.current();
      return;
    }
    const content = snapshot.messageText.trim();
    if (content.length === 0) return;
    sendContent(content);
  }, [sendContent]);

  const retrySendMessage = useCallback(
    (uid?: string) => {
      const messages = stateRef.current.messages;
      const targetUid = typeof uid === 'string' ? uid : undefined;
      const failed = [...messages]
        .reverse()
        .find(
          (m): m is ChatUserMessage =>
            m.kind === 'user' &&
            m.status.kind === 'failed' &&
            (targetUid === undefined || m.uid === targetUid),
        );
      if (!failed) return;
      sendContent(failed.message, failed.uid);
    },
    [sendContent],
  );

  /* --------------------------- Evaluation ------------------------------ */

  const submitEvaluation = useCallback(() => {
    // The turn is still being produced: evaluating now would grade a truncated transcript and
    // the late `done` would play audio under the dialog. The finish button is disabled in that
    // window too, so we refuse instead of aborting (an abort would orphan the user's turn).
    if (turnInFlightRef.current || stateRef.current.isModelSpeaking) return;
    const stageId = stateRef.current.stage?.id;
    if (!stageId) return;
    if (stateRef.current.isSubmittingEvaluation) return;
    clearAutoEvalTimer();
    pauseAllAudio();
    patch({ isSubmittingEvaluation: true });

    void (async () => {
      try {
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
        if (result.ok) {
          const session = result.data as EvaluationSession;
          depsRef.current.onAnalyticsEvent?.('stage_completed', {
            stage_id: stageId,
            score: session.score,
            stars: session.calculatedStars,
            turns_count: snapshot.turnsCount,
            hints_used: snapshot.hintsUsedCount,
            passed: session.calculatedStars > 0,
          });
          if (accessTierRef.current === 'GUEST' && session.calculatedStars > 0) {
            void depsRef.current.saveLocalGuestProgressUseCase?.execute({
              stageId,
              stars: session.calculatedStars,
              score: session.score,
              completedAt: new Date().toISOString(),
            });
          }
          patch({ isSubmittingEvaluation: false, evaluationSession: session });
        } else {
          patch({ isSubmittingEvaluation: false });
          showToast(EVALUATION_NOT_SENT_FA, true);
        }
      } catch {
        patch({ isSubmittingEvaluation: false });
        showToast(EVALUATION_NOT_SENT_FA, true);
      }
    })();
  }, [clearAutoEvalTimer, patch, pauseAllAudio, showToast]);
  submitRef.current = submitEvaluation;

  /* ------------------------------ Hints -------------------------------- */

  const requestHint = useCallback(() => {
    const snapshot = stateRef.current;
    if (
      hintInFlightRef.current ||
      snapshot.isModelSpeaking ||
      snapshot.isSubmittingEvaluation
    ) {
      return;
    }
    const stageId = snapshot.stage?.id;
    if (!stageId) return;
    hintInFlightRef.current = true;
    patch({ isRequestingHint: true, hintError: null });
    void (async () => {
      try {
        const result = await depsRef.current.requestStageHintUseCase.execute(
          stageId,
          stateRef.current.messages,
          stateRef.current.userLevel,
        );
        if (!mountedRef.current) return;
        if (result.ok) {
          depsRef.current.onAnalyticsEvent?.('hint_requested', {
            stage_id: stageId,
            turn_index: stateRef.current.turnsCount,
          });
          update((prev) => ({
            isRequestingHint: false,
            hintsUsedCount: prev.hintsUsedCount + 1,
            hintSuggestion: result.data,
            hintError: null,
          }));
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
      } finally {
        hintInFlightRef.current = false;
      }
    })();
  }, [patch, update]);

  const dismissHint = useCallback(() => {
    patch({ hintSuggestion: null, hintError: null, inputNotice: null });
  }, [patch]);

  /* ---------------------------- Dictionary ----------------------------- */

  const lookupWord = useCallback(
    (word: string, context: string | null) => {
      const clean = word.trim();
      if (clean.length === 0) return;
      depsRef.current.onAnalyticsEvent?.('dictionary_word_opened', {
        stage_id: stateRef.current.stage?.id ?? depsRef.current.stageId,
        source: 'chat',
      });
      lookupRequestRef.current += 1;
      const requestId = lookupRequestRef.current;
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
        // A newer tap (or closing the sheet) supersedes this response.
        if (!mountedRef.current || requestId !== lookupRequestRef.current) return;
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
      if (accessTierRef.current === 'GUEST') {
        showToast('برای ذخیره در جعبه لایتنر ابتدا وارد حساب کاربری شوید.', true);
        return;
      }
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
    [patch, showToast],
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
            depsRef.current.onAnalyticsEvent?.('tts_playback_failed', {
              source: 'chat_message',
              error_code: 'synthesize_failed',
            });
            update((prev) => ({
              messages: setVoiceState(prev.messages, uid, 'Failed'),
            }));
            return;
          }
          const resolvedUrl = res.data.audioUrl;
          update((prev) => ({
            messages: prev.messages.map((m) =>
              m.kind === 'ai' && m.uid === uid ? { ...m, audioUrl: resolvedUrl } : m,
            ),
          }));
          startAiPlayback(uid, resolvedUrl);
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
      depsRef.current.onAnalyticsEvent?.('tts_playback_started', {
        source: 'chat_message',
      });
      startAiPlayback(uid, message.audioUrl);
    },
    [playback, startAiPlayback, update],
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
      // Reset any AI bubble indicators first: a stopped playback no longer reports `ended`.
      pauseAllAudio();
      patch({ isDictionaryAudioPlaying: true });
      void playback().play(url, () => patch({ isDictionaryAudioPlaying: false }));
    },
    [patch, pauseAllAudio, playback],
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
        // A manual edit owns the field now: a late dictation `final` must not overwrite it.
        acceptFinalTranscriptRef.current = false;
        // English-only input: drop Persian/Arabic script characters.
        const sanitized = text.replace(NON_ENGLISH_SCRIPT, '');
        patch({ messageText: sanitized });
        if (sanitized !== text) showInputNotice('فقط انگلیسی بنویس.');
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
        // Reset the dictation state too, so a late `final` event cannot resurrect the text.
        finalizedTranscriptRef.current = '';
        acceptFinalTranscriptRef.current = false;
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
        if (stateRef.current.onDeviceDownloadState.status === 'downloading') {
          // Closing the session aborts the worker's in-flight download.
          closeSttSession();
          patch({
            sttConnectionStatus: 'DISCONNECTED',
            sttError: null,
            onDeviceDownloadState: { status: 'idle', loadedBytes: 0, totalBytes: 0, errorMessage: null },
          });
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
        depsRef.current.onAnalyticsEvent?.('chat_abandoned', {
          stage_id: stateRef.current.stage?.id ?? depsRef.current.stageId,
          turns_count: stateRef.current.turnsCount,
        });
        patch({ showExitConfirmDialog: false });
        depsRef.current.onEffect({ type: 'NAVIGATE_BACK' });
      },
      submitEvaluation,
      dismissFinishConfirmDialog: () =>
        patch({ evaluationSession: null, hasDismissedAutoFinishDialog: true }),
      continueChattingAfterFinish: () =>
        patch({ evaluationSession: null, hasDismissedAutoFinishDialog: true }),
      replayStage: () => {
        // Tear down everything the previous run was doing before starting over.
        streamAbortRef.current?.abort();
        streamAbortRef.current = null;
        turnInFlightRef.current = false;
        clearAutoEvalTimer();
        playback().stop();
        finalizedTranscriptRef.current = '';
        acceptFinalTranscriptRef.current = false;
        patch({
          evaluationSession: null,
          hasDismissedAutoFinishDialog: false,
          messages: [],
          isObjectiveCompleted: false,
          isModelSpeaking: false,
          isTurnInFlight: false,
          isSubmittingEvaluation: false,
          currentlyPlayingUid: null,
          isDictionaryAudioPlaying: false,
          messageText: '',
          inputNotice: null,
          turnsCount: 0,
          hintsUsedCount: 0,
        });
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
        lookupRequestRef.current += 1;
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
      prevGuideStep: () => {
        patch({ guideStepIndex: Math.max(0, stateRef.current.guideStepIndex - 1) });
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
      clearAutoEvalTimer,
      closeSttSession,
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
      showInputNotice,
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
