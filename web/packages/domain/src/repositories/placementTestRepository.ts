import type { DataResult } from '../models/dataResult.js';
import type {
  PlacementEvaluationResult,
  PlacementQuestionsResponse,
  PlacementSubmission,
} from '../models/placement.js';

export interface PlacementTestRepository {
  getPlacementQuestions(): Promise<DataResult<PlacementQuestionsResponse>>;
  submitPlacementTest(
    submission: PlacementSubmission,
  ): Promise<DataResult<PlacementEvaluationResult>>;
}
