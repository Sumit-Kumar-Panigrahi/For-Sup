import { useMemo, type CSSProperties } from 'react';
import { cx } from '../lib/format';

interface WaveformProps {
  playing: boolean;
  bars?: number;
  className?: string;
  tone?: 'gold' | 'rose';
  /** 0–1 playback progress; bars before this point are shown as "played". */
  progress?: number;
}

/** Decorative audio waveform built from deterministic bar heights. */
export function Waveform({ playing, bars = 48, className, tone = 'gold', progress }: WaveformProps) {
  const heights = useMemo(
    () =>
      Array.from({ length: bars }, (_, index) => {
        const wave =
          Math.abs(Math.sin(index * 1.7) * Math.cos(index * 0.53)) +
          0.35 * Math.abs(Math.sin(index * 0.31 + 1));
        return Math.min(1, 0.22 + 0.74 * wave);
      }),
    [bars]
  );

  return (
    <div
      aria-hidden="true"
      className={cx('waveform', playing && 'is-playing', className)}
      data-tone={tone}
    >
      {heights.map((height, index) => (
        <span
          key={index}
          style={{ '--h': height, '--i': index } as CSSProperties}
          data-played={progress === undefined ? undefined : index / bars < progress}
        />
      ))}
    </div>
  );
}
