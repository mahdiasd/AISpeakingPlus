/** Data-transfer objects mirroring the Ktor STT endpoints. */

/** Response body for `POST /api/v2/stt/transcribe` (`SttTranscribeResponse`). */
export interface SttTranscribeResponseDto {
  readonly text: string;
  readonly durationMs: number;
}
