import { useRef, type PointerEvent } from 'react';
import { ImageOff } from 'lucide-react';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';
import { cx } from '../lib/format';

interface FloatingPhotoFrameProps {
  src: string;
  alt: string;
  /** When true, a clearly-labelled placeholder badge is shown over the frame. */
  isPlaceholder?: boolean;
  /** Short description of the photograph that belongs in this frame. */
  placeholderLabel?: string;
  /** Tailwind aspect-ratio utility, e.g. `aspect-[4/5]`. */
  aspectClass?: string;
  className?: string;
  eager?: boolean;
}

/**
 * A gently floating, pointer-tilted photograph in an ornate pearl-white and
 * rose-gold storybook frame. The tilt is disabled for touch input and
 * reduced-motion users.
 */
export function FloatingPhotoFrame({
  src,
  alt,
  isPlaceholder = false,
  placeholderLabel,
  aspectClass = 'aspect-[4/5]',
  className,
  eager = false,
}: FloatingPhotoFrameProps) {
  const tiltRef = useRef<HTMLDivElement>(null);
  const sheenRef = useRef<HTMLDivElement>(null);
  const reduced = usePrefersReducedMotion();

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (reduced || event.pointerType !== 'mouse') return;
    const node = tiltRef.current;
    if (!node) return;
    const rect = node.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;
    node.style.transition = 'transform 120ms ease-out';
    node.style.transform = `perspective(1200px) rotateX(${(-y * 9).toFixed(2)}deg) rotateY(${(x * 11).toFixed(2)}deg) translateZ(0)`;
    if (sheenRef.current) {
      sheenRef.current.style.opacity = '1';
      sheenRef.current.style.transform = `translate3d(${(x * 60).toFixed(1)}%, ${(y * 60).toFixed(1)}%, 0)`;
    }
  };

  const handlePointerLeave = () => {
    const node = tiltRef.current;
    if (node) {
      node.style.transition = 'transform 600ms cubic-bezier(0.2, 0.8, 0.2, 1)';
      node.style.transform = 'perspective(1200px) rotateX(0deg) rotateY(0deg)';
    }
    if (sheenRef.current) {
      sheenRef.current.style.opacity = '0';
      sheenRef.current.style.transform = 'translate3d(-40%, -40%, 0)';
    }
  };

  return (
    <div className={cx('photo-float', className)}>
      <div
        ref={tiltRef}
        className="photo-tilt"
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
      >
        {/* Ornate pearl + rose-gold frame */}
        <div className="relative rounded-[1.85rem] bg-[linear-gradient(135deg,#e2b9aa_0%,#fffdfb_24%,#c99583_52%,#fff9f5_78%,#d9a797_100%)] p-[2px] shadow-[0_36px_80px_-34px_rgba(140,92,84,0.55),0_14px_30px_-20px_rgba(140,92,84,0.28)]">
          <div className="rounded-[1.78rem] bg-[linear-gradient(180deg,#fffdfb_0%,#fff6f1_100%)] p-2.5 sm:p-3">
            <div className="rounded-[1.4rem] border border-rosegold-300/40 bg-white p-1.5">
              <div className={cx('relative overflow-hidden rounded-[1.08rem] bg-blush-50', aspectClass)}>
                <img
                  src={src}
                  alt={alt}
                  loading={eager ? 'eager' : 'lazy'}
                  decoding="async"
                  draggable={false}
                  className="h-full w-full object-cover"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 rounded-[1.08rem] shadow-[inset_0_0_0_1px_rgba(201,149,131,0.28),inset_0_0_28px_rgba(160,107,91,0.12)]"
                />
                <div
                  ref={sheenRef}
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-[-30%] opacity-0 transition-opacity duration-300"
                  style={{
                    background:
                      'radial-gradient(circle at center, rgba(255,255,255,0.55) 0%, rgba(255,246,236,0.18) 38%, transparent 64%)',
                  }}
                />
                {isPlaceholder ? (
                  <div className="absolute inset-x-3 bottom-3 flex items-center gap-2 rounded-2xl border border-rosegold-300/50 bg-white/88 px-3 py-2 text-[11px] leading-snug text-plum-600 shadow-[0_10px_24px_-16px_rgba(120,80,75,0.6)] backdrop-blur-md sm:inset-x-3.5 sm:bottom-3.5 sm:px-3.5">
                    <ImageOff aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-rosegold-600" />
                    <span>
                      <span className="font-semibold tracking-[0.14em] text-rosegold-700 uppercase">Placeholder</span>
                      {placeholderLabel ? (
                        <span className="text-plum-500"> · {placeholderLabel}</span>
                      ) : null}
                    </span>
                  </div>
                ) : null}
              </div>
            </div>
          </div>
        </div>

        {/* Rose-gold corner flourishes */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -top-2.5 -left-2.5 h-8 w-8 rounded-tl-[1.2rem] border-t-2 border-l-2 border-rosegold-400/80"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -top-1.5 -left-1.5 h-2 w-2 rounded-full bg-rosegold-400 shadow-[0_0_0_3px_rgba(255,252,250,0.9)]"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -right-2.5 -bottom-2.5 h-8 w-8 rounded-br-[1.2rem] border-r-2 border-b-2 border-rosegold-400/80"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -right-1.5 -bottom-1.5 h-2 w-2 rounded-full bg-rosegold-400 shadow-[0_0_0_3px_rgba(255,252,250,0.9)]"
        />
      </div>
    </div>
  );
}
