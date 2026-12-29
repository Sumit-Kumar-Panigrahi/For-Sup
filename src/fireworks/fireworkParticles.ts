import * as THREE from 'three';
import {
  mulberry32,
  paletteColor,
  qualityScale,
  type FireworksPalette,
  type FireworksQuality,
} from './shared';

/**
 * CPU-simulated fireworks rendered as one additive THREE.Points draw call.
 * Rockets, their rising trails, primary shells (chrysanthemum / willow /
 * peony / ring) and crackling secondary sparks all share a single pool of
 * typed arrays. Everything is real motion: launch velocity, drag, gravity,
 * fading embers and anchor points left behind along each path.
 */

export type BurstShape = 'chrysanthemum' | 'willow' | 'peony' | 'ring' | 'crackle' | 'distant';

export interface RocketOptions {
  /** Burst position in world units. */
  x: number;
  y: number;
  power: number;
  palette: FireworksPalette;
  shape?: BurstShape;
  /** Seconds from launch to burst. */
  duration: number;
  /** Viewport metrics used to start the rocket just below the screen. */
  worldW: number;
  worldH: number;
  /** pan in -1..1 for the audio callback. */
  pan: number;
}

export interface RocketBurstEvent {
  x: number;
  y: number;
  palette: FireworksPalette;
  power: number;
  shape: BurstShape;
  pan: number;
  /** True for the three shells that launch the photo particles. */
  climax: boolean;
}

interface Rocket {
  active: boolean;
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  elapsed: number;
  duration: number;
  power: number;
  palette: FireworksPalette;
  shape: BurstShape;
  pan: number;
  trailAccum: number;
  seed: number;
  climax: boolean;
}

export interface FireworkParticlesOptions {
  quality: FireworksQuality;
  onRocketBurst?: (event: RocketBurstEvent) => void;
  onBurst?: (x: number, y: number, palette: FireworksPalette, power: number, shape: BurstShape) => void;
}

const CAPACITY: Record<FireworksQuality, number> = { low: 5200, medium: 8600, high: 13800 };

const POINTS_VERTEX = /* glsl */ `
  uniform float uPixelsPerWorld;
  attribute vec3 aColor;
  attribute float aAlpha;
  attribute float aSize;
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = clamp(aSize * uPixelsPerWorld, 1.0, 120.0);
    vColor = aColor;
    vAlpha = aAlpha;
  }
`;

const POINTS_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    vec2 p = gl_PointCoord - 0.5;
    float d = length(p) * 2.0;
    if (d > 1.0) discard;
    float falloff = pow(1.0 - d, 1.6);
    float core = smoothstep(0.62, 0.0, d);
    vec3 col = vColor * (falloff * 0.95 + core * 0.5) + vec3(1.0, 0.95, 0.84) * pow(core, 2.5) * 0.35;
    float alpha = vAlpha * (falloff * 0.8 + core * 0.45);
    gl_FragColor = vec4(col, alpha);
  }
`;

export class FireworkParticles {
  readonly points: THREE.Points;
  private readonly geometry: THREE.BufferGeometry;
  private readonly material: THREE.ShaderMaterial;
  private readonly rng: () => number;
  private readonly scale: number;
  private readonly capacity: number;
  private readonly onRocketBurst?: (event: RocketBurstEvent) => void;
  private readonly onBurst?: (x: number, y: number, palette: FireworksPalette, power: number, shape: BurstShape) => void;

  // Pool arrays (structure-of-arrays for cache-friendly per-frame updates).
  private readonly px: Float32Array;
  private readonly py: Float32Array;
  private readonly vx: Float32Array;
  private readonly vy: Float32Array;
  private readonly cr: Float32Array;
  private readonly cg: Float32Array;
  private readonly cb: Float32Array;
  private readonly age: Float32Array;
  private readonly life: Float32Array;
  private readonly size0: Float32Array;
  private readonly size1: Float32Array;
  private readonly peak: Float32Array;
  private readonly drag: Float32Array;
  private readonly gravity: Float32Array;
  private readonly fadePow: Float32Array;
  private readonly twFreq: Float32Array;
  private readonly twPhase: Float32Array;
  private readonly twDepth: Float32Array;
  private readonly trailEvery: Float32Array;
  private readonly trailTimer: Float32Array;
  private readonly trailSize: Float32Array;
  private readonly trailAlpha: Float32Array;
  private readonly alive: Uint8Array;

  // GPU-facing attribute arrays.
  private readonly aPos: Float32Array;
  private readonly aColor: Float32Array;
  private readonly aAlpha: Float32Array;
  private readonly aSize: Float32Array;

  private cursor = 0;
  private rocketCursor = 0;
  private readonly rockets: Rocket[] = [];
  private disposed = false;

  constructor(options: FireworkParticlesOptions) {
    this.rng = mulberry32(0x5eedf1);
    this.scale = qualityScale(options.quality);
    this.capacity = CAPACITY[options.quality];
    this.onRocketBurst = options.onRocketBurst;
    this.onBurst = options.onBurst;

    const c = this.capacity;
    this.px = new Float32Array(c);
    this.py = new Float32Array(c);
    this.vx = new Float32Array(c);
    this.vy = new Float32Array(c);
    this.cr = new Float32Array(c);
    this.cg = new Float32Array(c);
    this.cb = new Float32Array(c);
    this.age = new Float32Array(c);
    this.life = new Float32Array(c);
    this.size0 = new Float32Array(c);
    this.size1 = new Float32Array(c);
    this.peak = new Float32Array(c);
    this.drag = new Float32Array(c);
    this.gravity = new Float32Array(c);
    this.fadePow = new Float32Array(c);
    this.twFreq = new Float32Array(c);
    this.twPhase = new Float32Array(c);
    this.twDepth = new Float32Array(c);
    this.trailEvery = new Float32Array(c);
    this.trailTimer = new Float32Array(c);
    this.trailSize = new Float32Array(c);
    this.trailAlpha = new Float32Array(c);
    this.alive = new Uint8Array(c);

    this.aPos = new Float32Array(c * 3);
    this.aColor = new Float32Array(c * 3);
    this.aAlpha = new Float32Array(c);
    this.aSize = new Float32Array(c);

    this.geometry = new THREE.BufferGeometry();
    const posAttr = new THREE.BufferAttribute(this.aPos, 3);
    posAttr.setUsage(THREE.DynamicDrawUsage);
    const colorAttr = new THREE.BufferAttribute(this.aColor, 3);
    colorAttr.setUsage(THREE.DynamicDrawUsage);
    const alphaAttr = new THREE.BufferAttribute(this.aAlpha, 1);
    alphaAttr.setUsage(THREE.DynamicDrawUsage);
    const sizeAttr = new THREE.BufferAttribute(this.aSize, 1);
    sizeAttr.setUsage(THREE.DynamicDrawUsage);
    this.geometry.setAttribute('position', posAttr);
    this.geometry.setAttribute('aColor', colorAttr);
    this.geometry.setAttribute('aAlpha', alphaAttr);
    this.geometry.setAttribute('aSize', sizeAttr);

    this.material = new THREE.ShaderMaterial({
      vertexShader: POINTS_VERTEX,
      fragmentShader: POINTS_FRAGMENT,
      uniforms: {
        uPixelsPerWorld: { value: 9 },
      },
      depthTest: false,
      depthWrite: false,
      transparent: true,
      blending: THREE.AdditiveBlending,
    });

    this.points = new THREE.Points(this.geometry, this.material);
    this.points.frustumCulled = false;
    this.points.renderOrder = 15;
  }

  /** Device pixels per world unit (world height is 100). */
  resize(pixelHeight: number): void {
    this.material.uniforms.uPixelsPerWorld.value = Math.max(1, pixelHeight / 100);
  }

  launchRocket(options: RocketOptions, climax = false): void {
    if (this.disposed) return;
    let rocket = this.rockets[this.rocketCursor];
    if (!rocket) {
      rocket = {
        active: false,
        x0: 0,
        x1: 0,
        y0: 0,
        y1: 0,
        elapsed: 0,
        duration: 1,
        power: 1,
        palette: 'gold',
        shape: 'chrysanthemum',
        pan: 0,
        trailAccum: 0,
        seed: 0,
        climax: false,
      };
      this.rockets.push(rocket);
    }
    this.rocketCursor = (this.rocketCursor + 1) % 12;

    rocket.active = true;
    rocket.x1 = options.x;
    rocket.y1 = options.y;
    rocket.y0 = -options.worldH / 2 - 3.5;
    rocket.x0 = options.x + (this.rng() - 0.5) * options.worldW * 0.075;
    rocket.elapsed = 0;
    rocket.duration = Math.max(0.5, options.duration);
    rocket.power = options.power;
    rocket.palette = options.palette;
    rocket.shape = options.shape ?? 'chrysanthemum';
    rocket.pan = options.pan;
    rocket.trailAccum = 0;
    rocket.seed = this.rng() * 100;
    rocket.climax = climax;
  }

  private alloc(): number {
    const index = this.cursor;
    this.cursor = (this.cursor + 1) % this.capacity;
    this.alive[index] = 1;
    this.age[index] = 0;
    this.aAlpha[index] = 0;
    this.twFreq[index] = 0;
    this.twPhase[index] = 0;
    this.twDepth[index] = 0;
    this.trailEvery[index] = 0;
    this.trailTimer[index] = 0;
    this.trailSize[index] = 0;
    this.trailAlpha[index] = 0;
    return index;
  }

  private spawn(
    x: number,
    y: number,
    vx: number,
    vy: number,
    r: number,
    g: number,
    b: number,
    life: number,
    size0: number,
    size1: number,
    peak: number,
    drag: number,
    gravity: number,
    fadePow = 1.4
  ): number {
    const i = this.alloc();
    this.px[i] = x;
    this.py[i] = y;
    this.vx[i] = vx;
    this.vy[i] = vy;
    this.cr[i] = r;
    this.cg[i] = g;
    this.cb[i] = b;
    this.life[i] = life;
    this.size0[i] = size0;
    this.size1[i] = size1;
    this.peak[i] = peak;
    this.drag[i] = drag;
    this.gravity[i] = gravity;
    this.fadePow[i] = fadePow;
    return i;
  }

  private emitRocketTrail(rocket: Rocket, x: number, y: number): void {
    const rng = this.rng;
    // Colours along the rocket: warm white core, palette-tinted tail.
    const base = paletteColor(rocket.palette === 'rose' ? 'rose' : rocket.palette === 'white' ? 'white' : 'champagne', rng);
    const warm = 0.55 + rng() * 0.45;
    const r = base[0];
    const g = base[1] * (0.85 + 0.15 * warm);
    const b = base[2] * 0.8;
    const life = 0.36 + rng() * 0.64;
    const i = this.spawn(
      x + (rng() - 0.5) * 0.7,
      y + (rng() - 0.5) * 0.9,
      (rng() - 0.5) * 2.6,
      -1.6 - rng() * 5.4,
      r,
      g,
      b,
      life,
      1.55 + rng() * 0.8,
      0.35,
      0.5 + rng() * 0.32,
      1.4,
      -2.4,
      1.3 + rng() * 0.45
    );
    this.twFreq[i] = 0;
    this.twDepth[i] = 0;
    // Occasional bright ember that sparks away from the trail.
    if (rng() < 0.3) {
      const j = this.spawn(
        x + (rng() - 0.5) * 0.8,
        y,
        (rng() - 0.5) * 7,
        -rng() * 6,
        1.0,
        0.82 + rng() * 0.14,
        0.46,
        0.45 + rng() * 0.5,
        0.9 + rng() * 0.5,
        0.3,
        0.75,
        0.8,
        -9,
        1.5
      );
      this.twFreq[j] = 14 + rng() * 12;
      this.twPhase[j] = rng() * 6.28;
      this.twDepth[j] = 0.55;
    }
  }

  private emitBurst(
    x: number,
    y: number,
    palette: FireworksPalette,
    power: number,
    shape: BurstShape
  ): void {
    const rng = this.rng;
    const s = this.scale;
    const p = Math.max(0.25, power);
    let count: number;
    let speed: number;
    let lifeMin: number;
    let lifeMax: number;
    let sizeMin: number;
    let sizeMax: number;
    let drag: number;
    let gravity: number;
    let trailChance: number;
    let peakBase: number;
    let twinkleChance: number;
    let fadePow = 1.35;

    if (shape === 'peony') {
      count = 290 * p * s;
      speed = 34 * p;
      lifeMin = 1.3;
      lifeMax = 2.1;
      sizeMin = 1.8;
      sizeMax = 2.7;
      drag = 2.0;
      gravity = -6.5;
      trailChance = 0.12;
      peakBase = 1.05;
      twinkleChance = 0.45;
      fadePow = 1.16;
    } else if (shape === 'willow') {
      count = 275 * p * s;
      speed = 30 * p;
      lifeMin = 1.85;
      lifeMax = 2.9;
      sizeMin = 1.35;
      sizeMax = 2.15;
      drag = 1.28;
      gravity = -11.5;
      trailChance = 0.78;
      peakBase = 1.0;
      twinkleChance = 0.15;
      fadePow = 1.1;
    } else if (shape === 'ring') {
      count = 210 * p * s;
      speed = 30 * p;
      lifeMin = 1.4;
      lifeMax = 2.1;
      sizeMin = 1.7;
      sizeMax = 2.5;
      drag = 1.95;
      gravity = -5.5;
      trailChance = 0.36;
      peakBase = 1.02;
      twinkleChance = 0.55;
      fadePow = 1.2;
    } else if (shape === 'crackle') {
      count = 150 * p * s;
      speed = 15.5 * p;
      lifeMin = 0.5;
      lifeMax = 1.05;
      sizeMin = 0.95;
      sizeMax = 1.5;
      drag = 2.35;
      gravity = -6.5;
      trailChance = 0;
      peakBase = 1.0;
      twinkleChance = 1;
      fadePow = 1.1;
    } else if (shape === 'distant') {
      count = 105 * p * s;
      speed = 13.5 * p;
      lifeMin = 1.2;
      lifeMax = 2.0;
      sizeMin = 1.05;
      sizeMax = 1.65;
      drag = 1.6;
      gravity = -4.5;
      trailChance = 0.08;
      peakBase = 0.62;
      twinkleChance = 0.4;
      fadePow = 1.25;
    } else {
      // chrysanthemum
      count = 310 * p * s;
      speed = 35 * p;
      lifeMin = 1.5;
      lifeMax = 2.5;
      sizeMin = 1.45;
      sizeMax = 2.3;
      drag = 1.7;
      gravity = -9.2;
      trailChance = 0.6;
      peakBase = 1.0;
      twinkleChance = 0.2;
      fadePow = 1.22;
    }

    const total = Math.max(14, Math.round(count));
    const phase = rng() * 6.28;
    const warmWhite = shape === 'peony' && (palette === 'white' || palette === 'champagne');
    // A brighter, slightly whiter core flash for big shells.
    this.spawn(
      x,
      y,
      0,
      0,
      1,
      0.93,
      0.78,
      0.22 + 0.09 * p,
      7.5 + 4.5 * Math.min(1.3, p * s),
      2.4,
      shape === 'distant' ? 0.6 : 0.95,
      0,
      0,
      1.2
    );

    for (let n = 0; n < total; n += 1) {
      const angle = rng() * Math.PI * 2;
      let radial: number;
      if (shape === 'ring') radial = 0.93 + rng() * 0.075;
      else if (shape === 'crackle') radial = 0.35 + Math.sqrt(rng()) * 0.7;
      else radial = 0.72 + Math.sqrt(rng()) * 0.34;
      // Subtle organic asymmetry so shells are round but not mechanical.
      radial *= 1 + 0.055 * Math.sin(angle * 3 + phase) + 0.035 * Math.sin(angle * 5 - phase * 1.7);
      const v = speed * radial;
      const vxj = Math.cos(angle) * v;
      const vyj = Math.sin(angle) * v;

      const baseColor = paletteColor(palette, rng);
      let r = baseColor[0];
      let g = baseColor[1];
      let b = baseColor[2];
      if (warmWhite) {
        const w = 0.25 + rng() * 0.25;
        r += (1 - r) * w * 0.4;
        g += (1 - g) * w * 0.3;
        b += (1 - b) * w * 0.2;
      }
      const dim = 0.82 + rng() * 0.18;
      const life = lifeMin + rng() * (lifeMax - lifeMin);
      const size0 = sizeMin + rng() * (sizeMax - sizeMin);
      const size1 = size0 * (0.42 + rng() * 0.2);
      const peak = peakBase * (0.78 + rng() * 0.26);
      const idx = this.spawn(
        x,
        y,
        vxj,
        vyj,
        Math.min(1, r * dim + 0.04),
        Math.min(1, g * dim + 0.03),
        Math.min(1, b * dim + 0.02),
        life,
        size0,
        size1,
        peak,
        drag * (0.9 + rng() * 0.2),
        gravity,
        fadePow
      );

      if (rng() < twinkleChance) {
        this.twDepth[idx] = shape === 'crackle' ? 0.55 + rng() * 0.35 : 0.25 + rng() * 0.35;
        this.twFreq[idx] = 6 + rng() * 14;
        this.twPhase[idx] = rng() * 6.28;
      }

      if (shape !== 'crackle' && shape !== 'distant' && rng() < trailChance) {
        this.trailEvery[idx] = 0.036 + rng() * 0.05;
        this.trailTimer[idx] = this.trailEvery[idx] * (0.3 + rng() * 0.8);
        this.trailSize[idx] = 0.72 + rng() * 0.5;
        this.trailAlpha[idx] = (shape === 'willow' ? 0.55 : 0.42) * (0.8 + rng() * 0.3);
      }
    }

    // Crackling shells get an extra spray of fast, bright champagne sparks.
    if (shape === 'crackle' || palette === 'champagne') {
      const extra = shape === 'crackle' ? Math.round(26 * p * s) : Math.round(16 * p * s);
      for (let n = 0; n < extra; n += 1) {
        const angle = rng() * Math.PI * 2;
        const v = speed * (0.25 + rng() * 0.85);
        const c = paletteColor('champagne', rng);
        const idx = this.spawn(
          x,
          y,
          Math.cos(angle) * v,
          Math.sin(angle) * v,
          Math.min(1, c[0] + 0.06),
          Math.min(1, c[1] + 0.06),
          Math.min(1, c[2] + 0.04),
          0.38 + rng() * 0.55,
          0.8 + rng() * 0.5,
          0.3,
          0.85,
          2.1,
          -5.5,
          1.2
        );
        this.twFreq[idx] = 12 + rng() * 14;
        this.twPhase[idx] = rng() * 6.28;
        this.twDepth[idx] = 0.65;
      }
    }
  }

  /** Public: immediate visual burst (also usable for near-instant drama). */
  burst(x: number, y: number, palette: FireworksPalette, power: number, shape: BurstShape = 'chrysanthemum'): void {
    if (this.disposed) return;
    this.emitBurst(x, y, palette, power, shape);
    this.onBurst?.(x, y, palette, power, shape);
  }

  update(dt: number, time: number): void {
    if (this.disposed) return;
    const rng = this.rng;
    const cap = this.capacity;

    // --- Rockets -----------------------------------------------------------
    for (let r = 0; r < this.rockets.length; r += 1) {
      const rocket = this.rockets[r];
      if (!rocket.active) continue;
      rocket.elapsed += dt;
      const t = Math.min(1, rocket.elapsed / rocket.duration);
      const ease = 1 - (1 - t) * (1 - t);
      const wobble = Math.sin(t * 8.5 + rocket.seed) * 0.9 * (1 - t);
      const x = rocket.x0 + (rocket.x1 - rocket.x0) * ease + wobble;
      const y = rocket.y0 + (rocket.y1 - rocket.y0) * ease;

      rocket.trailAccum += dt;
      let guard = 0;
      while (rocket.trailAccum >= 0.011 && guard < 8) {
        rocket.trailAccum -= 0.011;
        guard += 1;
        this.emitRocketTrail(rocket, x, y);
      }
      // Hot head flare so the rising rocket stays readable against the stars.
      if (rng() < 0.85) {
        const h = this.spawn(
          x + (rng() - 0.5) * 0.4,
          y + 0.9 + (rng() - 0.5) * 0.8,
          (rng() - 0.5) * 1.4,
          14 + rng() * 5,
          1,
          0.9,
          0.72,
          0.075 + rng() * 0.05,
          2.9 + rng() * 1.0,
          1.2,
          0.95,
          0.6,
          0,
          1.25
        );
        this.twFreq[h] = 0;
      }

      if (t >= 1) {
        rocket.active = false;
        this.emitBurst(rocket.x1, rocket.y1, rocket.palette, rocket.power, rocket.shape);
        this.onBurst?.(rocket.x1, rocket.y1, rocket.palette, rocket.power, rocket.shape);
        this.onRocketBurst?.({
          x: rocket.x1,
          y: rocket.y1,
          palette: rocket.palette,
          power: rocket.power,
          shape: rocket.shape,
          pan: rocket.pan,
          climax: rocket.climax,
        });
      }
    }

    // --- Particles ---------------------------------------------------------
    const { px, py, vx, vy, cr, cg, cb, age, life, size0, size1, peak, drag, gravity, fadePow } = this;
    const { twFreq, twPhase, twDepth, trailEvery, trailTimer, trailSize, trailAlpha, alive } = this;
    const aPos = this.aPos;
    const aColor = this.aColor;
    const aAlpha = this.aAlpha;
    const aSize = this.aSize;

    for (let i = 0; i < cap; i += 1) {
      if (!alive[i]) {
        aAlpha[i] = 0;
        continue;
      }
      const nextAge = age[i] + dt;
      if (nextAge >= life[i]) {
        alive[i] = 0;
        aAlpha[i] = 0;
        continue;
      }
      age[i] = nextAge;

      // Trails shed tiny anchor sparks behind primary shell particles.
      const every = trailEvery[i];
      if (every > 0 && nextAge < life[i] * 0.86) {
        const remaining = every > 0 ? (trailTimer[i] -= dt) : 0;
        if (remaining <= 0) {
          trailTimer[i] = every * (0.75 + rng() * 0.5);
          const tx = px[i] + (rng() - 0.5) * 0.5;
          const ty = py[i] + (rng() - 0.5) * 0.5;
          const j = this.alloc();
          px[j] = tx;
          py[j] = ty;
          vx[j] = vx[i] * 0.14 + (rng() - 0.5) * 1.6;
          vy[j] = vy[i] * 0.14 + (rng() - 0.5) * 1.4 - 0.5;
          cr[j] = cr[i] * 0.98;
          cg[j] = cg[i] * 0.93;
          cb[j] = cb[i] * 0.86;
          life[j] = 0.3 + rng() * 0.55;
          size0[j] = trailSize[i] * (0.75 + rng() * 0.5);
          size1[j] = 0.25;
          peak[j] = peak[i] * trailAlpha[i] * (0.75 + rng() * 0.4);
          drag[j] = 1.9;
          gravity[j] = -3.6;
          fadePow[j] = 1.5;
          age[j] = 0;
          // alloc() already reset twinkle/trail fields on slot j.
        }
      }

      // Physics: exponential drag + constant gravity.
      const damp = Math.exp(-drag[i] * dt);
      vx[i] *= damp;
      vy[i] = vy[i] * damp + gravity[i] * dt;
      px[i] += vx[i] * dt;
      py[i] += vy[i] * dt;

      const progress = nextAge / life[i];
      const fadeIn = Math.min(1, nextAge / 0.045);
      let fade = Math.pow(1 - progress, fadePow[i]) * fadeIn;
      if (twDepth[i] > 0) {
        fade *= 1 - twDepth[i] * (0.5 + 0.5 * Math.sin(nextAge * twFreq[i] * 6.2832 + twPhase[i]));
      }
      const alpha = Math.max(0, Math.min(1, fade * peak[i]));
      const size = size0[i] + (size1[i] - size0[i]) * progress;

      aPos[i * 3] = px[i];
      aPos[i * 3 + 1] = py[i];
      aColor[i * 3] = cr[i];
      aColor[i * 3 + 1] = cg[i];
      aColor[i * 3 + 2] = cb[i];
      aAlpha[i] = alpha;
      aSize[i] = size;
    }

    // `time` kept in the signature for symmetry/future wind effects.
    void time;
    this.geometry.attributes.position.needsUpdate = true;
    this.geometry.attributes.aColor.needsUpdate = true;
    this.geometry.attributes.aAlpha.needsUpdate = true;
    this.geometry.attributes.aSize.needsUpdate = true;
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.alive.fill(0);
    this.rockets.length = 0;
    this.geometry.dispose();
    this.material.dispose();
  }
}
