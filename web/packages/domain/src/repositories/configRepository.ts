import type { AppConfig, ConfigRequest } from '../models/config.js';
import type { DataResult } from '../models/dataResult.js';

export interface ConfigRepository {
  fetchConfig(request?: ConfigRequest): Promise<DataResult<AppConfig>>;
}
