import { clamp } from '../lib/format';
import type { FireworksPalette } from './shared';

export type { FireworksPalette };

/**
 * Fireworks Night soundscape — Web Audio synthesis.
 * -----------------------------------------------------------------------
 * The project ships no recorded fireworks sounds (the existing `sfx/*.wav`
 * files are short synthesised interface ticks, not recordings). Everything
 * below is therefore synthesised locally with the Web Audio API and kept at
 * a restrained, balanced level:
 *
 *   - rocket launch whoosh + faint rising whistle
 *   - deep explosion boom + filtered noise body + airy tail
 *   - sparkling / crackling particle grains spread around each burst
 *   - occasional soft, low-passed distant bursts
 *   - very quiet night-air ambience bed
 *   - a gentle rising pentatonic shimmer while the photo assembles
 *
 * They are convincing approximations, NOT claimed to be realistic recordings.
 * Recorded assets can replace them later (see README / final report).
 *
 * Audio rules preserved from the rest of the site:
 *   - Nothing is created or resumed until the visitor clicks Continue
 *     (`unlockFireworksAudio()` is called synchronously in that gesture).
 *   - One shared AudioContext + master gain; one engine per visit.
 *   - Everything is faded out and stopped before leaving; the context is
 *     suspended after the fade and closed with the app.
 */

export interface FireworksSoundSink {
  startAmbience(): void;
  rocketLaunch(pan: number, power: number): void;
  explosion(pan: number, power: number, palette: FireworksPalette): void;
  crackle(pan: number, power: number, delay?: number): void;
  distantBurst(pan: number, power: number): void;
  shimmer(durationSeconds?: number): void;
  fadeOut(seconds: number): void;
  dispose(): void;
}

const MASTER_LEVEL = 0.62;
const SHIMMER_SCALE = [587.33, 659.25, 739.99, 880.0, 987.77, 1174.66, 1318.51, 1479.98, 1760.0, 1975.53, 2349.32];

let sharedCtx: AudioContext | null = null;
let sharedMaster: GainNode | null = null;
let sessionToken = 0;

function getAudioCtor(): typeof AudioContext | null {
  if (typeof window === 'undefined') return null;
  const w = window as typeof window & { webkitAudioContext?: typeof AudioContext };
  return w.AudioContext ?? w.webkitAudioContext ?? null;
}

function ensureShared(): { ctx: AudioContext; master: GainNode } | null {
  const Ctor = getAudioCtor();
  if (!Ctor) return null;
  if (!sharedCtx || sharedCtx.state === 'closed') {
    sharedCtx = new Ctor();
    sharedMaster = sharedCtx.createGain();
    sharedMaster.gain.value = MASTER_LEVEL;
    sharedMaster.connect(sharedCtx.destination);
  }
  if (!sharedMaster) {
    sharedMaster = sharedCtx.createGain();
    sharedMaster.gain.value = MASTER_LEVEL;
    sharedMaster.connect(sharedCtx.destination);
  }
  return { ctx: sharedCtx, master: sharedMaster };
}

/**
 * Call synchronously from a click/keydown gesture. Creates the shared
 * AudioContext and resumes it so scheduled sounds can play immediately.
 */
export function unlockFireworksAudio(): boolean {
  const shared = ensureShared();
  if (!shared) return false;
  if (shared.ctx.state === 'suspended') {
    void shared.ctx.resume().catch(() => {
      // Playback blocked: the experience continues silently.
    });
  }
  return true;
}

/** Release the shared AudioContext when the app itself unmounts. */
export function shutdownFireworksAudio(): void {
  const ctx = sharedCtx;
  sharedCtx = null;
  sharedMaster = null;
  sessionToken += 1;
  if (ctx && ctx.state !== 'closed') {
    try {
      void ctx.close().catch(() => {});
    } catch {
      // Already closing.
    }
  }
}

interface Ready {
  ctx: AudioContext;
  bus: GainNode;
  now: number;
}

interface NoiseOptions {
  t0: number;
  dur: number;
  gain: number;
  attack?: number;
  filter: BiquadFilterType;
  f0: number;
  f1?: number;
  q?: number;
  pan?: number;
}

interface ToneOptions {
  t0: number;
  dur: number;
  gain: number;
  f0: number;
  f1?: number;
  type?: OscillatorType;
  attack?: number;
  pan?: number;
  glide?: number;
}

/** Per-visit sound engine. Reusable after dispose() (StrictMode-safe). */
export class FireworksSoundEngine implements FireworksSoundSink {
  private bus: GainNode | null = null;
  private started = false;
  private ambienceGain: GainNode | null = null;
  private ambienceNodes: AudioScheduledSourceNode[] = [];
  private active = new Set<AudioScheduledSourceNode>();
  private noise: AudioBuffer | null = null;
  private noiseOwner: AudioContext | null = null;
  private fadeTimer: number | null = null;
  private disposed = false;

  private ready(): Ready | null {
    const shared = ensureShared();
    if (!shared) return null;
    const { ctx, master } = shared;
    if (ctx.state !== 'running') return null;
    if (!this.bus || this.bus.context !== ctx) {
      this.bus = ctx.createGain();
      this.bus.gain.value = 1;
      this.bus.connect(master);
    }
    return { ctx, bus: this.bus, now: ctx.currentTime };
  }

  private noiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noise && this.noiseOwner === ctx) return this.noise;
    const seconds = 3;
    const buffer = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
    this.noise = buffer;
    this.noiseOwner = ctx;
    return buffer;
  }

  private track<T extends AudioScheduledSourceNode>(node: T, stopAt: number, startAt: number): void {
    this.active.add(node);
    node.onended = () => {
      this.active.delete(node);
      try {
        node.disconnect();
      } catch {
        // Already disconnected.
      }
    };
    node.start(startAt);
    node.stop(stopAt);
  }

  private connectPanned(ctx: AudioContext, source: AudioNode, bus: AudioNode, pan: number): void {
    if (typeof ctx.createStereoPanner === 'function') {
      const panner = ctx.createStereoPanner();
      panner.pan.value = clamp(pan, -1, 1);
      source.connect(panner);
      panner.connect(bus);
    } else {
      source.connect(bus);
    }
  }

  private noiseBurst(r: Ready, options: NoiseOptions): void {
    const { ctx, bus } = r;
    const { t0, dur } = options;
    if (dur <= 0.01 || t0 > r.now + 12) return;

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer(ctx);
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = options.filter;
    filter.Q.value = options.q ?? 0.7;
    filter.frequency.setValueAtTime(Math.max(20, options.f0), t0);
    if (options.f1 !== undefined) {
      filter.frequency.exponentialRampToValueAtTime(Math.max(20, options.f1), t0 + dur);
    }

    const gain = ctx.createGain();
    const peak = Math.max(0.0002, options.gain);
    const attack = Math.min(Math.max(0.004, options.attack ?? 0.01), dur * 0.5);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(peak, t0 + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

    src.connect(filter);
    filter.connect(gain);
    this.connectPanned(ctx, gain, bus, options.pan ?? 0);
    this.track(src, t0 + dur + 0.06, t0);
  }

  private tone(r: Ready, options: ToneOptions): void {
    const { ctx, bus } = r;
    const { t0, dur, gain: level } = options;
    if (dur <= 0.01 || t0 > r.now + 12) return;

    const osc = ctx.createOscillator();
    osc.type = options.type ?? 'sine';
    osc.frequency.setValueAtTime(Math.max(10, options.f0), t0);
    if (options.f1 !== undefined) {
      const glideAt = t0 + dur * (options.glide ?? 0.7);
      osc.frequency.exponentialRampToValueAtTime(Math.max(10, options.f1), glideAt);
    }

    const gain = ctx.createGain();
    const peak = Math.max(0.0002, level);
    const attack = Math.min(Math.max(0.004, options.attack ?? 0.008), dur * 0.5);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(peak, t0 + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

    osc.connect(gain);
    this.connectPanned(ctx, gain, bus, options.pan ?? 0);
    this.track(osc, t0 + dur + 0.06, t0);
  }

  /** Very quiet night-air bed: low wind-like noise with a slow swell. */
  startAmbience(): void {
    this.disposed = false;
    const shared = ensureShared();
    if (!shared) return;
    if (shared.ctx.state !== 'running') {
      void shared.ctx
        .resume()
        .then(() => {
          if (!this.disposed) this.startAmbience();
        })
        .catch(() => {
          // Blocked until a later gesture.
        });
      return;
    }
    if (this.started && this.ambienceGain && this.bus) return;
    const r = this.ready();
    if (!r) return;

    this.started = true;
    this.disposed = false;
    sessionToken += 1;
    if (this.fadeTimer !== null) {
      window.clearTimeout(this.fadeTimer);
      this.fadeTimer = null;
    }
    if (this.bus) this.bus.gain.value = 1;

    const { ctx, bus, now } = r;
    const bed = ctx.createGain();
    bed.gain.value = 0.0001;
    bed.connect(bus);
    bed.gain.exponentialRampToValueAtTime(0.06, now + 3.2);
    this.ambienceGain = bed;

    const noise = this.noiseBuffer(ctx);

    // Low, soft night air.
    const air = ctx.createBufferSource();
    air.buffer = noise;
    air.loop = true;
    const airFilter = ctx.createBiquadFilter();
    airFilter.type = 'lowpass';
    airFilter.frequency.value = 360;
    airFilter.Q.value = 0.35;
    const airGain = ctx.createGain();
    airGain.gain.value = 0.72;
    air.connect(airFilter);
    airFilter.connect(airGain);
    airGain.connect(bed);

    // Slow breathing LFO on the bed gain.
    const lfo = ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = 0.08;
    const lfoDepth = ctx.createGain();
    lfoDepth.gain.value = 0.016;
    lfo.connect(lfoDepth);
    lfoDepth.connect(bed.gain);

    // Faint upper-air hush.
    const hush = ctx.createBufferSource();
    hush.buffer = noise;
    hush.loop = true;
    const hushFilter = ctx.createBiquadFilter();
    hushFilter.type = 'bandpass';
    hushFilter.frequency.value = 980;
    hushFilter.Q.value = 0.45;
    const hushGain = ctx.createGain();
    hushGain.gain.value = 0.06;
    hush.connect(hushFilter);
    hushFilter.connect(hushGain);
    hushGain.connect(bed);

    for (const node of [air, lfo, hush]) {
      this.ambienceNodes.push(node);
      this.active.add(node);
      node.onended = () => this.active.delete(node);
      node.start(now);
    }
  }

  /** Ascending filtered whoosh + soft whistle as a rocket climbs. */
  rocketLaunch(pan: number, power: number): void {
    const r = this.ready();
    if (!r) return;
    const p = clamp(power, 0.35, 1.3);
    const t = r.now + 0.01;
    this.noiseBurst(r, {
      t0: t,
      dur: 1.22,
      gain: 0.075 * p,
      attack: 0.2,
      filter: 'bandpass',
      f0: 340,
      f1: 1550,
      q: 1.15,
      pan,
    });
    this.noiseBurst(r, {
      t0: t,
      dur: 1.3,
      gain: 0.055 * p,
      attack: 0.1,
      filter: 'lowpass',
      f0: 150,
      f1: 260,
      q: 0.5,
      pan: pan * 0.6,
    });
    this.tone(r, {
      t0: t + 0.05,
      dur: 1.12,
      gain: 0.011 * p,
      f0: 560,
      f1: 1380,
      attack: 0.34,
      pan,
      glide: 0.85,
    });
  }

  /** Deep boom + noise body + soft tail + sparkling crackle. */
  explosion(pan: number, power: number, palette: FireworksPalette): void {
    const r = this.ready();
    if (!r) return;
    const p = clamp(power, 0.3, 1.35);
    const t = r.now + 0.01;
    const soft = palette === 'rose' ? 0.86 : 1;
    const cracklePower = palette === 'rose' ? 0.8 : palette === 'champagne' ? 1.15 : 1;

    // Sub-bass thump.
    this.tone(r, {
      t0: t,
      dur: 0.82,
      gain: 0.36 * p,
      f0: 98,
      f1: 37,
      attack: 0.012,
      pan: pan * 0.75,
      glide: 0.55,
    });
    this.tone(r, {
      t0: t,
      dur: 0.95,
      gain: 0.17 * p,
      f0: 64,
      f1: 31,
      type: 'triangle',
      attack: 0.01,
      pan: pan * 0.6,
      glide: 0.6,
    });

    // Low-passed noise body of the burst.
    this.noiseBurst(r, {
      t0: t,
      dur: 0.95,
      gain: 0.27 * p * soft,
      attack: 0.008,
      filter: 'lowpass',
      f0: 1500,
      f1: 220,
      q: 0.6,
      pan,
    });

    // Initial crack/snap.
    this.noiseBurst(r, {
      t0: t,
      dur: 0.24,
      gain: 0.14 * p * soft,
      attack: 0.004,
      filter: 'bandpass',
      f0: 1900,
      f1: 720,
      q: 0.85,
      pan,
    });

    // Airy sparkling tail (brighter for gold/champagne/white).
    this.noiseBurst(r, {
      t0: t + 0.04,
      dur: 1.25,
      gain: 0.032 * p * (palette === 'rose' ? 0.65 : 1),
      attack: 0.06,
      filter: 'highpass',
      f0: 3200,
      f1: 4600,
      q: 0.4,
      pan: pan * 0.9,
    });

    this.crackle(pan, p * cracklePower, 0.16 + Math.random() * 0.08);
  }

  /** Many tiny high, bright grains — the falling sparkle / crackle. */
  crackle(pan: number, power: number, delay = 0.15): void {
    const r = this.ready();
    if (!r) return;
    const p = clamp(power, 0.25, 1.4);
    const grains = 12 + Math.floor(Math.random() * 8);
    const spread = 1.05 + Math.random() * 0.6;
    const base = r.now + delay;
    for (let i = 0; i < grains; i += 1) {
      const at = base + (i / grains) * spread + Math.random() * 0.07;
      const dur = 0.022 + Math.random() * 0.04;
      const gain = (0.02 + Math.random() * 0.038) * p * (1 - 0.35 * (i / grains));
      this.noiseBurst(r, {
        t0: at,
        dur,
        gain,
        attack: 0.003,
        filter: 'bandpass',
        f0: 2200 + Math.random() * 2800,
        q: 1.1,
        pan: pan + (Math.random() - 0.5) * 0.35,
      });
    }
  }

  /** Soft, low-passed rumble for fireworks far away at the edges of the sky. */
  distantBurst(pan: number, power: number): void {
    const r = this.ready();
    if (!r) return;
    const p = clamp(power, 0.25, 1.2);
    const t = r.now + 0.02;
    this.tone(r, {
      t0: t,
      dur: 1.0,
      gain: 0.1 * p,
      f0: 66,
      f1: 30,
      attack: 0.035,
      pan: pan * 0.8,
      glide: 0.65,
    });
    this.noiseBurst(r, {
      t0: t,
      dur: 1.55,
      gain: 0.085 * p,
      attack: 0.16,
      filter: 'lowpass',
      f0: 250,
      f1: 110,
      q: 0.45,
      pan,
    });
    this.crackle(pan, p * 0.35, 0.45);
  }

  /** Soft ascending bells + airy swell while the photograph assembles. */
  shimmer(durationSeconds = 6): void {
    const r = this.ready();
    if (!r) return;
    const { ctx, bus, now } = r;
    const duration = clamp(durationSeconds, 2, 14);
    const start = now + 0.12;

    // Airy rise.
    this.noiseBurst(r, {
      t0: start,
      dur: duration * 0.92,
      gain: 0.03,
      attack: duration * 0.42,
      filter: 'highpass',
      f0: 1900,
      f1: 5400,
      q: 0.4,
      pan: 0,
    });
    this.noiseBurst(r, {
      t0: start,
      dur: duration * 0.85,
      gain: 0.02,
      attack: duration * 0.35,
      filter: 'bandpass',
      f0: 900,
      f1: 2400,
      q: 0.7,
      pan: 0,
    });

    // Warm pad drone underneath.
    [146.83, 220.0, 293.66].forEach((freq, index) => {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      const gain = ctx.createGain();
      const peak = 0.018 - index * 0.004;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(peak, start + duration * 0.35);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      osc.connect(gain);
      this.connectPanned(ctx, gain, bus, (index - 1) * 0.25);
      this.track(osc, start + duration + 0.1, start);
    });

    // Gentle, mostly stepwise pentatonic bell sequence.
    const notes = 22;
    let index = 2;
    for (let i = 0; i < notes; i += 1) {
      const progress = i / (notes - 1);
      index = clamp(index + Math.round((Math.random() - 0.36) * 2.4), 0, SHIMMER_SCALE.length - 1);
      const freq = SHIMMER_SCALE[index];
      const at = start + 0.15 + Math.pow(progress, 0.88) * duration * 0.76 + Math.random() * 0.08;
      const decay = 1.5 + Math.random() * 0.9;
      const level = (0.05 - progress * 0.022) * (0.8 + Math.random() * 0.4);
      const pan = (Math.random() - 0.5) * 1.1;

      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, at);
      const partial = ctx.createOscillator();
      partial.type = 'sine';
      partial.frequency.setValueAtTime(freq * 2.006, at);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, at);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.0004, level), at + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + decay);

      const partialGain = ctx.createGain();
      partialGain.gain.value = 0.26;

      osc.connect(gain);
      partial.connect(partialGain);
      partialGain.connect(gain);
      this.connectPanned(ctx, gain, bus, pan);
      this.track(osc, at + decay + 0.08, at);
      this.track(partial, at + decay + 0.08, at);
    }
  }

  private stopAmbience(fadeSeconds: number): void {
    const nodes = this.ambienceNodes;
    const gain = this.ambienceGain;
    this.ambienceNodes = [];
    this.ambienceGain = null;
    this.started = false;
    if (!gain) return;
    const ctx = gain.context;
    const now = ctx.currentTime;
    const fade = Math.max(0.05, fadeSeconds);
    try {
      gain.gain.cancelScheduledValues(now);
      gain.gain.setValueAtTime(Math.max(0.0001, gain.gain.value), now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + fade);
    } catch {
      // Ignore scheduling issues on a closing context.
    }
    const stopAt = (fade + 0.1) * 1000;
    window.setTimeout(() => {
      for (const node of nodes) {
        try {
          node.stop();
        } catch {
          // Already stopped.
        }
        try {
          node.disconnect();
        } catch {
          // Already disconnected.
        }
        this.active.delete(node);
      }
      try {
        gain.disconnect();
      } catch {
        // Already disconnected.
      }
    }, stopAt);
  }

  /** Fade the whole visit to silence, then suspend the shared context. */
  fadeOut(seconds: number): void {
    const fade = Math.max(0.05, seconds);
    const shared = sharedCtx ? ensureShared() : null;
    if (shared && this.bus && this.bus.context === shared.ctx) {
      const now = shared.ctx.currentTime;
      try {
        this.bus.gain.cancelScheduledValues(now);
        this.bus.gain.setValueAtTime(Math.max(0.0001, this.bus.gain.value), now);
        this.bus.gain.exponentialRampToValueAtTime(0.0001, now + fade);
      } catch {
        // Ignore.
      }
    }
    this.stopAmbience(fade);
    const token = sessionToken;
    const ctxRef = shared?.ctx ?? null;
    if (this.fadeTimer !== null) window.clearTimeout(this.fadeTimer);
    this.fadeTimer = window.setTimeout(() => {
      this.fadeTimer = null;
      if (token === sessionToken && ctxRef && sharedCtx === ctxRef && ctxRef.state === 'running') {
        void ctxRef.suspend().catch(() => {});
      }
    }, (fade + 0.12) * 1000);
  }

  /** Immediate teardown when the stage unmounts (idempotent, reusable). */
  dispose(): void {
    this.disposed = true;
    // A pending fadeOut timer is deliberately left running: it suspends the
    // shared AudioContext a few milliseconds after this teardown. Without a
    // pending fade, suspend right away so no idle context is left running.
    const pendingFade = this.fadeTimer !== null;
    this.ambienceNodes.forEach((node) => {
      try {
        node.stop();
      } catch {
        // Already stopped.
      }
    });
    this.ambienceNodes = [];
    this.started = false;
    if (this.ambienceGain) {
      try {
        this.ambienceGain.disconnect();
      } catch {
        // Ignore.
      }
      this.ambienceGain = null;
    }
    this.active.forEach((node) => {
      try {
        node.onended = null;
        node.stop();
      } catch {
        // Already stopped.
      }
      try {
        node.disconnect();
      } catch {
        // Ignore.
      }
    });
    this.active.clear();
    if (this.bus) {
      try {
        this.bus.disconnect();
      } catch {
        // Ignore.
      }
      this.bus = null;
    }
    if (!pendingFade && sharedCtx && sharedCtx.state === 'running') {
      void sharedCtx.suspend().catch(() => {});
    }
  }
}
