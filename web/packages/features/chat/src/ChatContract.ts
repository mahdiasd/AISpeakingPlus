import type {
  ChatMessage,
  EvaluationSession,
  GrammarErrorDetail,
  HintSuggestion,
  Stage,
} from '@aispeaking/domain';
import type { DictionaryEntry } from '@aispeaking/domain/models/dictionary';
import type { AddLeitnerCardUseCase, LookupDictionaryUseCase } from '@aispeaking/domain';
import type {
  AccessTier,
  GetStageDetailUseCase,
  SaveLocalGuestProgressUseCase,
  SaveSttEngineUseCase,
  GetSttEngineUseCase,
  RequestStageHintUseCase,
  SendStageChatMessageStreamUseCase,
  SubmitStageEvaluationUseCase,
} from '@aispeaking/domain';
import type { GetCurrentAccessTierUseCase } from '@aispeaking/domain';
import type { GetUserProfileUseCase } from '@aispeaking/domain';
import type { GuideRepository } from '@aispeaking/domain/repositories/guideRepository';
import type {
  OnDeviceSttDownloadState,
  SttConnectionStatus,
  SttEngine,
} from '@aispeaking/domain/models/stt';
import type { SttRepository } from '@aispeaking/domain/repositories/sttRepository';
import type { TtsRepository } from '@aispeaking/domain/repositories/ttsRepository';
import type { GuideStep } from '@aispeaking/ui';
import type { WebAudioPlaybackEngine } from './audio/WebAudioPlaybackEngine.js';
import type { WebSpeechRecorder } from './audio/WebSpeechRecorder.js';

/** Default CEFR level used for guests. */
export const DEFAULT_USER_LEVEL = 'A1';

/** Storage key for the one-time chat spotlight guide. */
export const CHAT_GUIDE_KEY = 'chat';

/** Input mode toggle for the dockless footer. */
export type ChatInputMode = 'VOICE' | 'TEXT';

/** Navigation effects emitted by the controller. */
export type ChatEffect =
  | { readonly type: 'NAVIGATE_BACK' }
  | { readonly type: 'SHOW_TOAST'; readonly message: string };

/** Immutable chat screen state. */
export interface ChatUiState {
  readonly stage: Stage | null;
  readonly userLevel: string;
  readonly stageLoadError: string | null;
  readonly messages: readonly ChatMessage[];
  readonly inputMode: ChatInputMode;
  readonly messageText: string;
  readonly isRecording: boolean;
  readonly isRecordingPreparing: boolean;
  readonly isModelSpeaking: boolean;
  /** True from send until the stream's terminal event (covers the gap after `text_done` while audio is pending). */
  readonly isTurnInFlight: boolean;
  readonly isRequestingHint: boolean;
  readonly hintsUsedCount: number;
  readonly turnsCount: number;
  readonly hintSuggestion: HintSuggestion | null;
  readonly hintError: string | null;
  readonly sttError: string | null;
  /** Non-STT input feedback (English-only hint, offline) — kept apart from `sttError`. */
  readonly inputNotice: string | null;
  readonly isObjectiveCompleted: boolean;
  readonly isSubmittingEvaluation: boolean;
  readonly evaluationSession: EvaluationSession | null;
  readonly hasDismissedAutoFinishDialog: boolean;
  readonly currentlyPlayingUid: string | null;
  readonly showMicPermissionDialog: boolean;
  readonly isMicPermissionGranted: boolean;
  readonly isMicPermissionPermanentlyDenied: boolean;
  readonly sttEngine: SttEngine;
  readonly sttConnectionStatus: SttConnectionStatus;
  readonly onDeviceDownloadState: OnDeviceSttDownloadState;
  readonly showSettingsSheet: boolean;
  readonly showModelDownloadDialog: boolean;
  readonly showObjectiveSheet: boolean;
  readonly showLanguageLevelSheet: boolean;
  readonly showHintConfirmDialog: boolean;
  readonly showExitConfirmDialog: boolean;
  readonly exitConfirmIsFinishAction: boolean;
  readonly showWordSelectorSheet: boolean;
  readonly wordSelectorSentence: string;
  readonly showDictionarySheet: boolean;
  readonly dictionaryTargetWord: string;
  readonly dictionaryTargetContext: string | null;
  readonly dictionaryEntry: DictionaryEntry | null;
  readonly isDictionaryLoading: boolean;
  readonly dictionaryError: string | null;
  readonly isDictionaryInvalidWord: boolean;
  readonly isDictionaryAudioPlaying: boolean;
  readonly isCardAddedToLeitner: boolean;
  readonly isAddingCardToLeitner: boolean;
  readonly toastMessage: string | null;
  readonly toastIsError: boolean;
  readonly guideStepIndex: number;
  readonly isGuideActive: boolean;
}

/** Dependency bundle injected into {@link useChatController}. */
export interface UseChatControllerDeps {
  readonly stageId: string;
  readonly getStageDetailUseCase: GetStageDetailUseCase;
  readonly getCurrentAccessTierUseCase: GetCurrentAccessTierUseCase;
  readonly getUserProfileUseCase: GetUserProfileUseCase;
  readonly sendStageChatMessageStreamUseCase: SendStageChatMessageStreamUseCase;
  readonly requestStageHintUseCase: RequestStageHintUseCase;
  readonly submitStageEvaluationUseCase: SubmitStageEvaluationUseCase;
  readonly lookupDictionaryUseCase: LookupDictionaryUseCase;
  readonly addLeitnerCardUseCase: AddLeitnerCardUseCase;
  readonly getSttEngineUseCase: GetSttEngineUseCase;
  readonly saveSttEngineUseCase: SaveSttEngineUseCase;
  readonly sttRepository: SttRepository;
  readonly ttsRepository: TtsRepository;
  readonly guideRepository: GuideRepository;
  readonly saveLocalGuestProgressUseCase?: SaveLocalGuestProgressUseCase;
  readonly onEffect: (effect: ChatEffect) => void;
  readonly onAnalyticsEvent?: (
    name: string,
    params?: Readonly<Record<string, string | number | boolean>>,
  ) => void;
  readonly createRecorder?: () => WebSpeechRecorder;
  readonly createPlaybackEngine?: () => WebAudioPlaybackEngine;
}

/** Creates the pristine chat screen state. */
export function createInitialChatState(overrides: Partial<ChatUiState> = {}): ChatUiState {
  return {
    stage: null,
    userLevel: DEFAULT_USER_LEVEL,
    stageLoadError: null,
    messages: [],
    inputMode: 'VOICE',
    messageText: '',
    isRecording: false,
    isRecordingPreparing: false,
    isModelSpeaking: false,
    isTurnInFlight: false,
    isRequestingHint: false,
    hintsUsedCount: 0,
    turnsCount: 0,
    hintSuggestion: null,
    hintError: null,
    sttError: null,
    inputNotice: null,
    isObjectiveCompleted: false,
    isSubmittingEvaluation: false,
    evaluationSession: null,
    hasDismissedAutoFinishDialog: false,
    currentlyPlayingUid: null,
    showMicPermissionDialog: false,
    isMicPermissionGranted: false,
    isMicPermissionPermanentlyDenied: false,
    sttEngine: 'ON_DEVICE',
    sttConnectionStatus: 'DISCONNECTED',
    onDeviceDownloadState: { status: 'idle', loadedBytes: 0, totalBytes: 0, errorMessage: null },
    showSettingsSheet: false,
    showModelDownloadDialog: false,
    showObjectiveSheet: false,
    showLanguageLevelSheet: false,
    showHintConfirmDialog: false,
    showExitConfirmDialog: false,
    exitConfirmIsFinishAction: false,
    showWordSelectorSheet: false,
    wordSelectorSentence: '',
    showDictionarySheet: false,
    dictionaryTargetWord: '',
    dictionaryTargetContext: null,
    dictionaryEntry: null,
    isDictionaryLoading: false,
    dictionaryError: null,
    isDictionaryInvalidWord: false,
    isDictionaryAudioPlaying: false,
    isCardAddedToLeitner: false,
    isAddingCardToLeitner: false,
    toastMessage: null,
    toastIsError: false,
    guideStepIndex: 0,
    isGuideActive: false,
    ...overrides,
  };
}

/** A single selectable word token from an AI sentence. */
export interface WordToken {
  readonly index: number;
  readonly raw: string;
  readonly clean: string;
}

/** Splits an AI sentence into cleaned word tokens (`a-zA-Z0-9'` boundaries). */
export function tokenizeSentence(sentence: string): WordToken[] {
  return sentence
    .trim()
    .split(/\s+/)
    .filter((raw) => raw.length > 0)
    .map((raw, index) => ({
      index,
      raw,
      clean: raw.replace(/^[^a-zA-Z0-9']+|[^a-zA-Z0-9']+$/g, ''),
    }));
}

/**
 * Applies a token tap to the current selection, expanding/shrinking a contiguous
 * range from either edge and resetting to the tapped token when disconnected.
 * Mirrors the Compose `WordTokenSelectorSheet` selection logic.
 */
export function toggleTokenSelection(
  current: ReadonlySet<number>,
  index: number,
): ReadonlySet<number> {
  if (current.size === 0) return new Set([index]);
  const selected = [...current];
  const min = Math.min(...selected);
  const max = Math.max(...selected);
  if (current.size === 1 && current.has(index)) return new Set();

  if (index === max + 1) return rangeSet(min, index);
  if (index === min - 1) return rangeSet(index, max);
  if (index === max && current.size > 1) return rangeSet(min, max - 1);
  if (index === min && current.size > 1) return rangeSet(min + 1, max);
  return new Set([index]);
}

function rangeSet(from: number, to: number): ReadonlySet<number> {
  const set = new Set<number>();
  if (to < from) return set;
  for (let i = from; i <= to; i += 1) set.add(i);
  return set;
}

/** Whether the transcript viewport is scrolled to (or near) the bottom anchor. */
export function deriveIsAtBottom(
  scrollHeight: number,
  scrollTop: number,
  clientHeight: number,
): boolean {
  return scrollHeight - scrollTop - clientHeight <= 24;
}

/**
 * Whether the user has deliberately scrolled away from the live bottom of the transcript.
 *
 * Programmatic scrolls are delivered as asynchronous `scroll` events, so by the time one arrives the
 * content may already have grown (typewriter reveal, action chips) and the bottom gap looks large even
 * though the user did nothing. Only an *upward* movement away from the bottom counts as intent;
 * reaching the bottom again always re-pins.
 */
export function deriveUserScrolledAway(input: {
  readonly wasAway: boolean;
  readonly scrollHeight: number;
  readonly scrollTop: number;
  readonly clientHeight: number;
  readonly lastScrollTop: number;
}): boolean {
  if (deriveIsAtBottom(input.scrollHeight, input.scrollTop, input.clientHeight)) return false;
  if (input.scrollTop < input.lastScrollTop - 1) return true;
  return input.wasAway;
}

const GUIDE_STEPS: readonly GuideStep[] = [
  {
    key: 'chat_mic',
    title: 'صحبت با هوش مصنوعی',
    description: 'برای اینکه انگلیسی صحبت کنی، این دکمه رو بزن. صدات رو می‌شنویم و باهم گپ می‌زنیم!',
    alignment: 'top',
    isCircle: true,
  },
  {
    key: 'chat_keyboard',
    title: 'تایپ متنی',
    description: 'اگر الان شرایط صحبت کردن نداری، این دکمه رو بزن تا پیامت رو به انگلیسی تایپ کنی.',
    alignment: 'top',
    isCircle: true,
  },
  {
    key: 'chat_objective',
    title: 'هدف این مرحله',
    description: 'از اینجا می‌تونی ببینی ماجرا چیه و قراره در مورد چه موضوعی باهم صحبت کنیم.',
    alignment: 'bottom',
    cornerRadius: 14,
  },
  {
    key: 'chat_level',
    title: 'سطح زبان مکالمه',
    description: 'با زدن روی عنوان مرحله می‌تونی سطح زبانت رو ببینی و با سطح مکالمه هوش مصنوعی آشنا بشی.',
    alignment: 'bottom',
    cornerRadius: 20,
  },
  {
    key: 'chat_hint',
    title: 'راهنمایی گرفتن',
    description: 'هر جا احساس کردی کلمه یا جمله کم آوردی، این دکمه رو بزن تا یه پیشنهاد عالی بهت بدیم!',
    alignment: 'top',
    isCircle: true,
  },
];

/** The 5-step first-visit chat spotlight tour. */
export function buildGuideSteps(): readonly GuideStep[] {
  return GUIDE_STEPS;
}

/** Grammar errors already surfaced on user bubbles (for evaluation). */
export type { GrammarErrorDetail };
