import { lazy, Suspense, useEffect, useState, type CSSProperties } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Camera, Flame, Heart, Music2, RotateCcw, Sparkles, Wind } from 'lucide-react';
import { BirthdayTuneBar } from '../components/BirthdayTuneBar';
import { CakeFallback } from '../components/CakeFallback';
import { CelebrationConfetti } from '../components/CelebrationConfetti';
import { SceneErrorBoundary } from '../components/SceneErrorBoundary';
import { Waveform } from '../components/Waveform';
import { BIRTHDAY, type CakeView } from '../content/birthday';
import { STORY_CHAPTERS } from '../content/story';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';
import { startBirthdayMusic, stopBirthdayMusic, useBirthdayMusic } from '../lib/birthdayMusic';
import { cx } from '../lib/format';
import { playSfx } from '../lib/sfx';
import { supportsWebGL } from '../lib/webgl';

const BirthdayCake3D = lazy(() => import('../three/BirthdayCake3D'));

interface BirthdayRevealSectionProps {
  onContinue: () => void;
  /** Which entrance cue the app already played on the way in: the nav sparkle,
   *  the Chapter 7 climax transition, or none (a direct visit). */
  entranceCue: 'sparkle' | 'climax' | null;
}

/** Original placeholder photographs from the story chapters and birthday portrait. */
const POLAROIDS = [
  {
    id: 'p1',
    src: STORY_CHAPTERS[0].photoSrc,
    alt: STORY_CHAPTERS[0].photoAlt,
    caption: 'birthday girl',
    tape: 'tape-strip--rose',
    floatDelay: '-1.4s',
  },
  {
    id: 'p2',
    src: STORY_CHAPTERS[2].photoSrc,
    alt: STORY_CHAPTERS[2].photoAlt,
    caption: 'birthday girl',
    tape: 'tape-strip--sage',
    floatDelay: '-3.6s',
  },
  {
    id: 'p3',
    src: STORY_CHAPTERS[3].photoSrc,
    alt: STORY_CHAPTERS[3].photoAlt,
    caption: 'birthday girl',
    tape: '',
    floatDelay: '-0.7s',
  },
  {
    id: 'p4',
    src: BIRTHDAY.portrait.src,
    alt: BIRTHDAY.portrait.alt,
    caption: 'birthday girl',
    tape: 'tape-strip--rose',
    floatDelay: '-5.1s',
  },
];

function DoodleStar({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className} fill="currentColor">
      <path d="M12 1.6c.7 6 3.2 8.6 9.4 9.6v1.6c-6.2 1-8.7 3.6-9.4 9.6h-1.6c-.7-6-3.2-8.6-9.4-9.6v-1.6c6.2-1 8.7-3.6 9.4-9.6H12Z" />
    </svg>
  );
}

/**
 * The birthday reveal, styled as a vintage scrapbook: a large cream-paper card
 * with the date, headline, handwritten name and wish, surrounded by overlapping
 * Polaroids, tape and handwritten notes. The interactive 3D cake (blow out /
 * relight, four camera views, replay) sits below in matching paper panels.
 *
 * The birthday tune starts automatically (the Chapter 7 → Next click, the nav
 * click, or — when the browser blocks that — the small activation control),
 * loops for as long as this section is mounted, and never restarts when the
 * cake or candles are used. Blowing out, relighting and replaying the cake get
 * soft matching sounds; the entrance itself is scored by the app (sparkle for
 * the nav, the cinematic transition for Chapter 7 → Next).
 */
export function BirthdayRevealSection({ onContinue, entranceCue }: BirthdayRevealSectionProps) {
  const reduced = usePrefersReducedMotion();
  const [webglSupported] = useState(supportsWebGL);
  const [lit, setLit] = useState(true);
  const [view, setView] = useState<CakeView>('classic');
  const [viewVersion, setViewVersion] = useState(0);
  const [celebrateKey, setCelebrateKey] = useState(0);
  const music = useBirthdayMusic();

  // Enter the birthday page: make sure the tune is running (no-op if the click
  // that brought us here already started it). The entrance sound is owned by
  // the app — the nav sparkle, or the Chapter 7 climax transition — so the
  // scrapbook reveal never stacks a second effect on top. Only a direct visit
  // (typed URL / bookmark), which arrives with no cue at all, gets a quiet
  // sparkle of its own as the collage lands. Leaving stops and rewinds the tune.
  useEffect(() => {
    void startBirthdayMusic();
    const sparkleTimer =
      entranceCue === null
        ? window.setTimeout(() => {
            playSfx('sparkle');
          }, 240)
        : null;
    return () => {
      if (sparkleTimer !== null) window.clearTimeout(sparkleTimer);
      stopBirthdayMusic();
    };
  }, [entranceCue]);

  const blowOut = () => {
    setLit(false);
    setCelebrateKey((key) => key + 1);
    // A gentle breath puff that lands on a tiny sparkle chime, matched to the
    // candles going out and the confetti burst. (The tune's Mute control only
    // silences the music; these little interface sounds belong to the cake.)
    playSfx('candleBlow');
  };

  const relight = () => {
    setLit(true);
    playSfx('sparkle');
  };

  const selectView = (next: CakeView) => {
    setView(next);
    setViewVersion((version) => version + 1);
  };

  const replay = () => {
    setLit(true);
    setView('classic');
    setViewVersion((version) => version + 1);
    setCelebrateKey((key) => key + 1);
    // Replay restarts the cake animation and adds a sparkle — the tune keeps
    // playing from where it is instead of restarting.
    playSfx('sparkle');
  };

  const musicAudible = music.status === 'playing' && !music.muted;

  return (
    <section
      id="birthday"
      aria-labelledby="birthday-title"
      className="relative isolate mx-auto w-full max-w-7xl scroll-mt-24 px-5 pt-24 pb-24 sm:px-8 md:pt-28 lg:px-10"
    >
      {/* Scrapbook desk backdrop */}
      <div
        aria-hidden="true"
        className="scrapbook-desk pointer-events-none absolute inset-y-0 left-1/2 -z-10 w-screen -translate-x-1/2 overflow-hidden"
      />

      <p className="sr-only" role="status" aria-live="polite">
        {lit ? 'Seven candles are lit on the cake.' : 'Candles blown out — make a wish!'}
      </p>

      <div className="relative">
        <DoodleStar className="scrapbook-doodle top-1 right-[5%] hidden h-6 w-6 lg:block" />
        <DoodleStar className="scrapbook-doodle top-[44%] left-[1.5%] hidden h-4 w-4 lg:block" />
        <Heart
          aria-hidden="true"
          className="scrapbook-doodle top-[34%] right-[2%] hidden h-4 w-4 rotate-12 lg:block"
        />

        {/* Polaroid collage around the central cream-paper card */}
        <div className="scrapbook-collage">
          {POLAROIDS.map((photo, index) => (
            <motion.figure
              key={photo.id}
              initial={reduced ? false : { opacity: 0, y: 26, rotate: index % 2 === 0 ? -3 : 3 }}
              animate={{ opacity: 1, y: 0, rotate: 0 }}
              transition={{
                duration: reduced ? 0 : 0.7,
                delay: reduced ? 0 : 0.12 + index * 0.09,
                ease: [0.22, 1, 0.36, 1],
              }}
              className={cx('polaroid-slot', `polaroid-slot--${index + 1}`)}
            >
              <div className="polaroid-float" style={{ '--float-delay': photo.floatDelay } as CSSProperties}>
                <div className="polaroid-card">
                  <span
                    aria-hidden="true"
                    className={cx(
                      'tape-strip -top-2.5 left-1/2 w-16 -translate-x-1/2 -rotate-2 sm:-top-3 sm:w-20',
                      photo.tape
                    )}
                  />
                  <div className="polaroid-photo">
                    <img
                      src={photo.src}
                      alt={photo.alt}
                      loading={index < 2 ? 'eager' : 'lazy'}
                      decoding="async"
                      draggable={false}
                    />
                    <span className="polaroid-badge">Placeholder</span>
                  </div>
                  <figcaption className="polaroid-caption">{photo.caption}</figcaption>
                </div>
              </div>
            </motion.figure>
          ))}

          <motion.article
            initial={reduced ? false : { opacity: 0, y: 28, rotate: -1.2 }}
            animate={{ opacity: 1, y: 0, rotate: 0 }}
            transition={{ duration: reduced ? 0 : 0.85, ease: [0.22, 1, 0.36, 1] }}
            className="scrapbook-card-wrap"
          >
            <div className="paper-card birthday-card">
              <span
                aria-hidden="true"
                className="tape-strip tape-strip--rose -top-3 left-5 w-20 -rotate-[24deg] sm:left-10 sm:w-24"
              />
              <span
                aria-hidden="true"
                className="tape-strip -top-3 right-5 w-20 rotate-[22deg] sm:right-10 sm:w-24"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute right-0 bottom-0 h-10 w-10 rounded-tl-[12px] bg-[linear-gradient(225deg,#ead8bd_0%,#f8f0e1_58%,transparent_59%)] shadow-[-3px_-3px_8px_-5px_rgba(74,44,38,0.35)]"
              />
              <DoodleStar className="pointer-events-none absolute top-9 left-5 h-4 w-4 text-wine/40 sm:top-11 sm:left-8 sm:h-5 sm:w-5" />
              <DoodleStar className="pointer-events-none absolute top-16 right-5 h-3.5 w-3.5 text-rosegold-500/70 sm:top-20 sm:right-8 sm:h-4 sm:w-4" />
              <Sparkles
                aria-hidden="true"
                className="pointer-events-none absolute right-8 bottom-24 hidden h-4 w-4 text-dusty sm:block"
              />

              <p className="eyebrow inline-flex items-center gap-2.5 text-rosegold-700 sm:gap-3">
                <span aria-hidden="true" className="h-px w-5 bg-rosegold-500/60 sm:w-8" />
                {BIRTHDAY.date}
                <span aria-hidden="true" className="h-px w-5 bg-rosegold-500/60 sm:w-8" />
              </p>

              <h2 id="birthday-title" className="birthday-heading mt-4 sm:mt-5">
                {BIRTHDAY.headline}
              </h2>
              <p className="birthday-name">{BIRTHDAY.name}</p>

              <span aria-hidden="true" className="hand-note mt-1.5 block text-[1.45rem] opacity-90 sm:text-[1.7rem]">
                make a wish
              </span>

              <div aria-hidden="true" className="mx-auto mt-2 flex items-center justify-center gap-2">
                <span className="h-px w-10 bg-rosegold-500/50" />
                <DoodleStar className="h-2.5 w-2.5 text-wine/60" />
                <span className="h-px w-10 bg-rosegold-500/50" />
              </div>

              <div className="mx-auto mt-4 max-w-[30rem] sm:mt-5">
                <p className="font-display text-[clamp(1.55rem,5vw,2.05rem)] leading-[1.15] font-semibold text-wine-deep text-balance">
                  {BIRTHDAY.wishHeadline}
                </p>
                <p className="mx-auto mt-2.5 max-w-[27rem] text-[0.93rem] leading-[1.75] text-ink/75 sm:text-[0.97rem]">
                  {BIRTHDAY.wishBody}
                </p>
              </div>
            </div>
          </motion.article>
        </div>

        {/* Interactive cake + controls in matching paper panels */}
        <motion.div
          initial={reduced ? false : { opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.12 }}
          transition={{ duration: reduced ? 0 : 0.65, ease: [0.22, 1, 0.36, 1] }}
          className="relative mx-auto mt-14 max-w-6xl sm:mt-16 lg:mt-20"
        >
          <h3 className="hand-note text-center text-[2.1rem] sm:text-[2.6rem]">your birthday cake</h3>

          <div className="mt-5 grid items-stretch gap-5 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)] lg:gap-6">
            {/* Cake stage */}
            <div className="paper-card p-2.5 sm:p-3">
              <span
                aria-hidden="true"
                className="tape-strip tape-strip--sage -top-3 left-7 w-20 -rotate-[18deg]"
              />
              <span
                aria-hidden="true"
                className="tape-strip tape-strip--rose -top-3 right-7 w-20 rotate-[17deg]"
              />
              <div className="relative overflow-hidden rounded-[5px] border border-[#c7a98b]/45 bg-[radial-gradient(82%_72%_at_50%_36%,#fffdf8_0%,#fbf0e3_42%,#f3ded2_78%,#ebd1c6_100%)]">
                {/* Soft paper arches behind the cake */}
                <div aria-hidden="true" className="pointer-events-none absolute inset-0">
                  <div className="absolute top-[9%] left-1/2 h-[92%] w-[78%] -translate-x-1/2 rounded-t-[999px] border-[10px] border-b-0 border-white/65" />
                  <div className="absolute top-[14%] left-1/2 h-[84%] w-[64%] -translate-x-1/2 rounded-t-[999px] border border-b-0 border-rosegold-300/50" />
                  <span className="absolute top-[18%] left-[12%] h-1.5 w-1.5 rounded-full bg-rose-300/70" />
                  <span className="absolute top-[30%] right-[11%] h-2 w-2 rounded-full bg-[#c58f94]/55" />
                  <span className="absolute bottom-[16%] left-[9%] h-1.5 w-1.5 rounded-full bg-rosegold-300/70" />
                  <span className="absolute right-[14%] bottom-[22%] h-1.5 w-1.5 rounded-full bg-wine/25" />
                </div>

                <div
                  role="img"
                  aria-label={`Interactive 3D birthday cake with three tiers and ${BIRTHDAY.candleCount} ${lit ? 'lit' : 'unlit'} candles. Use the camera and candle buttons below the cake.`}
                  className="relative h-[400px] w-full sm:h-[470px] lg:h-[540px]"
                >
                  {webglSupported ? (
                    <SceneErrorBoundary
                      fallback={
                        <CakeFallback
                          lit={lit}
                          candles={BIRTHDAY.candleCount}
                          caption="3D view unavailable — showing the illustrated cake"
                        />
                      }
                    >
                      <Suspense
                        fallback={
                          <CakeFallback lit={lit} candles={BIRTHDAY.candleCount} caption="Setting the table…" />
                        }
                      >
                        <BirthdayCake3D
                          lit={lit}
                          view={view}
                          viewVersion={viewVersion}
                          reducedMotion={reduced}
                        />
                      </Suspense>
                    </SceneErrorBoundary>
                  ) : (
                    <CakeFallback
                      lit={lit}
                      candles={BIRTHDAY.candleCount}
                      caption="3D view unavailable on this device — showing the illustrated cake"
                    />
                  )}

                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 rounded-[5px] bg-[radial-gradient(120%_100%_at_50%_50%,transparent_64%,rgba(116,53,72,0.15)_100%)]"
                  />
                </div>
              </div>
            </div>

            {/* Camera, candles and birthday tune */}
            <div className="paper-card flex flex-col p-5 sm:p-6">
              <div className="flex items-center gap-2 text-[10px] font-semibold tracking-[0.22em] text-rosegold-700 uppercase">
                <Camera aria-hidden="true" className="h-3.5 w-3.5" />
                Camera
              </div>
              <div role="group" aria-label="Cake camera views" className="mt-2.5 flex flex-wrap gap-2">
                {BIRTHDAY.cakeViews.map((option) => {
                  const active = view === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => selectView(option.id)}
                      className={cx('pill-btn', active && 'is-active')}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-dashed border-rosegold-400/40 pt-5">
                {lit ? (
                  <button
                    type="button"
                    onClick={blowOut}
                    aria-label="Blow out the candles"
                    className="btn-primary btn-sm flex-1"
                  >
                    <Wind aria-hidden="true" className="h-4 w-4" />
                    Blow out
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={relight}
                    aria-label="Relight the candles"
                    className="btn-primary btn-sm flex-1"
                  >
                    <Flame aria-hidden="true" className="h-4 w-4" />
                    Relight
                  </button>
                )}
                <button
                  type="button"
                  onClick={replay}
                  aria-label="Replay the birthday cake"
                  className="btn-secondary btn-sm"
                >
                  <RotateCcw aria-hidden="true" className="h-3.5 w-3.5" />
                  Replay
                </button>
              </div>

              <div className="mt-5 flex-1 border-t border-dashed border-rosegold-400/40 pt-5">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-9 w-9 items-center justify-center rounded-full border border-rose-300/60 bg-white/75 text-wine shadow-[0_10px_20px_-14px_rgba(82,38,51,0.55)]">
                      <Music2 aria-hidden="true" className="h-4 w-4" />
                    </span>
                    <p className="font-display text-[1.5rem] leading-none font-medium text-ink">
                      {BIRTHDAY.tune.label}
                    </p>
                  </div>
                  <Waveform playing={musicAudible} bars={16} tone="rose" className="h-6 w-20 opacity-80" />
                </div>
                <p className="hand-note mt-2 text-[1.3rem] leading-none text-wine/80">
                  plays on its own, all the way through
                </p>

                {/* No manual Play button: the tune starts on entry. Only Mute + volume live here. */}
                <div className="mt-3">
                  <BirthdayTuneBar />
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </div>

      <div className="mt-12 flex justify-center sm:mt-14">
        <button
          type="button"
          onClick={onContinue}
          aria-label="Continue to the collection"
          className="btn-primary group min-h-[3.2rem] px-9"
        >
          Continue
          <ArrowRight aria-hidden="true" className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
        </button>
      </div>

      {celebrateKey > 0 ? (
        <CelebrationConfetti key={celebrateKey} onDone={() => setCelebrateKey(0)} />
      ) : null}
    </section>
  );
}
