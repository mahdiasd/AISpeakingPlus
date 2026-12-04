import { okResult, type DataResult } from '@aispeaking/domain/models/dataResult';
import type {
  PlacementEvaluationResult,
  PlacementQuestionsResponse,
  PlacementSubmission,
} from '@aispeaking/domain/models/placement';
import type { PlacementTestRepository } from '@aispeaking/domain/repositories/placementTestRepository';
import type { PlacementApi } from '../api/placementApi.js';
import {
  mapPlacementEvaluationDtoToDomain,
  mapPlacementQuestionsDtoToDomain,
} from '../mappers/placementMapper.js';

export class PlacementTestRepositoryImpl implements PlacementTestRepository {
  constructor(private readonly api: PlacementApi) {}

  async getPlacementQuestions(): Promise<DataResult<PlacementQuestionsResponse>> {
    const response = await this.api.getPlacementQuestions();
    if (!response.ok) return response;
    return okResult(mapPlacementQuestionsDtoToDomain(response.data), response.message);
  }

  async submitPlacementTest(
    submission: PlacementSubmission,
  ): Promise<DataResult<PlacementEvaluationResult>> {
    const response = await this.api.submitPlacementTest({
      sessionId: submission.sessionId,
      answers: submission.answers,
    });
    if (!response.ok) return response;
    return okResult(mapPlacementEvaluationDtoToDomain(response.data), response.message);
  }
}
