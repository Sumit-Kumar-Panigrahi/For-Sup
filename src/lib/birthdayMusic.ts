import { useSyncExternalStore } from 'react';
import { MEDIA } from '../config/media';
import { pauseOthers, registerMedia } from './audioBus';
import { clamp } from './format';

/**
 * Birthday music controller (single shared instance).
 * -----------------------------------------------------------
 * The birthday tune is the climax of the story, so it is owned by a tiny
 * module-level controller rather than by a component:
 *
 * - `startBirthdayMusic()` is called synchronously from the Chapter 7 → Next
 *   click, which means the browser still sees a user gesture and lets the
 *   music begin. It is idempotent: calling it again never restarts the tune.
 * - The tune loops continuously and is independent of React re-renders, so
 *   interacting with the cake, candles or camera never interrupts it.
 * - It registers with the media bus so any other media that starts pauses it
 *   (narration and birthday music can never play together), and `stop()` is
 *   called when the birthday page unmounts.
 * - If playback is blocked or the file is missing, the state reports it
 *   honestly so the UI can offer a single activation control instead of
 *   pretending the music is playing.
 */

export type BirthdayMusicStatus = 'idle' | 'loading' | 'playing' | 'blocked' | 'missing';

export interface BirthdayMusicState {
  status: BirthdayMusicStatus;
  muted: boolean;
  volume: number;
  /** Convenience flag: the element is actually playing (even if muted). */
  isPlaying: boolean;
}

const DEFAULT_VOLUME = 0.55;
const FADE_IN_MS = 1400;

let audio: HTMLAudioElement | null = null;
let listeners = new Set<() => void>();
let fadeFrame: number | null = null;
let missing = false;

let state: BirthdayMusicState = {
  // Starts as "loading" so a direct visit to the birthday page never flashes
  // a manual activation prompt before the mount effect has tried to play.
  status: 'loading',
  muted: false,
  volume: DEFAULT_VOLUME,
  isPlaying: false,
};

function emit(next: Partial<BirthdayMusicState>): void {
  const merged = { ...state, ...next };
  if (
    merged.status === state.status &&
    merged.muted === state.muted &&
    merged.volume === state.volume &&
    merged.isPlaying === state.isPlaying
  ) {
    return;
  }
  state = merged;
  listeners.forEach((listener) => listener());
}

function targetVolume(): number {
  return state.muted ? 0 : state.volume;
}

function cancelFade(): void {
  if (fadeFrame !== null && typeof cancelAnimationFrame === 'function') {
    cancelAnimationFrame(fadeFrame);
  }
  fadeFrame = null;
}

function applyVolume(): void {
  if (!audio) return;
  audio.muted = state.muted;
  if (fadeFrame === null) audio.volume = clamp(targetVolume(), 0, 1);
}

function fadeToTarget(): void {
  if (!audio || fadeFrame !== null) return;
  const element = audio;
  const startedAt = performance.now();
  const from = element.volume;
  const step = (now: number) => {
    if (!audio || audio !== element) {
      fadeFrame = null;
      return;
    }
    const progress = Math.min(1, (now - startedAt) / FADE_IN_MS);
    const eased = 1 - (1 - progress) * (1 - progress);
    const to = targetVolume();
    element.volume = clamp(from + (to - from) * eased, 0, 1);
    if (progress < 1) {
      fadeFrame = requestAnimationFrame(step);
    } else {
      fadeFrame = null;
      element.volume = to;
    }
  };
  fadeFrame = requestAnimationFrame(step);
}

function ensureAudio(): HTMLAudioElement {
  if (audio) return audio;

  const element = new Audio();
  element.preload = 'auto';
  element.loop = true;
  element.muted = state.muted;
  element.volume = state.muted ? 0 : state.volume;
  element.src = MEDIA.audio.birthdayTune;

  element.addEventListener('playing', () => {
    if (missing) return;
    emit({ status: 'playing', isPlaying: true });
    fadeToTarget();
  });
  element.addEventListener('pause', () => {
    cancelFade();
    emit({ status: missing ? 'missing' : 'idle', isPlaying: false });
  });
  element.addEventListener('error', () => {
    missing = true;
    cancelFade();
    emit({ status: 'missing', isPlaying: false });
  });

  audio = element;
  // Register with the shared media bus: starting any other media (narration,
  // video, ambience) pauses the tune, so two soundtracks never overlap.
  registerMedia(element);
  return element;
}

/** Preload the tune quietly so the Chapter 7 → Next click starts it instantly. */
export function primeBirthdayMusic(): void {
  if (typeof window === 'undefined' || missing) return;
  ensureAudio();
}

/**
 * Start (or resume) the birthday tune. Safe to call from a click handler and
 * from a mount effect: an already-playing tune is never restarted.
 */
export function startBirthdayMusic(): Promise<boolean> {
  if (typeof window === 'undefined') return Promise.resolve(false);
  if (missing) {
    emit({ status: 'missing', isPlaying: false });
    return Promise.resolve(false);
  }

  const element = ensureAudio();
  if (!element.paused && !element.ended) {
    // Already playing (or starting): never restart the tune.
    return Promise.resolve(true);
  }

  // Pause narration / any other registered media before the music begins.
  pauseOthers(element);
  element.muted = state.muted;
  if (element.paused) {
    // Begin from silence and bloom in, so it never clashes with the transition.
    element.volume = 0;
    cancelFade();
  }
  if (state.status !== 'playing') emit({ status: 'loading' });

  let attempt: Promise<void>;
  try {
    attempt = element.play();
  } catch {
    emit({ status: 'blocked', isPlaying: false });
    return Promise.resolve(false);
  }

  return attempt
    .then(() => {
      emit({ status: 'playing', isPlaying: true });
      fadeToTarget();
      return true;
    })
    .catch(() => {
      if (element.error) {
        missing = true;
        emit({ status: 'missing', isPlaying: false });
      } else {
        // Almost always NotAllowedError (autoplay blocked before a gesture).
        emit({ status: 'blocked', isPlaying: false });
      }
      return false;
    });
}

/** Stop and rewind (used when leaving the birthday stage). */
export function stopBirthdayMusic(): void {
  cancelFade();
  if (audio) {
    audio.pause();
    try {
      audio.currentTime = 0;
    } catch {
      // Ignore seek errors before metadata is available.
    }
    audio.volume = 0;
  }
  emit({ status: missing ? 'missing' : 'idle', isPlaying: false });
}

export function toggleBirthdayMusicMute(): void {
  const next = !state.muted;
  emit({ muted: next });
  applyVolume();
}

export function setBirthdayMusicVolume(next: number): void {
  const clamped = clamp(next, 0, 1);
  // Moving the slider up from zero is an explicit request to hear the tune.
  emit({ volume: clamped, muted: clamped === 0 ? state.muted : false });
  applyVolume();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot(): BirthdayMusicState {
  return state;
}

/** React binding for the shared birthday music state. */
export function useBirthdayMusic(): BirthdayMusicState {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}

/** Read-only access for tests/diagnostics. */
export function getBirthdayMusicSnapshot(): BirthdayMusicState {
  return state;
}
