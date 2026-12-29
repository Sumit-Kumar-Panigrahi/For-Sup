import { useEffect, useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import gsap from 'gsap';
import { PATH, heightAt } from './world/terrain';
import { live } from './store';
import { windUniforms } from './shaders/wind';

const damp = THREE.MathUtils.damp;

interface GardenCameraProps {
  reduced?: boolean;
  active?: boolean;
}

/**
 * Preserves the original her-garden CameraDirector intro flight and gentle drift:
 * - While pre-warmed behind the Cinematic Intro (`active = false`), holds frame 0
 *   ready so clicking Enter reveals the garden instantaneously.
 * - As soon as `active` becomes true, glides smoothly over 8s down to flower-head
 *   height, then drifts peacefully along PATH with gentle cursor parallax.
 */
export function GardenCamera({ reduced = false, active = true }: GardenCameraProps) {
  const { camera, gl } = useThree();
  const s = useMemo(
    () => ({
      p: 0,
      pT: 0,
      intro: reduced ? 1 : 0,
      yaw: 0,
      pitch: 0,
      yawT: 0,
      pitchT: 0,
      lastInput: 0,
      pointerT: 0,
      cx: 0,
      cy: 0,
      cxS: 0,
      cyS: 0,
      pos: new THREE.Vector3(),
      look: new THREE.Vector3(),
    }),
    [reduced]
  );

  const tmp = useMemo(
    () => ({
      a: new THREE.Vector3(),
      b: new THREE.Vector3(),
      ray: new THREE.Raycaster(),
      ndc: new THREE.Vector2(),
      q: new THREE.Vector3(),
    }),
    []
  );

  // Original intro glide: starts the instant the user clicks Enter (`active = true`)
  useEffect(() => {
    if (reduced) {
      s.intro = 1;
      return;
    }
    if (!active) {
      s.intro = 0;
      s.p = 0;
      s.pT = 0;
      return;
    }
    const tw = gsap.to(s, {
      intro: 1,
      duration: 8,
      ease: 'power2.inOut',
      delay: 0.15,
    });
    return () => {
      tw.kill();
    };
  }, [reduced, active, s]);

  // Subtle pointer parallax & flower wind push
  useEffect(() => {
    const el = gl.domElement;

    const pointerToRay = (event: PointerEvent) => {
      const r = el.getBoundingClientRect();
      tmp.ndc.set(
        ((event.clientX - r.left) / r.width) * 2 - 1,
        -((event.clientY - r.top) / r.height) * 2 + 1
      );
      tmp.ray.setFromCamera(tmp.ndc, camera);
      return tmp.ray.ray;
    };

    const groundHit = (ray: THREE.Ray) => {
      let prev = 0;
      for (let t = 0.5; t < 90; t += t < 10 ? 0.15 : 0.6) {
        ray.at(t, tmp.q);
        if (tmp.q.y < heightAt(tmp.q.x, tmp.q.z) + 0.35) {
          ray.at((t + prev) / 2, tmp.q);
          return tmp.q;
        }
        prev = t;
      }
      return null;
    };

    const onMove = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return;
      const rr = el.getBoundingClientRect();
      s.cx = ((event.clientX - rr.left) / rr.width) * 2 - 1;
      s.cy = -(((event.clientY - rr.top) / rr.height) * 2 - 1);
      const hit = groundHit(pointerToRay(event));
      if (hit) {
        windUniforms.uPointer.value.copy(hit);
        s.pointerT = live.time;
      }
    };

    el.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      el.removeEventListener('pointermove', onMove);
    };
  }, [camera, gl, s, tmp]);

  useFrame((_, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05);
    const t = live.time;

    // Gentle idle drift along the path and horizon (only after entering)
    if (!reduced && active) {
      s.yawT = damp(s.yawT, Math.sin(t * 0.08) * 0.24, 0.4, dt);
      s.pitchT = damp(s.pitchT, -0.04 + Math.sin(t * 0.1) * 0.025, 0.4, dt);
      if (s.intro >= 0.92) {
        s.pT = Math.min(0.85, s.pT + dt * 0.0022);
      }
    }

    s.p = damp(s.p, s.pT, 1.6, dt);
    s.cxS = damp(s.cxS, s.cx, 2, dt);
    s.cyS = damp(s.cyS, s.cy, 2, dt);
    s.yaw = damp(s.yaw, s.yawT - s.cxS * 0.16, 4.5, dt);
    s.pitch = damp(s.pitch, s.pitchT + s.cyS * 0.08, 4.5, dt);

    windUniforms.uPointerOn.value = damp(
      windUniforms.uPointerOn.value,
      t - s.pointerT < 1.5 ? 1 : 0,
      3,
      dt
    );

    const p = Math.min(s.p, 0.995);
    const a = PATH.getPointAt(p, tmp.a);
    a.y = heightAt(a.x, a.z) + 0.88 + (reduced ? 0 : Math.sin(t * 0.6) * 0.025);

    const ahead = PATH.getPointAt(Math.min(p + 0.035, 1), tmp.b);
    const dir = ahead.sub(a).setY(0).normalize();
    const cy = Math.cos(s.yaw);
    const sy = Math.sin(s.yaw);
    const fx = dir.x * cy - dir.z * sy;
    const fz = dir.x * sy + dir.z * cy;
    const lookPath = tmp.q.set(
      a.x + fx * 6,
      a.y - 0.24 + Math.tan(s.pitch) * 6,
      a.z + fz * 6
    );

    // Exact original intro glide interpolation
    const e = s.intro;
    s.pos.set(
      THREE.MathUtils.lerp(a.x + 3, a.x, e),
      THREE.MathUtils.lerp(a.y + 4.2, a.y, e),
      THREE.MathUtils.lerp(a.z + 16, a.z, e)
    );
    s.look.set(
      THREE.MathUtils.lerp(a.x - 1, lookPath.x, e),
      THREE.MathUtils.lerp(a.y - 1.2, lookPath.y, e),
      THREE.MathUtils.lerp(a.z - 14, lookPath.z, e)
    );

    camera.position.copy(s.pos);
    camera.lookAt(s.look);
  });

  return null;
}
