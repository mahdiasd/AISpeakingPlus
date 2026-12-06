import { describe, expect, it, vi } from 'vitest';
import { okResult } from '../models/dataResult.js';
import type { SttEngine } from '../models/stt.js';
import type { SttRepository } from '../repositories/sttRepository.js';
import { GetSttEngineUseCase, SaveSttEngineUseCase } from '../usecases/sttUseCases.js';
import { GetTtsVoicesUseCase, SynthesizeTtsUseCase } from '../usecases/ttsUseCases.js';
import { parseSttEngine, serializeSttEngine } from '../models/stt.js';

function makeSttRepo(): SttRepository {
  let engine: SttEngine = 'ON_DEVICE';
  return {
    getSelectedEngine: () => engine,
    saveSelectedEngine: (next) => {
      engine = next;
    },
    connect: () => ({
      events: { [Symbol.asyncIterator]: async function* () {} },
      sendAudioFrame: () => {},
      stop: () => {},
      close: () => {},
    }),
    transcribe: vi.fn(),
  };
}

describe('STT engine persistence use cases', () => {
  it('round-trips the selected engine through the repository', () => {
    const repo = makeSttRepo();
    expect(new GetSttEngineUseCase(repo).execute()).toBe('ON_DEVICE');
    new SaveSttEngineUseCase(repo).execute('BROWSER');
    expect(new GetSttEngineUseCase(repo).execute()).toBe('BROWSER');
    new SaveSttEngineUseCase(repo).execute('APP');
    expect(new GetSttEngineUseCase(repo).execute()).toBe('APP');
  });

  it('parses and serializes persisted engine strings safely', () => {
    expect(parseSttEngine(null)).toBe('ON_DEVICE');
    expect(parseSttEngine('on_device')).toBe('ON_DEVICE');
    expect(parseSttEngine('browser')).toBe('BROWSER');
    expect(parseSttEngine('BROWSER')).toBe('BROWSER');
    expect(parseSttEngine('app')).toBe('APP');
    expect(serializeSttEngine('ON_DEVICE')).toBe('on_device');
    expect(serializeSttEngine('BROWSER')).toBe('browser');
    expect(serializeSttEngine('APP')).toBe('app');
  });
});

describe('TTS use cases', () => {
  it('rejects blank synthesis text without hitting the repository', async () => {
    const synthesize = vi.fn();
    const useCase = new SynthesizeTtsUseCase({
      getVoices: vi.fn(),
      synthesize,
      resolveAudioUrl: () => null,
    });
    const result = await useCase.execute('   ');
    expect(synthesize).not.toHaveBeenCalled();
    expect(result.ok).toBe(false);
  });

  it('delegates trimming synthesis to the repository', async () => {
    const synthesize = vi.fn(async () =>
      okResult({
        audioUrl: '/api/v2/tts/audio/a.wav',
        durationMs: 900,
        sampleRate: 24000,
        voiceId: 0,
        voiceName: 'Heart',
      }),
    );
    const useCase = new SynthesizeTtsUseCase({
      getVoices: vi.fn(),
      synthesize,
      resolveAudioUrl: () => null,
    });
    const result = await useCase.execute('  hello world  ', 3);
    expect(synthesize).toHaveBeenCalledWith('hello world', 3);
    expect(result.ok).toBe(true);
  });
});
