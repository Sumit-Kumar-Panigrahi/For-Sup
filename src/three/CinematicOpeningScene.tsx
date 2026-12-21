import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import { StudioEnvironment } from './StudioEnvironment';

interface SceneProps {
  reduced: boolean;
}

/** Deterministic pseudo-random generator so the scene is identical every visit. */
function createRandom(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

/* -------------------------------------------------------------------------- */
/*  Book page canvas textures                                                 */
/* -------------------------------------------------------------------------- */

function makePageTexture(side: 'left' | 'right'): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 880;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const bg = ctx.createLinearGradient(0, 0, 0, canvas.height);
    bg.addColorStop(0, '#f7ead9');
    bg.addColorStop(0.55, '#f2e0ca');
    bg.addColorStop(1, '#e7cfb4');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Soft inner shadow toward the spine
    const spine = ctx.createLinearGradient(side === 'left' ? canvas.width : 0, 0, side === 'left' ? canvas.width - 90 : 90, 0);
    spine.addColorStop(0, 'rgba(160, 107, 91, 0.24)');
    spine.addColorStop(1, 'rgba(160, 107, 91, 0)');
    ctx.fillStyle = spine;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Rose-gold keylines
    ctx.strokeStyle = 'rgba(201, 149, 131, 0.75)';
    ctx.lineWidth = 2;
    ctx.strokeRect(34, 34, canvas.width - 68, canvas.height - 68);
    ctx.strokeStyle = 'rgba(201, 149, 131, 0.34)';
    ctx.lineWidth = 1;
    ctx.strokeRect(46, 46, canvas.width - 92, canvas.height - 92);

    // Corner diamonds
    ctx.fillStyle = 'rgba(201, 149, 131, 0.7)';
    for (const [cx, cy] of [
      [26, 26],
      [canvas.width - 26, 26],
      [26, canvas.height - 26],
      [canvas.width - 26, canvas.height - 26],
    ]) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(Math.PI / 4);
      ctx.fillRect(-5, -5, 10, 10);
      ctx.restore();
    }

    ctx.textAlign = 'center';
    ctx.fillStyle = '#845549';
    ctx.font = "600 19px Inter, 'Segoe UI', sans-serif";
    ctx.fillText(side === 'left' ? 'A  B I R T H D A Y  S T O R Y' : '1 8  ·  0 1  ·  2 0 0 7', canvas.width / 2, 108);

    // Ornament divider
    ctx.strokeStyle = 'rgba(201, 149, 131, 0.65)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(canvas.width / 2 - 96, 132);
    ctx.lineTo(canvas.width / 2 - 12, 132);
    ctx.moveTo(canvas.width / 2 + 12, 132);
    ctx.lineTo(canvas.width / 2 + 96, 132);
    ctx.stroke();
    ctx.save();
    ctx.translate(canvas.width / 2, 132);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = '#c99583';
    ctx.fillRect(-5, -5, 10, 10);
    ctx.restore();

    // Main calligraphy
    ctx.fillStyle = '#4e2734';
    ctx.font = "italic 600 168px 'Cormorant Garamond', Georgia, serif";
    ctx.fillText(side === 'left' ? 'For' : 'Sup', canvas.width / 2, side === 'left' ? 400 : 420);

    // Flourished underline
    ctx.strokeStyle = 'rgba(201, 149, 131, 0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(canvas.width / 2 - 120, side === 'left' ? 462 : 482);
    ctx.quadraticCurveTo(canvas.width / 2, side === 'left' ? 486 : 506, canvas.width / 2 + 120, side === 'left' ? 462 : 482);
    ctx.stroke();

    // Decorative verse lines (the illusion of printed pages)
    ctx.fillStyle = 'rgba(122, 97, 117, 0.52)';
    const startY = side === 'left' ? 548 : 568;
    const widths = side === 'left' ? [300, 340, 280, 320, 250, 290] : [290, 330, 300, 260, 310, 240];
    widths.forEach((width, index) => {
      const y = startY + index * 34;
      ctx.fillRect(canvas.width / 2 - width / 2, y, width, 5);
    });

    // Tiny blossom motif at the foot of each page
    const flowerY = canvas.height - 108;
    ctx.fillStyle = 'rgba(239, 184, 202, 0.7)';
    for (let i = 0; i < 5; i += 1) {
      const angle = (i / 5) * Math.PI * 2 - Math.PI / 2;
      ctx.beginPath();
      ctx.ellipse(
        canvas.width / 2 + Math.cos(angle) * 17,
        flowerY + Math.sin(angle) * 17,
        10,
        16,
        angle + Math.PI / 2,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
    ctx.fillStyle = '#c99583';
    ctx.beginPath();
    ctx.arc(canvas.width / 2, flowerY, 7, 0, Math.PI * 2);
    ctx.fill();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

/* -------------------------------------------------------------------------- */
/*  Open storybook                                                            */
/* -------------------------------------------------------------------------- */

function OpenBook({ reduced }: { reduced: boolean }) {
  const groupRef = useRef<THREE.Group>(null);
  const leftTexture = useMemo(() => makePageTexture('left'), []);
  const rightTexture = useMemo(() => makePageTexture('right'), []);

  useEffect(
    () => () => {
      leftTexture.dispose();
      rightTexture.dispose();
    },
    [leftTexture, rightTexture]
  );

  useFrame((state) => {
    const group = groupRef.current;
    if (!group || reduced) return;
    const t = state.clock.elapsedTime;
    group.position.y = 0.18 + Math.sin(t * 0.75) * 0.075;
    group.rotation.y = -0.2 + Math.sin(t * 0.35) * 0.07;
    group.rotation.z = -0.05 + Math.sin(t * 0.5 + 0.6) * 0.025;
  });

  // Page blocks: stacked slabs give the book real thickness and visible page edges.
  const pageStacks = [-0.655, 0.655];

  return (
    <group ref={groupRef} position={[0, 0.18, 0.25]} rotation={[-0.04, -0.2, -0.05]}>
      <group rotation={[0.8, 0, 0]}>
        {/* Rose-gold / blush hard cover */}
        {pageStacks.map((x, index) => (
          <group key={`cover-${x}`}>
            <mesh position={[x, 0.03, 0]}>
              <boxGeometry args={[1.5, 0.055, 2.04]} />
              <meshStandardMaterial color={index === 0 ? '#c47b92' : '#cf8ba0'} roughness={0.52} metalness={0.14} />
            </mesh>
            <mesh position={[x, 0.058, 0]}>
              <boxGeometry args={[1.47, 0.02, 2.0]} />
              <meshStandardMaterial color="#b98270" roughness={0.38} metalness={0.45} />
            </mesh>
          </group>
        ))}

        {/* Page stacks */}
        {pageStacks.map((x) =>
          [0, 1, 2].map((layer) => (
            <mesh key={`${x}-${layer}`} position={[x, 0.09 + layer * 0.045, 0]}>
              <boxGeometry
                args={[1.44 - layer * 0.025, 0.043, 1.94 - (layer === 2 ? 0.04 : 0)]}
              />
              <meshStandardMaterial
                color={layer === 2 ? '#f3e3d1' : layer === 1 ? '#ead5be' : '#dec3a7'}
                roughness={0.75}
              />
            </mesh>
          ))
        )}

        {/* Printed page faces */}
        <mesh position={[-0.655, 0.245, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[1.36, 1.84]} />
          <meshStandardMaterial map={leftTexture} roughness={0.62} />
        </mesh>
        <mesh position={[0.655, 0.245, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[1.36, 1.84]} />
          <meshStandardMaterial map={rightTexture} roughness={0.62} />
        </mesh>

        {/* Spine / gutter */}
        <mesh position={[0, 0.13, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.085, 0.085, 1.98, 24]} />
          <meshStandardMaterial color="#d2a08f" roughness={0.4} metalness={0.45} />
        </mesh>
        <mesh position={[0, 0.25, 0]}>
          <boxGeometry args={[0.035, 0.03, 1.9]} />
          <meshStandardMaterial color="#c08a79" roughness={0.42} metalness={0.4} />
        </mesh>

        {/* Rose ribbon bookmark */}
        <mesh position={[0.16, 0.262, 0.86]} rotation={[0.05, 0.08, 0]}>
          <boxGeometry args={[0.07, 0.012, 0.62]} />
          <meshStandardMaterial color="#efb8ca" roughness={0.5} />
        </mesh>

        {/* Rose-gold corner guards */}
        {[
          [-1.38, 0.265, 0.97],
          [1.38, 0.265, 0.97],
          [-1.38, 0.265, -0.97],
          [1.38, 0.265, -0.97],
        ].map(([x, y, z], index) => (
          <mesh key={index} position={[x, y, z]} rotation={[0, Math.PI / 4, 0]}>
            <boxGeometry args={[0.13, 0.022, 0.13]} />
            <meshStandardMaterial color="#e3b5a6" roughness={0.36} metalness={0.45} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

/* -------------------------------------------------------------------------- */
/*  Marble arches                                                             */
/* -------------------------------------------------------------------------- */

function Arch({
  radius,
  columnHeight,
  position,
  scale = 1,
  rotationY = 0,
  tone = '#fffaf7',
}: {
  radius: number;
  columnHeight: number;
  position: [number, number, number];
  scale?: number;
  rotationY?: number;
  tone?: string;
}) {
  const materialProps = {
    color: tone,
    roughness: 0.46,
    metalness: 0.06,
  };
  return (
    <group position={position} scale={scale} rotation={[0, rotationY, 0]}>
      {/* Arch crown */}
      <mesh position={[0, columnHeight, 0]}>
        <torusGeometry args={[radius, 0.1, 18, 72, Math.PI]} />
        <meshStandardMaterial {...materialProps} />
      </mesh>
      {/* Outer molding */}
      <mesh position={[0, columnHeight, -0.03]}>
        <torusGeometry args={[radius + 0.12, 0.035, 12, 72, Math.PI]} />
        <meshStandardMaterial color="#deb0a0" roughness={0.4} metalness={0.4} />
      </mesh>
      {/* Keystone */}
      <mesh position={[0, columnHeight + radius + 0.04, 0.04]}>
        <boxGeometry args={[0.2, 0.26, 0.18]} />
        <meshStandardMaterial color="#f0d8ce" roughness={0.38} metalness={0.28} />
      </mesh>
      {/* Columns */}
      {[-1, 1].map((side) => (
        <group key={side} position={[side * radius, 0, 0]}>
          <mesh position={[0, columnHeight / 2, 0]}>
            <cylinderGeometry args={[0.11, 0.125, columnHeight, 24]} />
            <meshStandardMaterial {...materialProps} />
          </mesh>
          {/* Fluting highlight */}
          <mesh position={[side * 0.02, columnHeight / 2, 0.085]}>
            <cylinderGeometry args={[0.03, 0.034, columnHeight - 0.1, 12]} />
            <meshStandardMaterial color="#ffffff" roughness={0.35} />
          </mesh>
          {/* Capital + plinth */}
          <mesh position={[0, columnHeight - 0.04, 0]}>
            <boxGeometry args={[0.34, 0.12, 0.34]} />
            <meshStandardMaterial color="#f5e3da" roughness={0.4} metalness={0.2} />
          </mesh>
          <mesh position={[0, 0.09, 0]}>
            <boxGeometry args={[0.38, 0.18, 0.38]} />
            <meshStandardMaterial color="#f7e9e3" roughness={0.45} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/* -------------------------------------------------------------------------- */
/*  Blossoms                                                                  */
/* -------------------------------------------------------------------------- */

function Blossom({
  position,
  scale = 1,
  petal = '#f8dde7',
  rotation = [0, 0, 0],
}: {
  position: [number, number, number];
  scale?: number;
  petal?: string;
  rotation?: [number, number, number];
}) {
  return (
    <group position={position} scale={scale} rotation={rotation}>
      {Array.from({ length: 5 }, (_, index) => {
        const angle = (index / 5) * Math.PI * 2 - Math.PI / 2;
        return (
          <mesh
            key={index}
            position={[Math.cos(angle) * 0.16, Math.sin(angle) * 0.16, 0]}
            rotation={[0, 0, angle + Math.PI / 2]}
            scale={[1, 1.25, 0.42]}
          >
            <sphereGeometry args={[0.115, 20, 20]} />
            <meshStandardMaterial color={petal} roughness={0.42} metalness={0.04} emissive={petal} emissiveIntensity={0.08} />
          </mesh>
        );
      })}
      {/* Inner petals */}
      {Array.from({ length: 5 }, (_, index) => {
        const angle = (index / 5) * Math.PI * 2 - Math.PI / 2 + Math.PI / 5;
        return (
          <mesh
            key={`inner-${index}`}
            position={[Math.cos(angle) * 0.09, Math.sin(angle) * 0.09, 0.05]}
            rotation={[0, 0, angle + Math.PI / 2]}
            scale={[0.8, 1, 0.38]}
          >
            <sphereGeometry args={[0.085, 16, 16]} />
            <meshStandardMaterial color="#fff5f7" roughness={0.45} />
          </mesh>
        );
      })}
      <mesh position={[0, 0, 0.1]}>
        <sphereGeometry args={[0.075, 20, 20]} />
        <meshStandardMaterial color="#dc9d8f" roughness={0.36} metalness={0.45} />
      </mesh>
    </group>
  );
}

/* -------------------------------------------------------------------------- */
/*  Floating petals                                                           */
/* -------------------------------------------------------------------------- */

const PETAL_TINTS = ['#f8dde7', '#efb8ca', '#fbe9ef', '#f0d8ce', '#e9e3f5', '#f4c9d9'];

function FloatingPetals({ count, reduced }: { count: number; reduced: boolean }) {
  const meshRefs = useRef<Array<THREE.Mesh | null>>([]);
  const petals = useMemo(() => {
    const random = createRandom(18012007);
    return Array.from({ length: count }, () => ({
      x: (random() - 0.5) * 4.6,
      y: random() * 4.4 - 2.2,
      z: random() * 2.4 - 0.6,
      speed: 0.12 + random() * 0.2,
      sway: 0.2 + random() * 0.35,
      phase: random() * Math.PI * 2,
      spin: (random() - 0.5) * 1.6,
      scale: 0.7 + random() * 0.75,
      color: PETAL_TINTS[Math.floor(random() * PETAL_TINTS.length)],
    }));
  }, [count]);

  useFrame((state, delta) => {
    if (reduced) return;
    const t = state.clock.elapsedTime;
    petals.forEach((petal, index) => {
      const mesh = meshRefs.current[index];
      if (!mesh) return;
      petal.y -= delta * petal.speed;
      if (petal.y < -2.3) petal.y = 2.3;
      mesh.position.set(
        petal.x + Math.sin(t * 0.55 + petal.phase) * petal.sway,
        petal.y,
        petal.z + Math.cos(t * 0.4 + petal.phase) * 0.16
      );
      mesh.rotation.set(
        t * petal.spin * 0.8 + petal.phase,
        t * petal.spin + petal.phase,
        Math.sin(t * 0.6 + petal.phase) * 0.7
      );
    });
  });

  return (
    <group>
      {petals.map((petal, index) => (
        <mesh
          key={index}
          ref={(node) => {
            meshRefs.current[index] = node;
          }}
          position={[petal.x, petal.y, petal.z]}
          scale={[petal.scale, petal.scale * 1.55, petal.scale * 0.28]}
        >
          <sphereGeometry args={[0.07, 12, 12]} />
          <meshStandardMaterial
            color={petal.color}
            roughness={0.5}
            metalness={0.04}
            emissive={petal.color}
            emissiveIntensity={0.1}
            transparent
            opacity={0.94}
          />
        </mesh>
      ))}
    </group>
  );
}

/* -------------------------------------------------------------------------- */
/*  Storybook world                                                           */
/* -------------------------------------------------------------------------- */

function StorybookWorld({ reduced }: { reduced: boolean }) {
  const worldRef = useRef<THREE.Group>(null);
  const { size } = useThree();
  const compact = size.width < 1024;

  useFrame((state) => {
    const world = worldRef.current;
    if (!world || reduced) return;
    const t = state.clock.elapsedTime;
    // A slow breathing drift, like a page gently lifted by a warm breeze.
    world.position.y = (compact ? 1.28 : 0.02) + Math.sin(t * 0.5) * 0.04;
    world.rotation.y = Math.sin(t * 0.22) * 0.035;
  });

  return (
    <group
      ref={worldRef}
      position={[compact ? 0 : 1.98, compact ? 1.28 : 0.02, 0]}
      scale={compact ? 0.56 : 0.88}
    >
      {/* Palace arches in warm parchment depth */}
      <Arch radius={0.95} columnHeight={2.05} position={[0, -1.72, -2.1]} scale={1.12} tone="#eedcc9" />
      <Arch radius={0.7} columnHeight={1.5} position={[-1.75, -1.72, -1.55]} scale={1.06} rotationY={0.24} tone="#e4ceb8" />
      <Arch radius={0.7} columnHeight={1.5} position={[1.75, -1.72, -1.55]} scale={1.06} rotationY={-0.24} tone="#e4ceb8" />

      {/* Soft marble floor disk */}
      <mesh position={[0, -1.78, -0.4]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[2.6, 64]} />
        <meshStandardMaterial color="#ecdac7" roughness={0.58} metalness={0.04} />
      </mesh>
      <mesh position={[0, -1.76, -0.4]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.92, 1.97, 72]} />
        <meshStandardMaterial color="#b98270" roughness={0.32} metalness={0.58} />
      </mesh>

      {/* Floating open storybook */}
      <OpenBook reduced={reduced} />

      {/* Enchanted garden blossoms framing the book */}
      <Blossom position={[-1.32, 0.82, 0.46]} scale={1.08} petal="#f3bfd2" rotation={[0.1, -0.2, 0.2]} />
      <Blossom position={[1.34, 0.72, -0.1]} scale={0.92} petal="#efb0c7" rotation={[-0.1, 0.2, -0.25]} />
      <Blossom position={[-0.96, -0.56, 1.12]} scale={0.76} petal="#f9dbe6" rotation={[0.2, 0.15, 0.5]} />
      <Blossom position={[1.22, -0.5, 0.78]} scale={0.68} petal="#eea9c2" rotation={[-0.15, -0.25, -0.4]} />
      <Blossom position={[-1.48, 0.05, -0.22]} scale={0.56} petal="#e9e3f5" rotation={[0, 0.3, 0.1]} />
      <Blossom position={[1.52, 0.12, 0.22]} scale={0.5} petal="#f8dde7" rotation={[0, -0.3, 0.3]} />

      {/* Rose-gold pearl buds */}
      {[
        [-1.12, 1.18, 0.2],
        [1.05, 1.12, 0.25],
        [0.95, -0.92, 0.95],
        [-0.7, -0.95, 1.25],
        [-1.6, 0.5, 0.35],
      ].map(([x, y, z], index) => (
        <mesh key={index} position={[x, y, z]}>
          <sphereGeometry args={[index % 2 === 0 ? 0.06 : 0.045, 18, 18]} />
          <meshStandardMaterial color="#e7c0b2" metalness={0.45} roughness={0.3} />
        </mesh>
      ))}

      <FloatingPetals count={compact ? 12 : 22} reduced={reduced} />

      <Sparkles
        count={compact ? 42 : 78}
        scale={[6.2, 4.6, 4]}
        position={[0, 0.5, 0.8]}
        size={compact ? 2.2 : 2.8}
        speed={reduced ? 0 : 0.28}
        opacity={0.7}
        color="#c99583"
        noise={0.5}
      />
      <Sparkles
        count={compact ? 20 : 36}
        scale={[4.6, 3.6, 3]}
        position={[0, 0.4, 1.2]}
        size={compact ? 3.2 : 4.2}
        speed={reduced ? 0 : 0.2}
        opacity={0.45}
        color="#efb8ca"
        noise={0.6}
      />

      <ContactShadows
        position={[0, -1.76, -0.3]}
        opacity={0.42}
        scale={7}
        blur={2.8}
        far={3.5}
        frames={1}
        color="#6a443c"
      />
    </group>
  );
}

/**
 * Lightweight React Three Fiber scene for the opening screen: a giant floating
 * open storybook held between white marble arches, framed by blush blossoms,
 * drifting petals and rose-gold sparkles. Loaded lazily so the opening text
 * paints before any WebGL code arrives.
 */
export default function CinematicOpeningScene({ reduced }: SceneProps) {
  return (
    <Canvas
      frameloop={reduced ? 'demand' : 'always'}
      dpr={[1, 1.5]}
      camera={{ position: [0, 0.2, 7.6], fov: 38 }}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      style={{ pointerEvents: 'none' }}
    >
      <StudioEnvironment intensity={0.35} />
      <ambientLight intensity={0.6} color="#f5e6dc" />
      <hemisphereLight args={['#f9ede4', '#dfb7c6', 0.62]} />
      <directionalLight position={[3.5, 5.5, 5.5]} intensity={1.75} color="#ffe9d6" />
      <directionalLight position={[-4.5, 2.5, 2.5]} intensity={0.9} color="#f2c4d4" />
      <pointLight position={[0, 1.2, 3.2]} intensity={8} distance={9} decay={2} color="#f7d8c6" />
      <pointLight position={[-2.4, -0.4, 1.6]} intensity={5} distance={7} decay={2} color="#e5b0c2" />

      <StorybookWorld reduced={reduced} />
    </Canvas>
  );
}
