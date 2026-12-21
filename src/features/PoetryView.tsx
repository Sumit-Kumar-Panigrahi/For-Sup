import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Play,
  RotateCcw,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { Waveform } from '../components/Waveform';
import { POEMS, POETRY_META, filterPoems, type Poem, type PoetryFilter } from '../content/poetry';
import { useFixedVoiceAudio } from '../hooks/useFixedVoiceAudio';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';
import { cx } from '../lib/format';
import { playSfx } from '../lib/sfx';

function lineCount(poem: Poem): number {
  return poem.stanzas.reduce((total, stanza) => total + stanza.length, 0);
}

function isDevanagariPoem(poem: Poem): boolean {
  return poem.language === 'hi' || poem.language === 'bilingual';
}

/**
 * Poetry reading room — a pearl-white book with blush details and rose-gold
 * accents.
 * - Language switch: All / हिंदी / English.
 * - Shelf of poems with previous / next navigation.
 * - Line-by-line mode that reveals one line at a time, with manual and
 *   automatic advance, plus "Show full poem".
 * - Optional looping soft ambience (never autoplays, stops on unmount).
 */
export default function PoetryView() {
  const reduced = usePrefersReducedMotion();
  const [filter, setFilter] = useState<PoetryFilter>('all');
  const visiblePoems = useMemo(() => filterPoems(filter), [filter]);

  const [activeId, setActiveId] = useState<string>(POEMS[0].id);
  const poem = visiblePoems.find((item) => item.id === activeId) ?? visiblePoems[0];
  const activeIndex = Math.max(
    0,
    visiblePoems.findIndex((item) => item.id === poem.id)
  );
  const totalLines = lineCount(poem);

  const [lineMode, setLineMode] = useState(false);
  const [revealed, setRevealed] = useState<number>(() => lineCount(POEMS[0]));

  const ambience = useFixedVoiceAudio(POETRY_META.ambienceSrc, { loop: true, volume: 0.4 });

  // Automatically reveal the next line while line-by-line mode is playing.
  useEffect(() => {
    if (!lineMode || revealed >= totalLines) return;
    const timer = window.setTimeout(() => {
      setRevealed((count) => Math.min(totalLines, count + 1));
    }, 2600);
    return () => window.clearTimeout(timer);
  }, [lineMode, revealed, totalLines, poem.id]);

  const revealFor = (nextPoem: Poem) => (lineMode ? 1 : lineCount(nextPoem));

  const selectPoem = (nextPoem: Poem) => {
    setActiveId(nextPoem.id);
    setRevealed(revealFor(nextPoem));
  };

  const changeFilter = (nextFilter: PoetryFilter) => {
    if (nextFilter === filter) return;
    setFilter(nextFilter);
    const nextVisible = filterPoems(nextFilter);
    if (nextVisible.length === 0) return;
    if (!nextVisible.some((item) => item.id === poem.id)) {
      const first = nextVisible[0];
      setActiveId(first.id);
      setRevealed(revealFor(first));
    }
  };

  const stepPoem = (delta: number) => {
    if (visiblePoems.length < 2) return;
    const currentIndex = Math.max(
      0,
      visiblePoems.findIndex((item) => item.id === poem.id)
    );
    const next = visiblePoems[(currentIndex + delta + visiblePoems.length) % visiblePoems.length];
    // A single book page turning forward or back with the page-flip animation.
    playSfx(delta >= 0 ? 'pageForward' : 'pageBack');
    selectPoem(next);
  };

  const startLineMode = () => {
    setLineMode(true);
    setRevealed(1);
  };

  const showFullPoem = () => {
    setLineMode(false);
    setRevealed(totalLines);
  };

  const devanagari = isDevanagariPoem(poem);
  const poemComplete = revealed >= totalLines;
  let lineOrder = 0;

  return (
    <div role="region" aria-label="Poetry reading room">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow flex items-center gap-2.5 text-wine">
            <BookOpen aria-hidden="true" className="h-3.5 w-3.5 text-wine" />
            {POETRY_META.eyebrow}
          </p>
          <h2 className="mt-3 font-display text-[clamp(2.4rem,5vw,3.4rem)] leading-none font-semibold text-ink">
            {POETRY_META.title}
          </h2>
        </div>
        <p className="hand-note text-[1.5rem] sm:text-[1.7rem]">{POETRY_META.intro}</p>
      </header>

      {/* Language switch + ambience */}
      <div className="mt-7 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div
          role="group"
          aria-label="Poetry language"
          className="inline-flex w-fit items-center rounded-full border border-rosegold-300/45 bg-white/80 p-1 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_10px_22px_-20px_rgba(140,92,84,0.5)]"
        >
          {POETRY_META.filters.map((option) => {
            const active = filter === option.id;
            return (
              <button
                key={option.id}
                type="button"
                aria-pressed={active}
                onClick={() => changeFilter(option.id)}
                className={cx(
                  'min-h-10 rounded-full px-4 text-[11px] font-semibold tracking-[0.16em] uppercase transition-all duration-300 sm:px-5',
                  option.id === 'hi' && 'font-devanagari text-[13px] font-medium tracking-[0.08em] normal-case',
                  active
                    ? 'bg-blush-100 text-plum-800 shadow-[inset_0_0_0_1px_rgba(201,149,131,0.4),0_6px_14px_-10px_rgba(160,107,91,0.6)]'
                    : 'text-plum-400 hover:text-plum-700'
                )}
              >
                {option.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => {
              if (ambience.isPlaying) ambience.pause();
              else void ambience.play();
            }}
            aria-pressed={ambience.isPlaying}
            disabled={ambience.isMissing}
            className={cx(
              'btn-secondary btn-sm',
              ambience.isPlaying && 'border-rose-300 bg-blush-100 text-plum-800'
            )}
          >
            {ambience.isPlaying ? (
              <Volume2 aria-hidden="true" className="h-4 w-4" />
            ) : (
              <VolumeX aria-hidden="true" className="h-4 w-4" />
            )}
            {POETRY_META.ambienceLabel}
            <span className="text-[10px] tracking-[0.14em] text-plum-400">
              {ambience.isMissing ? 'Unavailable' : ambience.isPlaying ? 'On' : 'Off'}
            </span>
          </button>
          <Waveform playing={ambience.isPlaying} bars={20} tone="rose" className="h-7 w-24" />
        </div>
      </div>

      <p className="sr-only" role="status" aria-live="polite">
        Poem {activeIndex + 1} of {visiblePoems.length}: {poem.title}
      </p>

      <div className="mt-7 grid items-start gap-6 lg:grid-cols-[280px_minmax(0,1fr)] xl:grid-cols-[310px_minmax(0,1fr)]">
        {/* Shelf */}
        <aside
          className="rounded-[1.8rem] border border-rosegold-300/35 bg-white/78 p-2.5 shadow-[0_24px_54px_-38px_rgba(140,92,84,0.5),inset_0_1px_0_rgba(255,255,255,0.95)] backdrop-blur-sm sm:p-3"
          aria-label="Poems"
        >
          <p className="flex items-center justify-between px-3 pt-1.5 pb-2.5 text-[10px] font-semibold tracking-[0.22em] text-rosegold-700 uppercase">
            <span>Shelf</span>
            <span className="text-plum-400">
              {visiblePoems.length} {visiblePoems.length === 1 ? 'poem' : 'poems'}
            </span>
          </p>
          <ul className="flex flex-col gap-1.5">
            {visiblePoems.map((item, index) => {
              const active = item.id === poem.id;
              const itemDevanagari = isDevanagariPoem(item);
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => {
                      if (item.id !== poem.id) playSfx('pageForward');
                      selectPoem(item);
                    }}
                    aria-current={active ? 'true' : undefined}
                    className={cx(
                      'flex w-full items-start gap-3 rounded-2xl border px-3 py-3 text-left transition-all duration-300',
                      active
                        ? 'border-rose-300/70 bg-[linear-gradient(135deg,#fef7fa_0%,#fbe9ef_100%)] shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_10px_20px_-16px_rgba(185,98,128,0.55)]'
                        : 'border-transparent hover:border-rosegold-300/40 hover:bg-blush-50/70'
                    )}
                  >
                    <span
                      aria-hidden="true"
                      className={cx(
                        'mt-0.5 w-6 shrink-0 font-display text-base italic',
                        active ? 'text-rose-600' : 'text-rosegold-400'
                      )}
                    >
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span
                        className={cx(
                          'block truncate text-[0.95rem] leading-snug',
                          itemDevanagari ? 'font-devanagari' : 'font-display text-[1.05rem]',
                          active ? 'font-medium text-plum-800' : 'text-plum-600'
                        )}
                      >
                        {item.title}
                      </span>
                      <span className="mt-1 block text-[10px] tracking-[0.14em] text-plum-400 uppercase">
                        {item.tag}
                      </span>
                    </span>
                    {active ? (
                      <span aria-hidden="true" className="mt-1.5 h-1.5 w-1.5 shrink-0 rotate-45 bg-rose-400" />
                    ) : null}
                  </button>
                </li>
              );
            })}
          </ul>
        </aside>

        {/* Reader — a cream book page with a vintage leather spine */}
        <div className="min-w-0 rounded-[1.4rem] bg-[linear-gradient(135deg,#b78c68_0%,#f8efe0_26%,#c59d7a_52%,#f6ecd9_78%,#a87c5a_100%)] p-[2px] shadow-[0_36px_80px_-44px_rgba(74,44,38,0.55),0_14px_30px_-20px_rgba(74,44,38,0.28)]">
          <div className="relative min-w-0 overflow-hidden rounded-[1.32rem] border border-white/70 bg-[linear-gradient(115deg,#fcf6ea_0%,#fffdf8_32%,#f8eedc_100%)]">
            {/* Vintage book spine */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-0 w-5 bg-[linear-gradient(90deg,#c9a17f_0%,#ecdbc2_45%,#fcf5e8_100%)] shadow-[inset_-8px_0_14px_-10px_rgba(74,44,38,0.38)] sm:w-6"
            />
            {[22, 50, 78].map((top) => (
              <span
                key={top}
                aria-hidden="true"
                className="pointer-events-none absolute left-[7px] h-1.5 w-1.5 rounded-full border border-rosegold-500/70 bg-white/80 sm:left-[9px]"
                style={{ top: `${top}%` }}
              />
            ))}
            {/* Soft poem wash */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                background: `radial-gradient(64% 56% at 88% 0%, ${poem.accent} 0%, transparent 62%), radial-gradient(50% 44% at 6% 100%, rgba(248,221,231,0.42) 0%, transparent 70%)`,
              }}
            />
            {/* Dog-ear corner */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-0 right-0 h-9 w-9 rounded-bl-[1.2rem] bg-[linear-gradient(225deg,#f7e2da_0%,#fffaf7_55%,#fffdfb_100%)] shadow-[-4px_4px_10px_-6px_rgba(140,92,84,0.4)]"
            />

            <div className="relative px-5 py-7 pl-9 sm:px-10 sm:py-10 sm:pl-14 lg:px-12 lg:py-12 lg:pl-16">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="rounded-full border border-rosegold-300/50 bg-white/75 px-3 py-1 text-[10px] font-semibold tracking-[0.16em] text-rosegold-700 uppercase">
                  {poem.tag}
                </span>
                <span className="font-display text-base text-rose-500 italic tabular-nums">
                  {String(activeIndex + 1).padStart(2, '0')} / {String(visiblePoems.length).padStart(2, '0')}
                </span>
              </div>

              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={poem.id}
                  initial={reduced ? false : { opacity: 0, rotateY: -9, x: 22, transformPerspective: 1300 }}
                  animate={{ opacity: 1, rotateY: 0, x: 0, transformPerspective: 1300 }}
                  exit={reduced ? { opacity: 0 } : { opacity: 0, rotateY: 7, x: -16, transformPerspective: 1300 }}
                  transition={{ duration: reduced ? 0 : 0.42, ease: [0.22, 1, 0.36, 1] }}
                  style={{ transformOrigin: 'left center' }}
                >
                  <h3
                    lang={devanagari ? 'hi' : 'en'}
                    className={cx(
                      'mt-6 text-balance text-plum-800',
                      devanagari
                        ? 'font-devanagari text-[clamp(1.55rem,3vw,2.1rem)] leading-[1.55] font-semibold'
                        : 'font-display text-[clamp(2rem,3.6vw,2.7rem)] leading-tight font-medium'
                    )}
                  >
                    {poem.title}
                  </h3>
                  <p className="mt-2 text-xs tracking-[0.1em] text-plum-400 uppercase">{poem.subtitle}</p>

                  <div
                    aria-hidden="true"
                    className="mt-5 flex items-center gap-2"
                  >
                    <span className="h-px w-12 bg-rosegold-400/70" />
                    <span className="h-1 w-1 rotate-45 bg-rose-300" />
                  </div>

                  <div
                    lang={devanagari ? 'hi' : 'en'}
                    className={cx(
                      'mt-7 space-y-7 text-plum-700',
                      devanagari
                        ? 'font-devanagari text-[1.15rem] leading-[2.1] font-medium sm:text-[1.26rem]'
                        : 'font-display text-[1.4rem] leading-[1.7] font-medium sm:text-[1.6rem]'
                    )}
                  >
                    {poem.stanzas.map((stanza, stanzaIndex) => (
                      <div key={stanzaIndex} className="space-y-1.5">
                        {stanza.map((line, lineIndex) => {
                          const order = lineOrder;
                          lineOrder += 1;
                          const visible = order < revealed;
                          return (
                            <p
                              key={lineIndex}
                              aria-hidden={visible ? undefined : true}
                              className={cx(
                                'transition-all duration-500 ease-out',
                                visible ? 'translate-y-0 opacity-100' : 'translate-y-1.5 opacity-0 select-none'
                              )}
                            >
                              {line}
                            </p>
                          );
                        })}
                      </div>
                    ))}
                  </div>
                </motion.div>
              </AnimatePresence>

              {/* Line-by-line toolbar */}
              <div className="mt-9 flex flex-wrap items-center gap-x-4 gap-y-3 rounded-2xl border border-rosegold-300/35 bg-blush-50/65 p-3.5 sm:p-4">
                {!lineMode ? (
                  <>
                    <button type="button" onClick={startLineMode} className="btn-secondary btn-sm">
                      <Play aria-hidden="true" className="h-3.5 w-3.5" fill="currentColor" strokeWidth={0} />
                      Read line by line
                    </button>
                    <span className="text-[11.5px] leading-relaxed text-plum-400">One line at a time.</span>
                  </>
                ) : (
                  <>
                    <span
                      className="text-[11px] font-semibold tracking-[0.18em] text-rosegold-700 uppercase tabular-nums"
                      aria-live="polite"
                    >
                      {poemComplete ? 'Poem complete' : `Line ${revealed} / ${totalLines}`}
                    </span>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setRevealed((count) => Math.min(totalLines, count + 1))}
                        disabled={poemComplete}
                        className="btn-secondary btn-sm"
                      >
                        <SkipForward aria-hidden="true" className="h-3.5 w-3.5" />
                        Next line
                      </button>
                      <button
                        type="button"
                        onClick={() => setRevealed(1)}
                        disabled={revealed <= 1 && !poemComplete}
                        className="btn-ghost btn-sm"
                      >
                        <RotateCcw aria-hidden="true" className="h-3.5 w-3.5" />
                        Start over
                      </button>
                      <button type="button" onClick={showFullPoem} className="btn-ghost btn-sm">
                        Show full poem
                      </button>
                    </div>
                  </>
                )}
              </div>

              {/* Prev / next poem */}
              <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
                <button
                  type="button"
                  onClick={() => stepPoem(-1)}
                  disabled={visiblePoems.length < 2}
                  className="btn-secondary btn-sm justify-center"
                >
                  <ChevronLeft aria-hidden="true" className="h-4 w-4" />
                  Previous poem
                </button>
                <p className="hidden text-center text-[11px] font-medium tracking-[0.18em] text-plum-400 uppercase sm:block">
                  {filter === 'all' ? 'All languages' : filter === 'hi' ? 'हिंदी' : 'English'}
                </p>
                <button
                  type="button"
                  onClick={() => stepPoem(1)}
                  disabled={visiblePoems.length < 2}
                  className="btn-secondary btn-sm justify-center"
                >
                  Next poem
                  <ChevronRight aria-hidden="true" className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <p className="mt-6 flex items-start gap-2 text-[11px] leading-relaxed text-plum-400">
        <span aria-hidden="true" className="mt-1.5 h-1 w-1 shrink-0 rotate-45 bg-rosegold-400" />
        {POETRY_META.disclaimer} {POETRY_META.ambienceNote}
      </p>
    </div>
  );
}
