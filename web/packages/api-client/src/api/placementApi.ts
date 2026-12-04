import type { DataResult } from '@aispeaking/domain/models/dataResult';
import type {
  PlacementEvaluationResponseServerDto,
  PlacementQuestionsResponseServerDto,
  PlacementSubmitRequestServerDto,
} from '../dto/placementDto.js';
import type { HttpClient } from '../http/httpClient.js';

export class PlacementApi {
  constructor(private readonly client: HttpClient) {}

  getPlacementQuestions(): Promise<DataResult<PlacementQuestionsResponseServerDto>> {
    return this.client.get<PlacementQuestionsResponseServerDto>('/api/v2/placement/questions');
  }

  submitPlacementTest(
    body: PlacementSubmitRequestServerDto,
  ): Promise<DataResult<PlacementEvaluationResponseServerDto>> {
    return this.client.post<PlacementEvaluationResponseServerDto, PlacementSubmitRequestServerDto>(
      '/api/v2/placement/evaluate',
      body,
    );
  }
}
