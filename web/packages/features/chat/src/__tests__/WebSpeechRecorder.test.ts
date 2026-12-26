import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  computeRms,
  downsampleBuffer,
  MIC_WARMUP_SAMPLES,
  PRE_ROLL_SAMPLES,
  SILENCE_HANGOVER_SAMPLES,
  SILENCE_TIMEOUT_MS,
  SilenceTimer,
  SPEECH_ONSET_SAMPLES,
  TARGET_SAMPLE_RATE,
  VOICE_RMS_THRESHOLD,
  VoiceActivityGate,
  WebSpeechRecorder,
} from '../audio/WebSpeechRecorder.js';

describe('downsampleBuffer', () => {
  it('averages 48kHz samples down to the 16kHz target length', () => {
    const source = new Float32Array(TARGET_SAMPLE_RATE * 3).fill(1);
    const result = downsampleBuffer(source, 48000, TARGET_SAMPLE_RATE);
    expect(result.length).toBe(TARGET_SAMPLE_RATE);
    expect(result[0]).toBeCloseTo(1);
  });

  it('returns the input unchanged when rates match', () => {
    const source = new Float32Array([0.1, 0.2, 0.3]);
    expect(downsampleBuffer(source, 16000, 16000)).toBe(source);
  });
});

describe('computeRms + voice threshold', () => {
  it('flags frames above the VAD threshold as voice activity', () => {
    expect(computeRms(new Float32Array([0.5, 0.5, 0.5]))).toBeCloseTo(0.5);
    expect(computeRms(new Float32Array([0, 0, 0]))).toBe(0);
    expect(computeRms(new Float32Array([0.5, 0.5])) > VOICE_RMS_THRESHOLD).toBe(true);
    expect(computeRms(new Float32Array([0, 0])) > VOICE_RMS_THRESHOLD).toBe(false);
  });
});

describe('SilenceTimer', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('fires once after 5 seconds of continuous silence, re-arming on activity', () => {
    vi.useFakeTimers();
    const onElapsed = vi.fn();
    const timer = new SilenceTimer(SILENCE_TIMEOUT_MS, onElapsed);
    timer.start();

    vi.advanceTimersByTime(3000);
    timer.reset(); // voice activity keeps the session alive
    vi.advanceTimersByTime(3000);
    expect(onElapsed).not.toHaveBeenCalled();

    vi.advanceTimersByTime(2000);
    expect(onElapsed).toHaveBeenCalledTimes(1);

    // Stopping prevents any further firings.
    timer.stop();
    vi.advanceTimersByTime(10000);
    expect(onElapsed).toHaveBeenCalledTimes(1);
  });
});

describe('iOS WebKit STT guards', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('falls back to stored permission on iOS instead of permissions.query', async () => {
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue('iPhone');
    globalThis.localStorage.setItem('mic_perm_granted', 'true');
    const recorder = new WebSpeechRecorder();
    await expect(recorder.checkMicrophonePermission()).resolves.toBe(true);
    globalThis.localStorage.removeItem('mic_perm_granted');
  });

  it('falls back to stored permission on Capacitor native even when permissions.query returns prompt', async () => {
    const query = vi.fn(async () => ({ state: 'prompt' }));
    const originalPermissions = Object.getOwnPropertyDescriptor(navigator, 'permissions');
    const originalCapacitor = (window as unknown as { Capacitor?: unknown }).Capacitor;
    Object.defineProperty(navigator, 'permissions', { value: { query }, configurable: true });
    (window as unknown as { Capacitor?: unknown }).Capacitor = { isNativePlatform: () => true };
    globalThis.localStorage.setItem('mic_perm_granted', 'true');
    try {
      const recorder = new WebSpeechRecorder();
      await expect(recorder.checkMicrophonePermission()).resolves.toBe(true);
      expect(query).not.toHaveBeenCalled();
    } finally {
      globalThis.localStorage.removeItem('mic_perm_granted');
      (window as unknown as { Capacitor?: unknown }).Capacitor = originalCapacitor;
      if (originalPermissions) {
        Object.defineProperty(navigator, 'permissions', originalPermissions);
      } else {
        delete (navigator as unknown as { permissions?: unknown }).permissions;
      }
    }
  });
});

describe('VoiceActivityGate', () => {
  it('discards initial mic warmup frames even if loud', () => {
    const gate = new VoiceActivityGate();
    const loudWarmup = new Float32Array(MIC_WARMUP_SAMPLES).fill(0.25);
    expect(gate.process(loudWarmup)).toEqual([]);
    expect(gate.isOpen).toBe(false);
  });

  it('drops continuous silence and low-level noise without opening the gate', () => {
    const gate = new VoiceActivityGate();
    gate.process(new Float32Array(MIC_WARMUP_SAMPLES).fill(0));
    const lowNoise = new Float32Array(8000).fill(VOICE_RMS_THRESHOLD * 0.4);
    expect(gate.process(lowNoise)).toEqual([]);
    expect(gate.process(lowNoise)).toEqual([]);
    expect(gate.isOpen).toBe(false);
  });

  it('opens on sustained speech, flushes pre-roll, and closes after hangover silence', () => {
    const gate = new VoiceActivityGate();
    gate.process(new Float32Array(MIC_WARMUP_SAMPLES).fill(0));

    // Pre-roll quiet frame before speech
    const quietBefore = new Float32Array(1600).fill(0.002);
    expect(gate.process(quietBefore)).toEqual([]);

    // Brief transient below onset duration should not open gate
    const briefClick = new Float32Array(800).fill(0.1);
    expect(gate.process(briefClick)).toEqual([]);
    expect(gate.process(new Float32Array(800).fill(0.001))).toEqual([]);
    expect(gate.isOpen).toBe(false);

    // Sustained speech >= SPEECH_ONSET_SAMPLES opens gate and flushes pre-roll
    const speech = new Float32Array(SPEECH_ONSET_SAMPLES).fill(0.08);
    const flushed = gate.process(speech);
    expect(gate.isOpen).toBe(true);
    const totalFlushedSamples = flushed.reduce((sum, chunk) => sum + chunk.length, 0);
    expect(totalFlushedSamples).toBeLessThanOrEqual(PRE_ROLL_SAMPLES);
    expect(totalFlushedSamples).toBeGreaterThanOrEqual(SPEECH_ONSET_SAMPLES);

    // Silence within hangover still passes through
    const shortPause = new Float32Array(SILENCE_HANGOVER_SAMPLES / 2).fill(0);
    expect(gate.process(shortPause)).toHaveLength(1);
    expect(gate.isOpen).toBe(true);

    // Exhaust hangover and confirm gate closes on subsequent silence
    const restHangover = new Float32Array(SILENCE_HANGOVER_SAMPLES / 2).fill(0);
    expect(gate.process(restHangover)).toHaveLength(1);
    const postHangoverSilence = new Float32Array(1600).fill(0);
    expect(gate.process(postHangoverSilence)).toEqual([]);
    expect(gate.isOpen).toBe(false);
  });
});

describe('WebSpeechRecorder start/stop races', () => {
  interface FakeStream {
    readonly stream: MediaStream;
    readonly stopped: () => boolean;
  }

  function makeStream(): FakeStream {
    let stopped = false;
    const track = { stop: () => { stopped = true; } } as unknown as MediaStreamTrack;
    const stream = { getTracks: () => [track] } as unknown as MediaStream;
    return { stream, stopped: () => stopped };
  }

  function fakeContext(): AudioContext {
    const node = { connect: () => {}, disconnect: () => {}, gain: { value: 1 }, onaudioprocess: null };
    return {
      state: 'running',
      sampleRate: 16000,
      destination: {},
      resume: async () => {},
      close: async () => {},
      createMediaStreamSource: () => node,
      createScriptProcessor: () => node,
      createGain: () => node,
    } as unknown as AudioContext;
  }

  it('stops the first microphone stream when stop() + start() race getUserMedia', async () => {
    const first = makeStream();
    const second = makeStream();
    const resolvers: Array<(stream: MediaStream) => void> = [];
    const recorder = new WebSpeechRecorder({
      getUserMedia: () => new Promise<MediaStream>((resolve) => resolvers.push(resolve)),
      audioContextFactory: fakeContext,
    });

    const firstStart = recorder.start({});
    recorder.stop();
    const secondStart = recorder.start({});

    resolvers[0]?.(first.stream);
    resolvers[1]?.(second.stream);
    await Promise.all([firstStart, secondStart]);

    expect(first.stopped()).toBe(true);
    expect(second.stopped()).toBe(false);
    recorder.stop();
    expect(second.stopped()).toBe(true);
  });

  it('does not arm the 5s silence timer until the microphone is ready', async () => {
    vi.useFakeTimers();
    try {
      const fake = makeStream();
      let resolveMedia: (stream: MediaStream) => void = () => {};
      const onSilence = vi.fn();
      const onReady = vi.fn();
      const recorder = new WebSpeechRecorder({
        getUserMedia: () => new Promise<MediaStream>((resolve) => { resolveMedia = resolve; }),
        audioContextFactory: fakeContext,
      });

      const started = recorder.start({ onSilence, onReady });
      await vi.advanceTimersByTimeAsync(SILENCE_TIMEOUT_MS + 2000);
      expect(onSilence).not.toHaveBeenCalled();

      resolveMedia(fake.stream);
      await started;
      expect(onReady).toHaveBeenCalledTimes(1);
      await vi.advanceTimersByTimeAsync(SILENCE_TIMEOUT_MS + 100);
      expect(onSilence).toHaveBeenCalledTimes(1);
      recorder.stop();
    } finally {
      vi.useRealTimers();
    }
  });

  it('uses AudioWorkletNode when supported and falls back to ScriptProcessorNode if addModule fails', async () => {
    const fake = makeStream();
    const disconnected = vi.fn();
    const workletPort: { onmessage: ((event: MessageEvent<Float32Array>) => void) | null } = {
      onmessage: null,
    };
    const createScriptProcessor = vi.fn(() => ({
      connect: () => {},
      disconnect: () => {},
      onaudioprocess: null,
    }));
    const addModule = vi.fn(async () => {});
    const origWorkletNode = (globalThis as { AudioWorkletNode?: unknown }).AudioWorkletNode;
    const origCreateObjectUrl = URL.createObjectURL;
    const origRevokeObjectUrl = URL.revokeObjectURL;

    class FakeAudioWorkletNode {
      port = workletPort;
      connect = () => {};
      disconnect = disconnected;
    }

    vi.stubGlobal('AudioWorkletNode', FakeAudioWorkletNode);
    URL.createObjectURL = vi.fn(() => 'blob:mock-worklet');
    URL.revokeObjectURL = vi.fn();

    try {
      const workletCtx = {
        state: 'running',
        sampleRate: 16000,
        destination: {},
        audioWorklet: { addModule },
        resume: async () => {},
        close: async () => {},
        createMediaStreamSource: () => ({ connect: () => {}, disconnect: () => {} }),
        createScriptProcessor,
        createGain: () => ({ connect: () => {}, disconnect: () => {}, gain: { value: 1 } }),
      } as unknown as AudioContext;

      const onFloatSamples = vi.fn();
      const recorder = new WebSpeechRecorder({
        getUserMedia: async () => fake.stream,
        audioContextFactory: () => workletCtx,
      });

      await recorder.start({ onFloatSamples });
      expect(addModule).toHaveBeenCalledWith('blob:mock-worklet');
      expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:mock-worklet');
      expect(createScriptProcessor).not.toHaveBeenCalled();

      // Advance past warmup + onset via worklet port messages.
      workletPort.onmessage?.({ data: new Float32Array(MIC_WARMUP_SAMPLES).fill(0) } as MessageEvent<Float32Array>);
      workletPort.onmessage?.({ data: new Float32Array(SPEECH_ONSET_SAMPLES).fill(0.1) } as MessageEvent<Float32Array>);
      expect(onFloatSamples).toHaveBeenCalledTimes(1);

      recorder.stop();
      expect(disconnected).toHaveBeenCalledTimes(1);
      expect(workletPort.onmessage).toBeNull();

      // Now verify fallback when addModule rejects.
      addModule.mockRejectedValueOnce(new Error('CSP blocked'));
      const fallbackRecorder = new WebSpeechRecorder({
        getUserMedia: async () => fake.stream,
        audioContextFactory: () => workletCtx,
      });
      await fallbackRecorder.start({});
      expect(createScriptProcessor).toHaveBeenCalledTimes(1);
      fallbackRecorder.stop();
    } finally {
      if (origWorkletNode === undefined) {
        delete (globalThis as { AudioWorkletNode?: unknown }).AudioWorkletNode;
      } else {
        vi.stubGlobal('AudioWorkletNode', origWorkletNode);
      }
      URL.createObjectURL = origCreateObjectUrl;
      URL.revokeObjectURL = origRevokeObjectUrl;
    }
  });
});
