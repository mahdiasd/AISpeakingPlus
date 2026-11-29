import type { DataResult } from '@aispeaking/domain/models/dataResult';
import type { ConfigRequestDto, ConfigResponseDto } from '../dto/configDto.js';
import type { HttpClient } from '../http/httpClient.js';

export class ConfigApi {
  constructor(private readonly client: HttpClient) {}

  fetchConfigPost(request?: ConfigRequestDto): Promise<DataResult<ConfigResponseDto>> {
    return this.client.post<ConfigResponseDto, ConfigRequestDto | undefined>(
      '/api/v2/config',
      request,
    );
  }

  fetchConfigGet(): Promise<DataResult<ConfigResponseDto>> {
    return this.client.get<ConfigResponseDto>('/api/v2/config');
  }
}
