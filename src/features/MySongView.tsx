import type { CSSProperties } from 'react';
import {
  Disc3,
  FileAudio,
  LoaderCircle,
  Music2,
  Pause,
  Play,
  RotateCcw,
  Volume1,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { FloatingPhotoFrame } from '../components/FloatingPhotoFrame';
import { Waveform } from '../components/Waveform';
import { SONG } from '../content/collection';
import { useFixedVoiceAudio } from '../hooks/useFixedVoiceAudio';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';
import { clamp, cx, formatTime } from '../lib/format';

/**
 * "My Song" listening room — a pearl-and-lavender music room with a floating
 * vinyl, album artwork, waveform and a rose-gold player.
 *
 * The player probes public/media/audio/song/my-song.mp3 automatically.
 * While the file is absent, a polished placeholder explains exactly where to
 * drop the original recording — no substitute or copyrighted song is ever
 * played. Once the file exists, the full player (play/pause, seek, timeline,
 * replay, mute, volume and waveform) appears with no code changes.
 */
export default function MySongView() {
  const reduced = usePrefersReducedMotion();
  const audio = useFixedVoiceAudio(SONG.audioSrc, { loop: false, volume: 0.85 });

  const ready = audio.isLoaded && !audio.isMissing;
  const loading = !audio.isLoaded && !audio.isMissing;

  const progressPercent = Math.round(clamp(audio.progress, 0, 1) * 1000) / 10;
  const volumeValue = audio.isMuted ? 0 : audio.volume;
  const VolumeIcon = audio.isMuted || audio.volume === 0 ? VolumeX : audio.volume < 0.5 ? Volume1 : Volume2;

  return (
    <div role="region" aria-label="My Song listening room">
      <div className="grid items-start gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:gap-12">
        {/* Cover art + floating vinyl */}
        <div className="relative mx-auto w-full max-w-[300px] pb-6 sm:max-w-[340px] lg:sticky lg:top-28 lg:max-w-none">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-1/2 h-[92%] w-[92%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(191,174,224,0.5)_0%,rgba(248,221,231,0.35)_48%,rgba(255,255,255,0)_72%)] blur-2xl"
          />
          <div
            aria-hidden="true"
            className={cx(
              'vinyl-disc absolute top-1/2 -right-4 z-0 h-[80%] w-[80%] -translate-y-1/2 rounded-full sm:-right-7',
              ready && audio.isPlaying && !reduced && 'is-spinning'
            )}
          />
          <div className="relative z-10">
            <FloatingPhotoFrame
              src={SONG.coverSrc}
              alt={SONG.coverAlt}
              isPlaceholder={SONG.isCoverPlaceholder}
              placeholderLabel="Album artwork"
              aspectClass="aspect-[4/5]"
              eager
            />
          </div>

          {/* Little floating notes */}
          <span
            aria-hidden="true"
            className="absolute -top-3 -left-4 z-20 flex h-9 w-9 rotate-[-10deg] items-center justify-center rounded-full border border-lavender-300/70 bg-white/90 text-plum-500 shadow-[0_12px_24px_-16px_rgba(90,70,110,0.6)]"
          >
            <Music2 className="h-4 w-4" />
          </span>
          <span
            aria-hidden="true"
            className="absolute -bottom-1 -left-2 z-20 flex h-8 w-8 rotate-[12deg] items-center justify-center rounded-full border border-rosegold-300/70 bg-blush-50/95 text-rosegold-600 shadow-[0_12px_24px_-16px_rgba(140,92,84,0.6)]"
          >
            <Music2 className="h-3.5 w-3.5" />
          </span>

          <p className="relative z-10 mt-6 text-center font-display text-lg text-plum-500 italic">
            <span aria-hidden="true" className="mr-2 inline-block h-px w-7 bg-rosegold-400/70 align-middle" />
            Side A · One original track
            <span aria-hidden="true" className="ml-2 inline-block h-px w-7 bg-rosegold-400/70 align-middle" />
          </p>
        </div>

        {/* Player + notes */}
        <div className="min-w-0">
          <header>
            <p className="eyebrow flex items-center gap-2.5 text-wine">
              <Music2 aria-hidden="true" className="h-3.5 w-3.5 text-wine" />
              {SONG.eyebrow}
            </p>
            <h2 className="mt-3 font-display text-[clamp(2.2rem,4.2vw,3.3rem)] leading-[1.06] font-semibold text-ink text-balance">
              {SONG.title}
            </h2>
            <p className="mt-2.5 text-xs font-medium tracking-[0.14em] text-ink/45 uppercase">{SONG.artist}</p>
            <p className="hand-note mt-3 text-[1.5rem] sm:text-[1.7rem]">{SONG.note}</p>
          </header>

          {audio.isMissing ? (
            <div className="mt-7 rounded-[1.9rem] bg-[linear-gradient(135deg,#bfaee0_0%,#fffdfb_28%,#c99583_56%,#dfecf8_100%)] p-[2px] shadow-[0_30px_66px_-42px_rgba(110,96,140,0.55)]">
              <div className="relative overflow-hidden rounded-[1.82rem] bg-[linear-gradient(160deg,#fffdfb_0%,#f8f5fd_48%,#fff8f4_100%)] px-5 py-8 text-center sm:px-8 sm:py-10">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-[radial-gradient(55%_48%_at_50%_0%,rgba(233,227,245,0.85)_0%,rgba(233,227,245,0)_70%)]"
                />
                <div className="relative">
                  <span className="relative mx-auto flex h-16 w-16 items-center justify-center">
                    <span aria-hidden="true" className="absolute inset-0 rounded-full border border-dashed border-rosegold-400/60" />
                    <span className="flex h-12 w-12 items-center justify-center rounded-full border border-rosegold-300/60 bg-white text-rosegold-600 shadow-[0_12px_24px_-14px_rgba(140,92,84,0.55)]">
                      <FileAudio aria-hidden="true" className="h-5 w-5" />
                    </span>
                  </span>
                  <p className="mt-4 text-[10px] font-semibold tracking-[0.24em] text-rosegold-700 uppercase">
                    My Song · Placeholder
                  </p>
                  <h3 className="mt-2 font-display text-[1.8rem] leading-tight font-medium text-plum-700 sm:text-[2.1rem]">
                    {SONG.missingHeadline}
                  </h3>
                  <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-plum-500">{SONG.missingBody}</p>
                  <code className="mt-5 inline-block max-w-full rounded-xl border border-rosegold-300/45 bg-white/85 px-3.5 py-2 text-[12px] break-all text-rosegold-700 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)]">
                    {SONG.expectedPath}
                  </code>
                  <Waveform playing={false} bars={44} tone="rose" className="mx-auto mt-6 h-10 w-full max-w-md opacity-55" />
                </div>
              </div>
            </div>
          ) : loading ? (
            <div className="panel mt-7 flex min-h-[220px] flex-col items-center justify-center gap-3 px-6 py-10 text-center">
              <LoaderCircle aria-hidden="true" className="h-6 w-6 animate-spin text-rosegold-500" />
              <p className="text-[11px] font-semibold tracking-[0.22em] text-plum-400 uppercase">
                Opening the listening room…
              </p>
            </div>
          ) : (
            <div className="panel relative mt-7 overflow-hidden p-5 sm:p-6">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-[radial-gradient(50%_60%_at_100%_0%,rgba(233,227,245,0.65)_0%,rgba(233,227,245,0)_70%)]"
              />
              <div className="relative">
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-[10px] font-semibold tracking-[0.22em] text-rosegold-700 uppercase">
                    Track console
                  </span>
                  <span className="flex items-center gap-2 text-[10px] font-semibold tracking-[0.2em] text-plum-400 uppercase">
                    <span
                      aria-hidden="true"
                      className={cx(
                        'h-1.5 w-1.5 rounded-full',
                        audio.isPlaying ? 'animate-pulse bg-rosegold-500' : 'bg-plum-300'
                      )}
                    />
                    {audio.isPlaying ? 'Now playing' : 'Ready'}
                  </span>
                </div>

                <Waveform
                  playing={audio.isPlaying}
                  bars={58}
                  progress={audio.isLoaded ? audio.progress : undefined}
                  className="h-14 w-full rounded-2xl border border-rosegold-300/30 bg-white/70 px-3 py-2.5"
                />

                <div className="mt-5 flex items-center gap-3 sm:gap-4">
                  <button
                    type="button"
                    onClick={() => void audio.toggle()}
                    aria-label={audio.isPlaying ? 'Pause My Song' : 'Play My Song'}
                    className="audio-play-btn h-14 w-14 shrink-0"
                  >
                    {audio.isPlaying ? (
                      <Pause aria-hidden="true" className="h-5 w-5" fill="currentColor" strokeWidth={0} />
                    ) : (
                      <Play aria-hidden="true" className="ml-0.5 h-5 w-5" fill="currentColor" strokeWidth={0} />
                    )}
                  </button>

                  <div className="min-w-0 flex-1">
                    <input
                      type="range"
                      min={0}
                      max={1000}
                      step={1}
                      value={Math.round(audio.progress * 1000)}
                      onChange={(event) => audio.seek(Number(event.target.value) / 1000)}
                      disabled={audio.duration <= 0}
                      aria-label="Seek My Song"
                      aria-valuetext={`${formatTime(audio.currentTime)} of ${formatTime(audio.duration)}`}
                      className="range-gold w-full"
                      style={{ '--fill': `${progressPercent}%` } as CSSProperties}
                    />
                    <div className="mt-0.5 flex items-center justify-between text-[11px] tabular-nums text-plum-500">
                      <span>{formatTime(audio.currentTime)}</span>
                      <span>{formatTime(audio.duration)}</span>
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2.5 border-t border-rosegold-300/25 pt-4 sm:gap-3">
                  <button
                    type="button"
                    onClick={() => void audio.replay()}
                    aria-label="Replay My Song from the beginning"
                    className="icon-btn h-10 w-10"
                  >
                    <RotateCcw aria-hidden="true" className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={audio.toggleMute}
                    aria-label={audio.isMuted ? 'Unmute My Song' : 'Mute My Song'}
                    aria-pressed={audio.isMuted}
                    className="icon-btn h-10 w-10"
                  >
                    <VolumeIcon aria-hidden="true" className="h-4 w-4" />
                  </button>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.01}
                    value={volumeValue}
                    onChange={(event) => audio.setVolume(Number(event.target.value))}
                    aria-label="My Song volume"
                    aria-valuetext={`${Math.round(volumeValue * 100)} percent`}
                    className="range-gold w-28 sm:w-36"
                    style={{ '--fill': `${Math.round(volumeValue * 100)}%` } as CSSProperties}
                  />
                  <span className="ml-auto flex items-center gap-1.5 text-[10px] font-semibold tracking-[0.18em] text-plum-400 uppercase">
                    <Disc3 aria-hidden="true" className={cx('h-4 w-4 text-rosegold-500', audio.isPlaying && !reduced && 'animate-spin')} style={{ animationDuration: '4s' }} />
                    {Math.round(volumeValue * 100)}%
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Lyrics & notes */}
          <div className="mt-7 border-t border-dashed border-rosegold-300/45 pt-5">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-[11px] font-semibold tracking-[0.24em] text-rosegold-700 uppercase">
                {SONG.lyricsLabel}
              </h3>
              <span aria-hidden="true" className="h-px flex-1 bg-gradient-to-r from-rosegold-300/60 to-transparent" />
            </div>
            <div className="mt-3 space-y-2 font-display text-[1.25rem] leading-relaxed text-plum-500 italic">
              {SONG.lyricsPlaceholder.map((line, index) => (
                <p key={index}>{line}</p>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
