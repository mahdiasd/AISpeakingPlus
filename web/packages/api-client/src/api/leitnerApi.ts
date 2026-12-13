import type { DataResult } from '@aispeaking/domain/models/dataResult';
import type {
  AddFlashcardRequestDto,
  LeitnerCardDto,
  LeitnerStatsResponseDto,
  ReminderTimeResponseDto,
  ReviewCardRequestDto,
  SetReminderTimeRequestDto,
} from '../dto/leitnerDto.js';
import type { HttpClient } from '../http/httpClient.js';

const BASE_PATH = '/api/v2/leitner';

/** IANA zone of the device, so the server fires the reminder at the user's local time. */
function resolveClientTimeZone(): string | undefined {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || undefined;
  } catch {
    return undefined;
  }
}

/**
 * Typed HTTP client for the Ktor Leitner endpoints
 * (`/api/v2/leitner/*`), matching `LeitnerRouting.kt` one-to-one.
 */
export class LeitnerApi {
  constructor(private readonly client: HttpClient) {}

  /** `GET /api/v2/leitner/stats` */
  getStats(): Promise<DataResult<LeitnerStatsResponseDto>> {
    return this.client.get<LeitnerStatsResponseDto>(`${BASE_PATH}/stats`);
  }

  /** `GET /api/v2/leitner/cards?box=&dueOnly=` */
  getCards(box?: number | null, dueOnly = false): Promise<DataResult<LeitnerCardDto[]>> {
    const params = new URLSearchParams();
    if (box !== undefined && box !== null) {
      params.set('box', String(box));
    }
    if (dueOnly) {
      params.set('dueOnly', 'true');
    }
    const query = params.toString();
    return this.client.get<LeitnerCardDto[]>(
      query.length > 0 ? `${BASE_PATH}/cards?${query}` : `${BASE_PATH}/cards`,
    );
  }

  /** `POST /api/v2/leitner/cards` */
  addCard(body: AddFlashcardRequestDto): Promise<DataResult<LeitnerCardDto>> {
    return this.client.post<LeitnerCardDto, AddFlashcardRequestDto>(`${BASE_PATH}/cards`, body);
  }

  /** `DELETE /api/v2/leitner/cards/{cardId}` */
  deleteCard(cardId: string): Promise<DataResult<boolean>> {
    return this.client.delete<boolean>(`${BASE_PATH}/cards/${encodeURIComponent(cardId)}`);
  }

  /** `POST /api/v2/leitner/review` */
  reviewCard(body: ReviewCardRequestDto): Promise<DataResult<LeitnerCardDto>> {
    return this.client.post<LeitnerCardDto, ReviewCardRequestDto>(`${BASE_PATH}/review`, body);
  }

  /** `GET /api/v2/leitner/reminder-time` */
  getReminderTime(): Promise<DataResult<ReminderTimeResponseDto>> {
    return this.client.get<ReminderTimeResponseDto>(`${BASE_PATH}/reminder-time`);
  }

  /** `POST /api/v2/leitner/reminder-time` */
  setReminderTime(
    body: SetReminderTimeRequestDto,
  ): Promise<DataResult<ReminderTimeResponseDto>> {
    return this.client.post<ReminderTimeResponseDto, SetReminderTimeRequestDto>(
      `${BASE_PATH}/reminder-time`,
      { timezone: resolveClientTimeZone(), ...body },
    );
  }
}
