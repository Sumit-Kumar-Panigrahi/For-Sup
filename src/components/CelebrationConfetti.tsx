import { useEffect, useRef } from 'react';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';

interface ConfettiPiece {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rotation: number;
  spin: number;
  color: string;
  shape: 'rect' | 'circle' | 'ribbon';
  wobble: number;
  life: number;
}

const COLORS = ['#efb8ca', '#f8dde7', '#c99583', '#e9e3f5', '#dfecf8', '#fff1e0', '#e39bb3', '#b7806e', '#ffffff'];

interface CelebrationConfettiProps {
  onDone: () => void;
  /** Duration of the burst in milliseconds. */
  duration?: number;
}

/**
 * A one-shot celebratory confetti burst drawn on a fixed canvas.
 * Mount it with a changing `key` to trigger a new burst. Renders nothing for
 * users who prefer reduced motion.
 */
export function CelebrationConfetti({ onDone, duration = 3600 }: CelebrationConfettiProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reduced = usePrefersReducedMotion();
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  useEffect(() => {
    if (reduced) {
      onDoneRef.current();
      return;
    }
    const canvas = canvasRef.current;
    if (!canvas) return;
    const context = canvas.getContext('2d');
    if (!context) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    let seed = Date.now() % 2147483647;
    const random = () => {
      seed = (seed * 48271) % 2147483647;
      return seed / 2147483647;
    };

    const startTime = performance.now();
    const pieces: ConfettiPiece[] = Array.from({ length: 160 }, () => {
      const fromLeft = random() > 0.5;
      const angle = fromLeft ? -Math.PI / 2 + (random() - 0.35) * 1.1 : -Math.PI / 2 - (random() - 0.65) * 1.1;
      const speed = 9 + random() * 13;
      return {
        x: fromLeft ? width * (0.12 + random() * 0.22) : width * (0.66 + random() * 0.22),
        y: height * (0.62 + random() * 0.25),
        vx: Math.cos(angle) * speed * (fromLeft ? 1 : -1),
        vy: Math.sin(angle) * speed - random() * 4,
        size: 5 + random() * 8,
        rotation: random() * Math.PI * 2,
        spin: (random() - 0.5) * 0.3,
        color: COLORS[Math.floor(random() * COLORS.length)],
        shape: random() > 0.72 ? 'circle' : random() > 0.4 ? 'ribbon' : 'rect',
        wobble: random() * Math.PI * 2,
        life: duration * (0.65 + random() * 0.35),
      };
    });

    let frame = 0;
    let last = startTime;
    let finished = false;

    const finish = () => {
      if (finished) return;
      finished = true;
      window.cancelAnimationFrame(frame);
      window.removeEventListener('resize', resize);
      onDoneRef.current();
    };

    const tick = (now: number) => {
      const dt = Math.min(2.4, (now - last) / 16.6667);
      last = now;
      const elapsed = now - startTime;
      context.clearRect(0, 0, width, height);

      let alive = 0;
      for (const piece of pieces) {
        if (elapsed > piece.life) continue;
        alive += 1;
        piece.vy += 0.38 * dt;
        piece.vx *= 0.992;
        piece.vy *= 0.994;
        piece.x += (piece.vx + Math.sin(elapsed / 300 + piece.wobble) * 0.9) * dt;
        piece.y += piece.vy * dt;
        piece.rotation += piece.spin * dt;

        const fade = Math.min(1, (piece.life - elapsed) / 600);
        context.save();
        context.globalAlpha = Math.max(0, fade);
        context.translate(piece.x, piece.y);
        context.rotate(piece.rotation);
        context.fillStyle = piece.color;
        if (piece.shape === 'circle') {
          context.beginPath();
          context.arc(0, 0, piece.size * 0.42, 0, Math.PI * 2);
          context.fill();
        } else if (piece.shape === 'ribbon') {
          context.fillRect(-piece.size * 0.22, -piece.size * 0.95, piece.size * 0.44, piece.size * 1.9);
        } else {
          context.fillRect(-piece.size * 0.6, -piece.size * 0.34, piece.size * 1.2, piece.size * 0.68);
        }
        context.restore();
      }

      if (alive === 0 || elapsed > duration) {
        finish();
        return;
      }
      frame = window.requestAnimationFrame(tick);
    };

    frame = window.requestAnimationFrame(tick);
    window.addEventListener('resize', resize);
    return () => {
      finished = true;
      window.cancelAnimationFrame(frame);
      window.removeEventListener('resize', resize);
    };
  }, [duration, reduced]);

  if (reduced) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[70]"
    />
  );
}
