import type { AppConfig, ConfigRequest } from '@aispeaking/domain/models/config';
import type { DataResult } from '@aispeaking/domain/models/dataResult';
import { errResult, okResult } from '@aispeaking/domain/models/dataResult';
import type { ConfigRepository } from '@aispeaking/domain/repositories/configRepository';
import type { ConfigApi } from '../api/configApi.js';
import { mapConfigDtoToDomain } from '../mappers/configMapper.js';

export class ConfigRepositoryImpl implements ConfigRepository {
  constructor(private readonly configApi: ConfigApi) {}

  async fetchConfig(request?: ConfigRequest): Promise<DataResult<AppConfig>> {
    const result =
      request !== undefined
        ? await this.configApi.fetchConfigPost({
            deviceName: request.deviceName,
            appVersion: request.appVersion,
            versionCode: request.versionCode,
            firebaseToken: request.firebaseToken,
          })
        : await this.configApi.fetchConfigPost({});

    if (!result.ok) {
      return errResult(result.error);
    }

    return okResult(mapConfigDtoToDomain(result.data), result.message);
  }
}
