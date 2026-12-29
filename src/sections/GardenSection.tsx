import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import * as THREE from 'three';
import { SceneErrorBoundary } from '../components/SceneErrorBoundary';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';
import { supportsWebGL } from '../lib/webgl';
import {
  playGardenNameShimmer,
  playGardenPetalBreeze,
  startGardenAmbience,
  stopGardenAmbience,
} from '../lib/gardenAmbience';
import { GardenWorld, type GardenQuality } from '../garden/GardenWorld';
import '../garden/garden.css';

interface GardenSectionProps {
  /** True when the visitor has clicked Enter and is viewing the garden.
   *  When false (pre-warmed behind the Cinematic Intro), WebGL initializes,
   *  compiles shaders, and renders frame 0 silently so Enter is instantaneous. */
  active: boolean;
  /** True while fading out beneath the incoming Fireworks Photo Reveal. */
  leaving?: boolean;
  onContinue: () => void;
}

// Timeline (in seconds starting the exact instant the visitor clicks Enter):
// 0.0 -> 2.0 : Stage 1 — Vintage monochrome garden (camera begins gliding down)
// 2.0 -> 4.4 : Stage 2 — Name "Supriya" softly appears above the garden
// 4.4 -> 11.0: Stage 3 — Smooth monochrome -> vintage scrapbook colour restoration
// 11.0-> 12.8: Stage 4 — Full bloom, "Supriya" softly fades away
// 12.4       : Stage 5 — Delicate dusty-rose petal glides across the camera
// 13.0+      : Minimal "Continue" button fades in (manual click only)
const NAME_SHOW_MS = 2000;
const COLOR_START_S = 4.4;
const COLOR_DURATION_S = 6.6;
const NAME_HIDE_MS = 10800;
const PETAL_SHOW_MS = 12400;
const CONTINUE_SHOW_MS = 13000;

const MONO_FILTER = 'grayscale(1) sepia(0.08) saturate(0.04) contrast(1.02) brightness(0.95)';
const SCRAPBOOK_FILTER =
  'grayscale(0) sepia(0.14) saturate(0.76) hue-rotate(-6deg) contrast(0.96) brightness(1.01)';

function pickQuality(): GardenQuality {
  if (typeof window === 'undefined') return 'medium';
  const width = window.innerWidth;
  if (width < 640) return 'low';
  if (width < 1100) return 'medium';
  return 'high';
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function GardenFallback() {
  return <div className="garden-fallback" aria-hidden="true" />;
}

/**
 * Full-screen vintage scrapbook Garden Experience.
 *
 * Mounted behind the Cinematic Intro so WebGL, shaders, geometry, and textures
 * are already initialized before Enter is clicked — revealing the live garden
 * immediately with ZERO loading screen, spinner, or blank frame.
 */
export function GardenSection({ active, leaving = false, onContinue }: GardenSectionProps) {
  const reduced = usePrefersReducedMotion();
  const [webglSupported] = useState(supportsWebGL);
  const quality = useMemo<GardenQuality>(pickQuality, []);
  const canvasWrapRef = useRef<HTMLDivElement>(null);

  const [showName, setShowName] = useState(false);
  const [colorComplete, setColorComplete] = useState(false);
  const [showPetal, setShowPetal] = useState(false);
  const [showContinue, setShowContinue] = useState(false);

  // Start the 5-stage monochrome -> vintage scrapbook colour sequence and
  // peaceful nature soundscape the exact moment the visitor clicks Enter.
  useEffect(() => {
    const wrap = canvasWrapRef.current;

    if (!active) {
      if (wrap) wrap.style.filter = MONO_FILTER;
      setShowName(false);
      setColorComplete(false);
      setShowPetal(false);
      setShowContinue(false);
      stopGardenAmbience(350);
      return;
    }

    startGardenAmbience();

    if (reduced) {
      if (wrap) wrap.style.filter = SCRAPBOOK_FILTER;
      setShowName(true);
      setColorComplete(true);
      setShowContinue(true);
      return () => {
        stopGardenAmbience(700);
      };
    }

    // Stage 1: soft vintage monochrome
    if (wrap) wrap.style.filter = MONO_FILTER;

    const timers: number[] = [];
    let rafId = 0;
    const startTime = performance.now();

    timers.push(
      window.setTimeout(() => {
        setShowName(true);
        playGardenNameShimmer();
      }, NAME_SHOW_MS)
    );
    timers.push(window.setTimeout(() => setShowName(false), NAME_HIDE_MS));
    timers.push(
      window.setTimeout(() => {
        setShowPetal(true);
        playGardenPetalBreeze();
      }, PETAL_SHOW_MS)
    );
    timers.push(window.setTimeout(() => setShowContinue(true), CONTINUE_SHOW_MS));

    const tick = (now: number) => {
      const elapsedS = (now - startTime) / 1000;
      if (elapsedS >= COLOR_START_S) {
        const raw = Math.min(1, (elapsedS - COLOR_START_S) / COLOR_DURATION_S);
        const eased = easeInOutCubic(raw);

        // Interpolate smoothly from vintage monochrome -> nostalgic scrapbook morning palette
        const grayscale = (1 - eased).toFixed(4);
        const sepia = (0.08 + 0.06 * eased).toFixed(4);
        const saturate = (0.04 + 0.72 * eased).toFixed(4);
        const hueRotate = (-6 * eased).toFixed(3);
        const contrast = (1.02 - 0.06 * eased).toFixed(4);
        const brightness = (0.95 + 0.06 * eased).toFixed(4);

        if (wrap) {
          wrap.style.filter = `grayscale(${grayscale}) sepia(${sepia}) saturate(${saturate}) hue-rotate(${hueRotate}deg) contrast(${contrast}) brightness(${brightness})`;
        }

        if (raw >= 1) {
          setColorComplete(true);
          return;
        }
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      timers.forEach((id) => window.clearTimeout(id));
      window.cancelAnimationFrame(rafId);
      stopGardenAmbience(800);
    };
  }, [active, reduced]);

  // When leaving for the Fireworks stage the garden's own ambience fades out
  // quickly while its visuals crossfade under the night sky.
  useEffect(() => {
    if (!leaving) return;
    stopGardenAmbience(600);
  }, [leaving]);

  const maxDpr = quality === 'low' ? 1.25 : quality === 'medium' ? 1.5 : 1.75;

  return (
    <section
      id="garden"
      aria-label="Supriya's Garden"
      aria-hidden={!active || leaving}
      className={`garden-stage${active ? ' is-active' : ''}${leaving ? ' is-leaving' : ''}`}
    >
      {/* Pre-warmed live original her-garden 3D canvas */}
      <div ref={canvasWrapRef} className="garden-canvas-wrap">
        {webglSupported ? (
          <SceneErrorBoundary fallback={<GardenFallback />}>
            <Canvas
              frameloop="always"
              shadows
              dpr={[1, maxDpr]}
              gl={{
                antialias: true,
                powerPreference: 'high-performance',
                toneMapping: THREE.ACESFilmicToneMapping,
                toneMappingExposure: 1.0,
              }}
              camera={{ fov: 55, near: 0.05, far: 2000, position: [26, 46, 118] }}
            >
              <Suspense fallback={null}>
                <GardenWorld quality={quality} reduced={reduced} active={active} />
              </Suspense>
            </Canvas>
          </SceneErrorBoundary>
        ) : (
          <GardenFallback />
        )}
      </div>

      {/* Vintage scrapbook warm sunlight, dusty rose & sage atmospheric grading */}
      <div
        aria-hidden="true"
        className="garden-scrapbook-grade"
        style={{ opacity: colorComplete ? 0.92 : 0.35 }}
      />

      {/* Soft warm vintage brown framing vignette */}
      <div
        aria-hidden="true"
        className="garden-vignette"
        style={{ opacity: colorComplete ? 0.56 : 0.88 }}
      />
      <div
        aria-hidden="true"
        className="garden-top-veil"
        style={{ opacity: showName ? 1 : 0, transition: 'opacity 1.6s ease' }}
      />

      {/* Stage 2 & 4 — Only text inside the garden: "Supriya" */}
      <AnimatePresence>
        {active && showName ? (
          <motion.h1
            key="garden-name"
            className="garden-name"
            initial={reduced ? { opacity: 1 } : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, y: -10 }}
            transition={{ duration: reduced ? 0 : 1.75, ease: [0.22, 1, 0.36, 1] }}
          >
            Supriya
          </motion.h1>
        ) : null}
      </AnimatePresence>

      {/* Stage 5 — Delicate dusty-rose petal passing across the view */}
      {active && showPetal && !reduced ? (
        <svg
          aria-hidden="true"
          viewBox="0 0 180 120"
          className="garden-passing-petal"
          fill="none"
        >
          <defs>
            <linearGradient id="gardenPetalGrad" x1="0%" y1="15%" x2="95%" y2="85%">
              <stop offset="0%" stopColor="#f5eae2" stopOpacity="0.96" />
              <stop offset="48%" stopColor="#d2a49b" stopOpacity="0.92" />
              <stop offset="100%" stopColor="#b08078" stopOpacity="0.82" />
            </linearGradient>
          </defs>
          <path
            d="M14 78 C36 22, 108 4, 168 38 C142 94, 72 118, 14 78 Z"
            fill="url(#gardenPetalGrad)"
          />
          <path
            d="M28 74 C66 56, 108 46, 152 41"
            stroke="rgba(255,250,242,0.48)"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
        </svg>
      ) : null}

      {/* Stage 5 — Minimal Continue button (manual navigation only) */}
      <AnimatePresence>
        {active && showContinue ? (
          <motion.div
            key="garden-continue"
            className="garden-continue-wrap"
            initial={reduced ? { opacity: 1 } : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduced ? 0 : 1.1, ease: [0.22, 1, 0.36, 1] }}
          >
            <button
              type="button"
              onClick={onContinue}
              className="garden-continue-btn group"
            >
              Continue
              <ArrowRight
                aria-hidden="true"
                className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1"
              />
            </button>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </section>
  );
}

export default GardenSection;
