import type { LeitnerDueSummary } from '@aispeaking/domain/models/leitner';
import type { LeitnerStatsResponseDto } from '../dto/leitnerDto.js';

export function mapLeitnerStatsDtoToDomain(dto: LeitnerStatsResponseDto): LeitnerDueSummary {
  const boxCounts: Record<number, number> = {};
  if (dto.boxCounts) {
    for (const [key, value] of Object.entries(dto.boxCounts)) {
      const boxNumber = Number(key);
      if (Number.isFinite(boxNumber)) {
        boxCounts[boxNumber] = value;
      }
    }
  }

  return {
    totalCards: dto.totalCards,
    dueCards: dto.dueCards,
    boxCounts,
  };
}
