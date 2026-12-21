import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
} from 'react';
import {
  Film,
  LoaderCircle,
  Maximize,
  Minimize,
  Pause,
  Play,
  RotateCcw,
  Volume1,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { pauseOthers, registerMedia, unregisterMedia } from '../lib/audioBus';
import { clamp, cx, formatTime } from '../lib/format';

type PlayerStatus = 'loading' | 'ready' | 'missing';
type WebkitVideoElement = HTMLVideoElement & { webkitEnterFullscreen?: () => void };

export interface VideoPlayerProps {
  src: string;
  poster: string;
  /** Used in button labels, e.g. "Play A Personal Message". */
  title: string;
  posterAlt: string;
  /** Human-readable drop-in location shown when the video is absent. */
  expectedPath: string;
  missingHeadline: string;
  missingBody: string;
  placeholderBadge?: string;
  note?: string;
  className?: string;
}

/**
 * Custom, accessible cinema player.
 *
 * - Detects an absent video automatically (native `<video>` error event) and
 *   swaps in a polished placeholder — no broken player is ever shown.
 * - `preload="metadata"` keeps the page light.
 * - Play/pause, seek bar, elapsed/total time, replay, mute, volume, fullscreen
 *   and keyboard shortcuts (Space/K, ←/→, M, F).
 * - Registers with the global audio bus so it never overlaps narration, the
 *   birthday tune or poetry ambience.
 */
export function VideoPlayer({
  src,
  poster,
  title,
  posterAlt,
  expectedPath,
  missingHeadline,
  missingBody,
  placeholderBadge,
  note,
  className,
}: VideoPlayerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const [status, setStatus] = useState<PlayerStatus>('loading');
  const [isPlaying, setIsPlaying] = useState(false);
  const [isEnded, setIsEnded] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.85);
  const [muted, setMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const volumeRef = useRef(volume);
  const mutedRef = useRef(muted);
  volumeRef.current = volume;
  mutedRef.current = muted;

  // Reset when a different source is supplied.
  useEffect(() => {
    setStatus('loading');
    setIsPlaying(false);
    setIsEnded(false);
    setCurrentTime(0);
    setDuration(0);
  }, [src]);

  // Keep the element's initial volume/mute in sync with player state.
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.volume = volumeRef.current;
    video.muted = mutedRef.current;
  }, [src, status]);

  // Register with the audio bus and mirror native media events into state.
  useEffect(() => {
    const video = videoRef.current;
    if (status === 'missing' || !video) return;

    registerMedia(video);

    const handlePlay = () => {
      pauseOthers(video);
      setIsPlaying(true);
      setIsEnded(false);
    };
    const handlePause = () => setIsPlaying(false);
    const handleEnded = () => {
      setIsPlaying(false);
      setIsEnded(true);
    };
    const handleTimeUpdate = () => setCurrentTime(video.currentTime);
    const handleDurationChange = () => {
      if (Number.isFinite(video.duration)) setDuration(video.duration);
    };
    const handleVolumeChange = () => {
      setVolume(video.volume);
      setMuted(video.muted);
    };

    video.addEventListener('play', handlePlay);
    video.addEventListener('pause', handlePause);
    video.addEventListener('ended', handleEnded);
    video.addEventListener('timeupdate', handleTimeUpdate);
    video.addEventListener('durationchange', handleDurationChange);
    video.addEventListener('volumechange', handleVolumeChange);

    return () => {
      video.pause();
      video.removeEventListener('play', handlePlay);
      video.removeEventListener('pause', handlePause);
      video.removeEventListener('ended', handleEnded);
      video.removeEventListener('timeupdate', handleTimeUpdate);
      video.removeEventListener('durationchange', handleDurationChange);
      video.removeEventListener('volumechange', handleVolumeChange);
      unregisterMedia(video);
    };
  }, [status, src]);

  // Track fullscreen changes (including leaving via Escape).
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(Boolean(containerRef.current && document.fullscreenElement === containerRef.current));
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  const handleLoadedMetadata = () => {
    const video = videoRef.current;
    if (!video) return;
    setDuration(Number.isFinite(video.duration) ? video.duration : 0);
    setStatus('ready');
  };

  const handleVideoError = () => {
    setStatus('missing');
    setIsPlaying(false);
    setIsEnded(false);
  };

  const togglePlay = useCallback(() => {
    const video = videoRef.current;
    if (!video || status !== 'ready') return;
    if (video.paused || video.ended) {
      if (video.ended) {
        try {
          video.currentTime = 0;
        } catch {
          // Ignore seek errors; play() will start from the beginning.
        }
      }
      pauseOthers(video);
      void video.play().catch(() => setIsPlaying(false));
    } else {
      video.pause();
    }
  }, [status]);

  const replay = useCallback(() => {
    const video = videoRef.current;
    if (!video || status !== 'ready') return;
    try {
      video.currentTime = 0;
    } catch {
      // Ignore seek errors.
    }
    setCurrentTime(0);
    setIsEnded(false);
    pauseOthers(video);
    void video.play().catch(() => setIsPlaying(false));
  }, [status]);

  const seekTo = useCallback(
    (seconds: number) => {
      const video = videoRef.current;
      if (!video || status !== 'ready') return;
      const limit = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : duration;
      if (!limit) return;
      const next = clamp(seconds, 0, limit);
      try {
        video.currentTime = next;
        setCurrentTime(next);
        if (next < limit) setIsEnded(false);
      } catch {
        // Some browsers throw before the media is seekable; ignore.
      }
    },
    [status, duration]
  );

  const toggleMute = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = !video.muted;
  }, []);

  const changeVolume = useCallback((next: number) => {
    const video = videoRef.current;
    if (!video) return;
    const clamped = clamp(next, 0, 1);
    video.volume = clamped;
    if (clamped > 0) video.muted = false;
  }, []);

  const toggleFullscreen = useCallback(async () => {
    const container = containerRef.current;
    const video = videoRef.current as WebkitVideoElement | null;
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
        return;
      }
      if (container?.requestFullscreen) {
        await container.requestFullscreen();
        return;
      }
      // iOS Safari only supports fullscreen on the video element itself.
      video?.webkitEnterFullscreen?.();
    } catch {
      // Fullscreen can be blocked by the browser; the player stays usable.
    }
  }, []);

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement | null;
    if (target?.closest('button, input, textarea, select, a')) return;
    switch (event.key) {
      case ' ':
      case 'k':
      case 'K':
        event.preventDefault();
        togglePlay();
        break;
      case 'ArrowRight':
        event.preventDefault();
        seekTo(currentTime + 5);
        break;
      case 'ArrowLeft':
        event.preventDefault();
        seekTo(currentTime - 5);
        break;
      case 'm':
      case 'M':
        toggleMute();
        break;
      case 'f':
      case 'F':
        void toggleFullscreen();
        break;
      default:
        break;
    }
  };

  /* ----------------------------- Missing state ---------------------------- */
  if (status === 'missing') {
    return (
      <div
        className={cx(
          'overflow-hidden rounded-[1.6rem] border border-gold-300/20 bg-obsidian-900/80 shadow-[0_40px_90px_-45px_rgba(0,0,0,0.9)]',
          className
        )}
      >
        <div className="relative aspect-video w-full overflow-hidden bg-obsidian-950">
          <img src={poster} alt={posterAlt} className="h-full w-full object-cover opacity-80" />
          <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-obsidian-950/80 via-transparent to-obsidian-950/30" />
          {placeholderBadge ? (
            <span className="absolute top-4 left-4 rounded-full border border-gold-300/30 bg-obsidian-950/75 px-3 py-1.5 text-[10px] font-medium tracking-[0.2em] text-gold-200 uppercase backdrop-blur-md sm:top-5 sm:left-5">
              {placeholderBadge}
            </span>
          ) : null}
        </div>
        <div className="flex flex-col items-center px-5 py-7 text-center sm:px-8 sm:py-9">
          <span className="flex h-12 w-12 items-center justify-center rounded-full border border-gold-300/30 bg-gold-300/10 text-gold-200">
            <Film aria-hidden="true" className="h-5 w-5" />
          </span>
          <h3 className="mt-4 font-display text-[1.7rem] leading-tight text-ivory sm:text-3xl">
            {missingHeadline}
          </h3>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-ivory/65">{missingBody}</p>
          <code className="mt-5 inline-block max-w-full rounded-lg border border-white/10 bg-obsidian-950/80 px-3.5 py-2 text-[12px] break-all text-gold-200/90">
            {expectedPath}
          </code>
          {note ? <p className="mt-4 text-xs tracking-[0.08em] text-ivory/40">{note}</p> : null}
        </div>
      </div>
    );
  }

  /* ------------------------------ Player state ----------------------------- */
  const progress = duration > 0 ? clamp(currentTime / duration, 0, 1) : 0;
  const seekPercent = progress * 100;
  const volumeValue = muted ? 0 : volume;
  const VolumeIcon = muted || volume === 0 ? VolumeX : volume < 0.5 ? Volume1 : Volume2;

  return (
    <div
      ref={containerRef}
      role="group"
      aria-label={`Video player: ${title}`}
      tabIndex={0}
      className={cx(
        'video-shell group relative isolate overflow-hidden rounded-[1.6rem] border border-gold-300/20 bg-black shadow-[0_40px_90px_-45px_rgba(0,0,0,0.92)]',
        className
      )}
      onKeyDown={handleKeyDown}
    >
      <div className="video-stage relative aspect-video w-full">
        <video
          ref={videoRef}
          src={src}
          poster={poster}
          preload="metadata"
          playsInline
          className="absolute inset-0 h-full w-full object-contain"
          onLoadedMetadata={handleLoadedMetadata}
          onError={handleVideoError}
          onClick={togglePlay}
        />

        {/* Loading veil */}
        {status === 'loading' ? (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-obsidian-950/70">
            <img src={poster} alt="" aria-hidden="true" className="absolute inset-0 h-full w-full object-cover opacity-35" />
            <span className="relative flex items-center gap-2.5 rounded-full border border-white/10 bg-obsidian-950/70 px-4 py-2 text-[11px] font-medium tracking-[0.2em] text-ivory/75 uppercase backdrop-blur-md">
              <LoaderCircle aria-hidden="true" className="h-4 w-4 animate-spin text-gold-300" />
              Preparing the player…
            </span>
          </div>
        ) : null}

        {/* Centre play / replay button */}
        {status === 'ready' && !isPlaying ? (
          <button
            type="button"
            onClick={isEnded ? replay : togglePlay}
            aria-label={isEnded ? `Replay ${title}` : `Play ${title}`}
            className="group/play absolute inset-0 z-10 flex flex-col items-center justify-center gap-4 bg-gradient-to-t from-black/60 via-black/10 to-black/30 transition-colors duration-300 hover:bg-black/35"
          >
            <span className="flex h-20 w-20 items-center justify-center rounded-full border border-gold-200/60 bg-obsidian-950/60 text-gold-100 shadow-[0_0_55px_-10px_rgba(214,183,122,0.7)] backdrop-blur-md transition-transform duration-300 group-hover/play:scale-105 sm:h-24 sm:w-24">
              {isEnded ? (
                <RotateCcw aria-hidden="true" className="h-7 w-7" />
              ) : (
                <Play aria-hidden="true" className="ml-1 h-8 w-8" fill="currentColor" strokeWidth={0} />
              )}
            </span>
            <span className="text-[10px] font-medium tracking-[0.3em] text-ivory/75 uppercase">
              {isEnded ? 'Watch again' : 'Watch the message'}
            </span>
          </button>
        ) : null}

        {/* Bottom control bar */}
        <div className="absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-black/95 via-black/70 to-transparent px-3 pt-10 pb-3 sm:px-5 sm:pb-4">
          <div className="flex items-center gap-2 sm:gap-3">
            <span className="w-10 shrink-0 text-right text-[11px] tabular-nums text-white/80">
              {formatTime(currentTime)}
            </span>
            <input
              type="range"
              min={0}
              max={1000}
              step={1}
              value={Math.round(progress * 1000)}
              onChange={(event) => {
                const ratio = Number(event.target.value) / 1000;
                seekTo(ratio * duration);
              }}
              disabled={status !== 'ready' || duration <= 0}
              aria-label={`Seek ${title}`}
              aria-valuetext={`${formatTime(currentTime)} of ${formatTime(duration)}`}
              className="range-gold min-w-0 flex-1"
              style={{ '--fill': `${seekPercent}%` } as CSSProperties}
            />
            <span className="w-10 shrink-0 text-[11px] tabular-nums text-white/55">
              {formatTime(duration)}
            </span>
          </div>

          <div className="mt-1.5 flex items-center gap-1 sm:gap-1.5">
            <button
              type="button"
              onClick={togglePlay}
              disabled={status !== 'ready'}
              aria-label={isPlaying ? `Pause ${title}` : `Play ${title}`}
              className="video-ctrl-btn"
            >
              {isPlaying ? (
                <Pause aria-hidden="true" className="h-4.5 w-4.5" fill="currentColor" strokeWidth={0} />
              ) : (
                <Play aria-hidden="true" className="ml-0.5 h-4.5 w-4.5" fill="currentColor" strokeWidth={0} />
              )}
            </button>
            <button
              type="button"
              onClick={replay}
              disabled={status !== 'ready'}
              aria-label={`Replay ${title} from the beginning`}
              className="video-ctrl-btn"
            >
              <RotateCcw aria-hidden="true" className="h-4 w-4" />
            </button>

            <span className="ml-1 hidden truncate text-[10px] tracking-[0.22em] text-white/40 uppercase lg:inline">
              {isPlaying ? 'Now playing' : isEnded ? 'Finished' : 'Ready'}
            </span>

            <span className="flex-1" />

            <button
              type="button"
              onClick={toggleMute}
              disabled={status !== 'ready'}
              aria-label={muted ? `Unmute ${title}` : `Mute ${title}`}
              aria-pressed={muted}
              className="video-ctrl-btn"
            >
              <VolumeIcon aria-hidden="true" className="h-4 w-4" />
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={volumeValue}
              onChange={(event) => changeVolume(Number(event.target.value))}
              disabled={status !== 'ready'}
              aria-label={`${title} volume`}
              aria-valuetext={`${Math.round(volumeValue * 100)} percent`}
              className="range-gold w-16 sm:w-24"
              style={{ '--fill': `${Math.round(volumeValue * 100)}%` } as CSSProperties}
            />
            <button
              type="button"
              onClick={() => void toggleFullscreen()}
              disabled={status !== 'ready'}
              aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
              aria-pressed={isFullscreen}
              className="video-ctrl-btn"
            >
              {isFullscreen ? (
                <Minimize aria-hidden="true" className="h-4 w-4" />
              ) : (
                <Maximize aria-hidden="true" className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Keyboard shortcut hint for sighted keyboard users */}
      <p className="sr-only">
        Keyboard shortcuts: Space or K to play and pause, left and right arrows to seek five seconds, M to mute, F
        for fullscreen.
      </p>
    </div>
  );
}
