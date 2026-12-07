import type { DataResult } from '@aispeaking/domain/models/dataResult';
import type { SttEngine, SttTranscribeResult } from '@aispeaking/domain/models/stt';
import { parseSttEngine, serializeSttEngine, STT_ENGINE_STORAGE_VALUE } from '@aispeaking/domain/models/stt';
import type {
  SttConnectOptions,
  SttRepository,
  SttSession,
} from '@aispeaking/domain/repositories/sttRepository';
import type { SttApi } from '../api/sttApi.js';
import type { StorageAdapter } from '../storage/storageAdapter.js';
import { OnDeviceSttClient } from '../stt/onDeviceSttClient.js';

/**
 * Data-layer implementation of {@link SttRepository}: routes live speech recognition
 * exclusively through the on-device {@link OnDeviceSttClient} (Cactus Whistle).
 */
export class SttRepositoryImpl implements SttRepository {
  private readonly onDeviceClient: OnDeviceSttClient;

  constructor(
    private readonly sttApi: SttApi,
    private readonly storage: StorageAdapter,
    onDeviceClient?: OnDeviceSttClient,
  ) {
    this.onDeviceClient = onDeviceClient ?? new OnDeviceSttClient();
  }

  getSelectedEngine(): SttEngine {
    return parseSttEngine(this.storage.getItem(STT_ENGINE_STORAGE_VALUE));
  }

  saveSelectedEngine(engine: SttEngine): void {
    this.storage.setItem(STT_ENGINE_STORAGE_VALUE, serializeSttEngine(engine));
  }

  connect(options?: SttConnectOptions): SttSession {
    return this.onDeviceClient.connect({
      keywords: options?.keywords,
      onDownloadProgress: options?.onDownloadProgress,
    });
  }

  isOnDeviceCached(): Promise<boolean> {
    return this.onDeviceClient.isCached();
  }

  transcribe(audio: Uint8Array): Promise<DataResult<SttTranscribeResult>> {
    return this.sttApi.transcribe(audio);
  }
}
