/**
 * Shared constants, layout and palette helpers for the Fireworks Photo Reveal.
 * Kept dependency-free (no Three.js) so both the WebGL scene and the DOM
 * fallback / type-only imports can use it.
 */

export const WORLD_HEIGHT = 100;

export type FireworksQuality = 'low' | 'medium' | 'high';

export type FireworksPalette = 'gold' | 'champagne' | 'white' | 'rose' | 'mixed';

export interface FireworksLayout {
  aspect: number;
  /** World width of the viewport when the world height is 100. */
  worldW: number;
  worldH: number;
  /** Photo rectangle in world units, centred on (centerX, centerY). */
  photoW: number;
  photoH: number;
  centerX: number;
  centerY: number;
}

/** Deterministic PRNG used everywhere in the scene (identical shows each visit). */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Where the photograph sits. The full frame is always shown (no crop, no
 * stretch): the photo is fitted inside a safe box that leaves breathing room
 * for the halo, the border sparkles and the Continue button below.
 */
export function computeLayout(viewW: number, viewH: number, photoAspect: number): FireworksLayout {
  const aspect = Math.max(0.32, viewW / Math.max(1, viewH));
  const worldH = WORLD_HEIGHT;
  const worldW = worldH * aspect;
  const portrait = aspect < 0.9;
  const maxW = worldW * (portrait ? 0.86 : aspect < 1.3 ? 0.78 : 0.74);
  const maxH = worldH * (portrait ? 0.44 : 0.62);
  const photoH = Math.min(maxH, maxW / photoAspect);
  const photoW = photoH * photoAspect;
  const centerX = 0;
  // A touch above centre so the bottom area stays clear for the Continue button.
  const centerY = worldH * (portrait ? 0.055 : 0.035);
  return { aspect, worldW, worldH, photoW, photoH, centerX, centerY };
}

/**
 * Coefficients (photo-width / photo-height fractions, relative to the photo
 * centre, +y up) of the three "climax" bursts the photograph's particles
 * emerge from. The bursts sit just outside the photo so the photo visibly
 * coalesces out of the sky around it.
 */
export const CLIMAX_ORIGINS: ReadonlyArray<readonly [number, number]> = [
  [-0.5, 0.22],
  [0.5, 0.28],
  [0.0, 0.72],
];

export function originWorld(layout: FireworksLayout, index: number): { x: number; y: number } {
  const origin = CLIMAX_ORIGINS[index % CLIMAX_ORIGINS.length];
  return {
    x: layout.centerX + origin[0] * layout.photoW,
    y: layout.centerY + origin[1] * layout.photoH,
  };
}

export function qualityScale(quality: FireworksQuality): number {
  if (quality === 'low') return 0.46;
  if (quality === 'medium') return 0.72;
  return 1;
}

/**
 * Share of the particle dataset used to draw the photograph.
 *
 * The dataset is sized so the full sampled grid reads smoothly even on a
 * 360 px-wide phone, and a single Points draw call of this size is trivial for
 * any WebGL GPU. Every quality tier therefore renders the complete set: a
 * random subset is what previously punched the visible holes ("cracks") into
 * the mobile photograph. Tiers still scale the fireworks pool, DPR cap and
 * border sparkle count.
 */
export function photoShare(_quality: FireworksQuality): number {
  return 1;
}

/** Pick a sensible quality tier for the current device. */
export function pickFireworksQuality(): FireworksQuality {
  if (typeof window === 'undefined') return 'medium';
  const width = window.innerWidth;
  const coarse = typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;
  const dpr = window.devicePixelRatio || 1;
  if (width < 640) return 'low';
  if (width < 1100 || coarse || dpr > 2.2) return 'medium';
  return 'high';
}

export const PALETTE_COLORS: Record<Exclude<FireworksPalette, 'mixed'>, ReadonlyArray<readonly [number, number, number]>> = {
  gold: [
    [1.0, 0.71, 0.24],
    [1.0, 0.8, 0.38],
    [1.0, 0.63, 0.17],
    [1.0, 0.87, 0.55],
    [1.0, 0.69, 0.3],
  ],
  champagne: [
    [1.0, 0.87, 0.64],
    [0.99, 0.91, 0.74],
    [1.0, 0.83, 0.58],
    [1.0, 0.79, 0.69],
    [0.98, 0.86, 0.7],
  ],
  white: [
    [1.0, 0.96, 0.9],
    [0.94, 0.97, 1.0],
    [1.0, 0.99, 0.95],
    [0.98, 0.95, 1.0],
  ],
  rose: [
    [1.0, 0.58, 0.64],
    [0.96, 0.45, 0.55],
    [1.0, 0.7, 0.74],
    [0.92, 0.5, 0.63],
    [1.0, 0.62, 0.72],
  ],
};

export function resolvePalette(palette: FireworksPalette, rng: () => number): Exclude<FireworksPalette, 'mixed'> {
  if (palette !== 'mixed') return palette;
  const options: Array<Exclude<FireworksPalette, 'mixed'>> = ['gold', 'champagne', 'white', 'rose', 'gold'];
  return options[Math.floor(rng() * options.length) % options.length];
}

export function paletteColor(palette: FireworksPalette, rng: () => number): [number, number, number] {
  const key = resolvePalette(palette, rng);
  const list = PALETTE_COLORS[key];
  const picked = list[Math.floor(rng() * list.length) % list.length];
  return [picked[0], picked[1], picked[2]];
}
