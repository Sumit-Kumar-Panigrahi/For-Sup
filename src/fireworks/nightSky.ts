import * as THREE from 'three';
import { mulberry32, type FireworksQuality } from './shared';

/**
 * Layered night sky: a procedural midnight-blue dome (moon glow, drifting
 * haze/clouds, vignette, subtle dither) plus hundreds of twinkling stars.
 * Both are drawn directly in clip space so they never need rebuilding on
 * resize — only a couple of uniforms change.
 */

export interface NightSky {
  group: THREE.Group;
  update(time: number): void;
  /** Subtle warm bloom in the sky near a burst. */
  pulseFlash(u: number, v: number, strength: number, r: number, g: number, b: number): void;
  setTwinkle(amplitude: number): void;
  resize(width: number, height: number, pixelRatio: number): void;
  dispose(): void;
}

const SKY_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const SKY_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform float uTime;
  uniform float uAspect;
  uniform float uFlash;
  uniform vec2 uFlashPos;
  uniform vec3 uFlashColor;

  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 345.45));
    p += dot(p, p + 34.345);
    return fract(p.x * p.y);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 rot = mat2(0.8, -0.6, 0.6, 0.8);
    for (int i = 0; i < 5; i++) {
      v += a * noise(p);
      p = rot * p * 2.03 + 11.7;
      a *= 0.5;
    }
    return v;
  }

  void main() {
    float y = vUv.y;
    vec2 aspectUv = vec2((vUv.x - 0.5) * uAspect, y - 0.5);

    // Deep midnight-blue vertical gradient with a faint plum horizon.
    vec3 top = vec3(0.006, 0.014, 0.052);
    vec3 mid = vec3(0.018, 0.045, 0.125);
    vec3 low = vec3(0.038, 0.074, 0.165);
    vec3 col = mix(low, mid, smoothstep(0.06, 0.46, y));
    col = mix(col, top, smoothstep(0.42, 0.98, y));

    // Distant horizon warmth (a far-away town / dusk glow), kept very subtle.
    float town = exp(-pow((y - 0.015) * 5.2, 2.0)) * (0.35 + 0.65 * exp(-pow((vUv.x - 0.5) * 2.1, 2.0)));
    col += vec3(0.115, 0.055, 0.07) * town * 0.55;
    float roseHorizon = exp(-pow((y - 0.06) * 7.0, 2.0)) * exp(-pow((vUv.x - 0.22) * 1.6, 2.0));
    col += vec3(0.085, 0.036, 0.06) * roseHorizon * 0.45;

    // Soft moonlit ambient glow, upper-right.
    vec2 moonUv = vec2(0.79, 0.81);
    vec2 md = (vUv - moonUv) * vec2(uAspect, 1.0);
    float moonDist = length(md);
    float moonHalo = exp(-moonDist * 6.5) * 0.34 + exp(-moonDist * 2.2) * 0.12;
    col += vec3(0.42, 0.52, 0.78) * moonHalo * 0.55;
    float moonDisc = smoothstep(0.038, 0.03, moonDist);
    col = mix(col, vec3(0.83, 0.88, 0.96), moonDisc * 0.5);
    // Soft crescent shadow so the moon feels atmospheric, not like a lamp.
    vec2 shadow = (vUv - (moonUv + vec2(-0.012, 0.012))) * vec2(uAspect, 1.0);
    float shadowDisc = smoothstep(0.033, 0.025, length(shadow));
    col = mix(col, vec3(0.02, 0.04, 0.1), shadowDisc * 0.55);

    // Two drifting haze / cloud sheets: soft, low contrast, never busy.
    vec2 cuv = vec2(vUv.x * uAspect * 1.35, y * 2.7);
    float cloudA = fbm(cuv + vec2(uTime * 0.012, -uTime * 0.003));
    float cloudB = fbm(cuv * 1.9 + vec2(-uTime * 0.008 + 4.3, uTime * 0.002 + 7.1));
    float cloud = smoothstep(0.48, 0.86, cloudA * 0.72 + cloudB * 0.4);
    float band = smoothstep(0.03, 0.26, y) * (1.0 - smoothstep(0.5, 0.92, y));
    float moonTint = exp(-length((vUv - moonUv) * vec2(uAspect * 0.55, 1.0)) * 2.2);
    col += vec3(0.16, 0.21, 0.34) * cloud * band * (0.14 + 0.2 * moonTint);
    // A lower, darker mist line for depth.
    float mist = smoothstep(0.3, 0.72, fbm(vec2(vUv.x * uAspect * 2.1 + uTime * 0.005, y * 5.0 + 2.7)));
    col += vec3(0.07, 0.1, 0.19) * mist * exp(-pow((y - 0.2) * 4.0, 2.0)) * 0.32;

    // Warm bloom near a bursting firework (driven from the scene).
    vec2 fd = (vUv - uFlashPos) * vec2(uAspect, 1.0);
    float bloom = exp(-length(fd) * 3.1) * uFlash;
    col += uFlashColor * bloom * 0.24;

    // Gentle vignette to pull the eye toward the centre of the sky.
    float vig = smoothstep(0.86, 0.25, length(aspectUv * vec2(0.78, 0.92)));
    col *= mix(0.62, 1.0, vig);

    // Fine static dither against 8-bit banding on dark gradients.
    float dither = (hash21(vUv * vec2(1927.0, 1081.0) + 0.37) - 0.5) / 255.0;
    col += dither * 1.4;

    gl_FragColor = vec4(col, 1.0);
  }
`;

const STAR_VERTEX = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uTwinkleAmp;
  attribute float aSize;
  attribute float aSeed;
  attribute float aTwinkle;
  attribute vec3 aColor;
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    vec2 clip = position.xy * 2.0 - 1.0;
    gl_Position = vec4(clip, 0.25, 1.0);
    float twinkle = 1.0 - aTwinkle + aTwinkle * (0.58 + 0.42 * sin(uTime * (0.55 + aSeed * 2.4) + aSeed * 61.0));
    vAlpha = uTwinkleAmp > 0.0001 ? 0.42 + 0.58 * twinkle : 0.82;
    vColor = aColor;
    gl_PointSize = aSize * uPixelRatio * (0.85 + 0.2 * twinkle);
  }
`;

const STAR_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    vec2 p = gl_PointCoord - 0.5;
    float d = length(p) * 2.0;
    if (d > 1.0) discard;
    float core = smoothstep(1.0, 0.0, d);
    float hot = pow(core, 4.0);
    vec3 col = vColor * (0.55 + 0.65 * core) + vec3(0.16) * hot;
    float alpha = (core * 0.75 + hot * 0.5) * vAlpha;
    gl_FragColor = vec4(col, alpha);
  }
`;

const STAR_COUNTS: Record<FireworksQuality, number> = { low: 320, medium: 520, high: 760 };

function buildStars(count: number, rng: () => number) {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const seeds = new Float32Array(count);
  const twinkles = new Float32Array(count);

  for (let i = 0; i < count; i += 1) {
    // Slightly denser toward the upper sky, but covering the whole frame.
    const x = rng();
    const y = Math.pow(rng(), 0.86);
    positions[i * 3] = x;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = 0;

    const roll = rng();
    const bright = roll < 0.8 ? 0.55 + rng() * 0.35 : 0.88 + rng() * 0.12;
    const tint = rng();
    // Cool blue-white to warm champagne-white.
    let r = bright;
    let g = bright;
    let b = bright;
    if (tint < 0.3) {
      r = bright * 0.82;
      g = bright * 0.9;
      b = Math.min(1, bright * 1.06);
    } else if (tint > 0.78) {
      r = bright * 1.0;
      g = bright * 0.92;
      b = bright * 0.8;
    }
    colors[i * 3] = r;
    colors[i * 3 + 1] = g;
    colors[i * 3 + 2] = b;

    const tiny = rng() < 0.58;
    sizes[i] = tiny ? 0.9 + rng() * 0.9 : 1.5 + rng() * 1.6 + (rng() < 0.06 ? 1.1 : 0);
    seeds[i] = rng();
    twinkles[i] = tiny ? 0.45 + rng() * 0.45 : 0.25 + rng() * 0.65;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
  geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geometry.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));
  geometry.setAttribute('aTwinkle', new THREE.BufferAttribute(twinkles, 1));
  return geometry;
}

export function createNightSky(quality: FireworksQuality): NightSky {
  const rng = mulberry32(20260118);
  const group = new THREE.Group();
  group.name = 'night-sky';

  const skyMaterial = new THREE.ShaderMaterial({
    vertexShader: SKY_VERTEX,
    fragmentShader: SKY_FRAGMENT,
    uniforms: {
      uTime: { value: 0 },
      uAspect: { value: 16 / 9 },
      uFlash: { value: 0 },
      uFlashPos: { value: new THREE.Vector2(0.5, 0.55) },
      uFlashColor: { value: new THREE.Color(1, 0.8, 0.5) },
    },
    depthTest: false,
    depthWrite: false,
    transparent: false,
  });

  const skyMesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), skyMaterial);
  skyMesh.frustumCulled = false;
  skyMesh.renderOrder = -1000;
  group.add(skyMesh);

  const starGeometry = buildStars(STAR_COUNTS[quality], rng);
  const starMaterial = new THREE.ShaderMaterial({
    vertexShader: STAR_VERTEX,
    fragmentShader: STAR_FRAGMENT,
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: 1 },
      uTwinkleAmp: { value: 1 },
    },
    depthTest: false,
    depthWrite: false,
    transparent: true,
    blending: THREE.AdditiveBlending,
  });
  const stars = new THREE.Points(starGeometry, starMaterial);
  stars.frustumCulled = false;
  stars.renderOrder = -900;
  group.add(stars);

  let flash = 0;
  let twinkleAmp = 1;

  return {
    group,
    update(time: number) {
      skyMaterial.uniforms.uTime.value = time;
      starMaterial.uniforms.uTime.value = time;
      starMaterial.uniforms.uTwinkleAmp.value = twinkleAmp;
      if (flash > 0) flash = Math.max(0, flash - 0.016 * 6.5);
      skyMaterial.uniforms.uFlash.value = flash;
    },
    pulseFlash(u: number, v: number, strength: number, r: number, g: number, b: number) {
      flash = Math.min(1.1, flash + strength);
      (skyMaterial.uniforms.uFlashPos.value as THREE.Vector2).set(u, v);
      (skyMaterial.uniforms.uFlashColor.value as THREE.Color).setRGB(r, g, b);
    },
    setTwinkle(amplitude: number) {
      twinkleAmp = amplitude;
    },
    resize(width: number, height: number, pixelRatio: number) {
      skyMaterial.uniforms.uAspect.value = Math.max(0.3, width / Math.max(1, height));
      starMaterial.uniforms.uPixelRatio.value = pixelRatio;
    },
    dispose() {
      skyMesh.geometry.dispose();
      skyMaterial.dispose();
      starGeometry.dispose();
      starMaterial.dispose();
    },
  };
}
