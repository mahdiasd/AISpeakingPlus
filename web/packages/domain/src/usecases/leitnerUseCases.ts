import type { DataResult } from '../models/dataResult.js';
import { errResult, okResult } from '../models/dataResult.js';
import type { LeitnerRepository } from '../repositories/leitnerRepository.js';

export class GetDueCardsCountUseCase {
  constructor(private readonly leitnerRepository: LeitnerRepository) {}

  async execute(): Promise<DataResult<number>> {
    const result = await this.leitnerRepository.getDueCardsSummary();
    if (!result.ok) {
      return errResult(result.error);
    }
    return okResult(result.data.dueCards, result.message);
  }
}
