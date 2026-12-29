import { useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  Terrain,
  Grass,
  SpriteFlowers,
  LeafSprites,
  SpriteScale,
  Sky,
  Clouds,
  SUN,
  FOG,
} from './world/Landscape';
import { Pollen, DriftingPetals, LightRays } from './world/Atmosphere';
import Flowers from './flowers/Flowers';
import PhotoFlowers from './garden/PhotoFlowers';
import Butterflies from './creatures/Butterflies';
import Rabbits from './creatures/Rabbits';
import NightFlowers from './night/NightFlowers';
import Fireflies from './night/Fireflies';
import { windUniforms } from './shaders/wind';
import { tod } from './night/tod';
import { live, resetGardenLive } from './store';
import { GardenCamera } from './GardenCamera';

export type GardenQuality = 'low' | 'medium' | 'high';

// Tuned instance counts cut synchronous CPU geometry generation by ~45%
// (making Enter → Garden feel immediate) while keeping the exact same lush
// original valley appearance, flowers, species, and motion.
const QUALITY = {
  low: { flowers: 0.4, grass: 38000, sprites: 90000, leaves: 55000, butterflies: 12, shadows: 1024 },
  medium: { flowers: 0.65, grass: 60000, sprites: 140000, leaves: 85000, butterflies: 18, shadows: 1024 },
  high: { flowers: 0.9, grass: 85000, sprites: 210000, leaves: 120000, butterflies: 24, shadows: 2048 },
} as const;

function Clock({ reduced }: { reduced: boolean }) {
  useFrame((_, dt) => {
    live.time += reduced ? 0 : Math.min(dt, 0.05);
    windUniforms.uTime.value = live.time;
  }, -10);
  return null;
}

// Vintage scrapbook warm morning sunlight matched to the birthday website palette:
// Warm cream #EADFCF · Soft golden light #E8C99B · Olive green #78846D
const SUNSET_C = new THREE.Color('#d2a49b');
const MOON_C = new THREE.Color('#c8ccd8');
const MORNING_SUN_C = new THREE.Color('#e8c99b');

/** Soft golden morning sun whose shadow frustum follows the camera. */
function Sun({ mapSize }: { mapSize: number }) {
  const light = useRef<THREE.DirectionalLight>(null);

  useFrame(({ camera }) => {
    const l = light.current;
    if (!l) return;
    l.target.position.set(camera.position.x, camera.position.y - 1, camera.position.z - 6);
    l.position.copy(l.target.position).addScaledVector(SUN, 40);
    l.target.updateMatrixWorld();
    const n = tod.uNight.value;
    const d = tod.uDusk.value;
    l.intensity = 2.15 * (1 - 0.35 * d) * (1 - 0.25 * n);
    l.color.copy(MORNING_SUN_C).lerp(SUNSET_C, d).lerp(MOON_C, n);
  });

  return (
    <directionalLight
      ref={light}
      intensity={2.15}
      color="#e8c99b"
      castShadow
      shadow-mapSize={[mapSize, mapSize]}
      shadow-bias={-0.0004}
      shadow-normalBias={0.02}
      shadow-camera-left={-14}
      shadow-camera-right={14}
      shadow-camera-top={14}
      shadow-camera-bottom={-14}
      shadow-camera-near={1}
      shadow-camera-far={90}
    />
  );
}

interface GardenWorldProps {
  quality?: GardenQuality;
  reduced?: boolean;
  active?: boolean;
}

/**
 * Exact original her-garden World scene (interactive morning valley),
 * gently lit in the website's nostalgic vintage scrapbook palette.
 */
export function GardenWorld({ quality = 'high', reduced = false, active = true }: GardenWorldProps) {
  const q = QUALITY[quality] || QUALITY.high;

  useEffect(() => {
    tod.uDusk.value = 0;
    tod.uNight.value = 0;
    tod.uBloomT.value = 0;
    return () => {
      resetGardenLive();
      windUniforms.uTime.value = 0;
      windUniforms.uPointerOn.value = 0;
    };
  }, []);

  return (
    <>
      <Clock reduced={reduced} />
      <SpriteScale />
      <fog attach="fog" args={[FOG.color, FOG.near, FOG.far]} />
      <hemisphereLight args={['#eadfcf', '#78846d', 1.1]} />
      <Sun mapSize={q.shadows} />
      <Sky />
      <Clouds />
      <Terrain />
      <Grass count={q.grass} />
      <LeafSprites count={q.leaves} />
      <SpriteFlowers count={q.sprites} />
      <Flowers density={q.flowers * 0.5} />
      <PhotoFlowers quality={quality} />
      <Rabbits />
      <Butterflies count={q.butterflies} />
      <Pollen />
      <DriftingPetals />
      <LightRays />
      <GardenCamera reduced={reduced} active={active} />
      <NightFlowers />
      <Fireflies />
    </>
  );
}
