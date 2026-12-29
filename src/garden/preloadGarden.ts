import * as THREE from 'three';
import { mediaPath } from '../lib/media';

/**
 * Shared garden asset preloader & in-memory texture cache.
 *
 * Enabling `THREE.Cache` ensures that textures preloaded during the
 * Cinematic Intro are reused directly by `useLoader(THREE.TextureLoader, ...)`
 * inside `PhotoFlowers` and `NightFlowers` without duplicate HTTP requests or
 * decoding work when the visitor clicks Enter.
 */
THREE.Cache.enabled = true;

let preloadStarted = false;
let readyCount = 0;
const TOTAL_ASSETS = 2;
const listeners = new Set<() => void>();

export interface GardenPreloadState {
  ready: boolean;
  loaded: number;
  total: number;
}

function emit(): void {
  listeners.forEach((listener) => listener());
}

export function getGardenPreloadState(): GardenPreloadState {
  return {
    ready: readyCount >= TOTAL_ASSETS,
    loaded: readyCount,
    total: TOTAL_ASSETS,
  };
}

export function subscribeGardenPreload(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * Quietly preload both original flower atlases into Three.js's shared cache.
 * Safe to call multiple times: duplicate requests are never issued.
 */
export function primeGardenAssets(): void {
  if (typeof window === 'undefined' || preloadStarted) return;
  preloadStarted = true;

  const loader = new THREE.TextureLoader();
  const urls = [
    mediaPath('garden/atlas.webp'),
    mediaPath('night/night-atlas.png'),
  ];

  urls.forEach((url) => {
    loader.load(
      url,
      (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        readyCount += 1;
        emit();
      },
      undefined,
      () => {
        // Never block the experience if a texture fails to preload.
        readyCount += 1;
        emit();
      }
    );
  });
}
