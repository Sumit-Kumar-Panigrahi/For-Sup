import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { AnimatePresence, motion, type Variants } from 'framer-motion';
import { ArrowLeft, ArrowRight, ImageOff, Sparkles } from 'lucide-react';
import { AudioControlBar } from '../components/AudioControlBar';
import { SectionHeading } from '../components/SectionHeading';
import { STORY_CHAPTERS, STORY_META } from '../content/story';
import { useFixedVoiceAudio } from '../hooks/useFixedVoiceAudio';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';
import { primeBirthdayMusic } from '../lib/birthdayMusic';
import { clamp, cx } from '../lib/format';
import { playSfx } from '../lib/sfx';

/** Short editorial labels for the chapter tabs (story text itself is untouched). */
const CHAPTER_LABELS = [
  'Childhood',
  'The Beginning',
  'Shared Moments',
  'The Hackathon',
  'Unspoken Frames',
  'Ahead',
  'The Special Day',
];

const TOTAL = STORY_CHAPTERS.length;

const panelVariants: Variants = {
  initial: (direction: number) => ({ opacity: 0, x: direction * 30 }),
  animate: {
    opacity: 1,
    x: 0,
    transition: { duration: 0.48, ease: [0.22, 1, 0.36, 1] },
  },
  exit: (direction: number) => ({
    opacity: 0,
    x: direction * -20,
    transition: { duration: 0.2, ease: 'easeIn' },
  }),
};

const instantPanelVariants: Variants = {
  initial: { opacity: 1, x: 0 },
  animate: { opacity: 1, x: 0, transition: { duration: 0 } },
  exit: { opacity: 0, x: 0, transition: { duration: 0 } },
};

function DoodleStar({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className} fill="currentColor">
      <path d="M12 1.6c.7 6 3.2 8.6 9.4 9.6v1.6c-6.2 1-8.7 3.6-9.4 9.6h-1.6c-.7-6-3.2-8.6-9.4-9.6v-1.6c6.2-1 8.7-3.6 9.4-9.6H12Z" />
    </svg>
  );
}

/**
 * Seven-chapter Hindi story reader in a warm scrapbook style.
 * - Approved story text is rendered exactly as supplied (no rewriting).
 * - One narration element at a time, mapped chapter-by-chapter.
 * - The compact audio transport sits beside the chapter heading on desktop and
 *   directly below the heading (above the story text) on mobile.
 * - Tabs support arrow keys, Home and End; panels slide with reduced-motion support.
 * - Changing chapters plays a soft page-turn sound (forward / reverse), and
 *   Next on the final chapter becomes the doorway to the birthday page.
 */
interface StorySectionProps {
  /** Called when Next is pressed on Chapter 7: stops narration, plays the
   *  cinematic transition and opens the birthday page with its music. */
  onEnterBirthday: () => void;
  /** True only when arriving from the Fireworks Photo Reveal, whose soft
   *  bloom is already the single transition cue for this arrival. */
  suppressArrivalCue?: boolean;
}

export function StorySection({ onEnterBirthday, suppressArrivalCue = false }: StorySectionProps) {
  const reduced = usePrefersReducedMotion();
  const [[activeIndex, direction], setActive] = useState<[number, number]>([0, 1]);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const chapter = STORY_CHAPTERS[activeIndex];
  const label = CHAPTER_LABELS[activeIndex];
  const isLastChapter = activeIndex === TOTAL - 1;
  const audio = useFixedVoiceAudio(chapter.audioSrc, { volume: 0.9 });

  // Soft camera/paper sound as the first photograph settles into place.
  // Skipped on the Fireworks arrival path so only one cue plays.
  useEffect(() => {
    if (suppressArrivalCue) return undefined;
    const timer = window.setTimeout(() => playSfx('photoArrive'), 760);
    return () => window.clearTimeout(timer);
  }, [suppressArrivalCue]);

  // Warm the birthday tune while the visitor is reading the final chapter so
  // the Chapter 7 → Next click can start it instantly.
  useEffect(() => {
    if (isLastChapter) primeBirthdayMusic();
  }, [isLastChapter]);

  // Quietly preload adjacent chapter narration so page-turning feels instant.
  useEffect(() => {
    const preloads: HTMLAudioElement[] = [];
    const neighbors = [activeIndex + 1, activeIndex - 1];
    neighbors.forEach((idx) => {
      const src = STORY_CHAPTERS[idx]?.audioSrc;
      if (!src) return;
      const el = new Audio();
      el.preload = 'auto';
      el.src = src;
      preloads.push(el);
    });
    return () => {
      preloads.forEach((el) => {
        el.pause();
        el.removeAttribute('src');
        el.load();
      });
    };
  }, [activeIndex]);

  const goTo = (index: number, moveDirection?: number) => {
    const next = ((index % TOTAL) + TOTAL) % TOTAL;
    if (next === activeIndex) return;
    const fallbackDirection = next > activeIndex ? 1 : -1;
    const move = moveDirection ?? fallbackDirection;
    // Paper flipping forward or back, matched to the slide direction.
    playSfx(move >= 0 ? 'pageForward' : 'pageBack');
    setActive([next, move]);
  };

  const handleNext = () => {
    if (isLastChapter) {
      // Climax: the app stops narration, plays the transition sound and starts
      // the birthday tune inside this click gesture.
      onEnterBirthday();
      return;
    }
    goTo(nextIndex, 1);
  };

  const handleTabKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>, index: number) => {
    let next: number | null = null;
    if (event.key === 'ArrowRight') next = (index + 1) % TOTAL;
    else if (event.key === 'ArrowLeft') next = (index - 1 + TOTAL) % TOTAL;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = TOTAL - 1;
    if (next === null) return;
    event.preventDefault();
    if (next !== activeIndex) goTo(next, next > index ? 1 : -1);
    window.requestAnimationFrame(() => tabRefs.current[next]?.focus());
  };

  const variants = reduced ? instantPanelVariants : panelVariants;
  const previousIndex = (activeIndex - 1 + TOTAL) % TOTAL;
  const nextIndex = (activeIndex + 1) % TOTAL;
  const progressPercent = clamp(((activeIndex + 1) / TOTAL) * 100, 0, 100);

  return (
    <section
      id="story"
      aria-labelledby="story-title"
      className="relative mx-auto w-full max-w-7xl scroll-mt-24 px-5 pt-28 pb-24 sm:px-8 md:pt-32 lg:px-10"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-1/2 -z-10 w-screen -translate-x-1/2 overflow-hidden bg-[radial-gradient(46%_34%_at_92%_6%,rgba(216,191,160,0.36)_0%,rgba(216,191,160,0)_66%),radial-gradient(40%_32%_at_4%_14%,rgba(197,143,148,0.24)_0%,rgba(197,143,148,0)_68%)]"
      />

      <SectionHeading id="story-title" eyebrow={STORY_META.eyebrow} title={STORY_META.heading} />

      {/* Chapter tabs */}
      <div className="mt-8 flex justify-center">
        <div
          role="tablist"
          aria-label="Story chapters"
          className="flex flex-wrap items-center justify-center gap-2"
        >
          {STORY_CHAPTERS.map((item, index) => {
            const selected = index === activeIndex;
            return (
              <button
                key={item.id}
                ref={(node) => {
                  tabRefs.current[index] = node;
                }}
                type="button"
                role="tab"
                id={`story-tab-${item.id}`}
                aria-selected={selected}
                aria-controls="story-panel"
                tabIndex={selected ? 0 : -1}
                onClick={() => goTo(index, index > activeIndex ? 1 : -1)}
                onKeyDown={(event) => handleTabKeyDown(event, index)}
                className={cx(
                  'inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-1.5 rounded-full border px-3 py-2 text-[11px] font-semibold tracking-[0.15em] uppercase transition-all duration-300 sm:gap-2 sm:px-4',
                  selected
                    ? 'border-wine/45 bg-paper-light text-ink shadow-[inset_0_0_0_1px_rgba(255,255,255,0.7),0_10px_20px_-14px_rgba(82,38,51,0.55)]'
                    : 'border-rosegold-300/45 bg-white/60 text-plum-500 hover:border-rosegold-400/70 hover:bg-paper-light/70 hover:text-ink'
                )}
              >
                <span
                  aria-hidden="true"
                  className={cx('font-display text-[15px] italic', selected ? 'text-wine' : 'text-rosegold-500')}
                >
                  {item.number}
                </span>
                <span className="hidden sm:inline">{CHAPTER_LABELS[index]}</span>
                <span className="sr-only sm:hidden">Chapter {item.number}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-10 grid items-start gap-8 lg:grid-cols-[0.64fr_1.36fr] lg:gap-8 xl:grid-cols-[0.7fr_1.3fr] xl:gap-12">
        {/* Taped photograph */}
        <aside className="mx-auto w-full max-w-[400px] lg:sticky lg:top-28 lg:mx-0 lg:max-w-none">
          <AnimatePresence mode="wait" initial={false}>
            <motion.figure
              key={chapter.id}
              initial={reduced ? false : { opacity: 0, y: 12, rotate: -1 }}
              animate={{ opacity: 1, y: 0, rotate: 0 }}
              exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.98 }}
              transition={{ duration: reduced ? 0 : 0.34, ease: 'easeOut' }}
              className="story-photo-frame relative mx-auto w-full lg:mx-0"
            >
              <span
                aria-hidden="true"
                className="tape-strip -top-3 left-1/2 w-24 -translate-x-1/2 -rotate-2 sm:w-28"
              />
              <div className="story-photo-card">
                <div className="story-photo-img">
                  <img
                    src={chapter.photoSrc}
                    alt={chapter.photoAlt}
                    loading={activeIndex === 0 ? 'eager' : 'lazy'}
                    decoding="async"
                    draggable={false}
                  />
                  {chapter.isPhotoPlaceholder ? (
                    <div className="absolute inset-x-3 bottom-3 z-10 flex items-center gap-2 rounded-xl border border-rosegold-300/50 bg-white/90 px-3 py-2 text-[10.5px] leading-snug text-plum-600 shadow-[0_10px_24px_-16px_rgba(120,80,75,0.6)] backdrop-blur-md">
                      <ImageOff aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-rosegold-600" />
                      <span className="min-w-0 truncate">
                        <span className="font-semibold tracking-[0.14em] text-rosegold-700 uppercase">Placeholder</span>
                        <span className="text-plum-500"> · {chapter.photoGuide}</span>
                      </span>
                    </div>
                  ) : null}
                </div>
                <figcaption className="hand-note flex items-center justify-center gap-2 pt-2.5 pb-2.5 text-[1.5rem]">
                  <span className="font-display text-[0.95rem] font-medium tracking-[0.12em] text-rosegold-600 not-italic">
                    {chapter.number}
                  </span>
                  <span aria-hidden="true" className="text-rosegold-500">
                    ·
                  </span>
                  birthday girl
                </figcaption>
              </div>
              <DoodleStar className="pointer-events-none absolute -right-2 -bottom-3 h-6 w-6 rotate-12 text-wine/45" />
              <DoodleStar className="pointer-events-none absolute top-1/3 -left-3 hidden h-4 w-4 -rotate-12 text-rosegold-500/70 lg:block" />
            </motion.figure>
          </AnimatePresence>
        </aside>

        {/* Story page with audio beside the chapter heading */}
        <div className="min-w-0">
          <AnimatePresence mode="wait" custom={direction} initial={false}>
            <motion.article
              key={chapter.id}
              id="story-panel"
              role="tabpanel"
              aria-labelledby={`story-tab-${chapter.id}`}
              custom={direction}
              variants={variants}
              initial="initial"
              animate="animate"
              exit="exit"
              className="paper-card story-page relative min-w-0 overflow-hidden p-5 sm:p-7 lg:p-8 xl:p-10"
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-0 w-1.5 bg-gradient-to-b from-wine/70 via-rosegold-400/50 to-transparent"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-4 right-5 font-display text-[4.5rem] leading-none font-semibold text-rosegold-300/35 italic select-none sm:text-[6rem]"
              >
                {chapter.number}
              </span>

              <div className="relative">
                <p className="flex flex-wrap items-center gap-2.5 text-[10.5px] font-semibold tracking-[0.22em] text-wine uppercase">
                  <span>Chapter {chapter.number}</span>
                  <span aria-hidden="true" className="h-px w-7 bg-rosegold-400/70" />
                  <span className="text-rosegold-700">{label}</span>
                </p>

                <div className="mt-3 grid gap-4 lg:grid-cols-[minmax(0,1fr)_17rem] lg:items-start lg:gap-5 xl:grid-cols-[minmax(0,1fr)_19.5rem] xl:gap-6">
                  <div className="min-w-0">
                    <h3
                      lang="hi"
                      className="font-devanagari text-[clamp(1.45rem,2.8vw,2.05rem)] leading-[1.55] font-semibold text-ink text-balance"
                    >
                      {chapter.title}
                    </h3>
                    <div aria-hidden="true" className="mt-4 flex items-center gap-2">
                      <span className="h-px w-10 bg-wine/50" />
                      <span className="h-1 w-1 rotate-45 bg-dusty" />
                      <span className="h-px w-20 bg-gradient-to-r from-rosegold-400/60 to-transparent" />
                    </div>
                  </div>

                  <div className="story-audio min-w-0">
                    <AudioControlBar
                      state={audio}
                      label={`Chapter ${chapter.number} narration`}
                      compact
                      flat
                      playText="Play Story"
                      pauseText="Pause"
                      replayText="Replay"
                      missingMessage={`The narration for chapter ${chapter.number} could not be loaded.`}
                    />
                  </div>
                </div>

                <div
                  lang="hi"
                  className="story-text mt-6 max-w-[64ch] font-devanagari text-[1.06rem] leading-[2.05] text-ink/85 sm:text-[1.12rem] md:text-[1.16rem]"
                >
                  {chapter.paragraphs.map((paragraph, index) => (
                    <p key={index}>{paragraph}</p>
                  ))}
                </div>

                {/* Chapter progress + pager */}
                <div className="mt-8 border-t border-dashed border-rosegold-400/40 pt-5">
                  <div
                    role="progressbar"
                    aria-label="Story progress"
                    aria-valuemin={1}
                    aria-valuemax={TOTAL}
                    aria-valuenow={activeIndex + 1}
                    aria-valuetext={`Chapter ${activeIndex + 1} of ${TOTAL}`}
                    className="h-[3px] w-full overflow-hidden rounded-full bg-[#dcc8ad]"
                  >
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-wine via-[#9c5b67] to-dusty transition-[width] duration-500 ease-out"
                      style={{ width: `${progressPercent}%` }}
                    />
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => goTo(previousIndex, -1)}
                      aria-label={`Previous chapter: ${CHAPTER_LABELS[previousIndex]}`}
                      className="btn-secondary btn-sm justify-center"
                    >
                      <ArrowLeft aria-hidden="true" className="h-4 w-4" />
                      Previous
                    </button>
                    <p className="hidden text-center text-[10.5px] font-semibold tracking-[0.22em] text-rosegold-700 uppercase sm:block">
                      {chapter.number} / {String(TOTAL).padStart(2, '0')}
                    </p>
                    <button
                      type="button"
                      onClick={handleNext}
                      aria-label={isLastChapter ? 'Next: Happy Birthday' : `Next chapter: ${CHAPTER_LABELS[nextIndex]}`}
                      className={cx(
                        'btn-sm group justify-center',
                        isLastChapter ? 'btn-primary' : 'btn-secondary'
                      )}
                    >
                      {isLastChapter ? (
                        <>
                          <Sparkles aria-hidden="true" className="h-4 w-4" />
                          Next
                          <ArrowRight
                            aria-hidden="true"
                            className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5"
                          />
                        </>
                      ) : (
                        <>
                          Next
                          <ArrowRight aria-hidden="true" className="h-4 w-4" />
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </motion.article>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
