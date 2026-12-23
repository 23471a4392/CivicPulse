import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  CheckCheck,
  CheckCircle2,
  Copy,
  FilePlus2,
  GitBranch,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { Button, Card } from '@/components/ui/Primitives';
import { EmptyState, PageHeader } from '@/components/ui/States';
import { useCivicPulse } from '@/context/StoreContext';
import { navigateTo } from '@/lib/router';
import { classNames, formatDateTime } from '@/utils/format';
import type { NotificationType } from '@/types';

const FILTER_OPTIONS: Array<{ value: string; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'unread', label: 'Unread' },
  { value: 'escalation', label: 'Escalations' },
  { value: 'sla_warning', label: 'SLA Warnings' },
  { value: 'submission', label: 'Submissions' },
  { value: 'assignment', label: 'Assignments' },
  { value: 'duplicate', label: 'Duplicates' },
  { value: 'resolution', label: 'Resolutions' },
];

const ICON_BY_TYPE: Record<NotificationType, typeof Bell> = {
  escalation: AlertTriangle,
  sla_warning: AlertTriangle,
  submission: FilePlus2,
  assignment: GitBranch,
  duplicate: Copy,
  resolution: CheckCircle2,
  override: Sparkles,
};

export function NotificationsPage() {
  const {
    data,
    unreadCount,
    markNotificationRead,
    markAllNotificationsRead,
    clearReadNotifications,
  } = useCivicPulse();
  const [filter, setFilter] = useState('all');

  const filtered = useMemo(
    () =>
      data.notifications.filter((n) => {
        if (filter === 'all') return true;
        if (filter === 'unread') return !n.read;
        return n.type === filter;
      }),
    [data.notifications, filter],
  );

  const readCount = data.notifications.length - unreadCount;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Alert Dispatch"
        title="Notification Center"
        description="Automated alerts triggered by complaint intake, department assignments, duplicate flags, SLA warnings, escalations, and closures."
        actions={
          <>
            <Button
              size="sm"
              variant="outline"
              disabled={unreadCount === 0}
              leftIcon={<CheckCheck className="h-3.5 w-3.5" />}
              onClick={markAllNotificationsRead}
            >
              Mark All Read ({unreadCount})
            </Button>
            <Button
              size="sm"
              variant="ghost"
              disabled={readCount === 0}
              leftIcon={<Trash2 className="h-3.5 w-3.5" />}
              onClick={clearReadNotifications}
            >
              Clear Read
            </Button>
          </>
        }
      />

      <div className="flex flex-wrap gap-1.5">
        {FILTER_OPTIONS.map((opt) => (
          <button
            key={opt.value}
            type="button"
            onClick={() => setFilter(opt.value)}
            className={classNames(
              'rounded border px-2.5 py-1 text-xs font-semibold transition-colors',
              filter === opt.value
                ? 'border-charcoal-900 bg-charcoal-900 text-ivory-50 dark:border-ivory-100 dark:bg-ivory-100 dark:text-charcoal-950'
                : 'cp-divider bg-ivory-50 cp-text-secondary hover:cp-text-primary dark:bg-charcoal-900',
            )}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Bell className="h-5 w-5" />}
          title="No notifications in this view"
          description="Try switching filter tabs or trigger a new complaint or SLA sweep."
        />
      ) : (
        <Card padded={false}>
          <div className="divide-y cp-divider">
            {filtered.map((n) => {
              const Icon = ICON_BY_TYPE[n.type] ?? Bell;
              return (
                <div
                  key={n.id}
                  className={classNames(
                    'flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between transition-colors',
                    !n.read && 'bg-emerald-50/45 dark:bg-emerald-950/20',
                  )}
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <span
                      className={classNames(
                        'mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md',
                        n.type === 'escalation'
                          ? 'bg-brick-100 text-brick-700'
                          : n.type === 'resolution'
                            ? 'bg-emerald-100 text-emerald-800'
                            : n.type === 'duplicate' || n.type === 'sla_warning'
                              ? 'bg-ember-100 text-ember-800'
                              : 'bg-ivory-200 text-charcoal-700 dark:bg-charcoal-800 dark:text-ivory-100',
                      )}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-xs font-bold cp-text-primary">{n.title}</p>
                        {!n.read && (
                          <span className="rounded bg-ember-600 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-ivory-50">
                            New
                          </span>
                        )}
                      </div>
                      <p className="text-xs cp-text-secondary leading-relaxed">{n.message}</p>
                      <p className="font-mono text-[10px] cp-text-muted">
                        {formatDateTime(n.createdAt)} · {n.type}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 pl-11 sm:pl-0">
                    {!n.read && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => markNotificationRead(n.id)}
                      >
                        Mark Read
                      </Button>
                    )}
                    {n.complaintId && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          markNotificationRead(n.id);
                          navigateTo(`/admin/complaints?open=${n.complaintId}`);
                        }}
                      >
                        Open Case
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      )}
    </div>
  );
}
