import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, RotateCcw } from 'lucide-react';
import { MEDIA } from '../config/media';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';
import { pauseOthers, registerMedia, unregisterMedia } from '../lib/audioBus';

interface BeforeAfterSectionProps {
  onContinue: () => void;
}

type Screen = 'before' | 'after';

/**
 * Dark-to-light ASCII ramp for dark cinema backing:
 * shadows use sparse glyphs and lit skin/clothing/details use dense glyphs,
 * each drawn in its exact sampled RGB color from the video.
 */
const ASCII_RAMP = '.,:;+*?S#%@';
const ASCII_FONT_STACK =
  '"JetBrains Mono", "Cascadia Mono", "Fira Code", ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace';

const TARGET_FPS = 30;
const FRAME_INTERVAL_MS = 1000 / TARGET_FPS;

/** Measure exact monospace character width-to-fontSize ratio for the active OS font. */
function measureMonoCharRatio(): number {
  if (typeof document === 'undefined') return 0.6;
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return 0.6;
  ctx.font = `600 100px ${ASCII_FONT_STACK}`;
  const sample = 'MMMMMMMMMM';
  const width = ctx.measureText(sample).width / sample.length;
  return width > 0 ? width / 100 : 0.6;
}

export function BeforeAfterSection({ onContinue }: BeforeAfterSectionProps) {
  const reduced = usePrefersReducedMotion();
  const [screen, setScreen] = useState<Screen>('before');
  const [landscapeAspect, setLandscapeAspect] = useState(16 / 9);
  const [needsRotation, setNeedsRotation] = useState(true);
  const [videoReady, setVideoReady] = useState(false);
  const [videoError, setVideoError] = useState<string | null>(null);
  const [containerWidth, setContainerWidth] = useState(640);

  const frameBoxRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const displayCanvasRef = useRef<HTMLCanvasElement>(null);
  const offscreenCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastFrameTimeRef = useRef(0);
  const screenRef = useRef<Screen>(screen);
  screenRef.current = screen;

  const charRatio = useMemo(() => measureMonoCharRatio(), []);
  const isMobile = containerWidth < 460;
  const cols = isMobile ? 80 : 124;
  const rows = Math.max(20, Math.round((cols / landscapeAspect) * charRatio));

  // Track container width cleanly without horizontal overflow.
  useEffect(() => {
    const el = frameBoxRef.current;
    if (!el) return;

    const updateWidth = () => {
      const next = el.clientWidth;
      if (next > 0) setContainerWidth(next);
    };

    updateWidth();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(updateWidth);
    observer.observe(el);
    return () => observer.disconnect();
  }, [screen]);

  // Register video with global audioBus so it never overlaps with other media.
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    registerMedia(video);
    return () => unregisterMedia(video);
  }, []);

  const stopAsciiLoop = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  /** Draw a single sampled video frame as full-RGB colored ASCII art onto the display canvas. */
  const drawCurrentFrame = useCallback(() => {
    const video = videoRef.current;
    const displayCanvas = displayCanvasRef.current;
    if (!video || !displayCanvas || video.readyState < 2) return;

    if (!offscreenCanvasRef.current) {
      offscreenCanvasRef.current = document.createElement('canvas');
    }
    const sampleCanvas = offscreenCanvasRef.current;
    if (sampleCanvas.width !== cols || sampleCanvas.height !== rows) {
      sampleCanvas.width = cols;
      sampleCanvas.height = rows;
    }

    const sampleCtx = sampleCanvas.getContext('2d', { willReadFrequently: true });
    if (!sampleCtx) return;

    sampleCtx.save();
    if (needsRotation) {
      // Rotate +90deg clockwise so sideways portrait footage is upright landscape (head at top).
      sampleCtx.translate(cols / 2, rows / 2);
      sampleCtx.rotate(Math.PI / 2);
      sampleCtx.drawImage(video, -rows / 2, -cols / 2, rows, cols);
    } else {
      sampleCtx.drawImage(video, 0, 0, cols, rows);
    }
    sampleCtx.restore();

    const { data } = sampleCtx.getImageData(0, 0, cols, rows);

    const boxWidth = displayCanvas.clientWidth || containerWidth;
    const boxHeight = displayCanvas.clientHeight || Math.round(boxWidth / landscapeAspect);
    if (boxWidth <= 0 || boxHeight <= 0) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const targetW = Math.round(boxWidth * dpr);
    const targetH = Math.round(boxHeight * dpr);
    if (displayCanvas.width !== targetW || displayCanvas.height !== targetH) {
      displayCanvas.width = targetW;
      displayCanvas.height = targetH;
    }

    const ctx = displayCanvas.getContext('2d');
    if (!ctx) return;

    ctx.save();
    ctx.scale(dpr, dpr);

    // Soft warm-charcoal backing so dark regions stay visible and natural RGB colors glow
    ctx.fillStyle = '#1e181a';
    ctx.fillRect(0, 0, boxWidth, boxHeight);

    const cellW = boxWidth / cols;
    const cellH = boxHeight / rows;
    const fontSize = Math.max(4.5, Math.min(cellW / charRatio, cellH) * 1.12);
    ctx.font = `600 ${fontSize.toFixed(2)}px ${ASCII_FONT_STACK}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const rampLen = ASCII_RAMP.length - 1;

    for (let y = 0; y < rows; y += 1) {
      const rowOffset = y * cols * 4;
      const drawY = (y + 0.5) * cellH;
      for (let x = 0; x < cols; x += 1) {
        const i = rowOffset + x * 4;
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];

        const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
        // Moderate gamma lift brightens shadows/midtones without washing out highlights
        const liftedLum = Math.pow(Math.min(1, Math.max(0, lum)), 0.72);
        const contrastLum = Math.min(1, Math.max(0, (liftedLum - 0.5) * 1.15 + 0.5));
        const ch = ASCII_RAMP[Math.round(contrastLum * rampLen)];

        // Preserve natural RGB hues while lifting dark regions away from pure black
        const targetLum = Math.max(0.24, liftedLum);
        const gain = lum > 0.03 ? Math.min(2.4, targetLum / lum) : 1;
        const outR = Math.min(255, Math.max(58, Math.round(r * gain)));
        const outG = Math.min(255, Math.max(50, Math.round(g * gain)));
        const outB = Math.min(255, Math.max(54, Math.round(b * gain)));

        ctx.fillStyle = `rgb(${outR},${outG},${outB})`;
        ctx.fillText(ch, (x + 0.5) * cellW, drawY);
      }
    }

    ctx.restore();
  }, [charRatio, cols, containerWidth, landscapeAspect, needsRotation, rows]);

  const renderLoop = useCallback(
    (now: number) => {
      rafRef.current = window.requestAnimationFrame(renderLoop);
      if (document.hidden) return;
      if (now - lastFrameTimeRef.current < FRAME_INTERVAL_MS) return;

      const video = videoRef.current;
      if (!video || video.paused || video.ended) return;

      lastFrameTimeRef.current = now;
      drawCurrentFrame();
    },
    [drawCurrentFrame]
  );

  // Manage rAF loop and tab visibility while on the After screen.
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const handleVisibility = () => {
      if (document.hidden) {
        stopAsciiLoop();
        if (!video.paused) video.pause();
      } else if (screenRef.current === 'after' && !video.ended) {
        pauseOthers(video);
        void video.play().catch(() => {});
        if (rafRef.current === null) {
          rafRef.current = window.requestAnimationFrame(renderLoop);
        }
      }
    };

    if (screen === 'after') {
      if (!document.hidden && rafRef.current === null) {
        rafRef.current = window.requestAnimationFrame(renderLoop);
      }
    } else {
      stopAsciiLoop();
      if (!video.paused) video.pause();
    }

    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      stopAsciiLoop();
    };
  }, [screen, renderLoop, stopAsciiLoop]);

  // Clean up video resources on unmount.
  useEffect(() => {
    const video = videoRef.current;
    return () => {
      stopAsciiLoop();
      if (video) {
        video.pause();
        video.removeAttribute('src');
        video.load();
      }
    };
  }, [stopAsciiLoop]);

  const handleLoadedMetadata = () => {
    const video = videoRef.current;
    if (!video) return;
    const w = video.videoWidth;
    const h = video.videoHeight;
    if (w > 0 && h > 0) {
      if (w < h) {
        setNeedsRotation(true);
        setLandscapeAspect(h / w);
      } else {
        setNeedsRotation(false);
        setLandscapeAspect(w / h);
      }
    }
    setVideoReady(true);
    setVideoError(null);
  };

  const handleVideoEnded = () => {
    // Render the final frame cleanly and keep it visible until Replay or Continue.
    drawCurrentFrame();
    stopAsciiLoop();
  };

  const handleVideoError = () => {
    setVideoError('Unable to load the video portrait.');
  };

  const startVideoWithAudio = () => {
    const video = videoRef.current;
    if (!video) return;
    pauseOthers(video);
    video.muted = false;
    video.volume = 1;
    video.currentTime = 0;
    lastFrameTimeRef.current = 0;
    void video.play().catch(() => {
      // Autoplay fallback only if browser strictly blocks unmuted playback
    });
  };

  /** Before -> After: triggered solely by the user clicking Continue. */
  const handleEnterAfter = () => {
    setScreen('after');
    startVideoWithAudio();
  };

  /** Restart video + original audio from the beginning on the After screen. */
  const handleReplay = () => {
    const video = videoRef.current;
    if (!video) return;
    startVideoWithAudio();
    if (rafRef.current === null && !document.hidden) {
      rafRef.current = window.requestAnimationFrame(renderLoop);
    }
  };

  const handleContinueToDashboard = () => {
    const video = videoRef.current;
    if (video && !video.paused) {
      video.pause();
    }
    stopAsciiLoop();
    onContinue();
  };

  return (
    <section
      aria-label="Surprise — Before and After"
      className="scrapbook-desk relative mx-auto flex min-h-[calc(100dvh-4.25rem)] w-full max-w-5xl flex-col items-center justify-center px-4 pt-24 pb-16 sm:px-6 sm:pt-28 sm:pb-20"
    >
      {/* Hidden video source with original audio preserved */}
      <video
        ref={videoRef}
        src={MEDIA.videos.beforeAfter.after}
        playsInline
        preload="auto"
        aria-hidden="true"
        onLoadedMetadata={handleLoadedMetadata}
        onEnded={handleVideoEnded}
        onError={handleVideoError}
        className="pointer-events-none absolute h-px w-px opacity-0"
      />

      <AnimatePresence mode="wait">
        {screen === 'before' ? (
          <motion.div
            key="before-screen"
            initial={reduced ? false : { opacity: 0, y: 20, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, y: -12, scale: 0.98 }}
            transition={{ duration: reduced ? 0.15 : 0.65, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 flex w-full flex-col items-center"
          >
            <div className="relative w-full max-w-[21rem] sm:max-w-[24rem]">
              <span
                aria-hidden="true"
                className="tape-strip tape-strip--rose -top-3 left-1/2 -translate-x-1/2 -rotate-2"
              />

              <div className="polaroid-card !rotate-[-0.8deg] !p-3 sm:!p-4">
                <div className="polaroid-photo relative aspect-[4/5] w-full overflow-hidden bg-[#f6ecd9]">
                  <motion.img
                    src={MEDIA.photos.beforeAfter.childhood}
                    alt="Before"
                    initial={reduced ? false : { scale: 1 }}
                    animate={reduced ? undefined : { scale: 1.05 }}
                    transition={{ duration: 4.5, ease: 'easeOut' }}
                    className="h-full w-full object-cover object-center"
                  />
                </div>

                <div className="flex min-h-[3.1rem] items-center justify-center pt-2 pb-1">
                  <p className="polaroid-caption !p-0 !text-[1.65rem] tracking-wide">Before</p>
                </div>
              </div>
            </div>

            <div className="relative z-10 mt-8 flex justify-center sm:mt-10">
              <button
                type="button"
                onClick={handleEnterAfter}
                aria-label="Continue to After"
                className="btn-primary group min-h-[2.95rem] px-8"
              >
                Continue
                <ArrowRight
                  aria-hidden="true"
                  className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1"
                />
              </button>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="after-screen"
            initial={reduced ? false : { opacity: 0, y: 18, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0 }}
            transition={{ duration: reduced ? 0.15 : 0.7, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 flex w-full flex-col items-center"
          >
            <div className="relative w-full max-w-[44rem]">
              <span
                aria-hidden="true"
                className="tape-strip tape-strip--rose -top-3 left-1/2 -translate-x-1/2 -rotate-2"
              />

              <div className="polaroid-card !rotate-[-0.5deg] !p-3 sm:!p-4">
                <div
                  ref={frameBoxRef}
                  style={{ aspectRatio: String(landscapeAspect) }}
                  className="polaroid-photo relative w-full overflow-hidden bg-[#120e10]"
                >
                  {videoError ? (
                    <div className="flex h-full w-full items-center justify-center px-4">
                      <p className="text-center font-sans text-xs text-rose-200">{videoError}</p>
                    </div>
                  ) : (
                    <canvas
                      ref={displayCanvasRef}
                      aria-label={
                        videoReady ? 'After — colored animated ASCII portrait' : 'Loading portrait'
                      }
                      className="block h-full w-full"
                    />
                  )}
                </div>

                <div className="flex min-h-[3.1rem] items-center justify-center pt-2 pb-1">
                  <p className="polaroid-caption !p-0 !text-[1.65rem] tracking-wide">After</p>
                </div>
              </div>
            </div>

            <div className="relative z-10 mt-8 flex flex-wrap items-center justify-center gap-3.5 sm:mt-10">
              <button
                type="button"
                onClick={handleReplay}
                aria-label="Replay video"
                className="btn-secondary group min-h-[2.95rem] px-6"
              >
                <RotateCcw
                  aria-hidden="true"
                  className="h-4 w-4 transition-transform duration-300 group-hover:-rotate-45"
                />
                Replay
              </button>

              <button
                type="button"
                onClick={handleContinueToDashboard}
                aria-label="Continue to the dashboard"
                className="btn-primary group min-h-[2.95rem] px-7"
              >
                Continue
                <ArrowRight
                  aria-hidden="true"
                  className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1"
                />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
