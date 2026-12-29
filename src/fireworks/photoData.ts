import { MEDIA } from '../config/media';

/**
 * Particle data for the Fireworks Photo Reveal.
 *
 * The JSON file under /public/media/fireworks is produced offline by
 * `scripts/generate-fireworks-photo.py` from the original supplied photo.
 * Typical size is ~140 KB, so it is fetched and decoded once, cached in
 * memory for the whole session and prefetched while the visitor is still in
 * the opening / garden.
 */
export interface FireworkPhotoData {
  /** Upright width / height of the original photograph (never stretched). */
  aspect: number;
  width: number;
  height: number;
  /** Sampling grid used for the dense particle set. */
  cols: number;
  rows: number;
  /** Number of stored particles (the densest quality tier uses all of them). */
  count: number;
  /** Normalised x (0 = left → 1 = right) and y (0 = top → 1 = bottom). */
  positions: Float32Array;
  /** sRGB colour, 0..1, RGB order. Length = count * 3. */
  colors: Float32Array;
  /** SHA-256 of the original photograph the data was generated from. */
  sourceSha256: string;
}

interface RawFireworkPhotoJson {
  aspect: number;
  width: number;
  height: number;
  cols: number;
  rows: number;
  count: number;
  sourceSha256?: string;
  positions: string;
  colors: string;
}

let cached: FireworkPhotoData | null = null;
let inflight: Promise<FireworkPhotoData> | null = null;

function decodeBase64(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function parsePayload(raw: RawFireworkPhotoJson): FireworkPhotoData {
  const count = Number(raw.count);
  if (!Number.isFinite(count) || count < 100) throw new Error('Fireworks photo data is empty.');

  const posBytes = decodeBase64(raw.positions);
  const colorBytes = decodeBase64(raw.colors);
  if (posBytes.length < count * 4 || colorBytes.length < count * 3) {
    throw new Error('Fireworks photo data is truncated.');
  }

  const positions = new Float32Array(count * 2);
  const view = new DataView(posBytes.buffer, posBytes.byteOffset, posBytes.byteLength);
  for (let i = 0; i < count; i += 1) {
    positions[i * 2] = view.getUint16(i * 4, true) / 65535;
    positions[i * 2 + 1] = view.getUint16(i * 4 + 2, true) / 65535;
  }

  const colors = new Float32Array(count * 3);
  for (let i = 0; i < count * 3; i += 1) colors[i] = colorBytes[i] / 255;

  const aspect = Number(raw.aspect);
  if (!Number.isFinite(aspect) || aspect <= 0) throw new Error('Fireworks photo aspect is invalid.');

  return {
    aspect,
    width: Number(raw.width),
    height: Number(raw.height),
    cols: Number(raw.cols),
    rows: Number(raw.rows),
    count,
    positions,
    colors,
    sourceSha256: raw.sourceSha256 ?? '',
  };
}

/** Synchronously return data that was already prefetched, if any. */
export function getFireworksPhotoData(): FireworkPhotoData | null {
  return cached;
}

/**
 * Fetch + decode the particle data. Safe to call repeatedly: a single
 * in-flight request is shared and the result is cached.
 */
export function preloadFireworksPhoto(): Promise<FireworkPhotoData> {
  if (cached) return Promise.resolve(cached);
  if (inflight) return inflight;

  inflight = fetch(MEDIA.fireworks.particles)
    .then((response) => {
      if (!response.ok) throw new Error(`Fireworks photo data request failed (${response.status}).`);
      return response.json() as Promise<RawFireworkPhotoJson>;
    })
    .then((raw) => {
      const parsed = parsePayload(raw);
      cached = parsed;
      return parsed;
    })
    .catch((error: unknown) => {
      inflight = null;
      throw error;
    });

  return inflight;
}
