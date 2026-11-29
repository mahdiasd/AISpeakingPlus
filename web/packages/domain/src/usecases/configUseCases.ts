import type { AppConfig, ConfigRequest } from '../models/config.js';
import type { DataResult } from '../models/dataResult.js';
import type { ConfigRepository } from '../repositories/configRepository.js';

export class GetAppConfigUseCase {
  constructor(private readonly configRepository: ConfigRepository) {}

  async execute(request?: ConfigRequest): Promise<DataResult<AppConfig>> {
    return this.configRepository.fetchConfig(request);
  }
}
