import { lazy, Suspense, useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react';
import { motion, useMotionValue, useSpring, useTransform, type Variants } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { SceneErrorBoundary } from '../components/SceneErrorBoundary';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';
import { cx } from '../lib/format';
import { supportsWebGL } from '../lib/webgl';

const CinematicOpeningScene = lazy(() => import('../three/CinematicOpeningScene'));

/** Pure-CSS storybook backdrop used while WebGL loads or when it is unavailable. */
function OpeningBackdrop() {
  return (
    <div aria-hidden="true" className="absolute inset-0 overflow-hidden">
      <div className="absolute top-[26%] left-1/2 h-[68vmin] w-[68vmin] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle_at_50%_45%,rgba(255,255,255,0.95)_0%,rgba(248,221,231,0.65)_48%,rgba(248,221,231,0)_72%)] lg:top-1/2 lg:left-[72%]" />
      <div className="absolute top-[26%] left-1/2 h-[58vmin] w-[58vmin] -translate-x-1/2 -translate-y-1/2 rounded-t-full border-[10px] border-b-0 border-white/80 shadow-[0_0_60px_-10px_rgba(201,149,131,0.35)] lg:top-1/2 lg:left-[72%]" />
      <div className="absolute top-[26%] left-1/2 h-[42vmin] w-[42vmin] -translate-x-1/2 -translate-y-1/2 rounded-t-full border border-rosegold-300/50 border-b-0 lg:top-1/2 lg:left-[72%]" />
      <div className="absolute top-[30%] left-1/2 h-[18vmin] w-[34vmin] -translate-x-1/2 -translate-y-1/2 rotate-[-4deg] rounded-[1.8rem] border border-rosegold-300/50 bg-[linear-gradient(135deg,#fffdfb_0%,#fdeef3_55%,#f2d4dc_100%)] shadow-[0_28px_50px_-24px_rgba(140,92,84,0.5)] lg:top-1/2 lg:left-[72%]" />
      <div className="absolute top-[30%] left-1/2 h-[18vmin] w-px -translate-x-1/2 -translate-y-1/2 bg-rosegold-300/60 lg:top-1/2 lg:left-[72%]" />
    </div>
  );
}

const containerVariants: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.12, delayChildren: 0.9 } },
};

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 26 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.85, ease: [0.22, 1, 0.36, 1] },
  },
};

const instantVariants: Variants = {
  hidden: { opacity: 1, y: 0 },
  show: { opacity: 1, y: 0, transition: { duration: 0 } },
};

const VEIL_PETALS = [
  { left: '6%', top: '18%', size: 20, color: '#f4c9d9', dur: 17, delay: -2, sway: 46 },
  { left: '22%', top: '64%', size: 14, color: '#efb8ca', dur: 21, delay: -9, sway: -38 },
  { left: '84%', top: '22%', size: 18, color: '#e9e3f5', dur: 19, delay: -5, sway: 42 },
  { left: '92%', top: '70%', size: 13, color: '#f8dde7', dur: 23, delay: -12, sway: -34 },
  { left: '70%', top: '82%', size: 16, color: '#f0d8ce', dur: 18, delay: -7, sway: 38 },
  { left: '38%', top: '10%', size: 12, color: '#fbe9ef', dur: 20, delay: -14, sway: -44 },
];

interface CinematicOpeningProps {
  onBegin: () => void;
}

/**
 * Opening title card: the cover of a floating storybook swings open to reveal
 * "For Sup", with drifting petals, rose-gold dust and a lazy-loaded 3D
 * storybook scene (with a CSS fallback).
 */
export function CinematicOpening({ onBegin }: CinematicOpeningProps) {
  const reduced = usePrefersReducedMotion();
  const [webglSupported] = useState(supportsWebGL);
  const sectionRef = useRef<HTMLElement>(null);
  const [veilMounted, setVeilMounted] = useState(!reduced);
  const [veilOpen, setVeilOpen] = useState(false);

  // Animated book-opening veil. Skipped entirely for reduced-motion visitors.
  useEffect(() => {
    if (reduced) {
      setVeilMounted(false);
      return;
    }
    setVeilMounted(true);
    setVeilOpen(false);
    const openTimer = window.setTimeout(() => setVeilOpen(true), 620);
    const unmountTimer = window.setTimeout(() => setVeilMounted(false), 2380);
    return () => {
      window.clearTimeout(openTimer);
      window.clearTimeout(unmountTimer);
    };
  }, [reduced]);

  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const smoothX = useSpring(pointerX, { stiffness: 55, damping: 20, mass: 0.6 });
  const smoothY = useSpring(pointerY, { stiffness: 55, damping: 20, mass: 0.6 });
  const titleX = useTransform(smoothX, [-0.5, 0.5], [-9, 9]);
  const titleY = useTransform(smoothY, [-0.5, 0.5], [-5, 5]);
  const sceneX = useTransform(smoothX, [-0.5, 0.5], [16, -16]);
  const sceneY = useTransform(smoothY, [-0.5, 0.5], [9, -9]);

  const handlePointerMove = (event: ReactPointerEvent<HTMLElement>) => {
    if (reduced || event.pointerType !== 'mouse') return;
    const rect = sectionRef.current?.getBoundingClientRect();
    if (!rect) return;
    pointerX.set((event.clientX - rect.left) / rect.width - 0.5);
    pointerY.set((event.clientY - rect.top) / rect.height - 0.5);
  };

  const container = reduced ? instantVariants : containerVariants;
  const item = reduced ? instantVariants : itemVariants;

  return (
    <>
      {/* Animated storybook opening veil */}
      {veilMounted ? (
        <div className={cx('book-veil', veilOpen && 'is-open')} aria-hidden="true">
          <div className="book-veil__backdrop" />
          <div className="book-veil__page book-veil__page--left">
            <div className="book-veil__page-inner" />
            <div className="book-veil__emblem">
              <p className="eyebrow">A birthday story</p>
              <p className="mt-5 font-display text-[clamp(4.2rem,13vw,8.5rem)] leading-[0.9] font-medium text-plum-700">
                For
              </p>
              <span aria-hidden="true" className="mt-6 flex items-center gap-2.5">
                <span className="h-px w-12 bg-rosegold-400/70" />
                <span className="h-1.5 w-1.5 rotate-45 bg-rosegold-500" />
                <span className="h-px w-12 bg-rosegold-400/70" />
              </span>
              <p className="hand-note mt-4 text-[1.55rem]">seven chapters</p>
            </div>
          </div>
          <div className="book-veil__page book-veil__page--right">
            <div className="book-veil__page-inner" />
            <div className="book-veil__emblem">
              <p className="eyebrow">18 · 01 · 2007</p>
              <p className="mt-5 pr-2 font-display text-[clamp(4.2rem,13vw,8.5rem)] leading-[0.9] font-semibold text-rosegold-600 italic">
                Sup
              </p>
              <span aria-hidden="true" className="mt-6 flex items-center gap-2.5">
                <span className="h-px w-12 bg-rosegold-400/70" />
                <span className="h-1.5 w-1.5 rotate-45 bg-rose-300" />
                <span className="h-px w-12 bg-rosegold-400/70" />
              </span>
              <p className="hand-note mt-4 text-[1.55rem]">open the pages</p>
            </div>
          </div>
          <div className="book-veil__spine" />
        </div>
      ) : null}

      <section
        ref={sectionRef}
        id="opening"
        aria-labelledby="opening-title"
        onPointerMove={handlePointerMove}
        className="relative isolate flex min-h-dvh items-center overflow-hidden px-5 pt-24 pb-20 sm:px-8 lg:px-12"
      >
        {/* Warm paper sky backdrop */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[radial-gradient(58%_62%_at_78%_44%,rgba(197,143,148,0.36)_0%,rgba(197,143,148,0)_66%),radial-gradient(46%_52%_at_6%_90%,rgba(210,186,150,0.55)_0%,rgba(210,186,150,0)_64%),radial-gradient(42%_46%_at_30%_6%,rgba(252,246,234,0.95)_0%,rgba(252,246,234,0)_66%)]"
        />

        {/* Slow drifting petals */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          {VEIL_PETALS.map((petal, index) => (
            <span
              key={index}
              className="petal-drift"
              style={
                {
                  left: petal.left,
                  top: petal.top,
                  width: petal.size,
                  height: petal.size * 1.55,
                  background: `linear-gradient(140deg, #ffffff 0%, ${petal.color} 60%, ${petal.color} 100%)`,
                  boxShadow: '0 4px 10px -4px rgba(160, 107, 91, 0.35)',
                  '--dur': `${petal.dur}s`,
                  '--delay': `${petal.delay}s`,
                  '--sway': `${petal.sway}px`,
                  '--alpha': 0.5,
                } as CSSProperties
              }
            />
          ))}
        </div>

        {/* 3D storybook scene (or CSS fallback) */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          {webglSupported ? (
            <SceneErrorBoundary fallback={<OpeningBackdrop />}>
              <Suspense fallback={<OpeningBackdrop />}>
                <motion.div className="h-full w-full" style={{ x: sceneX, y: sceneY }}>
                  <CinematicOpeningScene reduced={reduced} />
                </motion.div>
              </Suspense>
            </SceneErrorBoundary>
          ) : (
            <OpeningBackdrop />
          )}
        </div>

        {/* Soft paper glow so the editorial text stays crisp */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(252,246,234,0.2)_0%,transparent_20%,transparent_66%,rgba(248,239,224,0.78)_100%)] lg:bg-[linear-gradient(90deg,rgba(252,246,234,0.9)_0%,rgba(252,246,234,0.52)_34%,transparent_58%)]"
        />

        <motion.div
          variants={container}
          initial={reduced ? false : 'hidden'}
          animate="show"
          className="relative z-10 mx-auto grid w-full max-w-7xl items-center gap-8 lg:grid-cols-[1.02fr_0.98fr]"
        >
          <div className="flex flex-col items-center pt-[33vh] text-center sm:pt-[31vh] lg:items-start lg:pt-0 lg:text-left">
            <motion.p variants={item} className="eyebrow flex flex-wrap items-center justify-center gap-3 lg:justify-start">
              <span aria-hidden="true" className="h-px w-7 bg-rosegold-400/80" />
              A Birthday Story
              <span aria-hidden="true" className="h-1 w-1 rounded-full bg-rose-400" />
              18 January 2007
            </motion.p>

            <motion.h1
              id="opening-title"
              variants={item}
              style={reduced ? undefined : { x: titleX, y: titleY }}
              className="mt-5 pr-1 font-display text-[clamp(4.8rem,18vw,11.2rem)] leading-[0.84] font-medium tracking-[-0.025em] text-ink"
            >
              For{' '}
              <span className="bg-gradient-to-r from-wine via-[#9c5667] to-rosegold-500 bg-clip-text pr-2 font-semibold text-transparent italic">
                Sup
              </span>
            </motion.h1>

            <motion.p
              variants={item}
              className="hand-note mt-4 text-[1.65rem] sm:text-[1.95rem]"
            >
              a story in seven chapters
            </motion.p>

            <motion.div variants={item} className="mt-7 flex flex-col items-center gap-4 sm:flex-row lg:items-start">
              <button
                type="button"
                onClick={onBegin}
                aria-label="Begin the story"
                className="btn-primary group min-h-[3.35rem] px-9 text-[0.76rem]"
              >
                Enter
                <ArrowRight
                  aria-hidden="true"
                  className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1"
                />
              </button>
            </motion.div>
          </div>

          {/* Scene column spacer on desktop */}
          <div aria-hidden="true" className="hidden h-[560px] lg:block" />
        </motion.div>
      </section>
    </>
  );
}
