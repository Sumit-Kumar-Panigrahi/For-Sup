import * as THREE from 'three';
import { clamp } from '../lib/format';
import { FireworkParticles, type BurstShape } from './fireworkParticles';
import type { FireworksSoundSink } from './fireworksAudio';
import { PhotoFormation } from './photoFormation';
import type { FireworkPhotoData } from './photoData';
import {
  PALETTE_COLORS,
  computeLayout,
  originWorld,
  pickFireworksQuality,
  type FireworksLayout,
  type FireworksPalette,
  type FireworksQuality,
} from './shared';
import { FireworkSmoke } from './smoke';
import { createNightSky } from './nightSky';

/**
 * Cinematic Fireworks Photo Reveal — main Three.js scene.
 *
 * Timeline (non-reduced motion, seconds from mount):
 *   ~0.30       first rocket launches while the night sky finishes fading in
 *   0.35–7.4    a varied show of gold chrysanthemums, champagne sparkles,
 *               warm-white peonies and dusty-rose shells, plus distant bursts
 *   7.3–8.55    three "climax" shells launch toward the photo's left / right /
 *               top; they burst together at 8.55
 *   8.55–~12.5  thousands of real-photo particles stream out of those bursts
 *               and assemble the photograph while the golden halo rises and
 *               border sparkles fade in
 *   ~12.7       `onRevealComplete` fires -> the Continue button fades in
 *
 * Everything is deterministic, resizes without regenerating geometry and can
 * be torn down cleanly at any moment.
 */

export interface FireworksSceneOptions {
  container: HTMLElement;
  photo: FireworkPhotoData;
  quality?: FireworksQuality;
  reducedMotion: boolean;
  sound?: FireworksSoundSink | null;
  onRevealComplete?: () => void;
  onError?: (error: unknown) => void;
}

export interface FireworksSceneHandle {
  /** Stop launching new rockets / bursts (call when fading out to the next stage). */
  exit(): void;
  dispose(): void;
}

const NON_REDUCED_FORMATION_START = 8.55;
const REDUCED_FORMATION_START = 0.35;

interface LaunchEvent {
  at: number;
  palette: FireworksPalette;
  power: number;
  shape: BurstShape;
  duration: number;
  nx?: number;
  ny?: number;
  originIndex?: number;
}

interface PendingBurst {
  at: number;
  x: number;
  y: number;
  palette: FireworksPalette;
  power: number;
}

function buildLaunchEvents(reduced: boolean, formationStart: number): LaunchEvent[] {
  if (reduced) return [];
  const events: LaunchEvent[] = [
    { at: 0.35, nx: 0.38, ny: 0.66, palette: 'gold', power: 1.0, shape: 'chrysanthemum', duration: 1.12 },
    { at: 0.94, nx: 0.66, ny: 0.73, palette: 'rose', power: 0.9, shape: 'peony', duration: 1.2 },
    { at: 1.54, nx: 0.22, ny: 0.61, palette: 'champagne', power: 0.85, shape: 'ring', duration: 1.06 },
    { at: 2.14, nx: 0.79, ny: 0.65, palette: 'white', power: 1.0, shape: 'peony', duration: 1.22 },
    { at: 2.82, nx: 0.47, ny: 0.81, palette: 'gold', power: 1.12, shape: 'willow', duration: 1.18 },
    { at: 3.42, nx: 0.3, ny: 0.62, palette: 'rose', power: 0.86, shape: 'chrysanthemum', duration: 1.1 },
    { at: 3.99, nx: 0.69, ny: 0.75, palette: 'gold', power: 1.02, shape: 'chrysanthemum', duration: 1.25 },
    { at: 4.56, nx: 0.85, ny: 0.59, palette: 'champagne', power: 0.82, shape: 'chrysanthemum', duration: 1.08 },
    { at: 5.14, nx: 0.16, ny: 0.71, palette: 'white', power: 0.95, shape: 'ring', duration: 1.16 },
    { at: 5.72, nx: 0.52, ny: 0.6, palette: 'rose', power: 1.06, shape: 'peony', duration: 1.14 },
    { at: 6.26, nx: 0.73, ny: 0.79, palette: 'gold', power: 0.9, shape: 'willow', duration: 1.05 },
    { at: 6.66, nx: 0.28, ny: 0.69, palette: 'champagne', power: 0.96, shape: 'chrysanthemum', duration: 1.12 },
  ];

  // Three climax shells burst together right as the photograph begins to form.
  const climax: Array<Omit<LaunchEvent, 'at'>> = [
    { originIndex: 0, palette: 'gold', power: 1.16, shape: 'willow', duration: 1.16 },
    { originIndex: 1, palette: 'rose', power: 1.1, shape: 'chrysanthemum', duration: 1.2 },
    { originIndex: 2, palette: 'champagne', power: 1.24, shape: 'peony', duration: 1.24 },
  ];
  for (const shell of climax) events.push({ ...shell, at: formationStart - shell.duration });

  events.sort((a, b) => a.at - b.at);
  return events;
}

export function createFireworksScene(options: FireworksSceneOptions): FireworksSceneHandle {
  const { container, photo, sound } = options;
  const reduced = options.reducedMotion;
  const quality: FireworksQuality = options.quality ?? pickFireworksQuality();
  const formationStart = reduced ? REDUCED_FORMATION_START : NON_REDUCED_FORMATION_START;
  // Slightly more backing pixels on phones so the dense particle photograph
  // stays crisp instead of being softened by upscaling.
  const dprCap = quality === 'high' ? 1.75 : quality === 'medium' ? 1.5 : 1.5;

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: false,
    stencil: false,
    powerPreference: 'high-performance',
  });
  renderer.setClearColor(0x02040c, 1);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.domElement.className = 'fireworks-canvas';
  renderer.domElement.setAttribute('aria-hidden', 'true');
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-80, 80, 50, -50, 0.1, 100);
  camera.position.set(0, 0, 10);
  camera.lookAt(0, 0, 0);

  const measure = () => ({
    w: Math.max(2, container.clientWidth || window.innerWidth || 1280),
    h: Math.max(2, container.clientHeight || window.innerHeight || 720),
  });
  const initial = measure();
  let layout: FireworksLayout = computeLayout(initial.w, initial.h, photo.aspect);

  const sky = createNightSky(quality);
  if (reduced) sky.setTwinkle(0.15);
  scene.add(sky.group);

  const smoke = new FireworkSmoke();
  scene.add(smoke.points);

  const formation = new PhotoFormation({ photo, quality, reducedMotion: reduced });
  scene.add(formation.group);

  const timelineRng = (() => {
    let state = 0x1a2b3c4d;
    return () => {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      return state / 4294967296;
    };
  })();

  const pending: PendingBurst[] = [];
  let showTime = 0;
  let globalTime = 0;
  let formationElapsed = 0;
  let formationActive = false;
  let revealed = false;
  let exiting = false;
  let disposed = false;
  let nextDistantAt = reduced ? Number.POSITIVE_INFINITY : 1.75;
  let distantSide = 0;
  let last = performance.now();
  let raf = 0;
  let pixelRatio = Math.min(window.devicePixelRatio || 1, dprCap);

  const panFromX = (x: number): number => clamp(x / Math.max(1, layout.worldW * 0.5), -1, 1) * 0.85;

  const pulseSky = (x: number, y: number, palette: FireworksPalette, power: number) => {
    const key = palette === 'mixed' ? 'champagne' : palette;
    const rgb = PALETTE_COLORS[key][0];
    const u = clamp(x / layout.worldW + 0.5, 0, 1);
    const v = clamp(y / layout.worldH + 0.5, 0, 1);
    sky.pulseFlash(u, v, Math.min(0.34, 0.075 + 0.16 * power), rgb[0], rgb[1], rgb[2]);
  };

  const fireworks = new FireworkParticles({
    quality,
    onBurst: (x, y, palette, power, shape) => {
      const pan = panFromX(x);
      if (shape === 'distant') {
        sound?.distantBurst(pan, power);
        smoke.puff(x, y, palette, power, 1);
        return;
      }
      if (shape === 'crackle') {
        sound?.crackle(pan, power, 0.01);
        pulseSky(x, y, palette, power * 0.5);
        smoke.puff(x, y, palette, power, 1);
        return;
      }
      sound?.explosion(pan, power, palette);
      pulseSky(x, y, palette, power);
      smoke.puff(x, y, palette, power, power >= 0.95 ? 2 : 1);
      if (!reduced && power >= 0.9) {
        pending.push({
          at: showTime + 0.27 + timelineRng() * 0.16,
          x,
          y,
          palette: palette === 'rose' ? 'rose' : 'champagne',
          power: power * 0.5,
        });
      }
    },
  });
  scene.add(fireworks.points);

  const events = buildLaunchEvents(reduced, formationStart);
  let eventCursor = 0;

  const launch = (event: LaunchEvent) => {
    let x: number;
    let y: number;
    if (event.originIndex !== undefined) {
      const origin = originWorld(layout, event.originIndex);
      x = origin.x;
      y = origin.y;
    } else {
      x = ((event.nx ?? 0.5) - 0.5) * layout.worldW;
      y = ((event.ny ?? 0.65) - 0.5) * layout.worldH;
    }
    const pan = panFromX(x);
    fireworks.launchRocket(
      {
        x,
        y,
        power: event.power,
        palette: event.palette,
        shape: event.shape,
        duration: event.duration,
        worldW: layout.worldW,
        worldH: layout.worldH,
        pan,
      },
      event.originIndex !== undefined
    );
    sound?.rocketLaunch(pan, event.power);
  };

  const triggerDistant = () => {
    const fromLeft = distantSide % 2 === 0;
    distantSide += 1;
    const nx = fromLeft ? 0.06 + timelineRng() * 0.08 : 0.86 + timelineRng() * 0.08;
    const ny = 0.58 + timelineRng() * 0.14;
    const x = (nx - 0.5) * layout.worldW;
    const y = (ny - 0.5) * layout.worldH;
    const palettes: FireworksPalette[] = ['champagne', 'white', 'rose', 'gold'];
    const palette = palettes[distantSide % palettes.length];
    const power = 0.56 + timelineRng() * 0.16;
    fireworks.burst(x, y, palette, power, 'distant');
  };

  const resize = () => {
    if (disposed) return;
    const { w, h } = measure();
    pixelRatio = Math.min(window.devicePixelRatio || 1, dprCap);
    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(w, h, false);
    layout = computeLayout(w, h, photo.aspect);
    camera.left = -layout.worldW / 2;
    camera.right = layout.worldW / 2;
    camera.top = layout.worldH / 2;
    camera.bottom = -layout.worldH / 2;
    camera.updateProjectionMatrix();
    sky.resize(w, h, pixelRatio);
    fireworks.resize(h * pixelRatio);
    smoke.resize(h * pixelRatio);
    formation.setLayout(layout, pixelRatio, h * pixelRatio);
  };
  resize();

  const handleLost = (event: Event) => {
    event.preventDefault();
    if (disposed) return;
    options.onError?.(new Error('The fireworks WebGL context was lost.'));
  };
  renderer.domElement.addEventListener('webglcontextlost', handleLost, false);

  let resizeObserver: ResizeObserver | null = null;
  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(() => resize());
    resizeObserver.observe(container);
  }
  window.addEventListener('resize', resize);
  window.addEventListener('orientationchange', resize);

  const tick = (now: number) => {
    if (disposed) return;
    raf = window.requestAnimationFrame(tick);
    // Clamp dt so returning from a hidden tab never teleports the show, while
    // still keeping the timeline close to real seconds on slower devices.
    const dt = Math.min(0.1, Math.max(0.001, (now - last) / 1000));
    last = now;
    showTime += dt;
    globalTime += dt;

    if (!exiting) {
      while (eventCursor < events.length && showTime >= events[eventCursor].at) {
        launch(events[eventCursor]);
        eventCursor += 1;
      }
      for (let i = pending.length - 1; i >= 0; i -= 1) {
        if (showTime >= pending[i].at) {
          const p = pending[i];
          pending.splice(i, 1);
          fireworks.burst(p.x, p.y, p.palette, p.power, 'crackle');
        }
      }
      if (!reduced && showTime >= nextDistantAt) {
        triggerDistant();
        nextDistantAt = showTime + (revealed ? 2.6 + timelineRng() * 1.1 : 1.9 + timelineRng() * 0.9);
      }
    }

    fireworks.update(dt, globalTime);
    smoke.update(dt);
    sky.update(globalTime);

    if (!formationActive && showTime >= formationStart) {
      formationActive = true;
      formationElapsed = Math.max(0, showTime - formationStart);
      sound?.shimmer(formation.readyAt + 0.35);
    }
    if (formationActive) {
      if (!exiting) formationElapsed += dt;
      formation.update(formationElapsed, globalTime);
      if (!revealed && formationElapsed >= formation.readyAt) {
        revealed = true;
        options.onRevealComplete?.();
      }
    } else {
      formation.update(-1, globalTime);
    }

    renderer.render(scene, camera);
  };

  last = performance.now();
  raf = window.requestAnimationFrame(tick);

  const dispose = () => {
    if (disposed) return;
    disposed = true;
    window.cancelAnimationFrame(raf);
    renderer.domElement.removeEventListener('webglcontextlost', handleLost, false);
    resizeObserver?.disconnect();
    window.removeEventListener('resize', resize);
    window.removeEventListener('orientationchange', resize);
    pending.length = 0;
    fireworks.dispose();
    smoke.dispose();
    formation.dispose();
    sky.dispose();
    renderer.dispose();
    try {
      renderer.forceContextLoss();
    } catch {
      // Context may already be gone.
    }
    if (renderer.domElement.parentNode === container) container.removeChild(renderer.domElement);
  };

  return {
    exit() {
      exiting = true;
      pending.length = 0;
    },
    dispose,
  };
}
