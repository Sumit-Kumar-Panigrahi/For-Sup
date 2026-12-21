import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentRef,
} from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, OrbitControls, Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import type { CakeView } from '../content/birthday';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';
import { StudioEnvironment } from './StudioEnvironment';

/* -------------------------------------------------------------------------- */
/*  Geometry & look                                                           */
/* -------------------------------------------------------------------------- */

const ROSE_GOLD = '#c99583';
const ROSE_GOLD_LIGHT = '#e6beaf';
const ROSE_GOLD_DEEP = '#a06b5b';
const TOP_TIER_TOP = 2.25;
const CANDLE_HEIGHT = 0.42;

const CANDLE_COLORS = ['#f4c9d9', '#fff6ec', '#efb8ca', '#fbe9ef', '#d7cbed', '#fff6ec', '#f4c9d9'];

interface TierSpec {
  radius: number;
  height: number;
  baseY: number;
  body: string;
  icing: string;
  drip: string;
  drips: number;
}

const TIERS: TierSpec[] = [
  { radius: 1.62, height: 0.74, baseY: 0.36, body: '#fff2e9', icing: '#fffdfb', drip: '#efb8ca', drips: 26 },
  { radius: 1.18, height: 0.6, baseY: 1.1, body: '#f6c9d8', icing: '#fce4ec', drip: '#fffdfb', drips: 20 },
  { radius: 0.78, height: 0.55, baseY: 1.7, body: '#fffaf4', icing: '#ffffff', drip: '#f4b8cb', drips: 14 },
];

interface ViewPreset {
  target: [number, number, number];
  offset: [number, number, number];
}

const VIEW_PRESETS: Record<CakeView, ViewPreset> = {
  classic: { target: [0, 1.52, 0], offset: [0, 1.3, 5.3] },
  close: { target: [0, 2.08, 0], offset: [0.55, 0.45, 3.05] },
  crown: { target: [0, 1.85, 0], offset: [0, 3.25, 3.15] },
  wide: { target: [0, 1.35, 0], offset: [3.05, 1.55, 5.9] },
};

/* -------------------------------------------------------------------------- */
/*  Cake pieces                                                               */
/* -------------------------------------------------------------------------- */

function Tier({ radius, height, baseY, body, icing, drip, drips }: TierSpec) {
  const topY = baseY + height;
  const lipY = topY - 0.035;

  const drops = useMemo(
    () =>
      Array.from({ length: drips }, (_, index) => {
        const angle = (index / drips) * Math.PI * 2;
        const drop = index % 3 === 0 ? 0.2 : index % 3 === 1 ? 0.1 : 0.145;
        return {
          x: Math.cos(angle) * (radius + 0.03),
          y: lipY - drop,
          z: Math.sin(angle) * (radius + 0.03),
          scale: index % 3 === 0 ? 1.06 : 0.84,
        };
      }),
    [drips, lipY, radius]
  );

  return (
    <group>
      {/* Cake body */}
      <mesh position={[0, baseY + height / 2, 0]}>
        <cylinderGeometry args={[radius, radius, height, 72]} />
        <meshStandardMaterial color={body} roughness={0.54} metalness={0.02} />
      </mesh>

      {/* Rose-gold band at the base */}
      <mesh position={[0, baseY + 0.03, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[radius + 0.012, 0.028, 12, 96]} />
        <meshStandardMaterial color={ROSE_GOLD} metalness={0.9} roughness={0.22} />
      </mesh>

      {/* Fine rose-gold piping line below the lip */}
      <mesh position={[0, topY - 0.12, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[radius + 0.008, 0.012, 10, 96]} />
        <meshStandardMaterial color={ROSE_GOLD_LIGHT} metalness={0.85} roughness={0.25} />
      </mesh>

      {/* Rolled fondant lip */}
      <mesh position={[0, lipY, 0]}>
        <cylinderGeometry args={[radius + 0.045, radius + 0.045, 0.07, 72]} />
        <meshStandardMaterial color={icing} roughness={0.42} />
      </mesh>

      {/* Dripping glaze */}
      {drops.map((item, index) => (
        <mesh key={index} position={[item.x, item.y, item.z]} scale={[item.scale, item.scale * 1.3, item.scale]}>
          <sphereGeometry args={[0.075, 14, 14]} />
          <meshStandardMaterial color={drip} roughness={0.4} />
        </mesh>
      ))}
    </group>
  );
}

function Candle({
  index,
  position,
  color,
  lit,
  reduced,
}: {
  index: number;
  position: [number, number, number];
  color: string;
  lit: boolean;
  reduced: boolean;
}) {
  const flameRef = useRef<THREE.Group>(null);
  const glowRef = useRef(Math.min(1, Math.max(0, 1)));
  const litRef = useRef(lit);
  litRef.current = lit;

  useFrame((state, delta) => {
    const flame = flameRef.current;
    if (!flame) return;
    const target = litRef.current ? 1 : 0;
    glowRef.current = reduced ? target : THREE.MathUtils.damp(glowRef.current, target, 9, delta);
    const time = state.clock.elapsedTime;
    const flicker = reduced
      ? 1
      : 1 + Math.sin(time * 12 + index * 1.7) * 0.09 + Math.sin(time * 21 + index * 2.3) * 0.05;
    const strength = glowRef.current;
    flame.visible = strength > 0.02;
    flame.scale.set(
      strength * flicker,
      strength * (reduced ? 1 : 1 + Math.sin(time * 15 + index) * 0.08),
      strength * flicker
    );
  });

  return (
    <group position={position}>
      {/* Candle body */}
      <mesh position={[0, CANDLE_HEIGHT / 2, 0]}>
        <cylinderGeometry args={[0.036, 0.04, CANDLE_HEIGHT, 20]} />
        <meshStandardMaterial color={color} roughness={0.5} />
      </mesh>
      {/* Rose-gold band */}
      <mesh position={[0, CANDLE_HEIGHT * 0.64, 0]}>
        <cylinderGeometry args={[0.0385, 0.0395, 0.028, 20]} />
        <meshStandardMaterial color={ROSE_GOLD} metalness={0.88} roughness={0.25} />
      </mesh>
      {/* Wick */}
      <mesh position={[0, CANDLE_HEIGHT + 0.025, 0]}>
        <cylinderGeometry args={[0.006, 0.006, 0.05, 8]} />
        <meshStandardMaterial color="#4a3640" roughness={0.9} />
      </mesh>

      {/* Flame — kept warm and saturated so it reads clearly on the bright cake */}
      <group ref={flameRef} position={[0, CANDLE_HEIGHT + 0.045, 0]}>
        <mesh position={[0, 0.09, 0]}>
          <sphereGeometry args={[0.1, 16, 16]} />
          <meshBasicMaterial
            color="#ff9d3c"
            transparent
            opacity={0.26}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
        <mesh position={[0, 0.085, 0]}>
          <coneGeometry args={[0.048, 0.18, 16]} />
          <meshBasicMaterial color="#ff9a2e" transparent opacity={0.98} />
        </mesh>
        <mesh position={[0, 0.1, 0]}>
          <coneGeometry args={[0.028, 0.12, 14]} />
          <meshBasicMaterial color="#ffd166" />
        </mesh>
        <mesh position={[0, 0.064, 0]}>
          <sphereGeometry args={[0.032, 12, 12]} />
          <meshBasicMaterial color="#fff7d6" />
        </mesh>
      </group>
    </group>
  );
}

/** Painted pearl plaque reading SUP / HAPPY BIRTHDAY / 18 · 01 · 2007. */
function makePlaqueTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 900;
  canvas.height = 380;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const bg = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    bg.addColorStop(0, '#fffdfb');
    bg.addColorStop(0.5, '#fff5ef');
    bg.addColorStop(1, '#fde9e2');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = '#c99583';
    ctx.lineWidth = 8;
    ctx.strokeRect(18, 18, canvas.width - 36, canvas.height - 36);
    ctx.strokeStyle = 'rgba(201, 149, 131, 0.45)';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(36, 36, canvas.width - 72, canvas.height - 72);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#a06b5b';
    ctx.font = "600 30px Inter, 'Segoe UI', sans-serif";
    ctx.fillText('H A P P Y   B I R T H D A Y', canvas.width / 2, 96);

    ctx.fillStyle = '#594354';
    ctx.font = "italic 600 178px 'Cormorant Garamond', Georgia, serif";
    ctx.fillText('Sup', canvas.width / 2, 258);

    ctx.fillStyle = '#b7806e';
    ctx.font = "600 28px Inter, 'Segoe UI', sans-serif";
    ctx.fillText('1 8  ·  0 1  ·  2 0 0 7', canvas.width / 2, 326);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

function Topper() {
  const plaqueTexture = useMemo(() => makePlaqueTexture(), []);
  useEffect(() => () => plaqueTexture.dispose(), [plaqueTexture]);

  const items = useMemo(
    () =>
      Array.from({ length: 14 }, (_, index) => {
        const angle = (index / 14) * Math.PI * 2 + 0.2;
        const rose = index % 2 === 0;
        return {
          x: Math.cos(angle) * 0.6,
          z: Math.sin(angle) * 0.6,
          rose,
          scale: rose ? 1 : 0.74,
        };
      }),
    []
  );

  return (
    <>
      {/* Sugar roses & pearl beads around the crown */}
      {items.map((item, index) => (
        <group key={index} position={[item.x, TOP_TIER_TOP + (item.rose ? 0.07 : 0.04), item.z]} scale={item.scale}>
          {item.rose ? (
            <>
              {/* Rose bud: three layered blush petals around a pearl heart */}
              <mesh>
                <sphereGeometry args={[0.075, 16, 16]} />
                <meshStandardMaterial color="#f4b8cb" roughness={0.42} />
              </mesh>
              {[0, 1, 2].map((petal) => (
                <mesh
                  key={petal}
                  position={[Math.cos((petal / 3) * Math.PI * 2) * 0.045, -0.01, Math.sin((petal / 3) * Math.PI * 2) * 0.045]}
                  scale={[1, 0.72, 1]}
                >
                  <sphereGeometry args={[0.062, 14, 14]} />
                  <meshStandardMaterial color="#f8dde7" roughness={0.46} />
                </mesh>
              ))}
              <mesh position={[0, 0.045, 0]}>
                <sphereGeometry args={[0.032, 14, 14]} />
                <meshStandardMaterial color="#fff7f2" roughness={0.3} />
              </mesh>
            </>
          ) : (
            <mesh>
              <sphereGeometry args={[0.066, 16, 16]} />
              <meshStandardMaterial color="#f0d8ce" roughness={0.22} metalness={0.55} />
            </mesh>
          )}
        </group>
      ))}

      {/* Supports for the pearl plaque */}
      {[-0.24, 0.24].map((x) => (
        <mesh key={x} position={[x, TOP_TIER_TOP + 0.32, -0.46]}>
          <cylinderGeometry args={[0.014, 0.014, 0.64, 10]} />
          <meshStandardMaterial color={ROSE_GOLD} metalness={0.9} roughness={0.22} />
        </mesh>
      ))}
      <group position={[0, TOP_TIER_TOP + 0.76, -0.44]} rotation={[-0.06, 0, 0]}>
        <mesh position={[0, 0, -0.025]}>
          <boxGeometry args={[0.92, 0.41, 0.035]} />
          <meshStandardMaterial color={ROSE_GOLD_DEEP} metalness={0.75} roughness={0.3} />
        </mesh>
        <mesh>
          <planeGeometry args={[0.88, 0.37]} />
          <meshStandardMaterial map={plaqueTexture} roughness={0.48} metalness={0.04} />
        </mesh>
      </group>
    </>
  );
}

/** Drifting blush petals and pearl motes orbiting the cake. */
function CakePetals({ reduced }: { reduced: boolean }) {
  const groupRef = useRef<THREE.Group>(null);
  const petals = useMemo(() => {
    let seed = 18012007;
    const random = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };
    const tints = ['#f8dde7', '#efb8ca', '#fbe9ef', '#f4d3c8', '#e9e3f5', '#ffffff'];
    return Array.from({ length: 18 }, () => ({
      angle: random() * Math.PI * 2,
      radius: 2.2 + random() * 0.85,
      y: 0.5 + random() * 3.1,
      phase: random() * Math.PI * 2,
      bob: 0.1 + random() * 0.18,
      scale: 0.65 + random() * 0.7,
      tilt: random() * Math.PI,
      color: tints[Math.floor(random() * tints.length)],
    }));
  }, []);

  useFrame((state, delta) => {
    const group = groupRef.current;
    if (!group || reduced) return;
    const t = state.clock.elapsedTime;
    group.rotation.y += delta * 0.07;
    group.children.forEach((child, index) => {
      const petal = petals[index];
      if (!petal) return;
      child.position.y = petal.y + Math.sin(t * 0.7 + petal.phase) * petal.bob;
      child.rotation.x = petal.tilt + Math.sin(t * 0.6 + petal.phase) * 0.6;
      child.rotation.z = t * 0.25 + petal.phase;
    });
  });

  return (
    <group ref={groupRef}>
      {petals.map((petal, index) => (
        <mesh
          key={index}
          position={[Math.cos(petal.angle) * petal.radius, petal.y, Math.sin(petal.angle) * petal.radius]}
          rotation={[petal.tilt, petal.angle, 0]}
          scale={[petal.scale, petal.scale * 1.6, petal.scale * 0.3]}
        >
          <sphereGeometry args={[0.06, 12, 12]} />
          <meshStandardMaterial
            color={petal.color}
            roughness={0.48}
            emissive={petal.color}
            emissiveIntensity={0.1}
            transparent
            opacity={0.95}
          />
        </mesh>
      ))}
    </group>
  );
}

function CakeBody({ lit, reduced, spinning }: { lit: boolean; reduced: boolean; spinning: boolean }) {
  const groupRef = useRef<THREE.Group>(null);

  useFrame((_, delta) => {
    if (groupRef.current && spinning) groupRef.current.rotation.y += delta * 0.14;
  });

  const candles = useMemo(
    () =>
      Array.from({ length: 7 }, (_, index) => {
        const angle = (index / 7) * Math.PI * 2 - Math.PI / 2;
        return {
          position: [Math.cos(angle) * 0.34, TOP_TIER_TOP, Math.sin(angle) * 0.34] as [
            number,
            number,
            number,
          ],
          color: CANDLE_COLORS[index % CANDLE_COLORS.length],
        };
      }),
    []
  );

  return (
    <>
      {/* Soft rose-gold halo behind the cake */}
      <mesh position={[0, 2.05, -1.85]}>
        <torusGeometry args={[1.92, 0.024, 14, 140]} />
        <meshStandardMaterial
          color={ROSE_GOLD}
          metalness={0.8}
          roughness={0.28}
          transparent
          opacity={0.62}
        />
      </mesh>
      <mesh position={[0, 2.05, -1.9]}>
        <torusGeometry args={[2.22, 0.01, 10, 140]} />
        <meshStandardMaterial
          color={ROSE_GOLD_LIGHT}
          metalness={0.7}
          roughness={0.3}
          transparent
          opacity={0.45}
        />
      </mesh>

      <group ref={groupRef}>
        {/* Rose-gold cake stand */}
        <mesh position={[0, 0.035, 0]}>
          <cylinderGeometry args={[1.1, 1.2, 0.07, 64]} />
          <meshStandardMaterial color={ROSE_GOLD} metalness={0.86} roughness={0.26} />
        </mesh>
        <mesh position={[0, 0.18, 0]}>
          <cylinderGeometry args={[0.16, 0.22, 0.22, 32]} />
          <meshStandardMaterial color={ROSE_GOLD_DEEP} metalness={0.88} roughness={0.24} />
        </mesh>
        <mesh position={[0, 0.325, 0]}>
          <cylinderGeometry args={[1.95, 1.95, 0.07, 80]} />
          <meshStandardMaterial color="#e0b3a3" metalness={0.86} roughness={0.25} />
        </mesh>
        <mesh position={[0, 0.365, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[1.93, 0.026, 12, 100]} />
          <meshStandardMaterial color="#fbe9e1" metalness={0.9} roughness={0.2} />
        </mesh>
        {/* Pearl bead ring on the stand */}
        {Array.from({ length: 36 }, (_, index) => {
          const angle = (index / 36) * Math.PI * 2;
          return (
            <mesh key={index} position={[Math.cos(angle) * 1.78, 0.395, Math.sin(angle) * 1.78]}>
              <sphereGeometry args={[0.048, 14, 14]} />
              <meshStandardMaterial color="#fffdfb" roughness={0.22} metalness={0.15} />
            </mesh>
          );
        })}

        {/* Three tiers */}
        {TIERS.map((tier) => (
          <Tier key={tier.radius} {...tier} />
        ))}

        {/* Sugar roses, pearl beads and the SUP plaque */}
        <Topper />

        {/* Seven candles */}
        {candles.map((candle, index) => (
          <Candle
            key={index}
            index={index}
            position={candle.position}
            color={candle.color}
            lit={lit}
            reduced={reduced}
          />
        ))}
      </group>
    </>
  );
}

/* -------------------------------------------------------------------------- */
/*  Camera rig                                                                */
/* -------------------------------------------------------------------------- */

function CameraRig({
  view,
  viewVersion,
  instant,
  onInteract,
}: {
  view: CakeView;
  viewVersion: number;
  instant: boolean;
  onInteract: () => void;
}) {
  const controlsRef = useRef<ComponentRef<typeof OrbitControls> | null>(null);
  const { camera, size, invalidate } = useThree();
  const desiredPosition = useRef(new THREE.Vector3(0, 2.82, 5.3));
  const desiredTarget = useRef(new THREE.Vector3(0, 1.52, 0));
  const transitioning = useRef(true);

  useEffect(() => {
    const preset = VIEW_PRESETS[view];
    const aspect = size.width / Math.max(1, size.height);
    // Pull the camera back on narrow/portrait canvases so the whole cake fits.
    const scale = aspect < 1.15 ? Math.min(1.75, 1.15 / aspect) : 1;

    desiredTarget.current.set(preset.target[0], preset.target[1], preset.target[2]);
    desiredPosition.current.set(
      preset.target[0] + preset.offset[0] * scale,
      preset.target[1] + preset.offset[1] * scale,
      preset.target[2] + preset.offset[2] * scale
    );

    const controls = controlsRef.current;
    if (instant && controls) {
      camera.position.copy(desiredPosition.current);
      controls.target.copy(desiredTarget.current);
      controls.update();
      transitioning.current = false;
      invalidate();
    } else {
      transitioning.current = true;
    }
  }, [view, viewVersion, size.width, size.height, instant, camera, invalidate]);

  useFrame((_, delta) => {
    const controls = controlsRef.current;
    if (!controls || !transitioning.current) return;
    const smoothing = 1 - Math.exp(-delta * 5);
    camera.position.lerp(desiredPosition.current, smoothing);
    controls.target.lerp(desiredTarget.current, smoothing);
    controls.update();
    if (
      camera.position.distanceTo(desiredPosition.current) < 0.015 &&
      controls.target.distanceTo(desiredTarget.current) < 0.01
    ) {
      camera.position.copy(desiredPosition.current);
      controls.target.copy(desiredTarget.current);
      controls.update();
      transitioning.current = false;
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      target={[0, 1.52, 0]}
      enablePan={false}
      enableDamping
      dampingFactor={0.08}
      rotateSpeed={0.7}
      zoomSpeed={0.7}
      minDistance={2.4}
      maxDistance={9.5}
      minPolarAngle={0.28}
      maxPolarAngle={Math.PI / 2.04}
      onStart={() => {
        transitioning.current = false;
        onInteract();
      }}
    />
  );
}

/* -------------------------------------------------------------------------- */
/*  Public component                                                          */
/* -------------------------------------------------------------------------- */

export interface BirthdayCake3DProps {
  /** Whether the candles are lit. */
  lit: boolean;
  /** Selected camera view. */
  view: CakeView;
  /** Increment to re-apply the selected view even if it did not change. */
  viewVersion: number;
  /** Force static rendering (used when reduced motion is requested). */
  reducedMotion?: boolean;
  /** Called when the visitor drags or zooms the cake. */
  onUserInteract?: () => void;
}

/**
 * Lazy-loaded interactive 3D birthday cake (React Three Fiber) in the Dreamy
 * Pearl theme: three pearl-and-blush tiers, rose-gold accents, seven candles
 * that can be blown out and relit, four camera views, drag-to-orbit and
 * pinch/scroll zoom.
 */
export default function BirthdayCake3D({
  lit,
  view,
  viewVersion,
  reducedMotion = false,
  onUserInteract,
}: BirthdayCake3DProps) {
  const prefersReduced = usePrefersReducedMotion();
  const reduced = reducedMotion || prefersReduced;
  const [userPaused, setUserPaused] = useState(false);

  // Resume the slow turntable whenever a camera view is (re)selected.
  useEffect(() => {
    setUserPaused(false);
  }, [view, viewVersion]);

  const handleInteract = () => {
    setUserPaused(true);
    onUserInteract?.();
  };

  return (
    <Canvas
      frameloop={reduced ? 'demand' : 'always'}
      dpr={[1, 1.6]}
      camera={{ position: [0, 2.82, 5.3], fov: 38, near: 0.1, far: 60 }}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
    >
      <StudioEnvironment intensity={0.6} />
      <ambientLight intensity={0.85} color="#fff6f0" />
      <hemisphereLight args={['#ffffff', '#f8dde7', 0.95]} />
      <directionalLight position={[4, 7, 5]} intensity={2.25} color="#fff4e6" />
      <directionalLight position={[-5, 3, -4]} intensity={1.05} color="#f5c9d8" />
      <directionalLight position={[0, 4, -5]} intensity={0.9} color="#e9e3f5" />

      {/* Warm candle glow */}
      <pointLight position={[0, 3.0, 0.3]} color="#ffb45a" intensity={lit ? 13 : 0} distance={5} decay={2} />
      <pointLight position={[0, 1.2, 2.4]} color="#ffe6d6" intensity={8} distance={7} decay={2} />

      <CakeBody lit={lit} reduced={reduced} spinning={!reduced && !userPaused} />
      <CakePetals reduced={reduced} />

      <Sparkles
        count={44}
        scale={[5.2, 3.4, 5.2]}
        position={[0, 2.1, 0]}
        size={2.6}
        speed={reduced ? 0 : 0.32}
        opacity={0.6}
        color="#d6a08d"
        noise={0.4}
      />
      <Sparkles
        count={22}
        scale={[4.2, 2.8, 4.2]}
        position={[0, 2.0, 0]}
        size={3.6}
        speed={reduced ? 0 : 0.25}
        opacity={0.45}
        color="#efb8ca"
        noise={0.5}
      />

      <ContactShadows
        position={[0, 0.005, 0]}
        opacity={0.34}
        scale={7.5}
        blur={2.8}
        far={3.5}
        frames={1}
        color="#8a5b54"
      />

      <CameraRig view={view} viewVersion={viewVersion} instant={reduced} onInteract={handleInteract} />
    </Canvas>
  );
}
