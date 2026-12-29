import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { FireworksFallback } from '../fireworks/FireworksFallback';
import { FireworksSoundEngine, unlockFireworksAudio } from '../fireworks/fireworksAudio';
import { createFireworksScene, type FireworksSceneHandle } from '../fireworks/fireworksScene';
import { getFireworksPhotoData, preloadFireworksPhoto, type FireworkPhotoData } from '../fireworks/photoData';
import { cx } from '../lib/format';
import { supportsWebGL } from '../lib/webgl';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';
import '../fireworks/fireworks.css';

interface FireworksSectionProps {
  /** Continue to the next stage (the existing Story). Called after the exit fade. */
  onContinue: () => void;
}

/**
 * Full-screen cinematic Fireworks Photo Reveal.
 *
 * - WebGL path: `createFireworksScene` renders the night sky, physics-driven
 *   fireworks and the GPU particle photograph, coordinated with the Web Audio
 *   soundscape (`FireworksSoundEngine`).
 * - If WebGL is unavailable, the particle data fails to load, or the context
 *   is lost, the DOM/CSS fallback takes over with the original photograph and
 *   the same audio + Continue flow.
 *
 * Audio starts from the Garden's Continue gesture (unlocked in App) and the
 * engine is faded out + disposed when leaving this stage.
 */
export function FireworksSection({ onContinue }: FireworksSectionProps) {
  const reduced = usePrefersReducedMotion();
  const [webglSupported] = useState(() => supportsWebGL());
  const [photoData, setPhotoData] = useState<FireworkPhotoData | null>(() => getFireworksPhotoData());
  const [dataError, setDataError] = useState(false);
  const [sceneFailed, setSceneFailed] = useState(false);
  const [entered, setEntered] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [exiting, setExiting] = useState(false);

  const soundEngine = useMemo(() => new FireworksSoundEngine(), []);
  const canvasRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<FireworksSceneHandle | null>(null);
  const exitTimerRef = useRef<number | null>(null);

  const useFallback = !webglSupported || dataError || sceneFailed;
  const showScene = !useFallback && photoData !== null;

  // Keep the particle payload loading if it was not prefetched before arrival.
  useEffect(() => {
    if (photoData) return;
    let cancelled = false;
    preloadFireworksPhoto()
      .then((data) => {
        if (!cancelled) setPhotoData(data);
      })
      .catch((error: unknown) => {
        console.error('Fireworks particle data failed to load; using the fallback.', error);
        if (!cancelled) setDataError(true);
      });
    return () => {
      cancelled = true;
    };
  }, [photoData]);

  const handleRevealComplete = useCallback(() => setRevealed(true), []);

  // Audio + entrance + lifecycle. The Garden's Continue click already resumed
  // the shared AudioContext, so the night ambience starts right away; if the
  // stage was opened directly by URL, the first pointer/key gesture unlocks it.
  useEffect(() => {
    unlockFireworksAudio();
    soundEngine.startAmbience();

    const kick = () => {
      unlockFireworksAudio();
      soundEngine.startAmbience();
    };
    window.addEventListener('pointerdown', kick, { passive: true });
    window.addEventListener('keydown', kick);

    let raf2 = 0;
    const raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(() => setEntered(true));
    });

    return () => {
      window.cancelAnimationFrame(raf1);
      window.cancelAnimationFrame(raf2);
      window.removeEventListener('pointerdown', kick);
      window.removeEventListener('keydown', kick);
      soundEngine.dispose();
    };
  }, [soundEngine]);

  // WebGL scene.
  useEffect(() => {
    if (!showScene || !photoData) return undefined;
    const container = canvasRef.current;
    if (!container) return undefined;

    let handle: FireworksSceneHandle | null = null;
    try {
      handle = createFireworksScene({
        container,
        photo: photoData,
        reducedMotion: reduced,
        sound: soundEngine,
        onRevealComplete: handleRevealComplete,
        onError: () => setSceneFailed(true),
      });
    } catch (error) {
      console.error('Fireworks WebGL scene could not start; using the fallback.', error);
      setSceneFailed(true);
      return undefined;
    }
    sceneRef.current = handle;

    return () => {
      handle?.dispose();
      if (sceneRef.current === handle) sceneRef.current = null;
    };
  }, [showScene, photoData, reduced, soundEngine, handleRevealComplete]);

  // DOM/CSS fallback timeline (audio cues + reveal completion).
  useEffect(() => {
    if (!useFallback) return undefined;
    unlockFireworksAudio();
    soundEngine.startAmbience();

    const timers: number[] = [];
    const at = (ms: number, fn: () => void) => {
      timers.push(window.setTimeout(fn, ms));
    };

    if (reduced) {
      at(80, () => soundEngine.shimmer(1.6));
      at(460, () => setRevealed(true));
    } else {
      at(350, () => soundEngine.rocketLaunch(-0.3, 0.9));
      at(1400, () => soundEngine.explosion(-0.3, 1.0, 'gold'));
      at(2150, () => soundEngine.rocketLaunch(0.45, 0.95));
      at(3250, () => soundEngine.explosion(0.4, 1.05, 'rose'));
      at(4200, () => soundEngine.rocketLaunch(-0.55, 0.85));
      at(5300, () => soundEngine.explosion(-0.5, 0.95, 'champagne'));
      at(5850, () => soundEngine.rocketLaunch(0.05, 0.95));
      at(5900, () => soundEngine.shimmer(2.8));
      at(7000, () => soundEngine.explosion(0.05, 1.1, 'white'));
      at(8700, () => soundEngine.distantBurst(0.7, 0.6));
      at(8850, () => setRevealed(true));
    }

    return () => {
      for (const id of timers) window.clearTimeout(id);
    };
  }, [useFallback, reduced, soundEngine]);

  // Clear the exit timer if the stage is unmounted early (hash edit, back/forward).
  useEffect(
    () => () => {
      if (exitTimerRef.current !== null) {
        window.clearTimeout(exitTimerRef.current);
        exitTimerRef.current = null;
      }
    },
    []
  );

  const handleContinue = useCallback(() => {
    if (exiting) return;
    setExiting(true);
    sceneRef.current?.exit();
    soundEngine.fadeOut(reduced ? 0.25 : 0.8);
    exitTimerRef.current = window.setTimeout(
      () => {
        exitTimerRef.current = null;
        onContinue();
      },
      reduced ? 240 : 880
    );
  }, [exiting, onContinue, reduced, soundEngine]);

  return (
    <section
      id="fireworks"
      aria-label="Fireworks Photo Reveal"
      className={cx(
        'fireworks-stage',
        entered && 'is-entered',
        exiting && 'is-exiting',
        reduced && 'is-reduced'
      )}
    >
      {showScene ? <div ref={canvasRef} className="fireworks-canvas-wrap" /> : null}
      {useFallback ? <FireworksFallback /> : null}
      <div aria-hidden="true" className="fireworks-bottom-fade" />
      <div aria-hidden="true" className="fireworks-vignette" />
      {entered && !reduced ? <div aria-hidden="true" className="fireworks-dusk-veil" /> : null}

      {revealed ? (
        <div className="fireworks-continue-wrap">
          <button
            type="button"
            onClick={handleContinue}
            disabled={exiting}
            // The single Fireworks → Story bloom is the only transition cue
            // on this path, so the generic click tick is suppressed here.
            data-no-click-sfx="true"
            className="fireworks-continue-btn group"
          >
            Continue
            <ArrowRight
              aria-hidden="true"
              className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1"
            />
          </button>
        </div>
      ) : null}

      <p className="sr-only" role="status" aria-live="polite">
        {revealed
          ? 'The fireworks have formed the photograph. Choose Continue to go on to the story.'
          : 'Fireworks are lighting the night sky and gathering into a photograph.'}
      </p>
    </section>
  );
}

export default FireworksSection;
