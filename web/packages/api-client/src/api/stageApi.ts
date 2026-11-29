import type { DataResult } from '@aispeaking/domain/models/dataResult';
import type {
  HomeStagesResponseDto,
  StageCatalogResponseDto,
  StageDetailResponseDto,
  SyncProgressRequestDto,
  SyncProgressResponseDto,
} from '../dto/stageDto.js';
import type { HttpClient, PagedResponse, RequestOptions } from '../http/httpClient.js';

export class StageApi {
  constructor(private readonly http: HttpClient) {}

  async getHomeStages(
    lookahead = 2,
    options?: RequestOptions,
  ): Promise<DataResult<HomeStagesResponseDto>> {
    const safeLookahead = Math.max(0, Math.min(10, Math.trunc(lookahead)));
    return this.http.get<HomeStagesResponseDto>(
      `/api/v2/stages/home?lookahead=${safeLookahead}`,
      options,
    );
  }

  async getStages(options?: RequestOptions): Promise<DataResult<StageCatalogResponseDto>> {
    return this.http.get<StageCatalogResponseDto>('/api/v2/stages', options);
  }

  async getStagesPage(
    page = 1,
    pageSize = 40,
    options?: RequestOptions,
  ): Promise<DataResult<PagedResponse<StageCatalogResponseDto>>> {
    const safePage = Number.isFinite(page) ? Math.max(1, Math.trunc(page)) : 1;
    const safePageSize = Number.isFinite(pageSize)
      ? Math.max(1, Math.min(100, Math.trunc(pageSize)))
      : 40;
    return this.http.getPaged<StageCatalogResponseDto>(
      `/api/v2/stages?page=${safePage}&pageSize=${safePageSize}`,
      options,
    );
  }

  async getStageDetail(
    stageId: string,
    options?: RequestOptions,
  ): Promise<DataResult<StageDetailResponseDto>> {
    return this.http.get<StageDetailResponseDto>(
      `/api/v2/stages/${encodeURIComponent(stageId)}`,
      options,
    );
  }

  async syncProgress(
    request: SyncProgressRequestDto,
  ): Promise<DataResult<SyncProgressResponseDto>> {
    return this.http.post<SyncProgressResponseDto, SyncProgressRequestDto>(
      '/api/v2/progress/sync',
      request,
    );
  }
}
