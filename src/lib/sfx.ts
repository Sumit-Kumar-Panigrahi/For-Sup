import { MEDIA } from '../config/media';
import { clamp } from './format';

/**
 * Central interface-sound manager.
 * -----------------------------------------------------------
 * - One shared channel for every sound effect: a new effect either replaces
 *   the previous one (when it is important enough) or is skipped, so effects
 *   never pile up on top of each other.
 * - Soft priority + cooldown rules keep rapid clicking from turning into a
 *   machine gun, and stop a tiny click from cutting a cinematic sparkle.
 * - Effects are deliberately *not* registered with the media bus: pausing
 *   all media (narration, music, video) must never swallow a page-turn sound,
 *   and a sound effect must never pause narration or birthday music.
 * - Every effect is optional: a missing/failed file silently disables that
 *   one sound.
 */

export type SfxName = keyof typeof MEDIA.audio.sfx;

interface SfxConfig {
  /** Per-sound gain (0–1) before the master effects volume is applied. */
  gain: number;
  /** Higher priority sounds may interrupt lower priority ones. */
  priority: number;
  /** Minimum time between two plays of this sound (ms). */
  cooldown: number;
}

const SFX_CONFIG: Record<SfxName, SfxConfig> = {
  click: { gain: 0.3, priority: 0, cooldown: 110 },
  pageForward: { gain: 0.62, priority: 1, cooldown: 260 },
  pageBack: { gain: 0.56, priority: 1, cooldown: 260 },
  photoArrive: { gain: 0.5, priority: 1, cooldown: 400 },
  bookOpen: { gain: 0.55, priority: 1, cooldown: 400 },
  vinylOpen: { gain: 0.55, priority: 1, cooldown: 400 },
  galleryOpen: { gain: 0.55, priority: 1, cooldown: 400 },
  lightboxOpen: { gain: 0.46, priority: 1, cooldown: 200 },
  lightboxClose: { gain: 0.4, priority: 1, cooldown: 200 },
  candleBlow: { gain: 0.58, priority: 2, cooldown: 350 },
  sparkle: { gain: 0.55, priority: 2, cooldown: 500 },
  stageWhoosh: { gain: 0.5, priority: 2, cooldown: 500 },
  // Cinematic Fireworks → Story transition: one soft bloom, same priority tier
  // as the story climax so a stray click tick cannot cut it off.
  fireworksToStory: { gain: 0.54, priority: 3, cooldown: 900 },
  chapterTransition: { gain: 0.78, priority: 3, cooldown: 1200 },
};

/**
 * How long a playing effect protects itself from lower/equal priority sounds.
 * The climax transition guards the whole stage swap into the birthday page so
 * the reveal's own sparkle cannot stack on top of it, even on a slow device
 * where the incoming page mounts late.
 */
const PROTECT_MS: Record<number, number> = { 0: 380, 1: 320, 2: 620, 3: 1600 };

const players = new Map<SfxName, HTMLAudioElement>();
const unavailable = new Set<SfxName>();
const lastPlayedAt = new Map<SfxName, number>();

let masterVolume = 0.7;
let muted = false;
let active: { name: SfxName; element: HTMLAudioElement; startedAt: number; priority: number } | null = null;
/** Counts dedicated (non-click) effects that actually started, used to pair a
 *  click with the specific sound it triggered. */
let specificPlayCount = 0;
let clickListenerInstalled = false;

function ensurePlayer(name: SfxName): HTMLAudioElement | null {
  if (unavailable.has(name)) return null;
  const existing = players.get(name);
  if (existing) return existing;

  const element = new Audio();
  element.preload = 'auto';
  element.src = MEDIA.audio.sfx[name];
  element.addEventListener('error', () => {
    // Missing or unreadable file: disable this one effect, never retry-loop.
    unavailable.add(name);
    players.delete(name);
    if (active?.element === element) active = null;
  });
  element.addEventListener('ended', () => {
    if (active?.element === element) active = null;
  });
  players.set(name, element);
  return element;
}

function applyVolume(element: HTMLAudioElement, name: SfxName): void {
  element.volume = clamp(SFX_CONFIG[name].gain * masterVolume, 0, 1);
}

/** Warm up the most frequently used sounds so the first click is instant. */
export function primeSfx(): void {
  if (typeof window === 'undefined') return;
  (
    [
      'click',
      'pageForward',
      'pageBack',
      'stageWhoosh',
      'fireworksToStory',
      'sparkle',
      'chapterTransition',
    ] as SfxName[]
  ).forEach((name) => {
    ensurePlayer(name);
  });
}

/** Play one interface sound. Returns true when it actually started. */
export function playSfx(name: SfxName): boolean {
  if (typeof window === 'undefined' || muted) return false;
  const config = SFX_CONFIG[name];
  if (!config) return false;

  const now = performance.now();
  const previousAt = lastPlayedAt.get(name) ?? -Infinity;
  if (now - previousAt < config.cooldown) return false;

  // Protect a sound that is already playing from being cut too early.
  if (active) {
    const elapsed = now - active.startedAt;
    const stillPlaying = !active.element.paused && !active.element.ended;
    if (stillPlaying) {
      const protect = PROTECT_MS[active.priority] ?? 400;
      if (elapsed < protect && config.priority <= active.priority) return false;
      active.element.pause();
      try {
        active.element.currentTime = 0;
      } catch {
        // Seeking before metadata is ready is harmless for a finished sound.
      }
    }
    active = null;
  }

  const element = ensurePlayer(name);
  if (!element) return false;

  applyVolume(element, name);
  try {
    element.currentTime = 0;
  } catch {
    // Ignore seek errors before metadata is available.
  }

  lastPlayedAt.set(name, now);
  if (name !== 'click') specificPlayCount += 1;

  const startedAt = now;
  active = { name, element, startedAt, priority: config.priority };

  try {
    const result = element.play();
    if (result && typeof result.catch === 'function') {
      result.catch(() => {
        // Blocked or interrupted: effects are optional, so fail quietly.
        if (active?.element === element) active = null;
      });
    }
  } catch {
    active = null;
    return false;
  }
  return true;
}

/**
 * Stop the active interface sound immediately (optionally only when it is
 * `name`), rewinding it so the next play starts cleanly. Used for the
 * Fireworks → Story bloom so it never overlaps narration, navigation or a
 * hidden tab.
 */
export function stopSfx(name?: SfxName): void {
  if (!active) return;
  if (name && active.name !== name) return;
  const { element } = active;
  active = null;
  element.pause();
  try {
    element.currentTime = 0;
  } catch {
    // Ignore seek errors before metadata is ready.
  }
}

export function setSfxMuted(next: boolean): void {
  muted = next;
  if (muted) stopSfx();
}

export function setSfxVolume(next: number): void {
  masterVolume = clamp(next, 0, 1);
  if (active) applyVolume(active.element, active.name);
}

export function getSfxSettings(): { muted: boolean; volume: number } {
  return { muted, volume: masterVolume };
}

/**
 * Subtle click feedback for buttons and links that have no dedicated sound.
 *
 * The capture listener notes how many dedicated effects had started before
 * the click reached its target. React's onClick handlers then run, and the
 * bubble listener compares the count: if the click triggered a page turn,
 * sparkle, etc., the generic tick is skipped. Comparing counts (instead of a
 * short time window) stays accurate even when the main thread is slow, so a
 * click can never produce both a dedicated sound and a tick.
 */
export function installClickFeedback(): () => void {
  if (typeof document === 'undefined' || clickListenerInstalled) return () => {};
  clickListenerInstalled = true;

  const countsBeforeClick = new WeakMap<Event, number>();

  const handleCapture = (event: Event) => {
    countsBeforeClick.set(event, specificPlayCount);
  };

  const handleClick = (event: MouseEvent) => {
    const before = countsBeforeClick.get(event);
    countsBeforeClick.delete(event);
    if (before !== undefined && specificPlayCount !== before) return;

    if (event.button !== 0 || event.defaultPrevented) return;
    const target = event.target instanceof Element ? event.target : null;
    if (!target) return;
    const control = target.closest<HTMLElement>(
      'button, a[href], [role="button"], summary, input[type="range"], input[type="checkbox"]'
    );
    if (!control) return;
    if (control.hasAttribute('disabled') || control.getAttribute('aria-disabled') === 'true') return;
    if (control.dataset.noClickSfx === 'true') return;

    // Dragging a slider is not a button press; skip the tick for range inputs.
    if (control instanceof HTMLInputElement && control.type === 'range') return;

    playSfx('click');
  };

  document.addEventListener('click', handleCapture, true);
  document.addEventListener('click', handleClick);

  return () => {
    document.removeEventListener('click', handleCapture, true);
    document.removeEventListener('click', handleClick);
    clickListenerInstalled = false;
  };
}
