import { StrictMode, type ReactNode } from 'react';
import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  okResult,
  type EvaluationSession,
  type Stage,
  type StageChatStreamEvent,
  type StageChatTurnResult,
} from '@aispeaking/domain';
import type { SttStreamEvent } from '@aispeaking/domain/models/stt';
import type { SttRepository, SttSession } from '@aispeaking/domain/repositories/sttRepository';
import type { UseChatControllerDeps } from '../ChatContract.js';
import { useChatController } from '../useChatController.js';
import type { WebSpeechRecorder } from '../audio/WebSpeechRecorder.js';
import { WebAudioPlaybackEngine, type PlaybackAudioContext } from '../audio/WebAudioPlaybackEngine.js';

/* ------------------------------- fixtures -------------------------------- */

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
    briefingFa: '',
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

function turnResult(overrides: Partial<StageChatTurnResult> = {}): StageChatTurnResult {
  return {
    message: 'Sure, one coffee coming up.',
    translatedMessage: 'حتماً',
    audioUrl: null,
    hasGrammarError: false,
    correctedSentence: null,
    grammarFeedbackFa: '',
    objectiveCompleted: false,
    ...overrides,
  };
}

function evaluation(overrides: Partial<EvaluationSession> = {}): EvaluationSession {
  return {
    stageId: 'stage-1',
    hintsUsedCount: 0,
    grammarErrorsCount: 0,
    objectiveCompleted: true,
    grammarErrors: [],
    calculatedStars: 3,
    score: 100,
    isHighScore: false,
    unlockedNextStage: true,
    feedbackFa: '',
    ...overrides,
  };
}

interface Deferred<T> {
  readonly promise: Promise<T>;
  readonly resolve: (value: T) => void;
}
function deferred<T>(): Deferred<T> {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((r) => {
    resolve = r;
  });
  return { promise, resolve };
}

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/* --------------------------- audio / recorder fakes ----------------------- */

class FakeBufferSource {
  buffer: unknown = null;
  onended: (() => void) | null = null;
  connect(): void {}
  disconnect(): void {}
  start(): void {}
  stop(): void {
    // Real browsers fire `ended` after stop() as well.
    this.onended?.();
  }
}

class FakeAudioContext implements PlaybackAudioContext {
  state = 'running';
  readonly destination = {};
  readonly sources: FakeBufferSource[] = [];
  resume = vi.fn(async () => {});
  decodeAudioData = vi.fn(async () => ({ duration: 1 } as unknown as AudioBuffer));
  createBuffer(): AudioBuffer {
    return { length: 1 } as unknown as AudioBuffer;
  }
  createBufferSource(): AudioBufferSourceNode {
    const source = new FakeBufferSource();
    this.sources.push(source);
    return source as unknown as AudioBufferSourceNode;
  }
}

function makeRealEngine(): { engine: WebAudioPlaybackEngine; ctx: FakeAudioContext } {
  const ctx = new FakeAudioContext();
  const engine = new WebAudioPlaybackEngine({
    audioContextFactory: () => ctx,
    fetchImpl: async () => new Response(new ArrayBuffer(8), { status: 200 }),
    resolveUrl: (url) => `http://test${url}`,
  });
  return { engine, ctx };
}

function fakeRecorder(overrides: Partial<Record<keyof WebSpeechRecorder, unknown>> = {}): WebSpeechRecorder {
  return {
    checkMicrophonePermission: async () => true,
    requestMicrophonePermission: async () => true,
    start: vi.fn(async () => {}),
    stop: vi.fn(),
    ...overrides,
  } as unknown as WebSpeechRecorder;
}

/* ------------------------------ STT fake ---------------------------------- */

interface SttHandle {
  readonly session: SttSession;
  readonly emit: (event: SttStreamEvent) => void;
}

function controllableStt(options: { cached: boolean }): { repo: SttRepository; handles: SttHandle[] } {
  const handles: SttHandle[] = [];
  const repo: SttRepository = {
    getSelectedEngine: () => 'ON_DEVICE',
    saveSelectedEngine: vi.fn(),
    isOnDeviceCached: async () => options.cached,
    connect: () => {
      const queue: SttStreamEvent[] = [];
      let notify: (() => void) | null = null;
      let closed = false;
      const session: SttSession = {
        events: {
          [Symbol.asyncIterator]() {
            return {
              async next() {
                while (queue.length === 0) {
                  if (closed) return { done: true as const, value: undefined };
                  await new Promise<void>((resolve) => {
                    notify = resolve;
                  });
                }
                return { done: false as const, value: queue.shift() as SttStreamEvent };
              },
            };
          },
        },
        sendAudioFrame: vi.fn(),
        stop: vi.fn(),
        close: vi.fn(() => {
          closed = true;
          notify?.();
        }),
      };
      const handle: SttHandle = {
        session,
        emit: (event) => {
          queue.push(event);
          notify?.();
        },
      };
      handles.push(handle);
      setTimeout(() => handle.emit({ type: 'ready', message: 'ok' }), 0);
      return session;
    },
  };
  return { repo, handles };
}

/* ------------------------------- harness ---------------------------------- */

type StreamFactory = (
  params: { stageId: string; userMessage: string | null; history: readonly { role: string; content: string }[] },
  signal?: AbortSignal,
) => AsyncGenerator<StageChatStreamEvent, void, void>;

interface Harness {
  readonly deps: UseChatControllerDeps;
  readonly streamCalls: Array<{
    userMessage: string | null;
    history: readonly { role: string; content: string }[];
    signal?: AbortSignal;
  }>;
  readonly submitEvaluation: ReturnType<typeof vi.fn>;
  readonly requestHint: ReturnType<typeof vi.fn>;
  readonly getUserProfile: ReturnType<typeof vi.fn>;
  readonly getStageDetail: ReturnType<typeof vi.fn>;
  readonly lookup: ReturnType<typeof vi.fn>;
  readonly stt: ReturnType<typeof controllableStt>;
  readonly recorder: WebSpeechRecorder;
}

function makeHarness(options: {
  stage?: Stage;
  tier?: 'GUEST' | 'REGISTERED_FREE';
  streams?: StreamFactory[];
  createPlaybackEngine?: () => WebAudioPlaybackEngine;
  recorder?: WebSpeechRecorder;
  cached?: boolean;
  getUserProfile?: ReturnType<typeof vi.fn>;
  requestHint?: ReturnType<typeof vi.fn>;
  lookup?: ReturnType<typeof vi.fn>;
  submitEvaluation?: ReturnType<typeof vi.fn>;
  getStageDetail?: ReturnType<typeof vi.fn>;
}): Harness {
  const streams = [...(options.streams ?? [])];
  const streamCalls: Harness['streamCalls'] = [];
  const stt = controllableStt({ cached: options.cached ?? true });
  const recorder = options.recorder ?? fakeRecorder();
  const profile = {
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
  };
  const getUserProfile = options.getUserProfile ?? vi.fn(async () => okResult(profile));
  const getStageDetail =
    options.getStageDetail ?? vi.fn(async () => okResult(options.stage ?? makeStage()));
  const requestHint =
    options.requestHint ??
    vi.fn(async () => okResult({ suggestionEn: 'Sure!', explanationFa: 'حتماً' }));
  const lookup = options.lookup ?? vi.fn(async () => okResult(null));
  const submitEvaluation = options.submitEvaluation ?? vi.fn(async () => okResult(evaluation()));

  const deps = {
    stageId: 'stage-1',
    getStageDetailUseCase: { execute: getStageDetail },
    getCurrentAccessTierUseCase: { execute: async () => options.tier ?? 'GUEST' },
    getUserProfileUseCase: { execute: getUserProfile },
    sendStageChatMessageStreamUseCase: {
      execute: (params: Parameters<StreamFactory>[0], signal?: AbortSignal) => {
        streamCalls.push({ userMessage: params.userMessage, history: params.history, signal });
        const factory = streams.shift();
        if (!factory) {
          return (async function* () {})();
        }
        return factory(params, signal);
      },
    },
    requestStageHintUseCase: { execute: requestHint },
    submitStageEvaluationUseCase: { execute: submitEvaluation },
    lookupDictionaryUseCase: { execute: lookup },
    addLeitnerCardUseCase: { execute: async () => okResult(null) },
    getSttEngineUseCase: { execute: () => 'ON_DEVICE' as const },
    saveSttEngineUseCase: { execute: vi.fn() },
    sttRepository: stt.repo,
    ttsRepository: {
      getVoices: vi.fn(),
      synthesize: vi.fn(),
      resolveAudioUrl: (path: string | null) => path,
    },
    guideRepository: { isGuideCompleted: () => true, markGuideCompleted: vi.fn() },
    onEffect: vi.fn(),
    createRecorder: () => recorder,
    createPlaybackEngine:
      options.createPlaybackEngine ??
      (() =>
        ({
          primeAudioPlayback: vi.fn(),
          preload: vi.fn(async () => {}),
          play: vi.fn(async () => {}),
          stop: vi.fn(),
          dispose: vi.fn(),
        }) as unknown as WebAudioPlaybackEngine),
  } as unknown as UseChatControllerDeps;

  return { deps, streamCalls, submitEvaluation, requestHint, getUserProfile, getStageDetail, lookup, stt, recorder };
}

function failingStream(message = 'خطا در ارتباط با سرور (500)', code?: number): StreamFactory {
  return async function* () {
    yield { type: 'error', message, ...(code !== undefined ? { code } : {}) };
  };
}

function successStream(result: Partial<StageChatTurnResult> = {}): StreamFactory {
  return async function* () {
    yield { type: 'connected' };
    yield { type: 'chunk', delta: 'Sure' };
    yield { type: 'text_done', payload: turnResult(result) };
    yield { type: 'done', payload: turnResult(result) };
  };
}

async function ready(result: { current: ReturnType<typeof useChatController> }): Promise<void> {
  await waitFor(() => expect(result.current.uiState.stage).not.toBeNull());
  await waitFor(() => expect(result.current.uiState.onDeviceDownloadState.status).toBe('ready'));
  await waitFor(() => expect(result.current.uiState.isMicPermissionGranted).toBe(true));
}

function aiMessages(result: { current: ReturnType<typeof useChatController> }) {
  return result.current.uiState.messages.filter((m) => m.kind === 'ai');
}

afterEach(() => {
  vi.useRealTimers();
});

/* ================================== tests ================================== */

describe('C1/C7 — retrying a failed message', () => {
  it('re-sends the failed text itself, leaving the draft in the input box untouched', async () => {
    const h = makeHarness({ streams: [failingStream(), successStream()] });
    const { result } = renderHook(() => useChatController(h.deps));
    await ready(result);

    act(() => result.current.actions.onMessageTextChanged('first message'));
    act(() => result.current.actions.sendMessage());
    await waitFor(() =>
      expect(result.current.uiState.messages.some((m) => m.kind === 'user' && m.status.kind === 'failed')).toBe(true),
    );
    expect(result.current.uiState.isModelSpeaking).toBe(false);

    act(() => result.current.actions.onMessageTextChanged('a different draft'));
    act(() => result.current.actions.retrySendMessage());

    await waitFor(() => expect(h.streamCalls).toHaveLength(2));
    expect(h.streamCalls[1]?.userMessage).toBe('first message');
    expect(result.current.uiState.messageText).toBe('a different draft');
    await waitFor(() =>
      expect(
        result.current.uiState.messages.some((m) => m.kind === 'user' && m.status.kind === 'answered'),
      ).toBe(true),
    );
    // Exactly one bubble for the retried text — the failed one was replaced, not duplicated.
    expect(
      result.current.uiState.messages.filter((m) => m.kind === 'user' && m.message === 'first message'),
    ).toHaveLength(1);
  });

  it('never sends a previously failed message to the model as history', async () => {
    const h = makeHarness({ streams: [failingStream(), successStream()] });
    const { result } = renderHook(() => useChatController(h.deps));
    await ready(result);

    act(() => result.current.actions.onMessageTextChanged('lost message'));
    act(() => result.current.actions.sendMessage());
    await waitFor(() =>
      expect(result.current.uiState.messages.some((m) => m.kind === 'user' && m.status.kind === 'failed')).toBe(true),
    );

    act(() => result.current.actions.onMessageTextChanged('second message'));
    act(() => result.current.actions.sendMessage());
    await waitFor(() => expect(h.streamCalls).toHaveLength(2));

    expect(h.streamCalls[1]?.history.some((entry) => entry.content === 'lost message')).toBe(false);
  });
});

describe('C6 — stream errors reach the user', () => {
  it('keeps the server error message on the failed bubble', async () => {
    const h = makeHarness({ streams: [failingStream('برای ادامه‌ی گفتگو به اشتراک نیاز داری.', 402)] });
    const { result } = renderHook(() => useChatController(h.deps));
    await ready(result);

    act(() => result.current.actions.onMessageTextChanged('hello'));
    act(() => result.current.actions.sendMessage());

    await waitFor(() => {
      const failed = result.current.uiState.messages.find((m) => m.kind === 'user' && m.status.kind === 'failed');
      expect(failed && failed.kind === 'user' && failed.status.kind === 'failed' && failed.status.reason).toBe(
        'برای ادامه‌ی گفتگو به اشتراک نیاز داری.',
      );
    });
  });
});

describe('C2 — stopping audio must not trigger the end-of-voice flow', () => {
  it('does not auto-evaluate when the user starts recording while the final AI voice plays', async () => {
    const { engine, ctx } = makeRealEngine();
    const h = makeHarness({
      streams: [successStream({ audioUrl: '/a.wav', objectiveCompleted: true })],
      createPlaybackEngine: () => engine,
    });
    const { result } = renderHook(() => useChatController(h.deps));
    await ready(result);

    act(() => result.current.actions.onMessageTextChanged('I want a coffee'));
    act(() => result.current.actions.sendMessage());
    await waitFor(() => expect(ctx.sources.length).toBeGreaterThan(1)); // unlock buffer + the AI voice
    await waitFor(() => expect(aiMessages(result)[0]?.kind === 'ai' && (aiMessages(result)[0] as { voiceState: string }).voiceState).toBe('Playing'));

    act(() => result.current.actions.toggleRecording(true));
    expect(result.current.uiState.isRecording).toBe(true);
    await sleep(1000);

    expect(h.submitEvaluation).not.toHaveBeenCalled();
    expect(result.current.uiState.evaluationSession).toBeNull();
  });
});

describe('C3 — no auto-play over the user', () => {
  it('does not auto-play the AI voice when recording started before `done` arrived', async () => {
    const { engine } = makeRealEngine();
    const play = vi.spyOn(engine, 'play');
    const gate = deferred<void>();
    const h = makeHarness({
      streams: [
        async function* () {
          yield { type: 'connected' };
          yield { type: 'text_done', payload: turnResult() };
          await gate.promise;
          yield { type: 'done', payload: turnResult({ audioUrl: '/a.wav' }) };
        },
      ],
      createPlaybackEngine: () => engine,
    });
    const { result } = renderHook(() => useChatController(h.deps));
    await ready(result);

    act(() => result.current.actions.onMessageTextChanged('hello'));
    act(() => result.current.actions.sendMessage());
    await waitFor(() => expect(result.current.uiState.isModelSpeaking).toBe(false));
    await waitFor(() => expect(aiMessages(result)).toHaveLength(1));

    act(() => result.current.actions.toggleRecording(true));
    expect(result.current.uiState.isRecording).toBe(true);
    gate.resolve();

    await waitFor(() => {
      const ai = aiMessages(result)[0] as { audioUrl: string | null } | undefined;
      expect(ai?.audioUrl).toBe('/a.wav');
    });
    expect(play).not.toHaveBeenCalled();
    expect((aiMessages(result)[0] as { voiceState: string }).voiceState).toBe('Stopped');
  });

  it('does not auto-evaluate while the user is typing the next message', async () => {
    const h = makeHarness({ streams: [successStream({ objectiveCompleted: true })] });
    const { result } = renderHook(() => useChatController(h.deps));
    await ready(result);

    act(() => result.current.actions.onMessageTextChanged('hello'));
    act(() => result.current.actions.sendMessage());
    await waitFor(() => expect(aiMessages(result)).toHaveLength(1));
    act(() => result.current.actions.onMessageTextChanged('typing something new'));
    await sleep(1200);

    expect(h.submitEvaluation).not.toHaveBeenCalled();
  });
});

describe('C4 — finishing while the AI is still streaming', () => {
  it('does not submit the evaluation until the turn has completed', async () => {
    const gate = deferred<void>();
    const h = makeHarness({
      streams: [
        async function* () {
          yield { type: 'connected' };
          yield { type: 'chunk', delta: 'Partial answ' };
          await gate.promise;
          yield { type: 'done', payload: turnResult() };
        },
      ],
    });
    const { result } = renderHook(() => useChatController(h.deps));
    await ready(result);

    act(() => result.current.actions.onMessageTextChanged('hello'));
    act(() => result.current.actions.sendMessage());
    await waitFor(() => expect(result.current.uiState.isModelSpeaking).toBe(true));

    act(() => result.current.actions.submitEvaluation());
    expect(h.submitEvaluation).not.toHaveBeenCalled();
    expect(result.current.uiState.isSubmittingEvaluation).toBe(false);

    gate.resolve();
    await waitFor(() => expect(result.current.uiState.isTurnInFlight).toBe(false));
    act(() => result.current.actions.submitEvaluation());
    await waitFor(() => expect(h.submitEvaluation).toHaveBeenCalledTimes(1));
  });
});

describe('C8 — clearing dictated text', () => {
  it('ignores a late `final` transcript after the user cleared the text', async () => {
    const h = makeHarness({});
    const { result } = renderHook(() => useChatController(h.deps));
    await ready(result);

    act(() => result.current.actions.toggleRecording(true));
    expect(result.current.uiState.isRecording).toBe(true);
    const stt = h.stt.handles[0];
    act(() => stt?.emit({ type: 'partial', text: 'hello wor' }));
    await waitFor(() => expect(result.current.uiState.messageText).toBe('hello wor'));

    act(() => result.current.actions.clearMessageText());
    expect(result.current.uiState.messageText).toBe('');
    act(() => stt?.emit({ type: 'final', text: 'hello world' }));
    await sleep(20);

    expect(result.current.uiState.messageText).toBe('');
  });

  it('does not let a late `final` overwrite text the user typed by hand', async () => {
    const h = makeHarness({});
    const { result } = renderHook(() => useChatController(h.deps));
    await ready(result);

    act(() => result.current.actions.toggleRecording(true));
    act(() => result.current.actions.toggleRecording(false));
    act(() => result.current.actions.onMessageTextChanged('typed by hand'));
    act(() => h.stt.handles[0]?.emit({ type: 'final', text: 'spoken words' }));
    await sleep(20);

    expect(result.current.uiState.messageText).toBe('typed by hand');
  });
});

describe('C9 — input notices are separate from STT errors', () => {
  it('surfaces the English-only notice without touching sttError', async () => {
    const h = makeHarness({});
    const { result } = renderHook(() => useChatController(h.deps));
    await ready(result);

    act(() => result.current.actions.setInputMode('TEXT'));
    act(() => result.current.actions.onMessageTextChanged('سلام hello'));

    expect(result.current.uiState.messageText).toBe(' hello');
    expect(result.current.uiState.inputNotice).toBe('فقط انگلیسی بنویس.');
    expect(result.current.uiState.sttError).toBeNull();
  });
});

describe('C11 — stage load waterfall', () => {
  it('requests the profile and the stage detail in parallel after the tier', async () => {
    const profileGate = deferred<unknown>();
    const getUserProfile = vi.fn(() => profileGate.promise);
    const h = makeHarness({ tier: 'REGISTERED_FREE', getUserProfile });
    renderHook(() => useChatController(h.deps));

    await waitFor(() => expect(h.getStageDetail).toHaveBeenCalled());
    expect(getUserProfile).toHaveBeenCalled();
  });
});

describe('C14 — overlapping loads', () => {
  it('starts exactly one greeting under StrictMode double-mounting', async () => {
    const h = makeHarness({
      stage: makeStage({ initialSpeaker: 'Model' }),
      streams: [successStream(), successStream()],
    });
    const wrapper = ({ children }: { children: ReactNode }) => <StrictMode>{children}</StrictMode>;
    const { result } = renderHook(() => useChatController(h.deps), { wrapper });
    await waitFor(() => expect(result.current.uiState.stage).not.toBeNull());
    await waitFor(() => expect(aiMessages(result).length).toBeGreaterThan(0));
    await sleep(50);

    expect(h.streamCalls).toHaveLength(1);
    expect(aiMessages(result)).toHaveLength(1);
  });

  it('rapid "retry" taps start a single new greeting (older loads are superseded)', async () => {
    const h = makeHarness({
      stage: makeStage({ initialSpeaker: 'Model' }),
      streams: [successStream(), successStream(), successStream()],
    });
    const { result } = renderHook(() => useChatController(h.deps));
    await waitFor(() => expect(aiMessages(result).length).toBeGreaterThan(0));
    await waitFor(() => expect(result.current.uiState.isTurnInFlight).toBe(false));
    expect(h.streamCalls).toHaveLength(1);

    act(() => {
      result.current.actions.retryLoadStage();
      result.current.actions.retryLoadStage();
      result.current.actions.retryLoadStage();
    });
    await waitFor(() => expect(h.streamCalls).toHaveLength(2));
    await sleep(80);

    expect(h.streamCalls).toHaveLength(2);
    expect(aiMessages(result)).toHaveLength(1);
  });

  it('replayStage aborts the running stream and clears the speaking state', async () => {
    const hang = deferred<void>();
    const h = makeHarness({
      stage: makeStage({ initialSpeaker: 'Model' }),
      streams: [
        async function* (_params, signal) {
          yield { type: 'connected' };
          yield { type: 'chunk', delta: 'Hel' };
          await Promise.race([
            hang.promise,
            new Promise<void>((resolve) => signal?.addEventListener('abort', () => resolve())),
          ]);
        },
        successStream(),
      ],
    });
    const { result } = renderHook(() => useChatController(h.deps));
    await waitFor(() => expect(result.current.uiState.isModelSpeaking).toBe(true));

    act(() => result.current.actions.replayStage());

    expect(h.streamCalls[0]?.signal?.aborted).toBe(true);
    await waitFor(() => expect(h.streamCalls).toHaveLength(2));
    await waitFor(() => expect(result.current.uiState.isModelSpeaking).toBe(false));
    // The aborted first stream must not overwrite the new load's state with an error.
    expect(result.current.uiState.stageLoadError).toBeNull();
  });
});

describe('C16 — recorder start failures', () => {
  it('catches a rejected recorder.start() and leaves recording off', async () => {
    const start = vi.fn(async () => {
      throw new Error('getUserMedia exploded');
    });
    const h = makeHarness({ recorder: fakeRecorder({ start }) });
    const { result } = renderHook(() => useChatController(h.deps));
    await ready(result);

    act(() => result.current.actions.toggleRecording(true));

    await waitFor(() => expect(result.current.uiState.isRecording).toBe(false));
    expect(result.current.uiState.sttError).toContain('getUserMedia exploded');
  });
});

describe('C18 — stale dictionary lookups', () => {
  it('shows the result of the latest tapped word even if an older lookup resolves last', async () => {
    const a = deferred<unknown>();
    const b = deferred<unknown>();
    const lookup = vi.fn((word: string) => (word === 'alpha' ? a.promise : b.promise));
    const h = makeHarness({ lookup });
    const { result } = renderHook(() => useChatController(h.deps));
    await ready(result);

    act(() => result.current.actions.lookupWord('alpha', null));
    act(() => result.current.actions.lookupWord('beta', null));
    await act(async () => {
      b.resolve(okResult({ id: 'beta-id', headword: 'beta' }));
      await b.promise;
    });
    await act(async () => {
      a.resolve(okResult({ id: 'alpha-id', headword: 'alpha' }));
      await a.promise;
    });

    expect(result.current.uiState.dictionaryTargetWord).toBe('beta');
    expect(result.current.uiState.dictionaryEntry?.id).toBe('beta-id');
    expect(result.current.uiState.isDictionaryLoading).toBe(false);
  });
});

describe('C19 — hint re-entrancy', () => {
  it('requests only one hint and counts it once when tapped twice quickly', async () => {
    const gate = deferred<unknown>();
    const requestHint = vi.fn(() => gate.promise);
    const h = makeHarness({ requestHint });
    const { result } = renderHook(() => useChatController(h.deps));
    await ready(result);

    act(() => {
      result.current.actions.requestHint();
      result.current.actions.requestHint();
    });
    await act(async () => {
      gate.resolve(okResult({ suggestionEn: 'Sure!', explanationFa: 'حتماً' }));
      await gate.promise;
    });

    expect(requestHint).toHaveBeenCalledTimes(1);
    expect(result.current.uiState.hintsUsedCount).toBe(1);
  });
});

describe('C22 — cancelling the model download', () => {
  it('closes the STT session (aborting the download) and returns to idle', async () => {
    const h = makeHarness({ cached: false });
    const { result } = renderHook(() => useChatController(h.deps));
    await waitFor(() => expect(result.current.uiState.stage).not.toBeNull());

    act(() => result.current.actions.startOnDeviceModelDownload());
    expect(result.current.uiState.onDeviceDownloadState.status).toBe('downloading');
    const handle = h.stt.handles[h.stt.handles.length - 1];

    // Cancel before the worker reports ready.
    act(() => result.current.actions.cancelOnDeviceModelDownload());

    expect(handle?.session.close).toHaveBeenCalled();
    expect(result.current.uiState.onDeviceDownloadState.status).toBe('idle');
    expect(result.current.uiState.showModelDownloadDialog).toBe(false);
  });
});

describe('C17 — STT session lifecycle', () => {
  it('does not start recording on a dead session after `disconnected`; it reconnects instead', async () => {
    const start = vi.fn(async () => {});
    const h = makeHarness({ recorder: fakeRecorder({ start }) });
    const { result } = renderHook(() => useChatController(h.deps));
    await ready(result);
    await waitFor(() => expect(result.current.uiState.sttConnectionStatus).toBe('CONNECTED'));
    expect(h.stt.handles).toHaveLength(1);

    act(() => h.stt.handles[0]?.emit({ type: 'disconnected' }));
    await waitFor(() => expect(result.current.uiState.sttConnectionStatus).toBe('DISCONNECTED'));

    act(() => result.current.actions.toggleRecording(true));

    expect(start).not.toHaveBeenCalled();
    expect(result.current.uiState.isRecording).toBe(false);
    // A fresh session is opened automatically so the next tap works.
    expect(h.stt.handles).toHaveLength(2);
    expect(result.current.uiState.inputNotice).toBeTruthy();
    await waitFor(() => expect(result.current.uiState.sttConnectionStatus).toBe('CONNECTED'));

    act(() => result.current.actions.toggleRecording(true));
    await waitFor(() => expect(start).toHaveBeenCalledTimes(1));
  });

  it('closes the session when the engine fails before it ever became ready', async () => {
    const h = makeHarness({ cached: false });
    const { result } = renderHook(() => useChatController(h.deps));
    await waitFor(() => expect(result.current.uiState.stage).not.toBeNull());

    act(() => result.current.actions.startOnDeviceModelDownload());
    const handle = h.stt.handles[h.stt.handles.length - 1];
    act(() => handle?.emit({ type: 'error', message: 'wasm failed' }));

    await waitFor(() => expect(result.current.uiState.onDeviceDownloadState.status).toBe('error'));
    expect(handle?.session.close).toHaveBeenCalled();
  });
});

describe('STT worker release on leaving the chat', () => {
  it('asks the repository to free the on-device engine on unmount', async () => {
    const h = makeHarness({});
    const release = vi.fn();
    (h.stt.repo as { releaseOnDevice?: () => void }).releaseOnDevice = release;
    const { result, unmount } = renderHook(() => useChatController(h.deps));
    await ready(result);
    expect(release).not.toHaveBeenCalled();

    unmount();

    expect(release).toHaveBeenCalledTimes(1);
  });
});
