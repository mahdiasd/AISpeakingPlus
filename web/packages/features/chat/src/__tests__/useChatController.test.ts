import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { okResult, type Stage, type StageChatStreamEvent } from '@aispeaking/domain';
import type { SttSession, SttRepository } from '@aispeaking/domain/repositories/sttRepository';
import type { TtsRepository } from '@aispeaking/domain/repositories/ttsRepository';
import type { GuideRepository } from '@aispeaking/domain/repositories/guideRepository';
import type { UseChatControllerDeps } from '../ChatContract.js';
import { useChatController } from '../useChatController.js';
import type { WebSpeechRecorder } from '../audio/WebSpeechRecorder.js';
import type { WebAudioPlaybackEngine } from '../audio/WebAudioPlaybackEngine.js';

function makeStage(overrides: Partial<Stage> = {}): Stage {
  return {
    id: 'stage-1',
    orderIndex: 1,
    seasonNumber: 1,
    seasonTitleFa: 'فصل ۱',
    phaseNumber: 1,
    phaseTitleFa: 'فاز ۱',
    title: 'Ordering Coffee',
    titleFa: 'سفارش قهوه',
    briefing: '',
    briefingFa: 'در یک کافه هستی.',
    targetObjective: 'Order a coffee.',
    targetObjectiveFa: 'یک قهوه سفارش بده.',
    characterBehavior: null,
    backgroundUrl: '/uploads/bg.png',
    characterName: 'Emily',
    characterAvatarUrl: null,
    characterGender: 'female',
    voiceId: null,
    initialSpeaker: 'User',
    maxTurns: 8,
    lockStatus: 'UNLOCKED',
    userProgress: null,
    ...overrides,
  };
}

function fakeRecorder(): WebSpeechRecorder {
  return {
    checkMicrophonePermission: async () => true,
    requestMicrophonePermission: async () => true,
    start: vi.fn(async () => {}),
    stop: vi.fn(),
  } as unknown as WebSpeechRecorder;
}

function fakePlayback(): WebAudioPlaybackEngine {
  return {
    primeAudioPlayback: vi.fn(),
    preload: vi.fn(async () => {}),
    play: vi.fn(async (_url: string, onEnded?: () => void) => {
      onEnded?.();
    }),
    stop: vi.fn(),
    dispose: vi.fn(),
  } as unknown as WebAudioPlaybackEngine;
}

function fakeSttRepository(): SttRepository {
  return {
    getSelectedEngine: () => 'ON_DEVICE',
    saveSelectedEngine: vi.fn(),
    isOnDeviceCached: async () => true,
    connect: (): SttSession => ({
      events: {
        [Symbol.asyncIterator]: async function* () {
          await new Promise((resolve) => setTimeout(resolve, 5));
          yield { type: 'ready' as const, message: 'ok' };
          // keep the stream open
          await new Promise(() => {});
        },
      },
      sendAudioFrame: vi.fn(),
      stop: vi.fn(),
      close: vi.fn(),
    }),
  };
}

function fakeTtsRepository(): TtsRepository {
  return {
    getVoices: vi.fn(),
    synthesize: vi.fn(),
    resolveAudioUrl: (path) => path ?? null,
  };
}

function fakeGuideRepository(): GuideRepository {
  return { isGuideCompleted: () => true, markGuideCompleted: vi.fn() };
}

interface Harness {
  readonly deps: UseChatControllerDeps;
  readonly getUserProfile: ReturnType<typeof vi.fn>;
  readonly requestHint: ReturnType<typeof vi.fn>;
  readonly streamEvents: readonly StageChatStreamEvent[];
}

function makeHarness(options: {
  tier?: 'GUEST' | 'REGISTERED_FREE';
  stage?: Stage;
  streamEvents?: readonly StageChatStreamEvent[];
  hintSuggestion?: { suggestionEn: string; explanationFa: string } | null;
}): Harness {
  const getUserProfile = vi.fn(async () => okResult({
    id: 'u',
    phoneNumber: '',
    nickName: 'Ali',
    firstName: null,
    lastName: null,
    avatar: '',
    score: 0,
    totalStars: 0,
    completedStagesCount: 0,
    languageLevel: 'B1',
    isGuest: false,
    subscription: {
      isSubscriber: false,
      planType: null,
      planTitleFa: null,
      startedAt: null,
      expiresAt: null,
      remainingDays: 0,
    },
  }));
  const requestHint = vi.fn(async () =>
    options.hintSuggestion === null
      ? { ok: false as const, error: { kind: 'NETWORK_UNAVAILABLE' as const, message: 'offline' } }
      : okResult(options.hintSuggestion ?? { suggestionEn: 'Sure!', explanationFa: 'حتماً' }),
  );
  const streamEvents = options.streamEvents ?? [];

  const deps = {
    stageId: 'stage-1',
    getStageDetailUseCase: {
      execute: async () => okResult(options.stage ?? makeStage()),
    },
    getCurrentAccessTierUseCase: {
      execute: async () => options.tier ?? 'GUEST',
    },
    getUserProfileUseCase: { execute: getUserProfile },
    sendStageChatMessageStreamUseCase: {
      execute: () =>
        (async function* () {
          for (const event of streamEvents) yield event;
        })(),
    },
    requestStageHintUseCase: { execute: requestHint },
    submitStageEvaluationUseCase: { execute: async () => okResult(null) },
    lookupDictionaryUseCase: { execute: async () => okResult(null) },
    addLeitnerCardUseCase: { execute: async () => okResult(null) },
    getSttEngineUseCase: { execute: () => 'ON_DEVICE' as const },
    saveSttEngineUseCase: { execute: vi.fn() },
    sttRepository: fakeSttRepository(),
    ttsRepository: fakeTtsRepository(),
    guideRepository: fakeGuideRepository(),
    onEffect: vi.fn(),
    createRecorder: fakeRecorder,
    createPlaybackEngine: fakePlayback,
  } as unknown as UseChatControllerDeps;

  return { deps, getUserProfile, requestHint, streamEvents };
}

describe('useChatController', () => {
  it('skips the authenticated profile fetch in guest mode and defaults to A1', async () => {
    const { deps, getUserProfile } = makeHarness({ tier: 'GUEST' });
    const { result } = renderHook(() => useChatController(deps));

    await waitFor(() => expect(result.current.uiState.stage).not.toBeNull());
    expect(result.current.uiState.userLevel).toBe('A1');
    expect(getUserProfile).not.toHaveBeenCalled();
  });

  it('applies the authenticated user level for registered users', async () => {
    const { deps, getUserProfile } = makeHarness({
      tier: 'REGISTERED_FREE',
      stage: makeStage({ initialSpeaker: 'Model' }),
      streamEvents: [
        { type: 'connected' },
        { type: 'chunk', delta: 'Hello ' },
        {
          type: 'done',
          payload: {
            message: 'Hello there!',
            translatedMessage: 'سلام!',
            audioUrl: null,
            hasGrammarError: false,
            correctedSentence: null,
            grammarFeedbackFa: '',
            objectiveCompleted: false,
          },
        },
      ],
    });
    const { result } = renderHook(() => useChatController(deps));

    await waitFor(() => expect(result.current.uiState.userLevel).toBe('B1'));
    expect(getUserProfile).toHaveBeenCalledTimes(1);
    await waitFor(() =>
      expect(result.current.uiState.messages.some((m) => m.kind === 'ai' && m.message === 'Hello there!')).toBe(true),
    );
  });

  it('streams a chat turn and marks the user bubble answered on text_done', async () => {
    const { deps } = makeHarness({
      stage: makeStage({ initialSpeaker: 'User' }),
      streamEvents: [
        { type: 'connected' },
        {
          type: 'text_done',
          payload: {
            message: 'Great, thanks!',
            translatedMessage: 'عالی، ممنون!',
            audioUrl: null,
            hasGrammarError: true,
            correctedSentence: 'I want a coffee.',
            grammarFeedbackFa: 'بهتر است بگویی I want.',
            objectiveCompleted: false,
          },
        },
        {
          type: 'done',
          payload: {
            message: 'Great, thanks!',
            translatedMessage: 'عالی، ممنون!',
            audioUrl: null,
            hasGrammarError: true,
            correctedSentence: 'I want a coffee.',
            grammarFeedbackFa: 'بهتر است بگویی I want.',
            objectiveCompleted: false,
          },
        },
      ],
    });
    const { result } = renderHook(() => useChatController(deps));
    await waitFor(() => expect(result.current.uiState.stage).not.toBeNull());

    act(() => result.current.actions.onMessageTextChanged('I wants a coffee'));
    act(() => result.current.actions.sendMessage());

    await waitFor(() => {
      const user = result.current.uiState.messages.find((m) => m.kind === 'user');
      return expect(user && user.kind === 'user' ? user.status.kind : null).toBe('answered');
    });
    expect(result.current.uiState.turnsCount).toBe(1);
  });

  it('increments hintsUsedCount on success and does not on failure', async () => {
    const success = makeHarness({ hintSuggestion: { suggestionEn: 'Sure!', explanationFa: 'حتماً' } });
    const successHook = renderHook(() => useChatController(success.deps));
    await waitFor(() => expect(successHook.result.current.uiState.stage).not.toBeNull());
    act(() => successHook.result.current.actions.requestHint());
    await waitFor(() => expect(successHook.result.current.uiState.hintsUsedCount).toBe(1));

    const failure = makeHarness({ hintSuggestion: null });
    const failureHook = renderHook(() => useChatController(failure.deps));
    await waitFor(() => expect(failureHook.result.current.uiState.stage).not.toBeNull());
    act(() => failureHook.result.current.actions.requestHint());
    await waitFor(() => expect(failureHook.result.current.uiState.hintError).not.toBeNull());
    expect(failureHook.result.current.uiState.hintsUsedCount).toBe(0);
  });

  it('silently reflects the microphone permission on stage load without a dialog', async () => {
    const { deps } = makeHarness({});
    const { result } = renderHook(() => useChatController(deps));

    await waitFor(() => expect(result.current.uiState.isMicPermissionGranted).toBe(true));
    expect(result.current.uiState.showMicPermissionDialog).toBe(false);
  });

  it('opens the mic permission dialog without prompting the OS when permission is denied', async () => {
    const { deps } = makeHarness({});
    const requestSpy = vi.fn(async () => false);
    (deps as unknown as { createRecorder: () => WebSpeechRecorder }).createRecorder = () =>
      ({
        ...fakeRecorder(),
        checkMicrophonePermission: async () => false,
        requestMicrophonePermission: requestSpy,
      }) as unknown as WebSpeechRecorder;

    const { result } = renderHook(() => useChatController(deps));
    await waitFor(() => expect(result.current.uiState.stage).not.toBeNull());

    act(() => result.current.actions.toggleRecording(true));
    await waitFor(() => expect(result.current.uiState.showMicPermissionDialog).toBe(true));
    expect(result.current.uiState.isMicPermissionGranted).toBe(false);
    expect(requestSpy).not.toHaveBeenCalled();
  });

  it('adds a dictionary word to Leitner using its lexicon id', async () => {
    const { deps } = makeHarness({ tier: 'REGISTERED_FREE' });
    const addExecute = vi.fn(async () => okResult(null));
    (deps as unknown as { addLeitnerCardUseCase: { execute: typeof addExecute } }).addLeitnerCardUseCase = {
      execute: addExecute,
    };

    const { result } = renderHook(() => useChatController(deps));
    await waitFor(() => expect(result.current.uiState.stage).not.toBeNull());

    act(() =>
      result.current.actions.addCardToLeitner({
        id: 'lex-42',
        headword: 'coffee',
        phonetic: null,
        partOfSpeech: null,
        contextMeaningFa: 'قهوه',
        otherMeaningsFa: [],
        definitionEn: null,
        sampleSentenceEn: null,
        sampleSentenceFa: null,
        audioUrl: null,
      }),
    );

    await waitFor(() => expect(addExecute).toHaveBeenCalledTimes(1));
    expect(addExecute).toHaveBeenCalledWith(expect.objectContaining({ lexiconId: 'lex-42' }));
  });

  it('guards addCardToLeitner in guest mode without triggering 401', async () => {
    const { deps } = makeHarness({ tier: 'GUEST' });
    const addExecute = vi.fn(async () => okResult(null));
    (deps as unknown as { addLeitnerCardUseCase: { execute: typeof addExecute } }).addLeitnerCardUseCase = {
      execute: addExecute,
    };

    const { result } = renderHook(() => useChatController(deps));
    await waitFor(() => expect(result.current.uiState.stage).not.toBeNull());

    act(() =>
      result.current.actions.addCardToLeitner({
        id: 'lex-42',
        headword: 'coffee',
        phonetic: null,
        partOfSpeech: null,
        contextMeaningFa: 'قهوه',
        otherMeaningsFa: [],
        definitionEn: null,
        sampleSentenceEn: null,
        sampleSentenceFa: null,
        audioUrl: null,
      }),
    );

    expect(addExecute).not.toHaveBeenCalled();
    expect(result.current.uiState.toastIsError).toBe(true);
  });

  it('loads stage without showing model download dialog on enter when uncached, and opens it on record click', async () => {
    const { deps } = makeHarness({});
    const onEffectSpy = vi.fn();
    (deps as unknown as { onEffect: typeof onEffectSpy }).onEffect = onEffectSpy;
    (deps as unknown as { sttRepository: SttRepository }).sttRepository = {
      ...fakeSttRepository(),
      isOnDeviceCached: async () => false,
    };

    const { result } = renderHook(() => useChatController(deps));

    await waitFor(() => expect(result.current.uiState.stage).not.toBeNull());
    expect(result.current.uiState.showModelDownloadDialog).toBe(false);

    act(() => result.current.actions.toggleRecording(true));
    expect(result.current.uiState.showModelDownloadDialog).toBe(true);
    expect(result.current.uiState.isRecording).toBe(false);

    act(() => result.current.actions.cancelOnDeviceModelDownload());
    expect(result.current.uiState.showModelDownloadDialog).toBe(false);
    expect(onEffectSpy).not.toHaveBeenCalledWith({ type: 'NAVIGATE_BACK' });
  });

  it('keeps STT session connected after sendMessage and marks AI audio Failed when done has no audioUrl', async () => {
    const { deps } = makeHarness({
      streamEvents: [
        { type: 'chunk', delta: 'Hi there!' },
        {
          type: 'text_done',
          payload: {
            message: 'Hi there!',
            translatedMessage: 'سلام!',
            audioUrl: null,
            hasGrammarError: false,
            correctedSentence: null,
            grammarFeedbackFa: '',
            objectiveCompleted: false,
          },
        },
        {
          type: 'done',
          payload: {
            message: 'Hi there!',
            translatedMessage: 'سلام!',
            audioUrl: null,
            hasGrammarError: false,
            correctedSentence: null,
            grammarFeedbackFa: '',
            objectiveCompleted: false,
          },
        },
      ],
    });

    const { result } = renderHook(() => useChatController(deps));
    await waitFor(() => expect(result.current.uiState.sttConnectionStatus).toBe('CONNECTED'));
    await waitFor(() => expect(result.current.uiState.stage).not.toBeNull());

    act(() => {
      result.current.actions.onMessageTextChanged('Hello Sarah');
    });
    act(() => {
      result.current.actions.sendMessage();
    });

    await waitFor(() => {
      const aiMsg = result.current.uiState.messages.find((m) => m.kind === 'ai' && m.message === 'Hi there!');
      expect(aiMsg?.kind === 'ai' ? aiMsg.voiceState : null).toBe('Failed');
    });
    expect(result.current.uiState.sttConnectionStatus).toBe('CONNECTED');
  });

  it('ignores stale disconnected events from a closed previous STT session on reconnect', async () => {
    const { deps } = makeHarness({});
    let sessionIndex = 0;
    (deps as unknown as { sttRepository: SttRepository }).sttRepository = {
      getSelectedEngine: () => 'ON_DEVICE',
      saveSelectedEngine: vi.fn(),
      isOnDeviceCached: async () => true,
      connect: (): SttSession => {
        const idx = sessionIndex++;
        let resolveClose: (() => void) | null = null;
        return {
          events: {
            [Symbol.asyncIterator]: async function* () {
              yield { type: 'ready' as const, message: `ready-${idx}` };
              await new Promise<void>((resolve) => {
                resolveClose = resolve;
              });
              yield { type: 'disconnected' as const };
            },
          },
          sendAudioFrame: vi.fn(),
          stop: vi.fn(),
          close: () => resolveClose?.(),
        };
      },
    };

    const { result } = renderHook(() => useChatController(deps));
    await waitFor(() => expect(result.current.uiState.sttConnectionStatus).toBe('CONNECTED'));

    act(() => result.current.actions.reconnectSttSocket());
    await waitFor(() => expect(result.current.uiState.sttConnectionStatus).toBe('CONNECTED'));
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(result.current.uiState.sttConnectionStatus).toBe('CONNECTED');
  });

  it('resolves relative TTS audio URLs through ttsRepository when createPlaybackEngine is omitted', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(new ArrayBuffer(8), { status: 200 }),
    );
    const originalAudioContext = (globalThis as Record<string, unknown>).AudioContext;
    class MinimalAudioContext {
      state = 'running';
      destination = {};
      resume = async () => {};
      createBuffer = () => ({}) as AudioBuffer;
      createBufferSource = () => ({
        buffer: null,
        connect: () => {},
        start: () => {},
        stop: () => {},
        disconnect: () => {},
        onended: null,
      });
      decodeAudioData = async () => ({}) as AudioBuffer;
      close = async () => {};
    }
    (globalThis as Record<string, unknown>).AudioContext = MinimalAudioContext;
    try {
      const { deps } = makeHarness({
        streamEvents: [
          { type: 'chunk', delta: 'Hello!' },
          {
            type: 'text_done',
            payload: {
              message: 'Hello!',
              translatedMessage: 'سلام!',
              audioUrl: null,
              hasGrammarError: false,
              correctedSentence: null,
              grammarFeedbackFa: '',
              objectiveCompleted: false,
            },
          },
          {
            type: 'done',
            payload: {
              message: 'Hello!',
              translatedMessage: 'سلام!',
              audioUrl: '/api/v2/tts/audio/sample.wav',
              hasGrammarError: false,
              correctedSentence: null,
              grammarFeedbackFa: '',
              objectiveCompleted: false,
            },
          },
        ],
      });
      const resolvedDeps = {
        ...deps,
        createPlaybackEngine: undefined,
        ttsRepository: {
          ...deps.ttsRepository,
          resolveAudioUrl: (path: string | null | undefined) =>
            path ? `https://aispeaking.ir${path.startsWith('/') ? path : `/${path}`}` : null,
        },
      };

      const { result } = renderHook(() => useChatController(resolvedDeps));
      await waitFor(() => expect(result.current.uiState.stage).not.toBeNull());

      act(() => result.current.actions.onMessageTextChanged('Hi'));
      act(() => result.current.actions.sendMessage());

      await waitFor(() => {
        expect(fetchSpy).toHaveBeenCalledWith('https://aispeaking.ir/api/v2/tts/audio/sample.wav');
      });
    } finally {
      fetchSpy.mockRestore();
      if (originalAudioContext === undefined) {
        delete (globalThis as Record<string, unknown>).AudioContext;
      } else {
        (globalThis as Record<string, unknown>).AudioContext = originalAudioContext;
      }
    }
  });
});
