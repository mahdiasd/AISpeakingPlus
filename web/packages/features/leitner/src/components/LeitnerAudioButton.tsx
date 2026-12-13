import { useEffect, useRef, useState } from 'react';
import { VolumeIcon } from '@aispeaking/ui';

export interface LeitnerAudioButtonProps {
  readonly audioUrl: string;
  /** Accessible label while idle (defaults to "پخش تلفظ"). */
  readonly label?: string;
  /** Optional visible pill label (e.g. "تلفظ"). */
  readonly text?: string;
  readonly iconSize?: number;
}

/**
 * Best-effort word pronunciation playback from the server-resolved `audioUrl`.
 * Uses the native `Audio` element so the request honours the dev/preview `/api` proxy.
 */
export function LeitnerAudioButton({
  audioUrl,
  label = 'پخش تلفظ',
  text,
  iconSize = 20,
}: LeitnerAudioButtonProps) {
  const [playing, setPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    return () => {
      audioRef.current?.pause();
      audioRef.current = null;
    };
  }, [audioUrl]);

  const stop = () => {
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.currentTime = 0;
    }
    audioRef.current = null;
    setPlaying(false);
  };

  const toggle = () => {
    if (playing) {
      stop();
      return;
    }
    const audio = new Audio(audioUrl);
    audioRef.current = audio;
    audio.onended = stop;
    audio.onpause = () => setPlaying(false);
    void audio
      .play()
      .then(() => setPlaying(true))
      .catch(() => setPlaying(false));
  };

  return (
    <button
      type="button"
      className={`${text ? 'leitner-audio-pill' : 'leitner-audio-btn'} ai-glass-surface ai-pressable ai-pressable-hover`}
      aria-label={playing ? 'توقف پخش' : label}
      aria-pressed={playing}
      onClick={(event) => {
        event.stopPropagation();
        toggle();
      }}
    >
      <VolumeIcon
        className="leitner-audio-icon"
        style={{ width: `${iconSize}px`, height: `${iconSize}px` }}
      />
      {text ? <span>{text}</span> : null}
    </button>
  );
}
