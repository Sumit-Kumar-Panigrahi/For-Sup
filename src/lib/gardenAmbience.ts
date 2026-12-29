/**
 * Peaceful procedural garden soundscape (Web Audio API).
 * ---------------------------------------------------------------------------
 * Adds gentle, natural, ultra-low-volume textures that sit quietly beneath
 * the user's supplied song (`Kiss_the_rain.mpeg`) without ever competing:
 *  - Soft wind breathing through leaves & subtle foliage rustling
 *  - Occasional distant morning birdsong
 *  - Rare delicate wind chime harmonics
 *  - Subtle airy shimmer when "Supriya" appears
 *  - Soft petal breeze during the transition to Chapter 01
 *
 * Completely isolated and cleanly torn down when leaving the garden.
 */

let ctx: AudioContext | null = null;
let masterGain: GainNode | null = null;
let windSource: AudioBufferSourceNode | null = null;
let lfoNode: OscillatorNode | null = null;
let birdsTimer: number | null = null;
let chimeTimer: number | null = null;
let active = false;

const MASTER_LEVEL = 0.14; // Delicate bed beneath Kiss the Rain

function ensureContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!ctx || ctx.state === 'closed') {
    ctx = new AudioCtx();
    masterGain = ctx.createGain();
    masterGain.gain.value = 0;
    masterGain.connect(ctx.destination);
  }
  return ctx;
}

/** Create a soft stereo pink-noise buffer for organic breeze & leaf rustling. */
function createPinkNoiseBuffer(audioCtx: AudioContext, seconds = 4): AudioBuffer {
  const sampleRate = audioCtx.sampleRate;
  const length = sampleRate * seconds;
  const buffer = audioCtx.createBuffer(2, length, sampleRate);

  for (let ch = 0; ch < 2; ch += 1) {
    const data = buffer.getChannelData(ch);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let b3 = 0;
    let b4 = 0;
    let b5 = 0;
    let b6 = 0;
    for (let i = 0; i < length; i += 1) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.969 * b2 + white * 0.153852;
      b3 = 0.8665 * b3 + white * 0.3104856;
      b4 = 0.55 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.016898;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.055;
      b6 = white * 0.115926;
    }
  }
  return buffer;
}

/** Play one soft, distant morning bird chirp. */
function triggerBirdChirp(): void {
  if (!active || !ctx || !masterGain || ctx.state !== 'running') return;
  const now = ctx.currentTime;
  const notes = Math.random() > 0.45 ? 2 : 1;

  for (let i = 0; i < notes; i += 1) {
    const t0 = now + i * (0.14 + Math.random() * 0.08);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const startFreq = 2600 + Math.random() * 900;
    const peakFreq = startFreq + 380 + Math.random() * 420;
    const endFreq = startFreq - 120;

    osc.type = 'sine';
    osc.frequency.setValueAtTime(startFreq, t0);
    osc.frequency.exponentialRampToValueAtTime(peakFreq, t0 + 0.05);
    osc.frequency.exponentialRampToValueAtTime(endFreq, t0 + 0.13);

    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(0.055, t0 + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.14);

    osc.connect(gain);
    gain.connect(masterGain);
    osc.start(t0);
    osc.stop(t0 + 0.16);
  }
}

/** Play one delicate harmonic wind chime note (pentatonic, blends softly). */
function triggerWindChime(): void {
  if (!active || !ctx || !masterGain || ctx.state !== 'running') return;
  const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
  const freq = scale[Math.floor(Math.random() * scale.length)];
  const now = ctx.currentTime;

  const osc = ctx.createOscillator();
  const harmonic = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = 'sine';
  harmonic.type = 'sine';
  osc.frequency.setValueAtTime(freq, now);
  harmonic.frequency.setValueAtTime(freq * 2.0, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.06, now + 0.04);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.8);

  const hGain = ctx.createGain();
  hGain.gain.value = 0.25;

  osc.connect(gain);
  harmonic.connect(hGain);
  hGain.connect(gain);
  gain.connect(masterGain);

  osc.start(now);
  harmonic.start(now);
  osc.stop(now + 2.9);
  harmonic.stop(now + 2.9);
}

function scheduleNextBird(): void {
  if (!active) return;
  birdsTimer = window.setTimeout(() => {
    triggerBirdChirp();
    scheduleNextBird();
  }, 3800 + Math.random() * 4400);
}

function scheduleNextChime(): void {
  if (!active) return;
  chimeTimer = window.setTimeout(() => {
    triggerWindChime();
    scheduleNextChime();
  }, 5500 + Math.random() * 5200);
}

/** Subtle magical shimmer when "Supriya" softly appears. */
export function playGardenNameShimmer(): void {
  const audioCtx = ctx;
  if (!active || !audioCtx || !masterGain || audioCtx.state !== 'running') return;
  const freqs = [659.25, 783.99, 1046.5, 1318.51];
  const base = audioCtx.currentTime;

  freqs.forEach((f, idx) => {
    const t0 = base + idx * 0.14;
    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(f, t0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(0.065, t0 + 0.09);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 2.4);
    osc.connect(g);
    g.connect(masterGain!);
    osc.start(t0);
    osc.stop(t0 + 2.5);
  });
}

/** Delicate airy breeze sound as the flower petal glides across the camera. */
export function playGardenPetalBreeze(): void {
  const audioCtx = ctx;
  if (!active || !audioCtx || !masterGain || audioCtx.state !== 'running') return;
  const now = audioCtx.currentTime;
  const src = audioCtx.createBufferSource();
  src.buffer = createPinkNoiseBuffer(audioCtx, 2.6);

  const filter = audioCtx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.Q.value = 1.4;
  filter.frequency.setValueAtTime(420, now);
  filter.frequency.exponentialRampToValueAtTime(1180, now + 1.1);
  filter.frequency.exponentialRampToValueAtTime(360, now + 2.4);

  const g = audioCtx.createGain();
  g.gain.setValueAtTime(0.0001, now);
  g.gain.exponentialRampToValueAtTime(0.18, now + 0.65);
  g.gain.exponentialRampToValueAtTime(0.0001, now + 2.5);

  src.connect(filter);
  filter.connect(g);
  g.connect(masterGain);
  src.start(now);
  src.stop(now + 2.55);
}

/** Start the peaceful garden breeze, birdsong, and occasional wind chimes. */
export function startGardenAmbience(): void {
  const audioCtx = ensureContext();
  if (!audioCtx || !masterGain || active) return;
  active = true;

  if (audioCtx.state === 'suspended') {
    void audioCtx.resume();
  }

  const now = audioCtx.currentTime;
  masterGain.gain.cancelScheduledValues(now);
  masterGain.gain.setValueAtTime(0.0001, now);
  masterGain.gain.exponentialRampToValueAtTime(MASTER_LEVEL, now + 2.2);

  // Soft wind & foliage rustling bed
  const noise = audioCtx.createBufferSource();
  noise.buffer = createPinkNoiseBuffer(audioCtx, 4);
  noise.loop = true;

  const filter = audioCtx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 520;
  filter.Q.value = 0.65;

  const windGain = audioCtx.createGain();
  windGain.gain.value = 0.55;

  // Slow organic breathing LFO modulating the breeze
  const lfo = audioCtx.createOscillator();
  const lfoDepth = audioCtx.createGain();
  lfo.frequency.value = 0.12;
  lfoDepth.gain.value = 210;
  lfo.connect(lfoDepth);
  lfoDepth.connect(filter.frequency);

  noise.connect(filter);
  filter.connect(windGain);
  windGain.connect(masterGain);

  noise.start(now);
  lfo.start(now);

  windSource = noise;
  lfoNode = lfo;

  // Gentle opening airy breath
  playGardenPetalBreeze();

  // Natural spaced birdsong and chimes
  scheduleNextBird();
  scheduleNextChime();
}

/** Smoothly fade out and release all garden ambience timers & nodes. */
export function stopGardenAmbience(fadeMs = 900): void {
  if (!active && !windSource) return;
  active = false;

  if (birdsTimer !== null) {
    window.clearTimeout(birdsTimer);
    birdsTimer = null;
  }
  if (chimeTimer !== null) {
    window.clearTimeout(chimeTimer);
    chimeTimer = null;
  }

  const audioCtx = ctx;
  const gain = masterGain;
  const src = windSource;
  const lfo = lfoNode;
  windSource = null;
  lfoNode = null;

  if (!audioCtx || !gain) return;

  const now = audioCtx.currentTime;
  const fadeSec = Math.max(0.15, fadeMs / 1000);
  gain.gain.cancelScheduledValues(now);
  gain.gain.setValueAtTime(Math.max(gain.gain.value, 0.0001), now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + fadeSec);

  window.setTimeout(() => {
    try {
      src?.stop();
      src?.disconnect();
    } catch {
      // Already stopped.
    }
    try {
      lfo?.stop();
      lfo?.disconnect();
    } catch {
      // Already stopped.
    }
  }, fadeMs + 80);
}
