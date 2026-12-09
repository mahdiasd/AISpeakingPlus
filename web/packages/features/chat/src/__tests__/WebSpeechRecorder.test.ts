import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  computeRms,
  downsampleBuffer,
  SILENCE_TIMEOUT_MS,
  SilenceTimer,
  TARGET_SAMPLE_RATE,
  VOICE_RMS_THRESHOLD,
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
});
