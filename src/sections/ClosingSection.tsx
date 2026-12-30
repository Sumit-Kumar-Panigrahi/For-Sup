import { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, RotateCcw } from 'lucide-react';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';

interface ClosingSectionProps {
  onReplay: () => void;
  onBackToCollection: () => void;
}

/**
 * Minimal closing screen: a breathing gold glow (GSAP), slow concentric
 * rings (CSS) and a soft Framer Motion fade-in with a replay option.
 * Deliberately free of added quotations or invented messages.
 */
export function ClosingSection({ onReplay, onBackToCollection }: ClosingSectionProps) {
  const reduced = usePrefersReducedMotion();
  const glowRef = useRef<HTMLDivElement>(null);

  // GSAP (lazy-loaded on demand): a slow, continuous "breathing" of the
  // central glow behind the title. Skipped entirely for reduced motion.
  useEffect(() => {
    const glow = glowRef.current;
    if (!glow || reduced) return;
    let cancelled = false;
    let dispose: (() => void) | undefined;

    void import('gsap').then(({ default: gsap }) => {
      if (cancelled) return;
      const tween = gsap.to(glow, {
        opacity: 0.5,
        scale: 0.88,
        duration: 4.4,
        ease: 'sine.inOut',
        yoyo: true,
        repeat: -1,
      });
      dispose = () => {
        tween.kill();
        gsap.set(glow, { clearProps: 'all' });
      };
    });

    return () => {
      cancelled = true;
      dispose?.();
    };
  }, [reduced]);

  return (
    <section
      id="closing"
      aria-labelledby="closing-title"
      className="scrapbook-desk relative isolate flex min-h-[calc(100dvh-4rem)] items-center justify-center overflow-hidden px-5 py-24 text-center sm:px-8"
    >
      {/* Soft glow & slow rings */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute top-1/2 left-1/2 h-[78vmin] w-[78vmin] -translate-x-1/2 -translate-y-1/2">
          <div
            ref={glowRef}
            className="h-full w-full rounded-full bg-[radial-gradient(circle,rgba(197,143,148,0.34)_0%,rgba(217,184,146,0.14)_44%,transparent_68%)]"
          />
        </div>
        <div className="closing-orbit absolute top-1/2 left-1/2 h-[56vmin] w-[56vmin] -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-[#a87c5a]/25" />
        <div className="closing-orbit closing-orbit--slow absolute top-1/2 left-1/2 h-[80vmin] w-[80vmin] -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-[#a87c5a]/15" />
      </div>

      <motion.div
        initial={reduced ? false : { opacity: 0, y: 22 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: reduced ? 0 : 1.1, ease: 'easeOut' }}
        className="relative max-w-2xl"
      >
        <p className="eyebrow flex items-center justify-center gap-2 text-wine min-[380px]:gap-2.5 sm:gap-3">
          <span aria-hidden="true" className="h-px w-3 shrink-0 bg-wine/40 min-[380px]:w-5 sm:w-7" />
          THE FINAL PAGE · 18 JANUARY 2027
          <span aria-hidden="true" className="h-px w-3 shrink-0 bg-wine/40 min-[380px]:w-5 sm:w-7" />
        </p>
        <h2
          id="closing-title"
          className="mt-6 font-display text-[clamp(2.7rem,8vw,5.5rem)] leading-[0.98] font-medium tracking-[-0.01em] text-ink text-balance"
        >
          Happy Birthday,{' '}
          <span className="font-script text-[1.18em] leading-[0.7] font-bold text-wine">Sup</span>
        </h2>
        <div
          aria-hidden="true"
          className="mx-auto mt-7 flex items-center justify-center gap-2.5"
        >
          <span className="h-px w-14 bg-gradient-to-r from-transparent to-wine/45" />
          <span className="h-1.5 w-1.5 rotate-45 bg-dusty" />
          <span className="h-px w-14 bg-gradient-to-l from-transparent to-wine/45" />
        </div>
        <p className="hand-note mx-auto mt-5 max-w-xl text-balance text-[clamp(1.45rem,4.2vw,1.9rem)] leading-[1.35]">
          May your days always be as beautiful as you are. Keep smiling, keep shining, and keep being the wonderful person you are.
        </p>

        <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <button
            type="button"
            onClick={onReplay}
            aria-label="Replay from the beginning"
            className="btn-primary group"
          >
            <RotateCcw
              aria-hidden="true"
              className="h-4 w-4 transition-transform duration-500 group-hover:-rotate-180"
            />
            Replay
          </button>
          <button type="button" onClick={onBackToCollection} className="btn-secondary">
            <ArrowLeft aria-hidden="true" className="h-4 w-4" />
            Back to the collection
          </button>
        </div>
      </motion.div>
    </section>
  );
}
