import { Check, Cpu, Shield, User, Zap } from 'lucide-react';
import { COMPLAINT_STATUSES } from '@/config/constants';
import { classNames, formatDateTime } from '@/utils/format';
import type { ComplaintStatus, TimelineEvent } from '@/types';

export function LifecycleStepper({ status }: { status: ComplaintStatus }) {
  const activeIdx = COMPLAINT_STATUSES.indexOf(status);

  return (
    <ol className="flex flex-wrap items-center gap-2 sm:flex-nowrap sm:gap-0" aria-label="Complaint lifecycle">
      {COMPLAINT_STATUSES.map((step, idx) => {
        const done = idx < activeIdx || status === 'Resolved';
        const current = idx === activeIdx && status !== 'Resolved';
        return (
          <li
            key={step}
            className={classNames(
              'flex items-center',
              idx < COMPLAINT_STATUSES.length - 1 && 'sm:flex-1',
            )}
          >
            <div className="flex items-center gap-2">
              <span
                className={classNames(
                  'flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-[11px] font-bold transition-colors',
                  done
                    ? 'border-emerald-600 bg-emerald-600 text-ivory-50'
                    : current
                      ? 'border-ember-600 bg-ember-50 text-ember-800 dark:bg-ember-900/40 dark:text-ember-100'
                      : 'border-ivory-300 bg-ivory-50 text-charcoal-400 dark:border-charcoal-700 dark:bg-charcoal-900',
                )}
              >
                {done ? <Check className="h-3.5 w-3.5" /> : idx + 1}
              </span>
              <span
                className={classNames(
                  'text-[11px] font-semibold whitespace-nowrap',
                  done
                    ? 'text-emerald-800 dark:text-emerald-300'
                    : current
                      ? 'cp-text-primary'
                      : 'cp-text-muted',
                )}
              >
                {step}
              </span>
            </div>
            {idx < COMPLAINT_STATUSES.length - 1 && (
              <div
                className={classNames(
                  'hidden h-px flex-1 mx-2 sm:block',
                  idx < activeIdx ? 'bg-emerald-600' : 'bg-ivory-300 dark:bg-charcoal-700',
                )}
              />
            )}
          </li>
        );
      })}
    </ol>
  );
}

const ROLE_ICON: Record<TimelineEvent['actorRole'], typeof User> = {
  citizen: User,
  admin: Shield,
  'ai-engine': Cpu,
  automation: Zap,
};

const ROLE_STYLE: Record<TimelineEvent['actorRole'], string> = {
  citizen: 'bg-ivory-200 text-charcoal-800 dark:bg-charcoal-800 dark:text-ivory-100',
  admin: 'bg-charcoal-900 text-ivory-50 dark:bg-ivory-100 dark:text-charcoal-950',
  'ai-engine': 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300',
  automation: 'bg-ember-100 text-ember-800 dark:bg-ember-900/50 dark:text-ember-100',
};

export function AuditTimeline({ events }: { events: TimelineEvent[] }) {
  return (
    <ol className="relative space-y-3 border-l cp-divider pl-5 ml-2">
      {events.map((ev) => {
        const Icon = ROLE_ICON[ev.actorRole] ?? User;
        return (
          <li key={ev.id} className="relative">
            <span
              className={classNames(
                'absolute -left-[30px] top-0.5 flex h-5 w-5 items-center justify-center rounded-full ring-2 ring-ivory-100 dark:ring-charcoal-950',
                ROLE_STYLE[ev.actorRole],
              )}
            >
              <Icon className="h-2.5 w-2.5" />
            </span>
            <div className="rounded-md border cp-divider bg-ivory-50 px-3 py-2 dark:bg-charcoal-900">
              <div className="flex flex-wrap items-center justify-between gap-1">
                <p className="text-xs font-semibold cp-text-primary">{ev.action}</p>
                <span className="font-mono text-[10px] cp-text-muted">
                  {formatDateTime(ev.timestamp)}
                </span>
              </div>
              <p className="mt-0.5 text-xs cp-text-secondary leading-relaxed">{ev.detail}</p>
              <p className="mt-1 font-mono text-[10px] cp-text-muted">By {ev.actor}</p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
