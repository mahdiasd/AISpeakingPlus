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
import { SttWebSocketClient } from '../ws/sttWebSocketClient.js';

/**
 * Data-layer implementation of {@link SttRepository}: persists the selected engine in
 * browser storage, opens live {@link OnDeviceSttClient} or {@link SttWebSocketClient}
 * sessions, and proxies the batch transcribe fallback.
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
    const engine = options?.engine ?? this.getSelectedEngine();
    if (engine === 'ON_DEVICE') {
      return this.onDeviceClient.connect({
        keywords: options?.keywords,
        onDownloadProgress: options?.onDownloadProgress,
      });
    }
    const client = new SttWebSocketClient({
      buildSocketUrl: () => this.sttApi.buildLiveSocketUrl(),
    });
    return client.connect();
  }

  isOnDeviceCached(): Promise<boolean> {
    return this.onDeviceClient.isCached();
  }

  transcribe(audio: Uint8Array): Promise<DataResult<SttTranscribeResult>> {
    return this.sttApi.transcribe(audio);
  }
}
