import type { ReactNode } from 'react';
import { cx } from '../lib/format';

interface SectionHeadingProps {
  id?: string;
  eyebrow: string;
  title: ReactNode;
  subtitle?: ReactNode;
  align?: 'center' | 'left';
  className?: string;
}

export function SectionHeading({
  id,
  eyebrow,
  title,
  subtitle,
  align = 'center',
  className,
}: SectionHeadingProps) {
  const centered = align === 'center';
  return (
    <header className={cx('mx-auto max-w-3xl', centered ? 'text-center' : 'text-left', className)}>
      <p className={cx('eyebrow inline-flex items-center gap-3 text-wine', centered && 'justify-center')}>
        <span aria-hidden="true" className="h-px w-6 bg-gradient-to-r from-transparent to-wine/50" />
        {eyebrow}
        <span aria-hidden="true" className="h-px w-6 bg-gradient-to-l from-transparent to-wine/50" />
      </p>
      <h2
        id={id}
        className="mt-4 font-display text-[clamp(2.5rem,5.6vw,4.2rem)] leading-[1.02] font-semibold tracking-[-0.015em] text-ink text-balance"
      >
        {title}
      </h2>
      <div
        aria-hidden="true"
        className={cx('mt-5 flex items-center gap-2.5', centered ? 'justify-center' : 'justify-start')}
      >
        <span className="h-px w-14 bg-gradient-to-r from-transparent to-wine/50" />
        <span className="h-1.5 w-1.5 rotate-45 bg-dusty" />
        <span className="h-px w-14 bg-gradient-to-l from-transparent to-wine/50" />
      </div>
      {subtitle ? (
        <p className="mx-auto mt-4 max-w-2xl text-[0.98rem] leading-relaxed text-ink/65 text-pretty sm:text-[1.02rem]">
          {subtitle}
        </p>
      ) : null}
    </header>
  );
}
