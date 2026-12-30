import { Volume1, Volume2, VolumeX, Play, Pause, RotateCcw, LoaderCircle, FileAudio } from 'lucide-react';
import type { CSSProperties } from 'react';
import type { VoiceAudioState } from '../hooks/useFixedVoiceAudio';
import { cx, formatTime } from '../lib/format';

interface AudioControlBarProps {
  state: VoiceAudioState;
  /** Used for accessible labels, e.g. "Chapter 03 narration". */
  label: string;
  missingMessage?: string;
  className?: string;
  tone?: 'gold' | 'rose';
  /** Removes the nested panel surface so the bar can sit inside another console. */
  flat?: boolean;
  /** Compact transport with visible Play / Replay labels — used beside chapter headings and in the birthday console. */
  compact?: boolean;
  playText?: string;
  pauseText?: string;
  replayText?: string;
}

function PlayIcon({ playing, className }: { playing: boolean; className?: string }) {
  return playing ? (
    <Pause
      aria-hidden="true"
      className={className ?? 'h-5 w-5'}
      fill="currentColor"
      strokeWidth={0}
    />
  ) : (
    <Play
      aria-hidden="true"
      className={cx('ml-0.5', className ?? 'h-5 w-5')}
      fill="currentColor"
      strokeWidth={0}
    />
  );
}

/**
 * Fully accessible audio transport: play/pause, seek, elapsed/total time,
 * replay, mute and a volume slider. Works for narration, music and songs.
 * The `compact` variant keeps every control visible in a small, touch-friendly
 * console for the story header and the birthday tune.
 */
export function AudioControlBar({
  state,
  label,
  missingMessage,
  className,
  tone = 'gold',
  flat = false,
  compact = false,
  playText = 'Play',
  pauseText = 'Pause',
  replayText = 'Replay',
}: AudioControlBarProps) {
  const disabled = state.isMissing || !state.isLoaded;
  const progressPercent = Math.round(state.progress * 1000) / 10;
  const volumeValue = state.isMuted ? 0 : state.volume;
  const VolumeIcon = state.isMuted || state.volume === 0 ? VolumeX : state.volume < 0.5 ? Volume1 : Volume2;
  const surfaceClass = flat ? 'audio-bar--flat' : 'panel';

  if (state.isMissing) {
    return (
      <div
        role="group"
        aria-label={label}
        className={cx(
          surfaceClass,
          'px-4 py-4 text-sm text-plum-500',
          compact && 'audio-bar--compact',
          className
        )}
      >
        <div className="flex items-start gap-3">
          <FileAudio aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-rosegold-500" />
          <div>
            <p>
              <span className="block font-semibold text-plum-700">Audio unavailable</span>
              {missingMessage ?? 'The audio file could not be loaded.'}
            </p>
            <button
              type="button"
              onClick={state.retry}
              aria-label={`Retry loading ${label}`}
              className="audio-chip-btn mt-2.5"
            >
              <RotateCcw aria-hidden="true" className="h-3.5 w-3.5" />
              <span>Try again</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  /* ----------------------------- Compact bar ----------------------------- */
  if (compact) {
    return (
      <div
        role="group"
        aria-label={label}
        className={cx('audio-bar audio-bar--compact px-3.5 py-3', surfaceClass, className)}
        data-tone={tone}
        data-compact="true"
      >
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void state.toggle()}
            disabled={state.isMissing}
            aria-label={state.isPlaying ? `Pause ${label}` : `Play ${label}`}
            className="audio-pill-btn"
          >
            {state.isLoading && !state.isLoaded ? (
              <LoaderCircle aria-hidden="true" className="h-4 w-4 animate-spin" />
            ) : (
              <PlayIcon playing={state.isPlaying} className="h-3.5 w-3.5" />
            )}
            <span>{state.isPlaying ? pauseText : playText}</span>
          </button>

          <button
            type="button"
            onClick={() => void state.replay()}
            disabled={disabled}
            aria-label={`Replay ${label} from the beginning`}
            className="audio-chip-btn"
          >
            <RotateCcw aria-hidden="true" className="h-3.5 w-3.5" />
            <span>{replayText}</span>
          </button>
        </div>

        <input
          type="range"
          min={0}
          max={1000}
          step={1}
          value={Math.round(state.progress * 1000)}
          onChange={(event) => state.seek(Number(event.target.value) / 1000)}
          disabled={disabled || state.duration <= 0}
          aria-label={`Seek ${label}`}
          aria-valuetext={`${formatTime(state.currentTime)} of ${formatTime(state.duration)}`}
          className="range-gold mt-1.5 w-full"
          style={{ '--fill': `${progressPercent}%` } as CSSProperties}
        />

        <div className="mt-1 flex items-center gap-2.5 border-t border-rosegold-300/25 pt-2">
          <button
            type="button"
            onClick={state.toggleMute}
            disabled={disabled}
            aria-label={state.isMuted ? `Unmute ${label}` : `Mute ${label}`}
            aria-pressed={state.isMuted}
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
            onChange={(event) => state.setVolume(Number(event.target.value))}
            disabled={disabled}
            aria-label={`${label} volume`}
            aria-valuetext={`${Math.round(volumeValue * 100)} percent`}
            className="range-gold min-w-0 flex-1"
            style={{ '--fill': `${Math.round(volumeValue * 100)}%` } as CSSProperties}
          />
          <span className="shrink-0 text-[11px] tabular-nums text-plum-500">
            {formatTime(state.currentTime)} / {formatTime(state.duration)}
          </span>
        </div>
      </div>
    );
  }

  /* -------------------------- Full console bar --------------------------- */
  return (
    <div
      role="group"
      aria-label={label}
      className={cx('audio-bar px-4 py-3.5 sm:px-5', surfaceClass, className)}
      data-tone={tone}
    >
      <div className="flex items-center gap-3 sm:gap-4">
        <button
          type="button"
          onClick={() => void state.toggle()}
          disabled={state.isMissing}
          aria-label={state.isPlaying ? `Pause ${label}` : `Play ${label}`}
          className="audio-play-btn"
        >
          {state.isLoading && !state.isLoaded ? (
            <LoaderCircle aria-hidden="true" className="h-5 w-5 animate-spin" />
          ) : (
            <PlayIcon playing={state.isPlaying} />
          )}
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-3">
            <span
              className={cx(
                'truncate text-[11px] font-semibold tracking-[0.2em] uppercase',
                tone === 'rose' ? 'text-rose-600' : 'text-rosegold-700'
              )}
            >
              {label}
            </span>
            <span className="shrink-0 font-sans text-[11px] tabular-nums text-plum-400">
              {formatTime(state.currentTime)} / {formatTime(state.duration)}
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={1000}
            step={1}
            value={Math.round(state.progress * 1000)}
            onChange={(event) => state.seek(Number(event.target.value) / 1000)}
            disabled={disabled || state.duration <= 0}
            aria-label={`Seek ${label}`}
            aria-valuetext={`${formatTime(state.currentTime)} of ${formatTime(state.duration)}`}
            className="range-gold mt-1.5 w-full"
            style={{ '--fill': `${progressPercent}%` } as CSSProperties}
          />
        </div>

        <button
          type="button"
          onClick={() => void state.replay()}
          disabled={disabled}
          aria-label={`Replay ${label} from the beginning`}
          className="icon-btn h-10 w-10"
        >
          <RotateCcw aria-hidden="true" className="h-4 w-4" />
        </button>
      </div>

      <div className="mt-2.5 flex items-center gap-2.5 border-t border-rosegold-300/25 pt-2.5 sm:gap-3">
        <button
          type="button"
          onClick={state.toggleMute}
          disabled={disabled}
          aria-label={state.isMuted ? `Unmute ${label}` : `Mute ${label}`}
          aria-pressed={state.isMuted}
          className="icon-btn h-8 w-8"
        >
          <VolumeIcon aria-hidden="true" className="h-4 w-4" />
        </button>
        <input
          type="range"
          min={0}
          max={1}
          step={0.01}
          value={volumeValue}
          onChange={(event) => state.setVolume(Number(event.target.value))}
          disabled={disabled}
          aria-label={`${label} volume`}
          aria-valuetext={`${Math.round(volumeValue * 100)} percent`}
          className="range-gold w-24 sm:w-32"
          style={{ '--fill': `${Math.round(volumeValue * 100)}%` } as CSSProperties}
        />
        <span className="ml-auto flex items-center gap-1.5 text-[11px] text-plum-400">
          {state.isLoading && !state.isLoaded ? (
            <>
              <LoaderCircle aria-hidden="true" className="h-3.5 w-3.5 animate-spin" />
              Loading audio…
            </>
          ) : state.isPlaying ? (
            <span className="inline-flex items-center gap-1.5 font-medium text-rosegold-700">
              <span aria-hidden="true" className="h-1.5 w-1.5 animate-pulse rounded-full bg-rosegold-500" />
              Playing
            </span>
          ) : state.isLoaded ? (
            'Ready'
          ) : (
            'Audio'
          )}
        </span>
      </div>
    </div>
  );
}
