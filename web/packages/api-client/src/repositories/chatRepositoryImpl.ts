import type { DataResult } from '@aispeaking/domain/models/dataResult';
import type {
  EvaluationSession,
  HintSuggestion,
  StageChatStreamEvent,
  StageChatTurnResult,
} from '@aispeaking/domain/models/chat';
import type {
  ChatRepository,
  ChatTurnParams,
  EvaluationSubmission,
} from '@aispeaking/domain/repositories/chatRepository';
import type { ChatHistoryMessage } from '@aispeaking/domain/repositories/chatRepository';
import type { ChatApi } from '../api/chatApi.js';
import type { StageChatRequestDto } from '../dto/chatDto.js';

/** Maps domain chat-turn parameters to the wire request DTO. */
function toRequestDto(params: ChatTurnParams): StageChatRequestDto {
  return {
    message: params.userMessage,
    history: params.history.map((message) => ({ role: message.role, content: message.content })),
    userLevel: params.userLevel,
  };
}

/** Data-layer implementation of {@link ChatRepository} over the Ktor stage chat endpoints. */
export class ChatRepositoryImpl implements ChatRepository {
  constructor(private readonly chatApi: ChatApi) {}

  streamChatTurn(
    params: ChatTurnParams,
    signal?: AbortSignal,
  ): AsyncGenerator<StageChatStreamEvent, void, void> {
    return this.chatApi.streamChatTurn(params.stageId, toRequestDto(params), signal);
  }

  sendChatTurn(params: ChatTurnParams): Promise<DataResult<StageChatTurnResult>> {
    return this.chatApi.sendChatTurn(params.stageId, toRequestDto(params));
  }

  requestHint(
    stageId: string,
    messages: readonly ChatHistoryMessage[],
    userLevel: string,
  ): Promise<DataResult<HintSuggestion>> {
    return this.chatApi.requestHint(stageId, {
      messages: messages.map((message) => ({ role: message.role, content: message.content })),
      userLevel,
    });
  }

  submitEvaluation(submission: EvaluationSubmission): Promise<DataResult<EvaluationSession>> {
    return this.chatApi.submitEvaluation(submission.stageId, {
      objectiveCompleted: submission.objectiveCompleted,
      hintsUsedCount: submission.hintsUsedCount,
      turnsCount: submission.turnsCount,
      grammarErrorsCount: submission.grammarErrorsCount,
      grammarErrors: submission.grammarErrors.map((error) => ({
        original: error.original,
        correction: error.correction,
        explanationFa: error.explanationFa,
      })),
      transcript: submission.transcript.map((message) => ({
        role: message.role,
        content: message.content,
      })),
    });
  }
}
