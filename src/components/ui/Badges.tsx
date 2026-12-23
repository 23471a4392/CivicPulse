import { AlertTriangle, CheckCircle2, Clock, Flame, ShieldAlert } from 'lucide-react';
import { classNames, getSLAInfo } from '@/utils/format';
import type { Complaint, ComplaintStatus, SeverityLevel } from '@/types';

const SEVERITY_STYLES: Record<SeverityLevel, string> = {
  Critical:
    'bg-brick-100 text-brick-700 border-brick-600/25 dark:bg-brick-700/25 dark:text-brick-100 dark:border-brick-500/40',
  High: 'bg-ember-100 text-ember-800 border-ember-600/25 dark:bg-ember-800/30 dark:text-ember-100 dark:border-ember-500/40',
  Medium:
    'bg-ivory-200 text-charcoal-800 border-ivory-400/70 dark:bg-charcoal-800 dark:text-ivory-200 dark:border-charcoal-600',
  Low: 'bg-emerald-50 text-emerald-800 border-emerald-600/25 dark:bg-emerald-900/40 dark:text-emerald-300 dark:border-emerald-500/35',
};

export function SeverityBadge({ severity }: { severity: SeverityLevel }) {
  return (
    <span
      className={classNames(
        'inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[11px] font-semibold leading-none whitespace-nowrap',
        SEVERITY_STYLES[severity],
      )}
    >
      {severity === 'Critical' && <ShieldAlert className="h-3 w-3" />}
      {severity === 'High' && <Flame className="h-3 w-3" />}
      {severity}
    </span>
  );
}

const STATUS_STYLES: Record<ComplaintStatus, string> = {
  Submitted:
    'bg-ivory-200 text-charcoal-800 border-ivory-300 dark:bg-charcoal-800 dark:text-ivory-200 dark:border-charcoal-600',
  'AI Analyzed':
    'bg-sage-100 text-sage-700 border-sage-600/25 dark:bg-charcoal-800 dark:text-emerald-300 dark:border-charcoal-600',
  Assigned:
    'bg-ember-50 text-ember-800 border-ember-600/25 dark:bg-ember-900/35 dark:text-ember-400 dark:border-ember-600/35',
  'In Progress':
    'bg-amber-50 text-amber-900 border-amber-500/30 dark:bg-amber-950/50 dark:text-amber-200 dark:border-amber-600/40',
  Resolved:
    'bg-emerald-50 text-emerald-800 border-emerald-600/30 dark:bg-emerald-900/40 dark:text-emerald-300 dark:border-emerald-500/40',
};

export function StatusBadge({ status }: { status: ComplaintStatus }) {
  return (
    <span
      className={classNames(
        'inline-flex items-center gap-1.5 rounded border px-2 py-0.5 text-[11px] font-semibold leading-none whitespace-nowrap',
        STATUS_STYLES[status],
      )}
    >
      <span
        className={classNames(
          'h-1.5 w-1.5 rounded-full',
          status === 'Resolved'
            ? 'bg-emerald-600'
            : status === 'In Progress'
              ? 'bg-ember-500'
              : status === 'Assigned'
                ? 'bg-ember-600'
                : status === 'AI Analyzed'
                  ? 'bg-sage-600'
                  : 'bg-charcoal-500',
        )}
      />
      {status}
    </span>
  );
}

export function PriorityBadge({ score }: { score: number }) {
  const tone =
    score >= 82
      ? 'text-brick-700 bg-brick-50 border-brick-600/25 dark:text-brick-100 dark:bg-brick-700/25'
      : score >= 64
        ? 'text-ember-800 bg-ember-50 border-ember-600/25 dark:text-ember-100 dark:bg-ember-800/30'
        : score >= 42
          ? 'text-charcoal-800 bg-ivory-200 border-ivory-300 dark:text-ivory-100 dark:bg-charcoal-800'
          : 'text-emerald-800 bg-emerald-50 border-emerald-600/25 dark:text-emerald-300 dark:bg-emerald-900/40';

  return (
    <span
      className={classNames(
        'inline-flex items-center gap-1 rounded border px-1.5 py-0.5 font-mono text-[11px] font-semibold cp-tabular leading-none',
        tone,
      )}
      title={`Priority score ${score} out of 100`}
    >
      {score}
      <span className="opacity-60">/100</span>
    </span>
  );
}

export function SLAIndicator({
  complaint,
  warningPercent = 75,
}: {
  complaint: Pick<
    Complaint,
    'createdAt' | 'slaDeadline' | 'status' | 'resolvedAt' | 'isEscalated' | 'escalationLevel'
  >;
  warningPercent?: number;
}) {
  const sla = getSLAInfo(complaint, warningPercent);

  if (sla.state === 'overdue') {
    return (
      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-brick-700 dark:text-brick-100 whitespace-nowrap">
        <span className="h-1.5 w-1.5 rounded-full bg-brick-600 animate-pulse-dot" />
        <AlertTriangle className="h-3 w-3" />
        {sla.label}
        {complaint.escalationLevel > 0 && (
          <span className="font-mono text-[10px] opacity-80">L{complaint.escalationLevel}</span>
        )}
      </span>
    );
  }
  if (sla.state === 'at_risk') {
    return (
      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-ember-700 dark:text-ember-400 whitespace-nowrap">
        <Clock className="h-3 w-3" />
        {sla.label}
      </span>
    );
  }
  if (sla.state === 'met') {
    return (
      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
        <CheckCircle2 className="h-3 w-3" />
        {sla.label}
      </span>
    );
  }
  if (sla.state === 'breached') {
    return (
      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-ember-800 dark:text-ember-400 whitespace-nowrap">
        <AlertTriangle className="h-3 w-3" />
        {sla.label}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-charcoal-600 dark:text-charcoal-300 whitespace-nowrap">
      <Clock className="h-3 w-3 opacity-70" />
      {sla.label}
    </span>
  );
}
