import { useMemo, type CSSProperties } from 'react';
import { MEDIA } from '../config/media';
import { mulberry32 } from './shared';

/**
 * Graceful non-WebGL fallback for the Fireworks Photo Reveal.
 *
 * A pure CSS/DOM night sky with twinkling stars, soft moon, stylised golden
 * bursts and the original supplied photograph (served untouched, so the
 * browser applies its EXIF orientation and the full frame is shown). The
 * Continue button timing is coordinated by FireworksSection.
 */

interface Star {
  left: number;
  top: number;
  size: number;
  delay: number;
  duration: number;
  opacity: number;
}

const BURSTS = [
  { x: 30, y: 30, size: 42, color: '#ffc56b', delay: 0.45 },
  { x: 70, y: 25, size: 36, color: '#ff9db0', delay: 1.6 },
  { x: 22, y: 52, size: 32, color: '#ffe2b8', delay: 2.45 },
  { x: 78, y: 48, size: 38, color: '#fff3df', delay: 3.25 },
  { x: 50, y: 20, size: 46, color: '#ffd27d', delay: 4.1 },
  { x: 50, y: 42, size: 54, color: '#fff0d2', delay: 5.85 },
];

export function FireworksFallback() {
  const stars = useMemo<Star[]>(() => {
    const rng = mulberry32(0xfa11bac);
    return Array.from({ length: 110 }, () => ({
      left: rng() * 100,
      top: Math.pow(rng(), 0.9) * 100,
      size: 1 + rng() * 1.8,
      delay: rng() * 3.2,
      duration: 1.8 + rng() * 2.8,
      opacity: 0.4 + rng() * 0.6,
    }));
  }, []);

  return (
    <div className="fireworks-fallback" aria-hidden="true">
      <div className="fireworks-fallback__moon" />
      <div className="fireworks-fallback__stars">
        {stars.map((star, index) => (
          <span
            key={index}
            style={{
              left: `${star.left}%`,
              top: `${star.top}%`,
              width: `${star.size}px`,
              height: `${star.size}px`,
              opacity: star.opacity,
              animationDelay: `${star.delay}s`,
              animationDuration: `${star.duration}s`,
            }}
          />
        ))}
      </div>
      <div className="fireworks-fallback__bursts">
        {BURSTS.map((burst, index) => (
          <span
            key={index}
            className="fireworks-fallback__burst"
            style={
              {
                left: `${burst.x}%`,
                top: `${burst.y}%`,
                width: `${burst.size}vmin`,
                height: `${burst.size}vmin`,
                animationDelay: `${burst.delay}s`,
                '--burst-color': burst.color,
              } as CSSProperties
            }
          />
        ))}
      </div>
      <div className="fireworks-fallback__photo-wrap">
        <div className="fireworks-fallback__photo-frame">
          <img src={MEDIA.photos.fireworks.photo} alt="" draggable={false} />
        </div>
      </div>
    </div>
  );
}
