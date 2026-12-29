import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Menu, X } from 'lucide-react';
import { NAV_STAGES as STAGES, type StageId } from '../content/site';
import { useBodyScrollLock } from '../hooks/useBodyScrollLock';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';
import { cx } from '../lib/format';

interface ExperienceNavProps {
  current: StageId;
  onNavigate: (stage: StageId) => void;
}

/**
 * Persistent journey navigation in the Dreamy Pearl theme.
 * - Desktop: a pearl-glass bar with a pill dock of all six stages.
 * - Mobile: a touch-friendly menu button with a pearl dropdown.
 * - A thin rose-gold line tracks progress through the journey.
 */
export function ExperienceNav({ current, onNavigate }: ExperienceNavProps) {
  const [open, setOpen] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const reduced = usePrefersReducedMotion();
  const currentIndex = Math.max(0, STAGES.findIndex((stage) => stage.id === current));
  const progress = ((currentIndex + 1) / STAGES.length) * 100;

  useBodyScrollLock(open);

  // Close the mobile menu whenever the stage changes.
  useEffect(() => {
    setOpen(false);
  }, [current]);

  // Escape closes the menu and returns focus to its toggle.
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        toggleRef.current?.focus();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [open]);

  // Move focus into the opened menu for keyboard users.
  useEffect(() => {
    if (!open) return;
    const firstLink = panelRef.current?.querySelector<HTMLButtonElement>('button');
    firstLink?.focus({ preventScroll: true });
  }, [open]);

  const go = (stage: StageId) => {
    setOpen(false);
    onNavigate(stage);
  };

  return (
    <header className="fixed inset-x-0 top-0 z-50">
      <div className="border-b border-[#b99575]/30 bg-paper-light/88 shadow-[0_18px_46px_-36px_rgba(74,44,38,0.5)] backdrop-blur-xl">
        <div className="mx-auto flex h-[4.25rem] w-full max-w-7xl items-center justify-between gap-4 px-5 sm:px-8 lg:px-10">
          <button
            type="button"
            onClick={() => go('opening')}
            aria-label="For Sup — return to the opening"
            className="group flex items-center gap-2.5 rounded-full pr-2 text-ink transition-colors hover:text-wine"
          >
            <span
              aria-hidden="true"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[#b99575]/55 bg-[radial-gradient(circle_at_32%_28%,#fffdf8_0%,#f6e7d2_58%,#e6cfb2_100%)] shadow-[0_8px_16px_-10px_rgba(74,44,38,0.55)] transition-transform duration-500 group-hover:-rotate-6"
            >
              <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 7.2C10.2 5.7 7.6 5.5 5 6.2v11c2.6-.7 5.2-.5 7 1 1.8-1.5 4.4-1.7 7-1v-11c-2.6-.7-5.2-.5-7 1Z" className="text-rosegold-600" />
                <path d="M12 7.4v10.6" className="text-rosegold-500" />
                <path d="M12 11.6c-.9-1.2-2.3-1.2-3.2-.5.2 1.6 1.3 2.9 3.2 3.6 1.9-.7 3-2 3.2-3.6-.9-.7-2.3-.7-3.2.5Z" className="fill-rose-300 text-rose-400" />
              </svg>
            </span>
            <span className="font-display text-[1.6rem] leading-none font-semibold tracking-wide">
              For <span className="font-script text-[1.85rem] font-bold text-wine">Sup</span>
            </span>
          </button>

          <nav aria-label="Journey" className="hidden md:block">
            <ol className="flex items-center gap-0.5 rounded-full border border-[#b99575]/35 bg-white/55 p-1 shadow-[inset_0_1px_0_rgba(255,255,255,0.85),0_10px_26px_-22px_rgba(74,44,38,0.45)]">
              {STAGES.map((stage, index) => {
                const isActive = stage.id === current;
                const isPast = index < currentIndex;
                return (
                  <li key={stage.id}>
                    <button
                      type="button"
                      onClick={() => go(stage.id)}
                      aria-current={isActive ? 'step' : undefined}
                      className={cx(
                        'relative rounded-full px-3 py-2 text-[10.5px] font-semibold tracking-[0.17em] uppercase transition-all duration-300 lg:px-3.5 lg:text-[11px]',
                        isActive
                          ? 'bg-wine text-paper-light shadow-[inset_0_1px_0_rgba(255,255,255,0.25),0_8px_16px_-10px_rgba(82,38,51,0.65)]'
                          : isPast
                            ? 'text-ink/65 hover:bg-white/70 hover:text-wine'
                            : 'text-ink/45 hover:bg-white/70 hover:text-ink'
                      )}
                    >
                      {stage.navLabel}
                    </button>
                  </li>
                );
              })}
            </ol>
          </nav>

          <div className="hidden items-center gap-3 md:flex" aria-hidden="true">
            <span className="h-px w-6 bg-rosegold-400/50" />
            <span className="font-script text-[1.35rem] leading-none font-semibold text-wine/80">
              18 · 01 · 2007
            </span>
          </div>

          <button
            ref={toggleRef}
            type="button"
            onClick={() => setOpen((value) => !value)}
            aria-expanded={open}
            aria-controls="mobile-journey-menu"
            aria-label={open ? 'Close journey menu' : 'Open journey menu'}
            className="icon-btn h-11 w-11 border-[#b99575]/45 bg-white/70 text-ink md:hidden"
          >
            {open ? (
              <X aria-hidden="true" className="h-5 w-5" />
            ) : (
              <Menu aria-hidden="true" className="h-5 w-5" />
            )}
          </button>
        </div>

        <div aria-hidden="true" className="h-[2px] w-full bg-rosegold-100/80">
          <div
            className="h-full bg-gradient-to-r from-rosegold-500 via-rose-300 to-rosegold-300 transition-[width] duration-700 ease-out"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      <AnimatePresence>
        {open ? (
          <>
            <motion.button
              type="button"
              aria-label="Close journey menu"
              tabIndex={-1}
              onClick={() => setOpen(false)}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: reduced ? 0 : 0.25 }}
              className="fixed inset-0 top-[4.25rem] z-40 cursor-default bg-plum-900/25 backdrop-blur-sm md:hidden"
            />
            <motion.div
              ref={panelRef}
              id="mobile-journey-menu"
              initial={reduced ? false : { opacity: 0, y: -12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduced ? { opacity: 0 } : { opacity: 0, y: -12 }}
              transition={{ duration: reduced ? 0 : 0.28, ease: 'easeOut' }}
              className="absolute inset-x-0 top-[4.25rem] z-50 max-h-[calc(100dvh-4.25rem)] overflow-y-auto border-b border-[#b99575]/35 bg-paper-light/97 px-5 pt-3 pb-6 shadow-[0_30px_60px_-24px_rgba(74,44,38,0.4)] backdrop-blur-xl md:hidden"
            >
              <nav aria-label="Journey (mobile)">
                <ol className="flex flex-col">
                  {STAGES.map((stage, index) => {
                    const isActive = stage.id === current;
                    return (
                      <li key={stage.id} className="border-b border-[#b99575]/25 last:border-b-0">
                        <button
                          type="button"
                          onClick={() => go(stage.id)}
                          aria-current={isActive ? 'step' : undefined}
                          className={cx(
                            'flex min-h-14 w-full items-center gap-4 rounded-2xl px-3 py-3 text-left transition-colors',
                            isActive
                              ? 'bg-paper-soft/70 text-wine'
                              : 'text-ink/65 hover:bg-white/60 hover:text-ink'
                          )}
                        >
                          <span
                            className={cx(
                              'w-6 font-display text-lg italic',
                              isActive ? 'text-wine' : 'text-dusty'
                            )}
                          >
                            {String(index + 1).padStart(2, '0')}
                          </span>
                          <span className="flex-1 text-[13px] font-semibold tracking-[0.2em] uppercase">
                            {stage.navLabel}
                          </span>
                          {isActive ? (
                            <span aria-hidden="true" className="h-2 w-2 rounded-full bg-rosegold-500 shadow-[0_0_0_4px_rgba(201,149,131,0.18)]" />
                          ) : null}
                        </button>
                      </li>
                    );
                  })}
                </ol>
              </nav>
            </motion.div>
          </>
        ) : null}
      </AnimatePresence>
    </header>
  );
}
