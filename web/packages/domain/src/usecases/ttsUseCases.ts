import type { DataResult } from '../models/dataResult.js';
import { errResult } from '../models/dataResult.js';
import { createAppError } from '../models/error.js';
import type { SynthesizeAudioResult, TtsVoice } from '../models/tts.js';
import type { TtsRepository } from '../repositories/ttsRepository.js';

/** Lists the available Kokoro speech voices. */
export class GetTtsVoicesUseCase {
  constructor(private readonly ttsRepository: TtsRepository) {}

  execute(): Promise<DataResult<readonly TtsVoice[]>> {
    return this.ttsRepository.getVoices();
  }
}

/** Synthesizes English text into a playable audio URL. */
export class SynthesizeTtsUseCase {
  constructor(private readonly ttsRepository: TtsRepository) {}

  execute(text: string, voiceId?: number): Promise<DataResult<SynthesizeAudioResult>> {
    const trimmed = text.trim();
    if (trimmed.length === 0) {
      return Promise.resolve(
        errResult(createAppError('BAD_REQUEST', 'متنی برای پخش صوتی وارد نشده است.', 400)),
      );
    }
    return this.ttsRepository.synthesize(trimmed, voiceId);
  }
}
