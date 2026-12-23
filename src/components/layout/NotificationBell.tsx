import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  CheckCheck,
  CheckCircle2,
  Copy,
  FilePlus2,
  GitBranch,
  Sparkles,
} from 'lucide-react';
import { useCivicPulse } from '@/context/StoreContext';
import { navigateTo } from '@/lib/router';
import { classNames, formatRelativeTime } from '@/utils/format';
import type { NotificationType } from '@/types';

const TYPE_ICON: Record<NotificationType, typeof Bell> = {
  escalation: AlertTriangle,
  sla_warning: AlertTriangle,
  resolution: CheckCircle2,
  submission: FilePlus2,
  assignment: GitBranch,
  duplicate: Copy,
  override: Sparkles,
};

const TYPE_COLOR: Record<NotificationType, string> = {
  escalation: 'text-brick-600 bg-brick-50 dark:bg-brick-700/25 dark:text-brick-100',
  sla_warning: 'text-ember-700 bg-ember-50 dark:bg-ember-800/30 dark:text-ember-100',
  resolution: 'text-emerald-700 bg-emerald-50 dark:bg-emerald-900/40 dark:text-emerald-300',
  submission: 'text-charcoal-700 bg-ivory-200 dark:bg-charcoal-800 dark:text-ivory-100',
  assignment: 'text-sage-700 bg-sage-100 dark:bg-charcoal-800 dark:text-emerald-300',
  duplicate: 'text-ember-700 bg-ember-50 dark:bg-ember-900/40 dark:text-ember-400',
  override: 'text-emerald-700 bg-emerald-50 dark:bg-emerald-900/40 dark:text-emerald-300',
};

export function NotificationBell({ role }: { role: 'citizen' | 'admin' }) {
  const { data, unreadCount, markNotificationRead, markAllNotificationsRead } = useCivicPulse();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    window.addEventListener('mousedown', handleClick);
    return () => window.removeEventListener('mousedown', handleClick);
  }, [open]);

  const recent = data.notifications.slice(0, 7);

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={`Notifications (${unreadCount} unread)`}
        className="relative flex h-9 w-9 items-center justify-center rounded-md border cp-divider bg-ivory-50 text-charcoal-700 transition-colors hover:bg-ivory-200 dark:bg-charcoal-850 dark:text-ivory-100 dark:hover:bg-charcoal-800"
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-ember-600 px-1 font-mono text-[10px] font-bold text-ivory-50">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-11 z-50 w-80 sm:w-96 rounded-lg cp-surface shadow-popover animate-fade-in">
          <div className="flex items-center justify-between border-b cp-divider px-4 py-2.5">
            <span className="font-display text-xs font-bold cp-text-primary">
              Notifications ({unreadCount} unread)
            </span>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={markAllNotificationsRead}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 hover:underline dark:text-emerald-400"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                Mark all read
              </button>
            )}
          </div>

          <div className="max-h-80 divide-y cp-divider overflow-y-auto">
            {recent.length === 0 ? (
              <div className="px-4 py-8 text-center text-xs cp-text-muted">
                No notifications yet.
              </div>
            ) : (
              recent.map((item) => {
                const Icon = TYPE_ICON[item.type] ?? Bell;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      markNotificationRead(item.id);
                      setOpen(false);
                      if (item.complaintId) {
                        navigateTo(
                          role === 'admin'
                            ? `/admin/complaints?open=${item.complaintId}`
                            : `/citizen/track/${item.complaintId}`,
                        );
                      }
                    }}
                    className={classNames(
                      'flex w-full items-start gap-2.5 px-4 py-3 text-left transition-colors hover:bg-ivory-200/50 dark:hover:bg-charcoal-800/70',
                      !item.read && 'bg-emerald-50/40 dark:bg-emerald-950/20',
                    )}
                  >
                    <span
                      className={classNames(
                        'mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded',
                        TYPE_COLOR[item.type],
                      )}
                    >
                      <Icon className="h-3.5 w-3.5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-xs font-semibold cp-text-primary">
                          {item.title}
                        </p>
                        {!item.read && (
                          <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-ember-600" />
                        )}
                      </div>
                      <p className="mt-0.5 line-clamp-2 text-[11px] cp-text-muted leading-snug">
                        {item.message}
                      </p>
                      <p className="mt-1 font-mono text-[10px] cp-text-muted">
                        {formatRelativeTime(item.createdAt)}
                      </p>
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {role === 'admin' && (
            <div className="border-t cp-divider px-4 py-2 text-center">
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  navigateTo('/admin/notifications');
                }}
                className="text-xs font-semibold text-emerald-700 hover:underline dark:text-emerald-400"
              >
                Open Notification Center
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
