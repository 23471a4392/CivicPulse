import { classNames } from '@/utils/format';

interface BrandLogoProps {
  tone?: 'light' | 'dark';
  compact?: boolean;
  className?: string;
}

export function BrandLogo({ tone = 'light', compact = false, className }: BrandLogoProps) {
  return (
    <span className={classNames('inline-flex items-center gap-2.5 select-none', className)}>
      <span className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-emerald-600 text-ivory-50 ring-1 ring-emerald-500/40">
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden="true">
          <path
            d="M3 13h3.2l2.1-5.5 3.1 9.5 2.4-6.2L15.6 13H21"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="19" cy="6" r="2.2" fill="#E59766" />
        </svg>
      </span>
      {!compact && (
        <span className="flex flex-col leading-none">
          <span
            className={classNames(
              'font-display text-[15px] font-bold tracking-tight',
              tone === 'light' ? 'text-ivory-50' : 'text-charcoal-950 dark:text-ivory-50',
            )}
          >
            Civic<span className="text-emerald-400 dark:text-emerald-400">Pulse</span>
          </span>
          <span
            className={classNames(
              'mt-0.5 font-mono text-[9.5px] uppercase tracking-[0.14em]',
              tone === 'light' ? 'text-charcoal-300' : 'text-charcoal-500 dark:text-charcoal-400',
            )}
          >
            Civic Intelligence
          </span>
        </span>
      )}
    </span>
  );
}
