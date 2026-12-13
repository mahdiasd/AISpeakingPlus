/**
 * AI Stage Chat domain models — mirrors the KMP `domain.model.chat` package
 * (`Chat`, `ChatStatus`, `AiVoiceState`, `StageChatStreamEvent`, `EvaluationSession`).
 *
 * Pure TypeScript: no React or DOM types.
 */

/** Playback lifecycle of an AI message's synthesized voice. */
export type AiVoiceState = 'Stopped' | 'PendingToPlay' | 'Playing' | 'Loading' | 'Failed';

/** Grammar-evaluation lifecycle of a user message. */
export type ChatStatus =
  | { readonly kind: 'sending' }
  | {
      readonly kind: 'answered';
      /** Persian grammar feedback (empty when the sentence was correct). */
      readonly grammar: string;
      /** Corrected English sentence, if the model provided one. */
      readonly correctedSentence: string | null;
      readonly hasGrammarError: boolean;
    }
  | {
      readonly kind: 'failed';
      /** Persian reason the turn failed (e.g. subscription limit, offline) — shown under the bubble. */
      readonly reason?: string;
    };

export interface ChatUserMessage {
  readonly kind: 'user';
  readonly uid: string;
  readonly message: string;
  readonly status: ChatStatus;
}

export interface ChatAiMessage {
  readonly kind: 'ai';
  readonly uid: string;
  readonly message: string;
  readonly translatedMessage: string | null;
  readonly audioUrl: string | null;
  readonly voiceState: AiVoiceState;
  readonly objectiveCompleted: boolean;
}

/** Transient placeholder bubble shown while the AI turn is pending. */
export interface ChatWaitingForAi {
  readonly kind: 'waiting';
  readonly uid: string;
}

/** Discriminated union of every transcript entry the chat screen can render. */
export type ChatMessage = ChatUserMessage | ChatAiMessage | ChatWaitingForAi;

/** A single completed chat turn as returned by the SSE `text_done` / `done` events. */
export interface StageChatTurnResult {
  readonly message: string;
  readonly translatedMessage: string | null;
  readonly audioUrl: string | null;
  readonly hasGrammarError: boolean;
  readonly correctedSentence: string | null;
  readonly grammarFeedbackFa: string;
  readonly objectiveCompleted: boolean;
}

/** Incremental events emitted by `POST /api/v2/stages/{stageId}/chat/stream`. */
export type StageChatStreamEvent =
  | { readonly type: 'connected' }
  | { readonly type: 'chunk'; readonly delta: string }
  | { readonly type: 'text_done'; readonly payload: StageChatTurnResult }
  | { readonly type: 'done'; readonly payload: StageChatTurnResult }
  | { readonly type: 'error'; readonly message: string; readonly code?: number };

/** A single grammar correction surfaced in the finish dialog's error review. */
export interface GrammarErrorDetail {
  readonly original: string;
  readonly correction: string;
  readonly explanationFa: string;
}

/** Rubric-scored conversation summary returned by `POST /api/v2/stages/{stageId}/evaluate`. */
export interface EvaluationSession {
  readonly stageId: string;
  readonly hintsUsedCount: number;
  readonly grammarErrorsCount: number;
  readonly objectiveCompleted: boolean;
  readonly grammarErrors: readonly GrammarErrorDetail[];
  readonly calculatedStars: number;
  readonly score: number;
  readonly isHighScore: boolean;
  readonly unlockedNextStage: boolean;
  readonly feedbackFa: string;
  /**
   * `false` when the result was computed on-device because the server could not be reached
   * (nothing was saved). Absent / `true` for server-confirmed results.
   */
  readonly isPersisted?: boolean;
}

/** Conversational suggestion returned by `POST /api/v2/stages/{stageId}/hint`. */
export interface HintSuggestion {
  readonly suggestionEn: string;
  readonly explanationFa: string;
}

/** Monotonic, collision-resistant uid factory for transcript entries. */
export function createChatUid(prefix: string, now: number = Date.now()): string {
  return `${prefix}_${now}_${Math.floor(Math.random() * 1_000_000)}`;
}

export function createUserMessage(uid: string, message: string, status: ChatStatus): ChatUserMessage {
  return { kind: 'user', uid, message, status };
}

export function createAiMessage(
  uid: string,
  message: string,
  overrides: Partial<Omit<ChatAiMessage, 'kind' | 'uid' | 'message'>> = {},
): ChatAiMessage {
  return {
    kind: 'ai',
    uid,
    message,
    translatedMessage: overrides.translatedMessage ?? null,
    audioUrl: overrides.audioUrl ?? null,
    voiceState: overrides.voiceState ?? 'Stopped',
    objectiveCompleted: overrides.objectiveCompleted ?? false,
  };
}

export function createWaitingForAi(uid: string): ChatWaitingForAi {
  return { kind: 'waiting', uid };
}

/** Latest user message in the transcript, if any (drives turn-aware auto-scroll). */
export function lastUserMessage(messages: readonly ChatMessage[]): ChatUserMessage | null {
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    const message = messages[i];
    if (message && message.kind === 'user') return message;
  }
  return null;
}
