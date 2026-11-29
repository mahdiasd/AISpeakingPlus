import { describe, expect, it, vi } from 'vitest';
import type { AppConfig } from '../models/config.js';
import { errResult, okResult } from '../models/dataResult.js';
import { createAppError } from '../models/error.js';
import type { ConfigRepository } from '../repositories/configRepository.js';
import { GetAppConfigUseCase } from '../usecases/configUseCases.js';

describe('GetAppConfigUseCase', () => {
  it('returns AppConfig on success and forwards request payload', async () => {
    const config: AppConfig = {
      update: {
        forceVersion: 10,
        lastVersion: 12,
        suggestVersion: 11,
        link: 'https://cafebazaar.ir/app/ir.aispeaking',
        message: 'نسخه جدید منتشر شد',
      },
      welcomeMessage: null,
      tokenAlive: true,
    };
    const repo: ConfigRepository = {
      fetchConfig: vi.fn(async () => okResult(config)),
    };
    const useCase = new GetAppConfigUseCase(repo);

    const result = await useCase.execute({ appVersion: '1.0.0', versionCode: 10 });

    expect(result).toEqual({ ok: true, data: config });
    expect(repo.fetchConfig).toHaveBeenCalledWith({ appVersion: '1.0.0', versionCode: 10 });
  });

  it('propagates failure result from repository', async () => {
    const error = createAppError('NETWORK_UNAVAILABLE', 'خطا در اتصال به سرور');
    const repo: ConfigRepository = {
      fetchConfig: vi.fn(async () => errResult(error)),
    };
    const useCase = new GetAppConfigUseCase(repo);

    const result = await useCase.execute();

    expect(result).toEqual({ ok: false, error });
  });
});
