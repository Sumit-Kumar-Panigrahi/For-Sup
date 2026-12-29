import { useCallback, useEffect, useRef, useState, type MouseEvent as ReactMouseEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AmbientParticlesCanvas } from './components/AmbientParticlesCanvas';
import { ExperienceNav } from './components/ExperienceNav';
import { STAGES, hashForStage, isStageId, stageFromHash, type StageId } from './content/site';
import { usePrefersReducedMotion } from './hooks/usePrefersReducedMotion';
import { pauseAllMedia } from './lib/audioBus';
import { primeBirthdayMusic, startBirthdayMusic, stopBirthdayMusic } from './lib/birthdayMusic';
import { fadeOutGardenMusic, getGardenMusicElement, primeGardenMusic, startGardenMusic, stopGardenMusic } from './lib/gardenMusic';
import { installClickFeedback, playSfx, primeSfx, stopSfx } from './lib/sfx';
import { BirthdayRevealSection } from './sections/BirthdayRevealSection';
import { BeforeAfterSection } from './sections/BeforeAfterSection';
import { CinematicOpening } from './sections/CinematicOpening';
import { ClosingSection } from './sections/ClosingSection';
import { CollectionSection } from './sections/CollectionSection';
import { FinalVideoSection } from './sections/FinalVideoSection';
import { StorySection } from './sections/StorySection';
import { GardenSection } from './sections/GardenSection';
import { primeGardenAssets } from './garden/preloadGarden';

/**
 * Root of the experience.
 * Six stages, each rendered on demand inside an animated stage transition:
 * opening → story → birthday → collection → video → closing.
 *
 * All sound flows through two small coordinators:
 * - `audioBus` / `birthdayMusic` for narration, ambience, video and the tune.
 * - `sfx` for one-at-a-time interface sounds (page turns, the Chapter 7
 *   climax, room openings, the viewer and subtle clicks).
 */
export default function App() {
  const reduced = usePrefersReducedMotion();
  const [stage, setStage] = useState<StageId>(() => stageFromHash(window.location.hash));
  const [entryVeil, setEntryVeil] = useState(0);
  /** Entrance cue already played for the current birthday visit, so the
   *  revealed page knows whether it should add its own reveal sparkle. */
  const birthdayEntryCue = useRef<'sparkle' | 'climax' | null>(null);
  const mainRef = useRef<HTMLElement>(null);
  const firstRender = useRef(true);
  const stageRef = useRef(stage);
  stageRef.current = stage;

  const activeStage = STAGES.find((item) => item.id === stage) ?? STAGES[0];

  // Subtle tick for buttons and links that have no dedicated sound, plus
  // quiet preloading of the most-used effects and the birthday tune.
  useEffect(() => {
    const removeClickFeedback = installClickFeedback();
    const warmTimer = window.setTimeout(() => {
      primeSfx();
      primeBirthdayMusic();
    }, 900);
    // Preload the garden textures (into THREE.Cache) and Kiss the Rain
    // quietly while the visitor is on the opening screen.
    const preloadTimer = window.setTimeout(() => {
      primeGardenAssets();
      primeGardenMusic();
    }, 300);
    // Never let a sound effect keep playing in a hidden tab.
    const handleVisibility = () => {
      if (document.hidden) stopSfx();
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      removeClickFeedback();
      window.clearTimeout(warmTimer);
      window.clearTimeout(preloadTimer);
      document.removeEventListener('visibilitychange', handleVisibility);
      stopBirthdayMusic();
      stopGardenMusic();
    };
  }, []);

  // Support browser back/forward or manually edited hashes (ignoring others).
  useEffect(() => {
    const handleHashChange = () => {
      const candidate = window.location.hash.replace(/^#\/?/, '').toLowerCase();
      if (!isStageId(candidate)) return;
      const previous = stageRef.current;
      if (candidate === previous) return;
      if (previous === 'birthday') stopBirthdayMusic();
      pauseAllMedia();
      playSfx(candidate === 'birthday' ? 'sparkle' : 'stageWhoosh');
      if (candidate === 'birthday') {
        // Hash edits are not a click gesture; if the browser blocks playback
        // the birthday console offers its one-tap activation control.
        birthdayEntryCue.current = 'sparkle';
        void startBirthdayMusic();
        setEntryVeil((value) => value + 1);
      }
      setStage(candidate);
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  // The warm veil only lives for its 1.9 s bloom; remove it from the DOM
  // afterwards so no invisible full-screen layer lingers over the stage.
  useEffect(() => {
    if (!entryVeil) return;
    const timer = window.setTimeout(() => setEntryVeil(0), reduced ? 0 : 2000);
    return () => window.clearTimeout(timer);
  }, [entryVeil, reduced]);

  // Update the document title and move focus to the stage for keyboard / AT users.
  useEffect(() => {
    document.title = activeStage.title;
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    mainRef.current?.focus({ preventScroll: true });
  }, [activeStage]);

  const goToStage = useCallback(
    (next: StageId, sound: 'sparkle' | 'whoosh' | null) => {
      const hash = hashForStage(next);
      if (window.location.hash !== hash) window.history.replaceState(null, '', hash);
      const leavingGarden = stageRef.current === 'garden' && next !== 'garden';
      if (stageRef.current === 'birthday' && next !== 'birthday') stopBirthdayMusic();
      if (leavingGarden) fadeOutGardenMusic(800);
      if (next !== 'birthday') setEntryVeil(0);
      if (next !== 'garden') pauseAllMedia(leavingGarden ? getGardenMusicElement() : undefined);
      if (sound === 'sparkle') {
        birthdayEntryCue.current = 'sparkle';
        playSfx('sparkle');
        void startBirthdayMusic();
        setEntryVeil((value) => value + 1);
      } else if (sound === 'whoosh') {
        playSfx('stageWhoosh');
      }
      setStage(next);
      window.scrollTo(0, 0);
    },
    []
  );

  const navigate = useCallback(
    (next: StageId) => {
      if (next === stageRef.current) {
        window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
        return;
      }
      // Entering the birthday page from the nav also starts the tune and gets
      // the sparkling entrance; every other stage change gets a soft whoosh.
      const sound = next === 'birthday' ? 'sparkle' : 'whoosh';
      goToStage(next, sound);
    },
    [goToStage, reduced]
  );

  /** Enter button on Cinematic Intro: starts soothing garden music
   *  synchronously inside the click gesture and opens the preloaded garden. */
  const enterGarden = useCallback(() => {
    void startGardenMusic();
    navigate('garden');
  }, [navigate]);

  /**
   * Chapter 7 → Next climax. Runs synchronously inside the click so the
   * browser's user gesture lets the birthday tune start immediately:
   * 1. narration stops, 2. cinematic transition sound, 3. birthday tune
   * starts, 4. the stage transitions into the scrapbook reveal with a veil.
   */
  const enterBirthday = useCallback(() => {
    // goToStage pauses every registered media element first, which stops the
    // Chapter 7 narration immediately; the tune starts just after it.
    birthdayEntryCue.current = 'climax';
    goToStage('birthday', null);
    // Warm bloom over the slower scrapbook reveal (skipped for reduced motion).
    setEntryVeil((value) => value + 1);
    playSfx('chapterTransition'); // climax sound, matched to the reveal
    void startBirthdayMusic(); // called synchronously inside the click gesture
  }, [goToStage]);

  const handleSkipToContent = (event: ReactMouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    mainRef.current?.focus({ preventScroll: false });
    mainRef.current?.scrollIntoView({ block: 'start' });
  };

  const stageTransition = reduced
    ? { duration: 0 }
    : { duration: 0.5, ease: [0.22, 1, 0.36, 1] as [number, number, number, number] };
  const birthdayEntry = stage === 'birthday';

  return (
    <div className="relative min-h-dvh overflow-x-clip bg-paper text-ink selection:bg-dusty/45 selection:text-ink">
      <a href="#main-content" onClick={handleSkipToContent} className="skip-link">
        Skip to main content
      </a>

      {/* Warm scrapbook paper backdrop + floating dust + film grain */}
      <div aria-hidden="true" className="world-bg pointer-events-none fixed inset-0 z-0" />
      <AmbientParticlesCanvas className="pointer-events-none fixed inset-0 z-0 opacity-80" />
      <div aria-hidden="true" className="grain-overlay" />

      {/* Polite stage announcement for assistive technology */}
      <p className="sr-only" role="status" aria-live="polite">
        {activeStage.label} section.
      </p>

      {stage !== 'opening' && stage !== 'garden' ? <ExperienceNav current={stage} onNavigate={navigate} /> : null}

      <main
        id="main-content"
        ref={mainRef}
        tabIndex={-1}
        className="relative z-10 focus:outline-none"
      >
        {/* Keep the real Garden WebGL scene mounted & pre-warmed behind the
            Cinematic Intro so clicking Enter reveals it instantaneously with
            zero loading screen, spinner, or blank frame. Cleanly unmounts once
            the visitor moves on to Chapter 01 or any later stage. */}
        {stage === 'opening' || stage === 'garden' ? (
          <GardenSection
            active={stage === 'garden'}
            onContinue={() => navigate('story')}
          />
        ) : null}

        <AnimatePresence mode="wait" initial={false}>
          {stage !== 'garden' ? (
            <motion.div
              key={stage}
              initial={reduced ? false : birthdayEntry ? { opacity: 0, scale: 0.985, y: 18 } : { opacity: 0 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, transition: { duration: reduced ? 0 : 0.28, ease: 'easeIn' } }}
              transition={
                reduced
                  ? { duration: 0 }
                  : birthdayEntry
                    ? { duration: 0.85, ease: [0.22, 1, 0.36, 1] }
                    : stageTransition
              }
              className={stage === 'opening' ? 'relative z-30 bg-paper' : undefined}
            >
              {stage === 'opening' ? <CinematicOpening onBegin={enterGarden} /> : null}
              {stage === 'story' ? <StorySection onEnterBirthday={enterBirthday} /> : null}
              {stage === 'birthday' ? (
                <BirthdayRevealSection
                  onContinue={() => navigate('before-after')}
                  entranceCue={birthdayEntryCue.current}
                />
              ) : null}
              {stage === 'before-after' ? (
                <BeforeAfterSection onContinue={() => navigate('collection')} />
              ) : null}
              {stage === 'collection' ? (
                <CollectionSection onContinue={() => navigate('video')} />
              ) : null}
              {stage === 'video' ? (
                <FinalVideoSection
                  onContinue={() => navigate('closing')}
                  onBackToCollection={() => navigate('collection')}
                />
              ) : null}
              {stage === 'closing' ? (
                <ClosingSection
                  onReplay={() => navigate('opening')}
                  onBackToCollection={() => navigate('collection')}
                />
              ) : null}
            </motion.div>
          ) : null}
        </AnimatePresence>
      </main>

      {/* Warm cinematic veil that blooms over the stage transition into the birthday page */}
      {birthdayEntry && entryVeil > 0 && !reduced ? (
        <div key={entryVeil} aria-hidden="true" className="birthday-entry-veil" />
      ) : null}
    </div>
  );
}
