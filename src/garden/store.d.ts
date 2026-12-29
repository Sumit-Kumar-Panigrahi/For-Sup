import type * as THREE from 'three';
export const live: {
  time: number;
  pointer: { x: number; y: number; z: number; active: number };
  flowerHeads: unknown[];
  headSets: Record<string, unknown[]>;
};
export function setHeads(key: string, list: unknown[]): void;
export function resetGardenLive(): void;
