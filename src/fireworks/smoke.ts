import * as THREE from 'three';
import type { FireworksPalette } from './shared';

/**
 * Lightweight smoke residue: a few large, very soft, light-tinted puffs left
 * behind by each burst that slowly expand, drift and dissolve. Drawn with
 * normal blending in pale, smoke-lit tones so they gently veil the stars
 * behind a shell without ever darkening the sky (no sooty blobs).
 */

const CAPACITY = 84;

const SMOKE_VERTEX = /* glsl */ `
  uniform float uPixelsPerWorld;
  attribute vec3 aColor;
  attribute float aAlpha;
  attribute float aSize;
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = clamp(aSize * uPixelsPerWorld, 1.0, 360.0);
    vColor = aColor;
    vAlpha = aAlpha;
  }
`;

const SMOKE_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    vec2 p = gl_PointCoord - 0.5;
    float d = length(p) * 2.0;
    if (d > 1.0) discard;
    float soft = pow(1.0 - d, 2.3);
    gl_FragColor = vec4(vColor, vAlpha * soft);
  }
`;

const TINTS: Record<Exclude<FireworksPalette, 'mixed'>, [number, number, number]> = {
  gold: [0.93, 0.82, 0.66],
  champagne: [0.9, 0.84, 0.76],
  white: [0.8, 0.85, 0.96],
  rose: [0.92, 0.76, 0.82],
};

export class FireworkSmoke {
  readonly points: THREE.Points;
  private readonly geometry: THREE.BufferGeometry;
  private readonly material: THREE.ShaderMaterial;
  private readonly px = new Float32Array(CAPACITY);
  private readonly py = new Float32Array(CAPACITY);
  private readonly vx = new Float32Array(CAPACITY);
  private readonly vy = new Float32Array(CAPACITY);
  private readonly age = new Float32Array(CAPACITY);
  private readonly life = new Float32Array(CAPACITY);
  private readonly size0 = new Float32Array(CAPACITY);
  private readonly size1 = new Float32Array(CAPACITY);
  private readonly peak = new Float32Array(CAPACITY);
  private readonly cr = new Float32Array(CAPACITY);
  private readonly cg = new Float32Array(CAPACITY);
  private readonly cb = new Float32Array(CAPACITY);
  private readonly alive = new Uint8Array(CAPACITY);
  private readonly aPos: Float32Array;
  private readonly aColor: Float32Array;
  private readonly aAlpha: Float32Array;
  private readonly aSize: Float32Array;
  private cursor = 0;
  private disposed = false;

  constructor() {
    this.aPos = new Float32Array(CAPACITY * 3);
    this.aColor = new Float32Array(CAPACITY * 3);
    this.aAlpha = new Float32Array(CAPACITY);
    this.aSize = new Float32Array(CAPACITY);

    this.geometry = new THREE.BufferGeometry();
    const pa = new THREE.BufferAttribute(this.aPos, 3);
    pa.setUsage(THREE.DynamicDrawUsage);
    const ca = new THREE.BufferAttribute(this.aColor, 3);
    ca.setUsage(THREE.DynamicDrawUsage);
    const aa = new THREE.BufferAttribute(this.aAlpha, 1);
    aa.setUsage(THREE.DynamicDrawUsage);
    const sa = new THREE.BufferAttribute(this.aSize, 1);
    sa.setUsage(THREE.DynamicDrawUsage);
    this.geometry.setAttribute('position', pa);
    this.geometry.setAttribute('aColor', ca);
    this.geometry.setAttribute('aAlpha', aa);
    this.geometry.setAttribute('aSize', sa);

    this.material = new THREE.ShaderMaterial({
      vertexShader: SMOKE_VERTEX,
      fragmentShader: SMOKE_FRAGMENT,
      uniforms: { uPixelsPerWorld: { value: 9 } },
      transparent: true,
      depthTest: false,
      depthWrite: false,
      blending: THREE.NormalBlending,
    });

    this.points = new THREE.Points(this.geometry, this.material);
    this.points.frustumCulled = false;
    this.points.renderOrder = 8;
  }

  resize(pixelHeight: number): void {
    this.material.uniforms.uPixelsPerWorld.value = Math.max(1, pixelHeight / 100);
  }

  puff(x: number, y: number, palette: FireworksPalette, power: number, count = 2): void {
    if (this.disposed) return;
    const key: Exclude<FireworksPalette, 'mixed'> = palette === 'mixed' ? 'champagne' : palette;
    const tint = TINTS[key];
    for (let n = 0; n < count; n += 1) {
      const i = this.cursor;
      this.cursor = (this.cursor + 1) % CAPACITY;
      const spread = 3.2 + power * 2.4;
      this.px[i] = x + (Math.random() - 0.5) * spread;
      this.py[i] = y + (Math.random() - 0.5) * spread * 0.8 + 1.5;
      this.vx[i] = (Math.random() - 0.5) * 1.2;
      this.vy[i] = 0.5 + Math.random() * 0.9;
      this.age[i] = 0;
      this.life[i] = 2.2 + Math.random() * 1.5;
      this.size0[i] = 11 + Math.random() * 6 + power * 3;
      this.size1[i] = this.size0[i] * (2.1 + Math.random() * 0.5);
      this.peak[i] = (0.05 + 0.04 * Math.min(1.3, power)) * (0.75 + Math.random() * 0.4);
      const dim = 0.82 + Math.random() * 0.18;
      this.cr[i] = tint[0] * dim;
      this.cg[i] = tint[1] * dim;
      this.cb[i] = tint[2] * dim;
      this.alive[i] = 1;
    }
  }

  update(dt: number): void {
    if (this.disposed) return;
    for (let i = 0; i < CAPACITY; i += 1) {
      if (!this.alive[i]) {
        this.aAlpha[i] = 0;
        continue;
      }
      this.age[i] += dt;
      if (this.age[i] >= this.life[i]) {
        this.alive[i] = 0;
        this.aAlpha[i] = 0;
        continue;
      }
      const t = this.age[i] / this.life[i];
      this.px[i] += this.vx[i] * dt;
      this.py[i] += this.vy[i] * dt;
      this.vx[i] *= Math.exp(-0.35 * dt);
      const fadeIn = Math.min(1, this.age[i] / 0.35);
      const fadeOut = Math.pow(1 - t, 1.5);
      this.aPos[i * 3] = this.px[i];
      this.aPos[i * 3 + 1] = this.py[i];
      this.aColor[i * 3] = this.cr[i];
      this.aColor[i * 3 + 1] = this.cg[i];
      this.aColor[i * 3 + 2] = this.cb[i];
      this.aAlpha[i] = this.peak[i] * fadeIn * fadeOut;
      this.aSize[i] = this.size0[i] + (this.size1[i] - this.size0[i]) * Math.sqrt(t);
    }
    this.geometry.attributes.position.needsUpdate = true;
    this.geometry.attributes.aColor.needsUpdate = true;
    this.geometry.attributes.aAlpha.needsUpdate = true;
    this.geometry.attributes.aSize.needsUpdate = true;
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.alive.fill(0);
    this.geometry.dispose();
    this.material.dispose();
  }
}
