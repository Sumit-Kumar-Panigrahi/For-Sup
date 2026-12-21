import { cx } from '../lib/format';

interface CakeFallbackProps {
  lit: boolean;
  candles?: number;
  className?: string;
  /** Optional caption shown under the illustration. */
  caption?: string;
}

/**
 * An original, pure-CSS illustration of a three-tier pearl-and-blush cake
 * with candles. Used while the WebGL scene loads and whenever WebGL is unavailable.
 */
export function CakeFallback({ lit, candles = 7, className, caption }: CakeFallbackProps) {
  return (
    <div
      className={cx('relative flex h-full w-full flex-col items-center justify-center overflow-hidden', className)}
      role="img"
      aria-label={`Illustrated three-tier birthday cake with ${candles} ${lit ? 'lit' : 'unlit'} candles`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(58% 52% at 50% 46%, rgba(255,255,255,0.95) 0%, rgba(248,221,231,0.45) 42%, transparent 76%), radial-gradient(70% 50% at 50% 100%, rgba(201,149,131,0.22) 0%, transparent 70%)',
        }}
      />

      <div aria-hidden="true" className="cake-illustration relative mt-8">
        {/* Candles */}
        <div className="absolute inset-x-0 bottom-full left-1/2 flex -translate-x-1/2 items-end justify-center gap-[9px] pb-[2px] sm:gap-3">
          {Array.from({ length: candles }, (_, index) => (
            <span key={index} className="flex flex-col items-center">
              <span className={cx('cake-flame', lit ? 'is-lit' : 'is-out')} />
              <span
                className="block h-9 w-[6px] rounded-t-sm sm:h-12 sm:w-[7px]"
                style={{
                  background:
                    index % 2 === 0
                      ? 'repeating-linear-gradient(135deg, #f0d8ce 0 4px, #fffaf5 4px 7px)'
                      : 'repeating-linear-gradient(135deg, #f4c9d9 0 4px, #fffaf5 4px 7px)',
                  boxShadow: 'inset -2px 0 0 rgba(140,92,84,0.16)',
                }}
              />
            </span>
          ))}
        </div>

        {/* Top tier */}
        <div className="relative mx-auto w-[46%]">
          <div className="cake-tier h-[52px] rounded-t-[10px] bg-gradient-to-b from-[#fffdfb] to-[#f6e6dd] sm:h-[64px]" />
          <div className="cake-icing h-3 rounded-full" />
        </div>
        {/* Middle tier */}
        <div className="relative mx-auto -mt-1 w-[72%]">
          <div className="cake-tier h-[62px] rounded-t-[12px] bg-gradient-to-b from-[#f8dde7] to-[#eab8ca] sm:h-[76px]" />
          <div className="cake-icing h-3.5 rounded-full" />
        </div>
        {/* Bottom tier */}
        <div className="relative mx-auto -mt-1 w-full">
          <div className="cake-tier h-[76px] rounded-t-[14px] bg-gradient-to-b from-[#fffaf4] to-[#f3dfd2] sm:h-[92px]" />
          <div className="cake-icing h-4 rounded-full" />
        </div>

        {/* Rose-gold stand */}
        <div className="relative mx-auto -mt-2 flex flex-col items-center">
          <div className="h-2.5 w-[112%] rounded-full bg-gradient-to-r from-rosegold-600 via-rosegold-200 to-rosegold-600 shadow-[0_10px_24px_-10px_rgba(140,92,84,0.65)]" />
          <div className="h-6 w-5 bg-gradient-to-r from-rosegold-600 via-rosegold-200 to-rosegold-600 sm:h-8" />
          <div className="h-2.5 w-[48%] rounded-full bg-gradient-to-r from-rosegold-600 via-rosegold-200 to-rosegold-600" />
        </div>
      </div>

      {caption ? (
        <p className="relative z-10 mt-7 px-6 text-center text-xs tracking-[0.16em] text-plum-400 uppercase">
          {caption}
        </p>
      ) : null}
    </div>
  );
}
