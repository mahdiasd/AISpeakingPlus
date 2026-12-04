import type { SttEngine } from '../models/stt.js';
import type { SttRepository } from '../repositories/sttRepository.js';

/** Reads the user's persisted speech-engine preference. */
export class GetSttEngineUseCase {
  constructor(private readonly sttRepository: SttRepository) {}

  execute(): SttEngine {
    return this.sttRepository.getSelectedEngine();
  }
}

/** Persists the user's speech-engine preference locally. */
export class SaveSttEngineUseCase {
  constructor(private readonly sttRepository: SttRepository) {}

  execute(engine: SttEngine): void {
    this.sttRepository.saveSelectedEngine(engine);
  }
}
