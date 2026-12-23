import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/Primitives';
import { classNames } from '@/utils/format';

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="mb-5 flex flex-col gap-3 border-b cp-divider pb-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {eyebrow && (
          <p className="font-mono text-[10.5px] font-medium uppercase tracking-[0.14em] text-emerald-700 dark:text-emerald-400">
            {eyebrow}
          </p>
        )}
        <h1 className="mt-1 font-display text-xl font-bold tracking-tight cp-text-primary sm:text-2xl">
          {title}
        </h1>
        {description && (
          <p className="mt-1 max-w-2xl text-xs sm:text-sm cp-text-muted">{description}</p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
    </div>
  );
}

export function StatCard({
  label,
  value,
  subtext,
  accent = 'neutral',
  icon,
  onClick,
}: {
  label: string;
  value: string | number;
  subtext?: string;
  accent?: 'emerald' | 'ember' | 'brick' | 'charcoal' | 'neutral';
  icon?: React.ReactNode;
  onClick?: () => void;
}) {
  const accentBorder = {
    emerald: 'border-t-2 border-t-emerald-600',
    ember: 'border-t-2 border-t-ember-600',
    brick: 'border-t-2 border-t-brick-600',
    charcoal: 'border-t-2 border-t-charcoal-900 dark:border-t-ivory-200',
    neutral: '',
  }[accent];

  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={classNames(
        'cp-surface rounded-card px-4 py-3.5 text-left transition-colors',
        accentBorder,
        onClick && 'hover:bg-ivory-200/40 dark:hover:bg-charcoal-850 cursor-pointer',
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-wide cp-text-muted">
          {label}
        </span>
        {icon && <span className="cp-text-muted">{icon}</span>}
      </div>
      <div className="mt-2 font-display text-2xl font-bold tracking-tight cp-text-primary cp-tabular">
        {value}
      </div>
      {subtext && <p className="mt-1 text-[11px] cp-text-muted truncate">{subtext}</p>}
    </Tag>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="cp-surface flex flex-col items-center justify-center rounded-card px-6 py-12 text-center">
      <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-ivory-200 text-charcoal-600 dark:bg-charcoal-800 dark:text-charcoal-300">
        {icon}
      </div>
      <h3 className="font-display text-sm font-bold cp-text-primary">{title}</h3>
      <p className="mt-1 max-w-sm text-xs cp-text-muted leading-relaxed">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error.message };
  }

  override render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-ivory-100 p-6">
          <div className="cp-surface max-w-md rounded-lg p-6 text-center">
            <AlertTriangle className="mx-auto mb-3 h-8 w-8 text-ember-600" />
            <h1 className="font-display text-lg font-bold text-charcoal-950">
              Something went wrong
            </h1>
            <p className="mt-1.5 text-xs text-charcoal-600">{this.state.message}</p>
            <div className="mt-4 flex justify-center gap-2">
              <Button size="sm" onClick={() => window.location.reload()}>
                Reload Application
              </Button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
