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
import { FireworksSection } from './sections/FireworksSection';
import { StorySection } from './sections/StorySection';
import { GardenSection } from './sections/GardenSection';
import { primeGardenAssets } from './garden/preloadGarden';
import { shutdownFireworksAudio, unlockFireworksAudio } from './fireworks/fireworksAudio';
import { preloadFireworksPhoto } from './fireworks/photoData';

/**
 * Root of the experience.
 * Stages, each rendered on demand inside an animated stage transition:
 * opening → garden → fireworks photo reveal → story → birthday →
 * before & after → collection → video → closing.
 *
 * All sound flows through two small coordinators:
 * - `audioBus` / `birthdayMusic` for narration, ambience, video and the tune.
 * - `sfx` for one-at-a-time interface sounds (page turns, the Chapter 7
 *   climax, room openings, the viewer and subtle clicks).
 * The Fireworks Photo Reveal keeps its own Web Audio night soundscape
 * (`src/fireworks/fireworksAudio.ts`), unlocked synchronously from the
 * Garden's Continue click and torn down when the stage unmounts.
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
  /** True for a moment after Garden → Fireworks so the live Garden stays
   *  mounted beneath the incoming night sky for a smooth crossfade. */
  const [holdGarden, setHoldGarden] = useState(false);
  const holdTimerRef = useRef<number | null>(null);
  /** True while the Story mounts from the Fireworks bloom so its default
   *  photo-arrive cue is skipped and only the bloom is heard. */
  const storyFromFireworksRef = useRef(false);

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
    // quietly while the visitor is on the opening screen. Also prefetch the
    // tiny particle dataset for the later Fireworks Photo Reveal so it opens
    // instantly (no loading frame) when Continue is clicked in the Garden.
    const preloadTimer = window.setTimeout(() => {
      primeGardenAssets();
      primeGardenMusic();
      void preloadFireworksPhoto().catch(() => {
        // The Fireworks stage retries on arrival and falls back if needed.
      });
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
      if (holdTimerRef.current !== null) {
        window.clearTimeout(holdTimerRef.current);
        holdTimerRef.current = null;
      }
      document.removeEventListener('visibilitychange', handleVisibility);
      stopSfx();
      stopBirthdayMusic();
      stopGardenMusic();
      shutdownFireworksAudio();
    };
  }, []);

  // If the visitor leaves the Fireworks stage (or its hold window) early by
  // hash edit / browser navigation, release the held Garden immediately.
  useEffect(() => {
    if (stage === 'fireworks') return;
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    setHoldGarden(false);
  }, [stage]);

  // Support browser back/forward or manually edited hashes (ignoring others).
  useEffect(() => {
    const handleHashChange = () => {
      const candidate = window.location.hash.replace(/^#\/?/, '').toLowerCase();
      if (!isStageId(candidate)) return;
      const previous = stageRef.current;
      if (candidate === previous) return;
      storyFromFireworksRef.current = false;
      if (previous === 'birthday') stopBirthdayMusic();
      pauseAllMedia();
      // A manual hash navigation interrupts the Fireworks → Story bloom.
      stopSfx('fireworksToStory');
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
      // A stage change always ends any still-ringing Fireworks → Story bloom
      // cleanly (a new bloom is started right after this call on that path).
      stopSfx('fireworksToStory');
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
      storyFromFireworksRef.current = false;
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
   * Garden → Fireworks Photo Reveal.
   * Runs synchronously inside the Continue click so the shared AudioContext
   * is unlocked for the night soundscape immediately. The Garden stays
   * mounted (fading out beneath the night sky) for ~1.35 s before unmounting,
   * giving an atmospheric crossfade instead of a hard cut or a blank frame.
   */
  const enterFireworks = useCallback(() => {
    unlockFireworksAudio();
    if (holdTimerRef.current !== null) window.clearTimeout(holdTimerRef.current);
    setHoldGarden(true);
    goToStage('fireworks', null);
    holdTimerRef.current = window.setTimeout(() => {
      holdTimerRef.current = null;
      setHoldGarden(false);
    }, 1350);
  }, [goToStage]);

  /**
   * Fireworks → existing Story (called after the fireworks layer has faded).
   * One soft original bloom is the only cue on this path: it replaces the
   * generic stage whoosh and the Story section's own photo-arrive tick. It
   * starts as the Story page fades in and is pre-empted cleanly if the visitor
   * navigates away or starts narration before it ends.
   */
  const enterStoryFromFireworks = useCallback(() => {
    storyFromFireworksRef.current = true;
    goToStage('story', null);
    playSfx('fireworksToStory');
  }, [goToStage]);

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

      {stage !== 'opening' && stage !== 'garden' && stage !== 'fireworks' ? (
        <ExperienceNav current={stage} onNavigate={navigate} />
      ) : null}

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
        {stage === 'opening' || stage === 'garden' || (stage === 'fireworks' && holdGarden) ? (
          <GardenSection
            active={stage === 'garden' || (stage === 'fireworks' && holdGarden)}
            leaving={stage === 'fireworks'}
            onContinue={enterFireworks}
          />
        ) : null}

        {/* Cinematic Fireworks Photo Reveal — fixed full-screen layer above the
            Garden, below the persistent nav / grain. Unmounts (tearing down
            WebGL + audio) as soon as the visitor moves past this stage. */}
        {stage === 'fireworks' ? <FireworksSection onContinue={enterStoryFromFireworks} /> : null}

        <AnimatePresence mode="wait" initial={false}>
          {stage !== 'garden' && stage !== 'fireworks' ? (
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
              {stage === 'story' ? (
                <StorySection
                  onEnterBirthday={enterBirthday}
                  suppressArrivalCue={storyFromFireworksRef.current}
                />
              ) : null}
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
