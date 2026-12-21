import type { CSSProperties } from 'react';
import { FileAudio, LoaderCircle, Play, Volume1, Volume2, VolumeX } from 'lucide-react';
import {
  setBirthdayMusicVolume,
  startBirthdayMusic,
  toggleBirthdayMusicMute,
  useBirthdayMusic,
} from '../lib/birthdayMusic';
import { cx } from '../lib/format';

/**
 * The birthday tune starts by itself when the birthday page opens, so there is
 * deliberately no Play/Pause button here. All that remains is a small,
 * accessible Mute toggle and a volume slider — plus a single "Start music"
 * activation control that only appears if the browser blocked playback or the
 * system paused it.
 */
export function BirthdayTuneBar({ className }: { className?: string }) {
  const music = useBirthdayMusic();
  const volumeValue = music.muted ? 0 : music.volume;
  const VolumeIcon = music.muted || music.volume === 0 ? VolumeX : music.volume < 0.5 ? Volume1 : Volume2;
  const volumePercent = Math.round(volumeValue * 100);

  if (music.status === 'missing') {
    return (
      <div
        role="group"
        aria-label="Birthday music"
        className={cx('audio-bar audio-bar--compact audio-bar--flat audio-bar--autotune', className)}
        data-tone="rose"
        data-autotune="true"
      >
        <div className="flex items-start gap-2.5 px-1 py-1 text-sm text-plum-500">
          <FileAudio aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-rosegold-500" />
          <p>
            <span className="block text-[12px] font-semibold text-ink">Audio unavailable</span>
            <span className="text-[12.5px]">The birthday tune could not be loaded.</span>
          </p>
        </div>
      </div>
    );
  }

  const needsActivation = music.status === 'blocked' || music.status === 'idle';
  const statusText =
    music.status === 'playing'
      ? music.muted
        ? 'Muted'
        : 'Playing softly · loops on its own'
      : music.status === 'loading'
        ? 'Starting the music…'
        : needsActivation
          ? 'Music paused — tap to start'
          : 'Birthday tune';

  return (
    <div
      role="group"
      aria-label="Birthday music"
      className={cx('audio-bar audio-bar--compact audio-bar--flat audio-bar--autotune', className)}
      data-tone="rose"
      data-autotune="true"
    >
      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={toggleBirthdayMusicMute}
          aria-label={music.muted ? 'Unmute birthday music' : 'Mute birthday music'}
          aria-pressed={music.muted}
          className="icon-btn h-11 w-11"
        >
          <VolumeIcon aria-hidden="true" className="h-4 w-4" />
        </button>
        <input
          type="range"
          min={0}
          max={1}
          step={0.01}
          value={volumeValue}
          onChange={(event) => setBirthdayMusicVolume(Number(event.target.value))}
          aria-label="Birthday tune volume"
          aria-valuetext={`${volumePercent} percent`}
          className="range-gold min-w-0 flex-1"
          style={{ '--fill': `${volumePercent}%` } as CSSProperties}
        />
        <span className="w-9 shrink-0 text-right text-[11px] tabular-nums text-ink/60">{volumePercent}%</span>
      </div>

      <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
        <p role="status" aria-live="polite" className="flex items-center gap-1.5 text-[11px] leading-snug text-ink/55">
          {music.status === 'loading' ? (
            <LoaderCircle aria-hidden="true" className="h-3.5 w-3.5 animate-spin text-wine" />
          ) : music.status === 'playing' && !music.muted ? (
            <span aria-hidden="true" className="h-1.5 w-1.5 animate-pulse rounded-full bg-wine/70" />
          ) : null}
          {statusText}
        </p>
        {needsActivation ? (
          <button
            type="button"
            onClick={() => void startBirthdayMusic()}
            aria-label="Start the birthday tune"
            className="audio-chip-btn"
          >
            <Play aria-hidden="true" className="h-3 w-3" fill="currentColor" strokeWidth={0} />
            Start music
          </button>
        ) : null}
      </div>
    </div>
  );
}
