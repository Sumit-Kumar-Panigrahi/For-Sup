import { MEDIA } from '../config/media';
import { pauseOthers, registerMedia } from './audioBus';
import { clamp } from './format';

/**
 * Soothing Garden Background Music controller (single shared instance).
 * ----------------------------------------------------------------------
 * Uses the user's exact supplied song (`kiss-the-rain.mpeg`):
 * - Started synchronously from the Intro "Enter" click so browsers allow
 *   immediate playback under autoplay rules.
 * - Registered with the global `audioBus`, so narration, birthday music, or
 *   video automatically pause it — never overlapping.
 * - Smooth fade-in (2.4 s) on arrival, seamless loop, and gentle fade-out
 *   (1.1 s) when leaving the garden for Chapter 01.
 */

const TARGET_VOLUME = 0.44;
const FADE_IN_MS = 2400;
const FADE_OUT_MS = 1100;

let audio: HTMLAudioElement | null = null;
let fadeFrame: number | null = null;
let missing = false;

function cancelFade(): void {
  if (fadeFrame !== null && typeof cancelAnimationFrame === 'function') {
    cancelAnimationFrame(fadeFrame);
  }
  fadeFrame = null;
}

function fadeVolume(
  element: HTMLAudioElement,
  to: number,
  durationMs: number,
  onDone?: () => void
): void {
  cancelFade();
  const startedAt = performance.now();
  const from = element.volume;

  const step = (now: number) => {
    if (!audio || audio !== element) {
      fadeFrame = null;
      return;
    }
    const progress = Math.min(1, (now - startedAt) / durationMs);
    // Smooth cubic ease-out for natural, soothing volume bloom/decay.
    const eased = 1 - Math.pow(1 - progress, 3);
    element.volume = clamp(from + (to - from) * eased, 0, 1);

    if (progress < 1) {
      fadeFrame = requestAnimationFrame(step);
    } else {
      fadeFrame = null;
      element.volume = clamp(to, 0, 1);
      onDone?.();
    }
  };

  fadeFrame = requestAnimationFrame(step);
}

function ensureAudio(): HTMLAudioElement {
  if (audio) return audio;

  const element = new Audio();
  element.preload = 'auto';
  element.loop = true;
  element.volume = 0;
  element.src = MEDIA.audio.gardenSong;

  element.addEventListener('error', () => {
    missing = true;
    cancelFade();
  });

  audio = element;
  registerMedia(element);
  return element;
}

/** Quietly warm up the garden ambience while the visitor is on the intro. */
export function primeGardenMusic(): void {
  if (typeof window === 'undefined' || missing) return;
  ensureAudio();
}

/**
 * Start (or smoothly resume) the garden background music.
 * Idempotent: an already-playing track is never restarted.
 */
export function startGardenMusic(): Promise<boolean> {
  if (typeof window === 'undefined' || missing) return Promise.resolve(false);

  const element = ensureAudio();
  if (!element.paused && !element.ended) {
    fadeVolume(element, TARGET_VOLUME, 1200);
    return Promise.resolve(true);
  }

  pauseOthers(element);
  element.volume = 0;
  cancelFade();

  let attempt: Promise<void>;
  try {
    attempt = element.play();
  } catch {
    return Promise.resolve(false);
  }

  return attempt
    .then(() => {
      fadeVolume(element, TARGET_VOLUME, FADE_IN_MS);
      return true;
    })
    .catch(() => {
      if (element.error) missing = true;
      return false;
    });
}

/** Smoothly fade out the garden ambience when leaving for Chapter 01. */
export function fadeOutGardenMusic(durationMs = FADE_OUT_MS): void {
  if (!audio || audio.paused) {
    cancelFade();
    return;
  }
  const element = audio;
  fadeVolume(element, 0, durationMs, () => {
    element.pause();
    try {
      element.currentTime = 0;
    } catch {
      // Ignore seek errors before metadata is ready.
    }
  });
}

/** Expose the underlying element so stage transitions can let it fade out cleanly. */
export function getGardenMusicElement(): HTMLAudioElement | null {
  return audio;
}

/** Immediately stop and reset the garden ambience (e.g. unmount / tab cleanup). */
export function stopGardenMusic(): void {
  cancelFade();
  if (!audio) return;
  audio.pause();
  audio.volume = 0;
  try {
    audio.currentTime = 0;
  } catch {
    // Ignore seek errors before metadata is ready.
  }
}
