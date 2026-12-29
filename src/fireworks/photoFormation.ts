import * as THREE from 'three';
import type { FireworkPhotoData } from './photoData';
import {
  CLIMAX_ORIGINS,
  mulberry32,
  photoShare,
  type FireworksLayout,
  type FireworksQuality,
} from './shared';

/**
 * The photograph itself, assembled from thousands of GPU particles.
 *
 * Every particle stores the real colour of its cell of the supplied photo and
 * a normalised position inside the photo frame. The vertex shader computes
 * its target from the current layout (so resizing never distorts the aspect
 * ratio), then animates it along a quadratic Bezier from one of the three
 * climax bursts into place. A warm rounded-rectangle halo and a ring of
 * twinkling border sparkles frame the finished photograph.
 */

export interface PhotoFormationOptions {
  photo: FireworkPhotoData;
  quality: FireworksQuality;
  reducedMotion: boolean;
}

const PHOTO_VERTEX = /* glsl */ `
  uniform float uTime;
  uniform float uGlobalTime;
  uniform float uPhotoW;
  uniform float uPhotoH;
  uniform vec2 uCenter;
  uniform float uPointSize;
  uniform float uReduced;

  attribute vec2 aStart;
  attribute vec2 aCtrl;
  attribute vec3 aColor;
  attribute vec3 aMeta; // delay, duration, seed

  varying vec3 vColor;
  varying float vAlpha;
  varying float vArrived;
  varying float vSeed;

  void main() {
    float t = clamp((uTime - aMeta.x) / aMeta.y, 0.0, 1.0);
    float ease = 1.0 - pow(1.0 - t, 3.0);

    // Target in photo-centred width/height coefficients (+y up).
    vec2 target = vec2(position.x - 0.5, 0.5 - position.y);
    vec2 p2 = mix(mix(aStart, aCtrl, ease), mix(aCtrl, target, ease), ease);

    // Gentle sparkle wobble while travelling; zero once settled.
    float flight = sin(3.14159265 * t);
    float seed = aMeta.z;
    p2.x += sin(uGlobalTime * (5.0 + seed * 6.5) + seed * 41.0) * flight * 0.011 * (1.0 - uReduced * 0.72);
    p2.y += cos(uGlobalTime * (4.2 + seed * 5.0) + seed * 29.0) * flight * 0.013 * (1.0 - uReduced * 0.72);

    vec2 world = uCenter + p2 * vec2(uPhotoW, uPhotoH);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(world, 0.0, 1.0);

    float arrived = smoothstep(0.87, 1.0, t);
    float sizeFactor = mix(0.6, 1.0, smoothstep(0.12, 0.94, t));
    // Gentle breathe after arrival (kept small so the settled photograph stays
    // crisp and only shimmers faintly like living stardust).
    float breathe = 1.0 + arrived * 0.018 * sin(uGlobalTime * (1.15 + seed * 1.9) + seed * 53.0) * (1.0 - uReduced * 0.65);
    gl_PointSize = max(1.0, uPointSize * sizeFactor * breathe);

    float born = smoothstep(0.0, 0.06, t);
    float shimmer = 0.028 * sin(uGlobalTime * (2.0 + seed * 3.2) + seed * 83.0) * (1.0 - uReduced * 0.7);
    vAlpha = born * (1.0 + arrived * shimmer);
    vColor = aColor;
    vArrived = arrived;
    vSeed = seed;
  }
`;

const PHOTO_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec3 vColor;
  varying float vAlpha;
  varying float vArrived;
  varying float vSeed;

  void main() {
    vec2 p = gl_PointCoord - 0.5;
    float d = length(p) * 2.0;
    if (d > 1.0) discard;
    // Nearly solid discs with a thin antialiased rim. Once settled, every
    // particle's opaque core covers its whole grid cell (including corners,
    // even with sub-cell jitter), so neighbours overlap continuously and no
    // night-sky background can peek through as cracks or grain. While flying
    // they still glow like warm embers; on arrival they settle to the exact
    // sampled colours of the original photograph.
    float disc = 1.0 - smoothstep(0.8, 1.0, d);
    vec3 flightColor = min(vec3(1.25), vColor * 1.18 + vec3(0.12, 0.09, 0.05));
    vec3 col = mix(flightColor, vColor, vArrived);
    gl_FragColor = vec4(col, clamp(disc * vAlpha, 0.0, 1.0));
  }
`;

const HALO_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const HALO_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform float uOpacity;
  uniform float uTime;

  float sdRoundBox(vec2 p, vec2 b, float r) {
    vec2 q = abs(p) - b + r;
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
  }

  void main() {
    // The halo plane is 1.9x the photo width and 2.3x the photo height, so the
    // photo's rounded rectangle sits at half extents (0.5263, 0.4348).
    vec2 q = (vUv - 0.5) * 2.0;
    float d = sdRoundBox(q, vec2(0.5263, 0.4348), 0.045);

    float outer = exp(-max(d, 0.0) * 7.5);
    float edge = exp(-abs(d) * 22.0);
    float inner = smoothstep(0.08, -0.3, d) * 0.24;
    float breathe = 0.9 + 0.1 * sin(uTime * 0.85);
    float glow = (outer * 0.7 + edge * 0.32 + inner) * breathe;

    vec3 deepGold = vec3(1.0, 0.58, 0.22);
    vec3 paleGold = vec3(1.0, 0.86, 0.6);
    vec3 warm = mix(deepGold, paleGold, clamp(outer * 0.9 + edge * 0.6, 0.0, 1.0));

    gl_FragColor = vec4(warm, clamp(glow * uOpacity, 0.0, 1.0));
  }
`;

const SPARKLE_VERTEX = /* glsl */ `
  uniform float uGlobalTime;
  uniform float uPixelRatio;
  uniform vec2 uCenter;
  uniform float uPhotoW;
  uniform float uPhotoH;
  uniform float uOpacity;
  uniform float uMotion;

  attribute vec3 aColor;
  attribute float aSize;
  attribute float aSeed;

  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    float motion = uMotion;
    vec2 drift = vec2(
      sin(uGlobalTime * 0.42 + aSeed * 19.0),
      cos(uGlobalTime * 0.36 + aSeed * 23.0)
    ) * 0.024 * motion;
    vec2 p = uCenter + (position.xy + drift) * vec2(uPhotoW, uPhotoH);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 0.0, 1.0);

    float wave = 0.5 + 0.5 * sin(uGlobalTime * (0.85 + aSeed * 2.1) * 1.9 + aSeed * 90.0);
    float twinkle = mix(0.86, wave, motion);
    vAlpha = uOpacity * (0.14 + 0.86 * twinkle * twinkle);
    vColor = aColor;
    gl_PointSize = max(1.0, aSize * uPixelRatio * (0.72 + 0.46 * twinkle));
  }
`;

const SPARKLE_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    vec2 p = gl_PointCoord - 0.5;
    float d = length(p) * 2.0;
    if (d > 1.0) discard;
    float glow = pow(1.0 - d, 2.4);
    float core = pow(max(0.0, 1.0 - d * 1.7), 3.0);
    // Four-point star glint for the larger sparkles.
    float cross = max(0.0, 1.0 - abs(p.x) * 16.0) * max(0.0, 1.0 - abs(p.y) * 2.1);
    cross += max(0.0, 1.0 - abs(p.y) * 16.0) * max(0.0, 1.0 - abs(p.x) * 2.1);
    vec3 col = vColor * (glow + core * 0.5) + vec3(1.0, 0.95, 0.82) * cross * 0.34;
    gl_FragColor = vec4(col, vAlpha * clamp(glow * 0.55 + core * 0.5 + cross * 0.3, 0.0, 1.0));
  }
`;

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

const SPARK_COLORS: ReadonlyArray<readonly [number, number, number]> = [
  [1.0, 0.8, 0.46],
  [1.0, 0.9, 0.68],
  [1.0, 0.97, 0.9],
  [1.0, 0.72, 0.7],
];

export class PhotoFormation {
  readonly group: THREE.Group;
  readonly count: number;
  /** Seconds after formation start when every particle has arrived and the
   *  halo/sparkles have settled; the Continue button appears after this. */
  readonly readyAt: number;
  private readonly reduced: boolean;
  private readonly pointCoverage: number;
  private readonly cols: number;
  private readonly rows: number;
  private readonly photoGeometry: THREE.BufferGeometry;
  private readonly photoMaterial: THREE.ShaderMaterial;
  private readonly haloMesh: THREE.Mesh;
  private readonly haloGeometry: THREE.PlaneGeometry;
  private readonly haloMaterial: THREE.ShaderMaterial;
  private readonly sparkGeometry: THREE.BufferGeometry;
  private readonly sparkMaterial: THREE.ShaderMaterial;
  private readonly sparkles: THREE.Points;
  private haloStart: number;
  private haloDuration: number;
  private sparkleStart: number;
  private disposed = false;

  constructor(options: PhotoFormationOptions) {
    this.reduced = options.reducedMotion;
    const rng = mulberry32(0x901170);

    const total = options.photo.count;
    const wanted = Math.max(600, Math.round(total * photoShare(options.quality)));
    this.count = Math.min(total, wanted);
    this.pointCoverage = Math.sqrt(total / this.count);
    this.cols = Math.max(1, options.photo.cols);
    this.rows = Math.max(1, options.photo.rows);

    const uv = new Float32Array(this.count * 3);
    const start = new Float32Array(this.count * 2);
    const ctrl = new Float32Array(this.count * 2);
    const color = new Float32Array(this.count * 3);
    const meta = new Float32Array(this.count * 3);

    // When the whole dataset is used (every current tier) keep the natural
    // row-major draw order: overlapping discs then resolve to a stable,
    // crisp neighbour order instead of a random speckle. Only a trimmed
    // subset is shuffled so it still covers the entire photo evenly.
    const indices = new Uint32Array(total);
    for (let i = 0; i < total; i += 1) indices[i] = i;
    if (this.count < total) {
      for (let i = total - 1; i > 0; i -= 1) {
        const j = Math.floor(rng() * (i + 1));
        const tmp = indices[i];
        indices[i] = indices[j];
        indices[j] = tmp;
      }
    }

    const delaySpan = options.reducedMotion ? 0.12 : 0.92;
    const baseDelay = options.reducedMotion ? 0.02 : 0.06;
    const durMin = options.reducedMotion ? 0.62 : 1.85;
    const durSpan = options.reducedMotion ? 0.25 : 0.65;
    let maxArrival = 0;

    for (let k = 0; k < this.count; k += 1) {
      const src = indices[k];
      const u = options.photo.positions[src * 2];
      const v = options.photo.positions[src * 2 + 1];
      uv[k * 3] = u;
      uv[k * 3 + 1] = v;
      uv[k * 3 + 2] = 0;

      color[k * 3] = options.photo.colors[src * 3];
      color[k * 3 + 1] = options.photo.colors[src * 3 + 1];
      color[k * 3 + 2] = options.photo.colors[src * 3 + 2];

      // Emerge from the nearest of the three climax bursts: left, right or top.
      const originIndex = u < 0.36 ? 0 : u > 0.64 ? 1 : 2;
      const origin = CLIMAX_ORIGINS[originIndex];
      const angle = rng() * Math.PI * 2;
      const radius = Math.sqrt(rng());
      // Scatter is anisotropic in coefficient space to look round in world space.
      const sx = origin[0] + Math.cos(angle) * radius * 0.125;
      const sy = origin[1] + Math.sin(angle) * radius * 0.2;
      start[k * 2] = sx;
      start[k * 2 + 1] = sy;

      const tx = u - 0.5;
      const ty = 0.5 - v;
      const len = Math.hypot(tx, ty) || 1;
      const cx = sx * 0.46 + tx * 0.54 + (tx / len) * 0.055 * (rng() - 0.32);
      const cy = sy * 0.4 + ty * 0.6 + 0.12 + (rng() - 0.5) * 0.13 + Math.abs(tx / len) * 0.028;
      ctrl[k * 2] = cx;
      ctrl[k * 2 + 1] = cy;

      // A gentle cloud of delays sweeping diagonally, plus per-particle scatter.
      const wave = (u * 0.55 + (1 - v) * 0.45) * (options.reducedMotion ? 0.4 : 0.62) + rng() * 0.3;
      const delay = baseDelay + wave * delaySpan;
      const duration = durMin + rng() * durSpan;
      const seed = rng();
      meta[k * 3] = delay;
      meta[k * 3 + 1] = duration;
      meta[k * 3 + 2] = seed;
      maxArrival = Math.max(maxArrival, delay + duration);
    }

    this.photoGeometry = new THREE.BufferGeometry();
    this.photoGeometry.setAttribute('position', new THREE.BufferAttribute(uv, 3));
    this.photoGeometry.setAttribute('aStart', new THREE.BufferAttribute(start, 2));
    this.photoGeometry.setAttribute('aCtrl', new THREE.BufferAttribute(ctrl, 2));
    this.photoGeometry.setAttribute('aColor', new THREE.BufferAttribute(color, 3));
    this.photoGeometry.setAttribute('aMeta', new THREE.BufferAttribute(meta, 3));

    this.photoMaterial = new THREE.ShaderMaterial({
      vertexShader: PHOTO_VERTEX,
      fragmentShader: PHOTO_FRAGMENT,
      uniforms: {
        uTime: { value: -1 },
        uGlobalTime: { value: 0 },
        uPhotoW: { value: 100 },
        uPhotoH: { value: 56 },
        uCenter: { value: new THREE.Vector2(0, 0) },
        uPointSize: { value: 8 },
        uReduced: { value: options.reducedMotion ? 1 : 0 },
      },
      transparent: true,
      depthTest: false,
      depthWrite: false,
      blending: THREE.NormalBlending,
    });
    const photoPoints = new THREE.Points(this.photoGeometry, this.photoMaterial);
    photoPoints.frustumCulled = false;
    photoPoints.renderOrder = 20;

    this.haloGeometry = new THREE.PlaneGeometry(1, 1);
    this.haloMaterial = new THREE.ShaderMaterial({
      vertexShader: HALO_VERTEX,
      fragmentShader: HALO_FRAGMENT,
      uniforms: {
        uOpacity: { value: 0 },
        uTime: { value: 0 },
      },
      transparent: true,
      depthTest: false,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.haloMesh = new THREE.Mesh(this.haloGeometry, this.haloMaterial);
    this.haloMesh.frustumCulled = false;
    this.haloMesh.renderOrder = 10;

    // --- Border sparkles ---------------------------------------------------
    const sparkCount = options.quality === 'high' ? 112 : options.quality === 'medium' ? 68 : 40;
    const anchors = new Float32Array(sparkCount * 3);
    const sparkColors = new Float32Array(sparkCount * 3);
    const sparkSizes = new Float32Array(sparkCount);
    const sparkSeeds = new Float32Array(sparkCount);
    for (let i = 0; i < sparkCount; i += 1) {
      const side = Math.floor(rng() * 4);
      const along = rng() * 2 - 1;
      let ax: number;
      let ay: number;
      if (side < 2) {
        const sign = side === 0 ? -1 : 1;
        ax = sign * (0.53 + Math.pow(rng(), 1.3) * 0.17);
        ay = along * (0.57 + rng() * 0.07);
      } else {
        const sign = side === 2 ? -1 : 1;
        ay = sign * (0.53 + Math.pow(rng(), 1.3) * 0.14);
        ax = along * (0.56 + rng() * 0.12);
      }
      const tint = SPARK_COLORS[Math.floor(rng() * SPARK_COLORS.length)];
      const bright = 0.8 + rng() * 0.2;
      anchors[i * 3] = ax;
      anchors[i * 3 + 1] = ay;
      anchors[i * 3 + 2] = 0;
      sparkColors[i * 3] = tint[0] * bright;
      sparkColors[i * 3 + 1] = tint[1] * bright;
      sparkColors[i * 3 + 2] = tint[2] * bright;
      sparkSizes[i] = 1.8 + Math.pow(rng(), 2.2) * 4.2;
      sparkSeeds[i] = rng();
    }
    this.sparkGeometry = new THREE.BufferGeometry();
    this.sparkGeometry.setAttribute('position', new THREE.BufferAttribute(anchors, 3));
    this.sparkGeometry.setAttribute('aColor', new THREE.BufferAttribute(sparkColors, 3));
    this.sparkGeometry.setAttribute('aSize', new THREE.BufferAttribute(sparkSizes, 1));
    this.sparkGeometry.setAttribute('aSeed', new THREE.BufferAttribute(sparkSeeds, 1));
    this.sparkMaterial = new THREE.ShaderMaterial({
      vertexShader: SPARKLE_VERTEX,
      fragmentShader: SPARKLE_FRAGMENT,
      uniforms: {
        uGlobalTime: { value: 0 },
        uPixelRatio: { value: 1 },
        uCenter: { value: new THREE.Vector2(0, 0) },
        uPhotoW: { value: 100 },
        uPhotoH: { value: 56 },
        uOpacity: { value: 0 },
        uMotion: { value: options.reducedMotion ? 0 : 1 },
      },
      transparent: true,
      depthTest: false,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.sparkles = new THREE.Points(this.sparkGeometry, this.sparkMaterial);
    this.sparkles.frustumCulled = false;
    this.sparkles.renderOrder = 26;

    this.group = new THREE.Group();
    this.group.name = 'photo-formation';
    this.group.add(this.haloMesh, photoPoints, this.sparkles);

    // Halo / sparkle schedule (seconds after formation begins).
    this.haloStart = options.reducedMotion ? 0.2 : 1.7;
    this.haloDuration = options.reducedMotion ? 0.45 : 1.55;
    this.sparkleStart = Math.max(0, maxArrival - (options.reducedMotion ? 0.2 : 0.75));
    this.readyAt = maxArrival + (options.reducedMotion ? 0.22 : 0.5);
  }

  /**
   * Recompute photo placement, particle size and halo geometry for the viewport.
   * `drawingBufferHeight` is the WebGL canvas height in device pixels.
   */
  setLayout(layout: FireworksLayout, pixelRatio: number, drawingBufferHeight: number): void {
    const { photoW, photoH, centerX, centerY } = layout;
    const center = new THREE.Vector2(centerX, centerY);
    const pixelsPerWorld = drawingBufferHeight / layout.worldH;
    const spacingWorld =
      0.5 * (photoW / this.cols + photoH / this.rows);
    // Diameter ≈ 2.05 grid steps: the opaque core alone reaches past the far
    // corner of each cell, so the settled particles form a continuous image
    // with no gaps while retaining a subtle sparkling-particle texture.
    const pointSize = spacingWorld * pixelsPerWorld * this.pointCoverage * 2.05;

    const pu = this.photoMaterial.uniforms;
    pu.uPhotoW.value = photoW;
    pu.uPhotoH.value = photoH;
    pu.uPointSize.value = Math.max(1.5, pointSize);
    (pu.uCenter.value as THREE.Vector2).copy(center);

    this.haloMesh.position.set(centerX, centerY, 0);
    this.haloMesh.scale.set(photoW * 1.9, photoH * 2.3, 1);

    const su = this.sparkMaterial.uniforms;
    su.uPhotoW.value = photoW;
    su.uPhotoH.value = photoH;
    (su.uCenter.value as THREE.Vector2).copy(center);
    su.uPixelRatio.value = pixelRatio;
  }

  update(elapsed: number, globalTime: number): void {
    if (this.disposed) return;
    const pu = this.photoMaterial.uniforms;
    pu.uTime.value = elapsed;
    pu.uGlobalTime.value = globalTime;
    (this.sparkMaterial.uniforms.uGlobalTime as { value: number }).value = globalTime;

    if (elapsed < 0) {
      this.haloMaterial.uniforms.uOpacity.value = 0;
      this.sparkMaterial.uniforms.uOpacity.value = 0;
      return;
    }

    const halo = smoothstep(this.haloStart, this.haloStart + this.haloDuration, elapsed);
    this.haloMaterial.uniforms.uTime.value = globalTime;
    this.haloMaterial.uniforms.uOpacity.value = halo * 0.95;
    const sparkle = smoothstep(this.sparkleStart, this.sparkleStart + (this.reduced ? 0.35 : 0.9), elapsed);
    this.sparkMaterial.uniforms.uOpacity.value = sparkle;
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.photoGeometry.dispose();
    this.photoMaterial.dispose();
    this.haloGeometry.dispose();
    this.haloMaterial.dispose();
    this.sparkGeometry.dispose();
    this.sparkMaterial.dispose();
  }
}
