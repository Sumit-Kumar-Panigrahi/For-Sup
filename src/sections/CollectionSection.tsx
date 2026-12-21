import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, ArrowUpRight, BookOpen, Disc3, LoaderCircle, Sparkles } from 'lucide-react';
import { SceneErrorBoundary } from '../components/SceneErrorBoundary';
import { SectionHeading } from '../components/SectionHeading';
import { COLLECTION, type CollectionId } from '../content/collection';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';
import { cx } from '../lib/format';
import { playSfx, type SfxName } from '../lib/sfx';

const PoetryView = lazy(() => import('../features/PoetryView'));
const MySongView = lazy(() => import('../features/MySongView'));
const CodeXTechMemoriesView = lazy(() => import('../features/CodeXTechMemoriesView'));

const ROOM_LABELS: Record<CollectionId, string> = {
  poetry: 'Poetry',
  song: 'My Song',
  codextech: 'CodeXTech Memories',
};

/** Each room opens with its own soft signature sound. */
const ROOM_SOUNDS: Record<CollectionId, SfxName> = {
  poetry: 'bookOpen',
  song: 'vinylOpen',
  codextech: 'galleryOpen',
};

interface RoomTheme {
  /** Tape colour on the keepsake card. */
  tape: string;
  /** Soft wash behind the card title. */
  wash: string;
  /** Kicker ink. */
  kicker: string;
  /** Slight scrapbook tilt on desktop. */
  tilt: string;
  Icon: typeof BookOpen;
}

const ROOM_THEMES: Record<CollectionId, RoomTheme> = {
  poetry: {
    tape: 'tape-strip--rose',
    wash: 'bg-[radial-gradient(70%_60%_at_100%_0%,rgba(197,143,148,0.2)_0%,rgba(197,143,148,0)_70%)]',
    kicker: 'text-wine',
    tilt: 'md:-rotate-[1.1deg]',
    Icon: BookOpen,
  },
  song: {
    tape: '',
    wash: 'bg-[radial-gradient(70%_60%_at_100%_0%,rgba(169,179,160,0.26)_0%,rgba(169,179,160,0)_70%)]',
    kicker: 'text-[#5f6b55]',
    tilt: 'md:rotate-[0.5deg] md:translate-y-2',
    Icon: Disc3,
  },
  codextech: {
    tape: 'tape-strip--sage',
    wash: 'bg-[radial-gradient(70%_60%_at_100%_0%,rgba(190,160,120,0.26)_0%,rgba(190,160,120,0)_70%)]',
    kicker: 'text-[#7c5a3c]',
    tilt: 'md:rotate-[1.2deg]',
    Icon: Sparkles,
  },
};

interface CollectionSectionProps {
  onContinue: () => void;
}

/**
 * The Collection — exactly three primary destinations, pinned to the
 * scrapbook table like taped keepsake cards: Poetry, My Song and CodeXTech
 * Memories.
 *
 * Each room is lazy-loaded on first open, unmounts (and releases its audio)
 * when you step back, and has its own keyboard-friendly focus handling.
 */
export function CollectionSection({ onContinue }: CollectionSectionProps) {
  const reduced = usePrefersReducedMotion();
  const [active, setActive] = useState<CollectionId | null>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const roomBackRef = useRef<HTMLButtonElement>(null);
  const cardRefs = useRef<Record<CollectionId, HTMLButtonElement | null>>({
    poetry: null,
    song: null,
    codextech: null,
  });
  const previousActiveRef = useRef<CollectionId | null>(null);

  useEffect(() => {
    const section = sectionRef.current;
    const previous = previousActiveRef.current;
    previousActiveRef.current = active;

    if (active !== null) {
      section?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
      // Move focus into the newly opened room, but not when hopping straight
      // from one room to the next (the clicked button is reused in place).
      if (previous === null) roomBackRef.current?.focus({ preventScroll: true });
    } else if (previous !== null) {
      section?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
      cardRefs.current[previous]?.focus({ preventScroll: true });
    }
  }, [active, reduced]);

  const openRoom = (id: CollectionId) => {
    playSfx(ROOM_SOUNDS[id]);
    setActive(id);
  };
  const closeRoom = () => {
    playSfx('pageBack');
    setActive(null);
  };

  const roomLabel = active ? ROOM_LABELS[active] : '';

  return (
    <section
      ref={sectionRef}
      id="collection"
      aria-label="The Collection"
      className="relative mx-auto w-full max-w-7xl scroll-mt-24 px-5 pt-24 pb-24 sm:px-8 md:pt-28 lg:px-10"
    >
      {active === null ? (
        <motion.div
          key="collection-grid"
          initial={reduced ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: reduced ? 0 : 0.45, ease: 'easeOut' }}
        >
          <SectionHeading
            eyebrow={COLLECTION.eyebrow}
            title={COLLECTION.title}
            subtitle={COLLECTION.subtitle}
          />

          <motion.div
            key="collection-grid-cards"
            initial="hidden"
            animate="show"
            variants={{ hidden: {}, show: { transition: { staggerChildren: reduced ? 0 : 0.09, delayChildren: reduced ? 0 : 0.1 } } }}
            className="mx-auto mt-12 grid max-w-md gap-8 md:max-w-none md:grid-cols-3 md:gap-6 lg:gap-8"
          >
            {COLLECTION.cards.map((card, index) => {
              const theme = ROOM_THEMES[card.id];
              const Icon = theme.Icon;
              return (
                <motion.article
                  key={card.id}
                  variants={{
                    hidden: reduced ? { opacity: 1, y: 0 } : { opacity: 0, y: 22 },
                    show: { opacity: 1, y: 0, transition: { duration: reduced ? 0 : 0.55, ease: [0.22, 1, 0.36, 1] } },
                  }}
                  whileHover={reduced ? undefined : { y: -6 }}
                  className="group relative"
                >
                  <div
                    className={cx(
                      'paper-card flex h-full flex-col p-3 pb-5 transition-transform duration-500 ease-out group-hover:rotate-0 sm:p-3.5 sm:pb-6',
                      theme.tilt
                    )}
                  >
                    <span
                      aria-hidden="true"
                      className={cx('tape-strip -top-3 left-1/2 w-20 -translate-x-1/2 -rotate-2', theme.tape)}
                    />

                    <div className="relative aspect-[16/10] overflow-hidden rounded-[2px] border border-[#7a5440]/20 bg-paper-soft">
                      <img
                        src={card.imageSrc}
                        alt={card.imageAlt}
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-cover transition-transform duration-[1100ms] ease-out group-hover:scale-[1.05]"
                      />
                      <div aria-hidden="true" className={cx('pointer-events-none absolute inset-0', theme.wash)} />
                      <span className="absolute top-3 left-3 flex h-10 w-10 items-center justify-center rounded-full border border-[#7a5440]/25 bg-paper-light/95 font-display text-lg font-semibold text-wine italic shadow-[0_8px_18px_-10px_rgba(74,44,38,0.55)]">
                        {card.index}
                      </span>
                      <span className="absolute right-3 bottom-3 rounded-full border border-[#7a5440]/20 bg-paper-light/92 px-2.5 py-1 text-[9px] font-semibold tracking-[0.16em] text-ink/65 uppercase backdrop-blur-md">
                        Placeholder art
                      </span>
                    </div>

                    <div className="flex flex-1 flex-col px-1.5 pt-4">
                      <p className={cx('flex items-center gap-2 text-[10px] font-semibold tracking-[0.24em] uppercase', theme.kicker)}>
                        <Icon aria-hidden="true" className="h-3.5 w-3.5" />
                        {card.index} · {card.kicker}
                      </p>
                      <h3 className="mt-2 font-display text-[1.85rem] leading-[1.06] font-semibold text-ink sm:text-[2.05rem]">
                        {card.title}
                      </h3>
                      <p className="mt-2.5 flex-1 text-sm leading-relaxed text-ink/65">{card.subtitle}</p>
                      <button
                        ref={(node) => {
                          cardRefs.current[card.id] = node;
                        }}
                        type="button"
                        onClick={() => openRoom(card.id)}
                        className="btn-primary btn-sm mt-6 w-fit"
                        aria-label={card.ariaLabel}
                      >
                        {card.cta}
                        <ArrowUpRight
                          aria-hidden="true"
                          className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                        />
                      </button>
                    </div>
                  </div>
                  <span className="sr-only">Destination {index + 1} of 3</span>
                </motion.article>
              );
            })}
          </motion.div>

          <motion.div
            initial={reduced ? false : { opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: reduced ? 0 : 0.55, ease: 'easeOut' }}
            className="paper-card relative mx-auto mt-12 max-w-4xl overflow-visible p-6 sm:p-8"
          >
            <span aria-hidden="true" className="tape-strip tape-strip--rose -top-3 right-8 w-24 rotate-[8deg]" />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-[8px] bg-[radial-gradient(48%_90%_at_100%_50%,rgba(197,143,148,0.18)_0%,rgba(197,143,148,0)_70%)]"
            />
            <div className="relative flex flex-col items-center gap-5 text-center sm:flex-row sm:justify-between sm:text-left">
              <div>
                <p className="hand-note text-[1.6rem]">{COLLECTION.finalCta.label}</p>
                <p className="mt-1.5 font-display text-[1.55rem] leading-snug font-semibold text-ink text-balance sm:text-[1.85rem]">
                  {COLLECTION.finalCta.text}
                </p>
              </div>
              <button
                type="button"
                onClick={onContinue}
                aria-label={COLLECTION.finalCta.ariaLabel}
                className="btn-primary group shrink-0"
              >
                {COLLECTION.finalCta.button}
                <ArrowRight
                  aria-hidden="true"
                  className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1"
                />
              </button>
            </div>
          </motion.div>
        </motion.div>
      ) : (
        <motion.div
          key={`collection-room-${active}`}
          initial={reduced ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: reduced ? 0 : 0.4, ease: 'easeOut' }}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              ref={roomBackRef}
              type="button"
              onClick={closeRoom}
              className="btn-secondary btn-sm"
            >
              <ArrowLeft aria-hidden="true" className="h-4 w-4" />
              Back to the collection
            </button>
            <p className="flex items-center gap-2 text-[10px] font-semibold tracking-[0.24em] text-ink/50 uppercase">
              <span aria-hidden="true" className="h-1.5 w-1.5 rotate-45 bg-dusty" />
              The Collection
              <span aria-hidden="true" className="text-dusty">·</span>
              <span className="text-wine">{roomLabel}</span>
            </p>
          </div>

          <div className="paper-card relative mt-7 p-4 sm:p-7 lg:p-10">
            <span aria-hidden="true" className="tape-strip tape-strip--rose -top-3 left-8 hidden w-24 -rotate-[7deg] sm:block" />
            <span aria-hidden="true" className="tape-strip -top-3 right-8 hidden w-24 rotate-[6deg] sm:block" />
            <SceneErrorBoundary
              fallback={
                <div className="flex flex-col items-center gap-4 px-4 py-14 text-center">
                  <p className="font-display text-2xl font-semibold text-ink">This room could not be opened.</p>
                  <p className="max-w-md text-sm text-ink/65">
                    Please go back and try again — the rest of the collection is still available.
                  </p>
                  <button type="button" onClick={closeRoom} className="btn-secondary btn-sm">
                    <ArrowLeft aria-hidden="true" className="h-4 w-4" />
                    Back to the collection
                  </button>
                </div>
              }
            >
              <Suspense
                fallback={
                  <div className="flex min-h-[320px] flex-col items-center justify-center gap-3 px-6 py-12 text-center">
                    <LoaderCircle aria-hidden="true" className="h-6 w-6 animate-spin text-wine" />
                    <p className="text-[11px] font-semibold tracking-[0.22em] text-ink/50 uppercase">
                      Opening {roomLabel}…
                    </p>
                  </div>
                }
              >
                {active === 'poetry' ? <PoetryView /> : null}
                {active === 'song' ? <MySongView /> : null}
                {active === 'codextech' ? <CodeXTechMemoriesView /> : null}
              </Suspense>
            </SceneErrorBoundary>
          </div>

          <div className="mt-8 flex flex-col items-center justify-between gap-4 border-t border-dashed border-[#b99575]/40 pt-6 sm:flex-row">
            <button type="button" onClick={closeRoom} className="btn-ghost btn-sm">
              <ArrowLeft aria-hidden="true" className="h-4 w-4" />
              Back to the collection
            </button>
            {active !== 'codextech' ? (
              <button
                type="button"
                onClick={() => openRoom('codextech')}
                className="btn-secondary btn-sm"
              >
                Next: Memories
                <ArrowRight aria-hidden="true" className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onContinue}
                aria-label={COLLECTION.finalCta.ariaLabel}
                className="btn-secondary btn-sm"
              >
                {COLLECTION.finalCta.button}
                <ArrowRight aria-hidden="true" className="h-4 w-4" />
              </button>
            )}
          </div>
        </motion.div>
      )}
    </section>
  );
}
