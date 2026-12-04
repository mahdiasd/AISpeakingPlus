import { errResult, type DataResult } from '../models/dataResult.js';
import { createAppError } from '../models/error.js';
import type {
  PlacementEvaluationResult,
  PlacementQuestionsResponse,
  PlacementSubmission,
} from '../models/placement.js';
import type { PlacementTestRepository } from '../repositories/placementTestRepository.js';

export class GetPlacementQuestionsUseCase {
  constructor(private readonly repository: PlacementTestRepository) {}

  execute(): Promise<DataResult<PlacementQuestionsResponse>> {
    return this.repository.getPlacementQuestions();
  }
}

export class SubmitPlacementTestUseCase {
  constructor(private readonly repository: PlacementTestRepository) {}

  execute(submission: PlacementSubmission): Promise<DataResult<PlacementEvaluationResult>> {
    if (submission.sessionId.trim().length === 0) {
      return Promise.resolve(
        errResult(createAppError('BAD_REQUEST', 'شناسه نشست آزمون نامعتبر است.')),
      );
    }
    return this.repository.submitPlacementTest(submission);
  }
}
