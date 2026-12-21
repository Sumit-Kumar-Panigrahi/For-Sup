import { useCallback, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CalendarDays,
  Camera,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Film,
  Maximize2,
  Play,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { CODEXTECH, GALLERY, MILESTONES, type ArchiveMedia } from '../content/codextech';
import { useBodyScrollLock } from '../hooks/useBodyScrollLock';
import { useFocusTrap } from '../hooks/useFocusTrap';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';
import { cx } from '../lib/format';
import { playSfx } from '../lib/sfx';

function mediaImageSrc(item: ArchiveMedia): string {
  return item.kind === 'video' ? item.posterSrc ?? item.src : item.src;
}

/** Captions in the archive data start with "Placeholder — "; the thumb shows the rest beside a small badge. */
function shortCaption(item: ArchiveMedia): string {
  return item.caption.replace(/^Placeholder\s*[—–-]\s*/i, '');
}

interface MediaThumbProps {
  item: ArchiveMedia;
  onOpen: () => void;
  /** Optional scrapbook tilt for the gallery grid. */
  tilt?: string;
}

/** A small taped Polaroid-style archive photograph in cream paper. */
function MediaThumb({ item, onOpen, tilt = '' }: MediaThumbProps) {
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={`Open in full-screen viewer: ${item.caption}`}
      className={cx(
        'group relative block w-full rounded-[3px] border border-[#7a5440]/20 bg-[linear-gradient(180deg,#fffefa_0%,#fbf5e9_100%)] p-2 pb-2.5 text-left shadow-[0_20px_38px_-26px_rgba(57,36,30,0.55),0_6px_14px_-10px_rgba(57,36,30,0.3),inset_0_1px_0_rgba(255,255,255,0.9)] transition-all duration-300 hover:-translate-y-1 hover:rotate-0 hover:shadow-[0_28px_46px_-24px_rgba(57,36,30,0.6),0_10px_18px_-10px_rgba(57,36,30,0.36)] focus-visible:border-wine/60',
        tilt
      )}
    >
      <span className="relative block aspect-[16/10] w-full overflow-hidden rounded-[1px] bg-[#eadfce]">
        <img
          src={mediaImageSrc(item)}
          alt=""
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 shadow-[inset_0_0_0_1px_rgba(90,62,48,0.12),inset_0_0_24px_rgba(74,44,38,0.16)]"
        />
        {item.isPlaceholder ? (
          <span className="absolute top-2 left-2 rounded-full border border-[#7a5440]/20 bg-paper-light/92 px-2 py-0.5 text-[8.5px] font-semibold tracking-[0.14em] text-wine uppercase backdrop-blur-sm">
            Placeholder
          </span>
        ) : null}
        {item.kind === 'video' ? (
          <span aria-hidden="true" className="absolute inset-0 flex items-center justify-center">
            <span className="flex h-11 w-11 items-center justify-center rounded-full border border-white/80 bg-paper-light/92 text-wine shadow-[0_14px_28px_-14px_rgba(56,42,53,0.65)] backdrop-blur-sm transition-transform duration-300 group-hover:scale-105">
              <Play className="ml-0.5 h-4 w-4" fill="currentColor" strokeWidth={0} />
            </span>
          </span>
        ) : null}
        <span
          aria-hidden="true"
          className="absolute right-2 bottom-2 flex h-7 w-7 items-center justify-center rounded-full border border-[#7a5440]/20 bg-paper-light/92 text-wine opacity-90 transition-opacity duration-300 group-hover:opacity-100 sm:opacity-0 sm:group-hover:opacity-100"
        >
          <Maximize2 className="h-3.5 w-3.5" />
        </span>
      </span>
      <span className="mt-2 block px-0.5 text-[11.5px] leading-snug font-medium text-ink/75">
        {shortCaption(item)}
      </span>
    </button>
  );
}

/**
 * CodeXTech Memories archive — a scrapbook gallery of taped photographs with
 * an interactive timeline.
 * - Only confirmed dates/facts are shown (see src/content/codextech.ts).
 * - Expandable timeline events with supporting media thumbnails.
 * - A combined gallery with a keyboard-accessible full-screen viewer
 *   (focus trap, scroll lock, Escape to close, ←/→ to browse).
 */
export default function CodeXTechMemoriesView() {
  const reduced = usePrefersReducedMotion();
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set([MILESTONES[0].id]));
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  const closeLightbox = useCallback(() => {
    // Soft movement matched to the viewer fading away.
    playSfx('lightboxClose');
    setLightboxIndex(null);
  }, []);
  const isLightboxOpen = lightboxIndex !== null;

  useFocusTrap(dialogRef, isLightboxOpen, closeLightbox);
  useBodyScrollLock(isLightboxOpen);

  const toggleMilestone = (id: string) => {
    setExpanded((previous) => {
      const next = new Set(previous);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const openLightbox = (index: number) => {
    // Soft whoosh-up matched to the viewer opening.
    playSfx('lightboxOpen');
    setLightboxIndex(index);
  };

  const openById = (id: string) => {
    const index = GALLERY.findIndex((item) => item.id === id);
    if (index >= 0) openLightbox(index);
  };

  const stepLightbox = (delta: number) => {
    setLightboxIndex((index) => {
      if (index === null) return index;
      return (index + delta + GALLERY.length) % GALLERY.length;
    });
  };

  const handleDialogKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      stepLightbox(1);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      stepLightbox(-1);
    }
  };

  const current = lightboxIndex !== null ? GALLERY[lightboxIndex] ?? null : null;

  return (
    <div role="region" aria-label="CodeXTech Memories archive">
      {/* Header */}
      <header className="max-w-3xl">
        <p className="eyebrow flex items-center gap-2.5 text-wine">
          <Sparkles aria-hidden="true" className="h-3.5 w-3.5 text-wine" />
          {CODEXTECH.eyebrow}
        </p>
        <h2 className="mt-3 font-display text-[clamp(2.4rem,5vw,3.7rem)] leading-[1.02] font-semibold text-ink text-balance">
          {CODEXTECH.title}
        </h2>
        <p className="hand-note mt-3 text-[1.55rem] sm:text-[1.75rem]">{CODEXTECH.subtitle}</p>
        <p className="mt-2 text-[11px] leading-relaxed text-ink/45">{CODEXTECH.note}</p>
      </header>

      {/* Confirmed facts — cream paper plaques */}
      <dl className="mt-7 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {CODEXTECH.facts.map((fact) => (
          <div
            key={fact.label}
            className="relative overflow-hidden rounded-[4px] border border-[#7a5440]/20 bg-[linear-gradient(180deg,#fffdf7_0%,#f8efe0_100%)] px-4 py-4 shadow-[0_18px_38px_-30px_rgba(57,36,30,0.55),inset_0_1px_0_rgba(255,255,255,0.9)] sm:px-5"
          >
            <span aria-hidden="true" className="absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-dusty via-[#d9b892] to-[#a9b3a0]" />
            <dt className="text-[10px] font-semibold tracking-[0.2em] text-wine/80 uppercase">{fact.label}</dt>
            <dd className="mt-1.5 font-display text-[1.15rem] leading-tight font-semibold text-ink text-balance sm:text-[1.4rem]">
              {fact.value}
            </dd>
          </div>
        ))}
      </dl>

      {/* Team photograph — a large taped centrepiece */}
      <section
        aria-labelledby="codextech-team-title"
        className="paper-card relative mt-10 p-3 sm:p-4 lg:p-5"
      >
        <span aria-hidden="true" className="tape-strip tape-strip--sage -top-3 left-8 w-24 -rotate-[8deg]" />
        <span aria-hidden="true" className="tape-strip tape-strip--rose -top-3 right-8 w-24 rotate-[7deg]" />
        <div className="grid items-center gap-5 lg:grid-cols-[1.15fr_0.85fr] lg:gap-8">
          <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[2px] border border-[#7a5440]/15 bg-[#eadfce] p-1.5">
            <div className="relative h-full w-full overflow-hidden">
              <img
                src={CODEXTECH.team.imageSrc}
                alt={CODEXTECH.team.imageAlt}
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover"
              />
              <span className="absolute top-3 left-3 rounded-full border border-[#7a5440]/20 bg-paper-light/92 px-3 py-1.5 text-[10px] font-semibold tracking-[0.16em] text-wine uppercase shadow-[0_8px_18px_-12px_rgba(56,42,53,0.5)] backdrop-blur-md">
                Placeholder · Team photograph
              </span>
            </div>
          </div>
          <div className="px-2 pb-3 sm:px-3 lg:pr-5">
            <p className="eyebrow flex items-center gap-2.5 text-wine">
              <Users aria-hidden="true" className="h-3.5 w-3.5 text-wine" />
              {CODEXTECH.team.eyebrow}
            </p>
            <h3 id="codextech-team-title" className="mt-3 font-display text-[2rem] leading-tight font-semibold text-ink sm:text-[2.3rem]">
              {CODEXTECH.team.title}
            </h3>
            <p className="mt-3 text-sm leading-relaxed text-ink/65">{CODEXTECH.team.note}</p>
          </div>
        </div>
      </section>

      {/* Timeline */}
      <section aria-labelledby="codextech-timeline-title" className="mt-12">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="eyebrow">Timeline</p>
            <h3 id="codextech-timeline-title" className="mt-2 font-display text-[2rem] leading-tight font-semibold text-ink sm:text-[2.35rem]">
              The milestones we know
            </h3>
          </div>
        </div>

        <ol className="relative mt-6 space-y-4 border-l-2 border-[#b99575]/45 pl-5 sm:pl-8">
          {MILESTONES.map((milestone) => {
            const open = expanded.has(milestone.id);
            const panelId = `milestone-panel-${milestone.id}`;
            return (
              <li key={milestone.id} className="relative">
                <span
                  aria-hidden="true"
                  className={cx(
                    'absolute top-7 -left-[27px] h-3.5 w-3.5 rounded-full border-2 transition-all duration-300 sm:-left-[39px]',
                    open
                      ? 'border-paper-light bg-wine shadow-[0_0_0_4px_rgba(116,53,72,0.2)]'
                      : 'border-[#b99575] bg-paper-light'
                  )}
                />
                <article
                  className={cx(
                    'overflow-hidden rounded-[6px] border bg-[linear-gradient(180deg,rgba(255,252,244,0.94)_0%,rgba(248,239,224,0.9)_100%)] shadow-[0_20px_44px_-34px_rgba(57,36,30,0.55),inset_0_1px_0_rgba(255,255,255,0.85)] transition-colors duration-300',
                    open ? 'border-wine/30' : 'border-[#7a5440]/18'
                  )}
                >
                  <button
                    type="button"
                    onClick={() => toggleMilestone(milestone.id)}
                    aria-expanded={open}
                    aria-controls={panelId}
                    className="flex w-full items-start gap-4 p-5 text-left transition-colors duration-300 hover:bg-white/40 sm:items-center sm:gap-5 sm:p-6"
                  >
                    <span
                      aria-hidden="true"
                      className="mt-0.5 w-8 shrink-0 font-display text-[1.8rem] leading-none font-semibold text-dusty italic sm:mt-0 sm:text-[2.1rem]"
                    >
                      {milestone.order}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full border border-wine/20 bg-paper-light/80 px-2.5 py-1 text-[10px] font-semibold tracking-[0.15em] text-wine uppercase">
                          {milestone.phase}
                        </span>
                        <span className="inline-flex items-center gap-1.5 text-[11px] text-ink/50">
                          <CalendarDays aria-hidden="true" className="h-3 w-3 text-wine/70" />
                          {milestone.dateLabel}
                        </span>
                      </span>
                      <span className="mt-2 block font-display text-[1.45rem] leading-snug font-semibold text-ink text-balance sm:text-[1.7rem]">
                        {milestone.title}
                      </span>
                      <span className="mt-1.5 block text-sm leading-relaxed text-ink/65">{milestone.summary}</span>
                    </span>
                    <span
                      aria-hidden="true"
                      className={cx(
                        'mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition-colors duration-300 sm:mt-0',
                        open
                          ? 'border-wine/50 bg-wine text-paper-light'
                          : 'border-[#b99575]/50 bg-white/60 text-wine'
                      )}
                    >
                      <ChevronDown className={cx('h-4 w-4 transition-transform duration-300', open && 'rotate-180')} />
                    </span>
                  </button>

                  <AnimatePresence initial={false}>
                    {open ? (
                      <motion.div
                        key="details"
                        id={panelId}
                        initial={reduced ? { opacity: 0 } : { height: 0, opacity: 0 }}
                        animate={reduced ? { opacity: 1 } : { height: 'auto', opacity: 1 }}
                        exit={reduced ? { opacity: 0 } : { height: 0, opacity: 0 }}
                        transition={{ duration: reduced ? 0 : 0.35, ease: 'easeInOut' }}
                        className="overflow-hidden"
                      >
                        <div className="border-t border-dashed border-[#b99575]/40 bg-white/35 px-5 py-5 sm:px-6 sm:py-6">
                          <ul className="space-y-2 text-sm leading-relaxed text-ink/70">
                            {milestone.details.map((detail, index) => (
                              <li key={index} className="flex gap-2.5">
                                <span aria-hidden="true" className="mt-2 h-1 w-1 shrink-0 rotate-45 bg-dusty" />
                                <span>{detail}</span>
                              </li>
                            ))}
                          </ul>
                          <div className="mt-5 grid gap-4 sm:grid-cols-2 sm:gap-5">
                            {milestone.media.map((item) => (
                              <MediaThumb key={item.id} item={item} onOpen={() => openById(item.id)} />
                            ))}
                          </div>
                        </div>
                      </motion.div>
                    ) : null}
                  </AnimatePresence>
                </article>
              </li>
            );
          })}
        </ol>
      </section>

      {/* Gallery */}
      <section aria-labelledby="codextech-gallery-title" className="mt-12">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="eyebrow">Gallery</p>
            <h3 id="codextech-gallery-title" className="mt-2 font-display text-[2rem] leading-tight font-semibold text-ink sm:text-[2.35rem]">
              Photographs &amp; clips
            </h3>
          </div>
          <span className="rounded-full border border-[#b99575]/40 bg-white/60 px-3 py-1.5 text-[10px] font-semibold tracking-[0.18em] text-ink/55 uppercase">
            {GALLERY.length} items · placeholders
          </span>
        </div>
        <ul className="mt-7 grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-6">
          {GALLERY.map((item, index) => (
            <li key={item.id}>
              <MediaThumb
                item={item}
                onOpen={() => openLightbox(index)}
                tilt={
                  index % 3 === 1
                    ? 'sm:rotate-[1deg]'
                    : index % 3 === 2
                      ? 'sm:-rotate-[0.9deg]'
                      : 'sm:rotate-0'
                }
              />
            </li>
          ))}
        </ul>
      </section>

      {/* Full-screen viewer */}
      <AnimatePresence>
        {current ? (
          <motion.div
            key="codextech-lightbox"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduced ? 0 : 0.22 }}
            className="fixed inset-0 z-[90] flex items-center justify-center p-3 sm:p-6"
          >
            <div
              aria-hidden="true"
              onClick={closeLightbox}
              className="absolute inset-0 cursor-default bg-[#2a1b20]/85 backdrop-blur-xl"
            />

            <motion.div
              ref={dialogRef}
              role="dialog"
              aria-modal="true"
              aria-label={`Full-screen media viewer: ${current.caption}`}
              tabIndex={-1}
              onKeyDown={handleDialogKeyDown}
              initial={reduced ? false : { opacity: 0, y: 14, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.98 }}
              transition={{ duration: reduced ? 0 : 0.25, ease: 'easeOut' }}
              className="relative z-10 flex max-h-[93dvh] w-full max-w-5xl flex-col overflow-hidden rounded-[1.4rem] border border-[#b99575]/45 bg-paper-light shadow-[0_50px_120px_-30px_rgba(20,10,12,0.75)] focus:outline-none"
            >
              {/* Top bar — close button is first in DOM so focus lands on it */}
              <div className="flex items-center justify-between gap-3 border-b border-[#b99575]/30 bg-white/70 px-4 py-3 sm:px-5">
                <button
                  type="button"
                  onClick={closeLightbox}
                  aria-label="Close viewer"
                  className="icon-btn order-2 h-10 w-10 border-[#b99575]/50 bg-white text-ink"
                >
                  <X aria-hidden="true" className="h-5 w-5" />
                </button>
                <div className="order-1 flex min-w-0 items-center gap-3">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-wine/20 bg-paper-soft/70 px-2.5 py-1 text-[10px] font-semibold tracking-[0.16em] text-wine uppercase">
                    {current.kind === 'video' ? (
                      <Film aria-hidden="true" className="h-3 w-3 text-wine" />
                    ) : (
                      <Camera aria-hidden="true" className="h-3 w-3 text-wine" />
                    )}
                    {current.kind === 'video' ? 'Video clip' : 'Photograph'}
                  </span>
                  <span className="font-display text-base text-wine italic tabular-nums">
                    {(lightboxIndex ?? 0) + 1} / {GALLERY.length}
                  </span>
                </div>
              </div>

              {/* Media */}
              <div className="relative flex min-h-0 flex-1 items-center justify-center bg-[linear-gradient(180deg,#fbf5e9_0%,#f0e2cd_100%)] p-2 sm:p-4">
                {current.kind === 'video' && !current.isPlaceholder ? (
                  <video
                    key={current.id}
                    src={current.src}
                    poster={current.posterSrc}
                    controls
                    autoPlay
                    playsInline
                    className="max-h-[58dvh] w-full rounded-xl bg-black object-contain"
                  />
                ) : (
                  <img
                    key={current.id}
                    src={mediaImageSrc(current)}
                    alt={current.caption}
                    className="max-h-[58dvh] w-full rounded-lg object-contain shadow-[0_24px_50px_-30px_rgba(57,36,30,0.55)]"
                  />
                )}

                <button
                  type="button"
                  onClick={() => stepLightbox(-1)}
                  aria-label="Previous media item"
                  className="icon-btn absolute top-1/2 left-3 z-10 h-11 w-11 -translate-y-1/2 border-[#b99575]/50 bg-paper-light/92 text-ink shadow-[0_14px_30px_-16px_rgba(56,42,53,0.55)] sm:left-5"
                >
                  <ChevronLeft aria-hidden="true" className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={() => stepLightbox(1)}
                  aria-label="Next media item"
                  className="icon-btn absolute top-1/2 right-3 z-10 h-11 w-11 -translate-y-1/2 border-[#b99575]/50 bg-paper-light/92 text-ink shadow-[0_14px_30px_-16px_rgba(56,42,53,0.55)] sm:right-5"
                >
                  <ChevronRight aria-hidden="true" className="h-5 w-5" />
                </button>
              </div>

              {/* Caption */}
              <div className="border-t border-[#b99575]/30 bg-white/70 px-4 py-4 sm:px-6 sm:py-5">
                <p className="text-[10px] font-semibold tracking-[0.2em] text-wine/80 uppercase">
                  {current.milestoneTitle} · {current.milestoneDate}
                </p>
                <p className="mt-1.5 font-display text-xl leading-snug font-semibold text-ink sm:text-2xl">{current.caption}</p>
                {current.isPlaceholder ? (
                  <p className="mt-2 text-xs leading-relaxed text-ink/50">
                    {current.kind === 'video'
                      ? 'Video placeholder — this clip will play here once added.'
                      : 'Photograph placeholder.'}
                  </p>
                ) : null}
              </div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
