import type { DataResult } from '@aispeaking/domain/models/dataResult';
import { errResult, okResult } from '@aispeaking/domain/models/dataResult';
import type {
  AddLeitnerCardInput,
  LeitnerCard,
  LeitnerCardsQuery,
  LeitnerDueSummary,
  LeitnerReminder,
  LeitnerStats,
  SetLeitnerReminderInput,
} from '@aispeaking/domain/models/leitner';
import { formatLeitnerTime } from '@aispeaking/domain/models/leitner';
import type { LeitnerRepository } from '@aispeaking/domain/repositories/leitnerRepository';
import type { LeitnerApi } from '../api/leitnerApi.js';
import {
  mapLeitnerCardDtoToDomain,
  mapLeitnerStatsDtoToDomain,
  mapReminderTimeDtoToDomain,
} from '../mappers/leitnerMapper.js';
import { resolveMediaUrl } from '../http/mediaUrl.js';

/** Data-layer implementation of {@link LeitnerRepository} over the Ktor Leitner endpoints. */
export class LeitnerRepositoryImpl implements LeitnerRepository {
  constructor(
    private readonly leitnerApi: LeitnerApi,
    private readonly mediaBaseUrl = '',
  ) {}

  private withResolvedAudio(card: LeitnerCard): LeitnerCard {
    return {
      ...card,
      audioUrl: resolveMediaUrl(card.audioUrl, this.mediaBaseUrl),
    };
  }

  async getDueCardsSummary(): Promise<DataResult<LeitnerDueSummary>> {
    const result = await this.leitnerApi.getStats();
    if (!result.ok) {
      return errResult(result.error);
    }
    return okResult(mapLeitnerStatsDtoToDomain(result.data), result.message);
  }

  async getStats(): Promise<DataResult<LeitnerStats>> {
    const result = await this.leitnerApi.getStats();
    if (!result.ok) {
      return errResult(result.error);
    }
    return okResult(mapLeitnerStatsDtoToDomain(result.data), result.message);
  }

  async getCards(query: LeitnerCardsQuery = {}): Promise<DataResult<readonly LeitnerCard[]>> {
    const result = await this.leitnerApi.getCards(query.box ?? null, query.dueOnly ?? false);
    if (!result.ok) {
      return errResult(result.error);
    }
    return okResult(
      result.data.map((dto) => this.withResolvedAudio(mapLeitnerCardDtoToDomain(dto))),
      result.message,
    );
  }

  async addCard(input: AddLeitnerCardInput): Promise<DataResult<LeitnerCard>> {
    const result = await this.leitnerApi.addCard({
      lexiconId: input.lexiconId ?? null,
      customWord: input.customWord ?? null,
      customMeaning: input.customMeaning ?? null,
      customExample: input.customExample ?? null,
    });
    if (!result.ok) {
      return errResult(result.error);
    }
    return okResult(this.withResolvedAudio(mapLeitnerCardDtoToDomain(result.data)), result.message);
  }

  async deleteCard(cardId: string): Promise<DataResult<boolean>> {
    const result = await this.leitnerApi.deleteCard(cardId);
    if (!result.ok) {
      return errResult(result.error);
    }
    return okResult(result.data === true, result.message);
  }

  async reviewCard(cardId: string, remembered: boolean): Promise<DataResult<LeitnerCard>> {
    const result = await this.leitnerApi.reviewCard({ cardId, remembered });
    if (!result.ok) {
      return errResult(result.error);
    }
    return okResult(this.withResolvedAudio(mapLeitnerCardDtoToDomain(result.data)), result.message);
  }

  async getReminderTime(): Promise<DataResult<LeitnerReminder>> {
    const result = await this.leitnerApi.getReminderTime();
    if (!result.ok) {
      return errResult(result.error);
    }
    return okResult(mapReminderTimeDtoToDomain(result.data), result.message);
  }

  async setReminderTime(input: SetLeitnerReminderInput): Promise<DataResult<LeitnerReminder>> {
    const result = await this.leitnerApi.setReminderTime({
      reminderTime: formatLeitnerTime(input.hour, input.minute),
      hour: input.hour,
      minute: input.minute,
      enabled: input.enabled,
    });
    if (!result.ok) {
      return errResult(result.error);
    }
    return okResult(mapReminderTimeDtoToDomain(result.data), result.message);
  }
}
