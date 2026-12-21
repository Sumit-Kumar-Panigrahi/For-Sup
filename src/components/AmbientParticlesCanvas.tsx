import { useEffect, useRef } from 'react';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';
import { cx } from '../lib/format';

interface Particle {
  x: number;
  y: number;
  radius: number;
  speed: number;
  drift: number;
  phase: number;
  alpha: number;
  rotation: number;
  spin: number;
  color: string;
  kind: 'mote' | 'petal';
}

const MOTE_COLORS = ['201, 149, 131', '239, 184, 202', '183, 128, 110', '191, 174, 224'];
const PETAL_COLORS = ['#f8dde7', '#f4c9d9', '#efb8ca', '#f0d8ce', '#e9e3f5'];

function createParticles(width: number, height: number, density: number): Particle[] {
  const count = Math.max(16, Math.round(40 * density));
  // Deterministic pseudo-random sequence keeps the backdrop stable between renders.
  let seed = 18012007;
  const random = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
  return Array.from({ length: count }, (_, index) => {
    const petal = index % 4 === 0;
    return {
      x: random() * width,
      y: random() * height,
      radius: petal ? 5 + random() * 5 : 0.8 + random() * 1.8,
      speed: petal ? 9 + random() * 12 : 3 + random() * 7,
      drift: petal ? 18 + random() * 26 : (random() - 0.5) * 14,
      phase: random() * Math.PI * 2,
      alpha: petal ? 0.28 + random() * 0.3 : 0.2 + random() * 0.4,
      rotation: random() * Math.PI * 2,
      spin: (random() - 0.5) * 0.5,
      color: petal
        ? PETAL_COLORS[Math.floor(random() * PETAL_COLORS.length)]
        : MOTE_COLORS[Math.floor(random() * MOTE_COLORS.length)],
      kind: petal ? 'petal' : 'mote',
    };
  });
}

interface AmbientParticlesCanvasProps {
  className?: string;
  density?: number;
}

/**
 * Fixed, lightweight backdrop of drifting rose-gold motes and soft petals.
 * Pauses when the tab is hidden and renders a static field when the user
 * prefers reduced motion.
 */
export function AmbientParticlesCanvas({ className, density = 1 }: AmbientParticlesCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reduced = usePrefersReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const context = canvas.getContext('2d');
    if (!context) return;

    let width = 0;
    let height = 0;
    let particles: Particle[] = [];
    let frame = 0;
    let visible = !document.hidden;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      particles = createParticles(width, height, density);
    };

    const draw = (elapsed: number) => {
      context.clearRect(0, 0, width, height);
      for (const particle of particles) {
        const twinkle = reduced ? 1 : 0.7 + 0.3 * Math.sin(elapsed * 0.8 + particle.phase);
        const travel = particle.kind === 'petal' ? height + 120 : height;
        const y = reduced
          ? particle.y
          : ((((particle.y - elapsed * particle.speed + 90) % travel) + travel) % travel) - 90;
        const sway = Math.sin(elapsed * (particle.kind === 'petal' ? 0.45 : 0.25) + particle.phase);
        const x = reduced ? particle.x : particle.x + sway * particle.drift;
        const alpha = particle.alpha * twinkle;

        if (particle.kind === 'petal') {
          context.save();
          context.translate(x, y);
          context.rotate(reduced ? particle.rotation : particle.rotation + elapsed * particle.spin + sway * 0.4);
          context.globalAlpha = Math.max(0, alpha);
          context.fillStyle = particle.color;
          context.beginPath();
          context.ellipse(0, 0, particle.radius, particle.radius * 1.7, 0, 0, Math.PI * 2);
          context.fill();
          context.globalAlpha = Math.max(0, alpha * 0.6);
          context.strokeStyle = 'rgba(201, 149, 131, 0.55)';
          context.lineWidth = 0.7;
          context.beginPath();
          context.moveTo(0, -particle.radius * 1.3);
          context.lineTo(0, particle.radius * 1.3);
          context.stroke();
          context.restore();
          continue;
        }

        context.beginPath();
        context.arc(x, y, particle.radius, 0, Math.PI * 2);
        context.fillStyle = `rgba(${particle.color}, ${alpha.toFixed(3)})`;
        context.fill();

        if (particle.radius > 1.5) {
          context.beginPath();
          context.arc(x, y, particle.radius * 3.4, 0, Math.PI * 2);
          context.fillStyle = `rgba(${particle.color}, ${(alpha * 0.14).toFixed(3)})`;
          context.fill();
        }
      }
    };

    const tick = (now: number) => {
      if (!visible) return;
      draw(now / 1000);
      frame = window.requestAnimationFrame(tick);
    };

    const start = () => {
      window.cancelAnimationFrame(frame);
      if (reduced) {
        draw(0);
      } else {
        frame = window.requestAnimationFrame(tick);
      }
    };

    const handleVisibility = () => {
      visible = !document.hidden;
      if (visible && !reduced) start();
      else window.cancelAnimationFrame(frame);
    };

    resize();
    start();
    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [density, reduced]);

  return <canvas ref={canvasRef} aria-hidden="true" className={cx('pointer-events-none', className)} />;
}
