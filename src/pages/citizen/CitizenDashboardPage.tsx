import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  Clock,
  FilePlus2,
  SearchCheck,
} from 'lucide-react';
import { CategoryDistributionChart } from '@/components/charts/CivicCharts';
import { PriorityBadge, SLAIndicator, SeverityBadge, StatusBadge } from '@/components/ui/Badges';
import { Button, Card } from '@/components/ui/Primitives';
import { EmptyState, PageHeader, StatCard } from '@/components/ui/States';
import { useCivicPulse } from '@/context/StoreContext';
import { navigateTo } from '@/lib/router';
import { classNames, formatRelativeTime } from '@/utils/format';

export function CitizenDashboardPage() {
  const { data, session } = useCivicPulse();
  const [scope, setScope] = useState<'mine' | 'city'>(data.settings.defaultCitizenScope);

  const activeCitizenId = session?.role === 'citizen' ? session.id : 'cit-ananya';
  const activeCitizenName = session?.role === 'citizen' ? session.name : 'Ananya Reddy';

  const scopedComplaints = useMemo(() => {
    if (scope === 'city') return data.complaints;
    return data.complaints.filter(
      (c) =>
        c.citizenId === activeCitizenId ||
        c.citizenName.toLowerCase() === activeCitizenName.toLowerCase(),
    );
  }, [data.complaints, scope, activeCitizenId, activeCitizenName]);

  const stats = useMemo(() => {
    const total = scopedComplaints.length;
    const pending = scopedComplaints.filter(
      (c) => c.status === 'Submitted' || c.status === 'AI Analyzed' || c.status === 'Assigned',
    ).length;
    const inProgress = scopedComplaints.filter((c) => c.status === 'In Progress').length;
    const resolved = scopedComplaints.filter((c) => c.status === 'Resolved').length;
    const escalated = scopedComplaints.filter((c) => c.status !== 'Resolved' && c.isEscalated).length;
    return { total, pending, inProgress, resolved, escalated };
  }, [scopedComplaints]);

  const recent = useMemo(
    () =>
      [...scopedComplaints]
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .slice(0, 6),
    [scopedComplaints],
  );

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Citizen Workspace"
        title={`Welcome back, ${activeCitizenName}`}
        description="Submit infrastructure problems, review automated AI routing decisions, and monitor SLA progress."
        actions={
          <>
            <div className="inline-flex rounded-md border cp-divider bg-ivory-50 p-0.5 dark:bg-charcoal-900">
              <button
                type="button"
                onClick={() => setScope('mine')}
                className={classNames(
                  'rounded px-2.5 py-1 text-xs font-semibold transition-colors',
                  scope === 'mine'
                    ? 'bg-charcoal-900 text-ivory-50 dark:bg-ivory-100 dark:text-charcoal-950'
                    : 'cp-text-muted hover:cp-text-primary',
                )}
              >
                My Reports
              </button>
              <button
                type="button"
                onClick={() => setScope('city')}
                className={classNames(
                  'rounded px-2.5 py-1 text-xs font-semibold transition-colors',
                  scope === 'city'
                    ? 'bg-charcoal-900 text-ivory-50 dark:bg-ivory-100 dark:text-charcoal-950'
                    : 'cp-text-muted hover:cp-text-primary',
                )}
              >
                Citywide
              </button>
            </div>
            <Button
              size="sm"
              leftIcon={<FilePlus2 className="h-3.5 w-3.5" />}
              onClick={() => navigateTo('/citizen/report')}
            >
              Report an Issue
            </Button>
          </>
        }
      />

      {/* KPI Row */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total Submitted"
          value={stats.total}
          subtext={scope === 'mine' ? 'Filed under your profile' : 'Across all 12 city wards'}
          accent="charcoal"
          icon={<ClipboardList className="h-4 w-4" />}
          onClick={() => navigateTo('/citizen/complaints')}
        />
        <StatCard
          label="Pending Triage / Crew"
          value={stats.pending}
          subtext="Submitted, Analyzed, or Assigned"
          accent="ember"
          icon={<Clock className="h-4 w-4" />}
        />
        <StatCard
          label="In Progress"
          value={stats.inProgress}
          subtext={stats.escalated > 0 ? `${stats.escalated} auto-escalated` : 'Within SLA window'}
          accent={stats.escalated > 0 ? 'brick' : 'neutral'}
          icon={<AlertTriangle className="h-4 w-4" />}
        />
        <StatCard
          label="Resolved"
          value={stats.resolved}
          subtext={
            stats.total > 0
              ? `${Math.round((stats.resolved / stats.total) * 100)}% completion rate`
              : 'No reports yet'
          }
          accent="emerald"
          icon={<CheckCircle2 className="h-4 w-4" />}
        />
      </div>

      {/* Main Content Split */}
      <div className="grid gap-5 lg:grid-cols-12">
        <Card className="lg:col-span-7" padded={false}>
          <div className="flex items-center justify-between border-b cp-divider px-4 py-3">
            <h2 className="font-display text-sm font-bold cp-text-primary">
              {scope === 'mine' ? 'Your Recent Complaints' : 'Latest Citywide Reports'}
            </h2>
            <button
              type="button"
              onClick={() => navigateTo('/citizen/complaints')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:underline dark:text-emerald-400"
            >
              View all <ArrowRight className="h-3 w-3" />
            </button>
          </div>

          {recent.length === 0 ? (
            <div className="p-5">
              <EmptyState
                icon={<FilePlus2 className="h-5 w-5" />}
                title="No complaints filed yet"
                description="Report a civic issue in your ward to trigger automated AI triage and SLA tracking."
                action={
                  <Button size="sm" onClick={() => navigateTo('/citizen/report')}>
                    Report Your First Issue
                  </Button>
                }
              />
            </div>
          ) : (
            <div className="divide-y cp-divider">
              {recent.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => navigateTo(`/citizen/track/${c.id}`)}
                  className="flex w-full items-start justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-ivory-200/45 dark:hover:bg-charcoal-850"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-mono text-[11px] font-semibold cp-text-muted">
                        {c.id}
                      </span>
                      <SeverityBadge severity={c.severity} />
                      <StatusBadge status={c.status} />
                    </div>
                    <p className="truncate text-sm font-semibold cp-text-primary">{c.title}</p>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] cp-text-muted">
                      <span>{c.departmentName}</span>
                      <span>·</span>
                      <span>{c.ward.split(' - ')[0]}</span>
                      <span>·</span>
                      <span>{formatRelativeTime(c.createdAt)}</span>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1.5 shrink-0">
                    <PriorityBadge score={c.priorityScore} />
                    <SLAIndicator complaint={c} warningPercent={data.aiConfig.slaWarningPercent} />
                  </div>
                </button>
              ))}
            </div>
          )}
        </Card>

        <div className="lg:col-span-5 space-y-5">
          <Card>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-display text-sm font-bold cp-text-primary">
                Category Breakdown
              </h2>
              <span className="font-mono text-[10.5px] cp-text-muted">
                {scope === 'mine' ? 'My reports' : 'Citywide'}
              </span>
            </div>
            {scopedComplaints.length > 0 ? (
              <CategoryDistributionChart complaints={scopedComplaints} />
            ) : (
              <p className="py-12 text-center text-xs cp-text-muted">
                Chart updates automatically when complaints are added.
              </p>
            )}
          </Card>

          <Card className="!bg-charcoal-900 !text-ivory-100 !border-charcoal-800">
            <h3 className="font-display text-sm font-bold">Quick Actions</h3>
            <p className="mt-1 text-xs text-charcoal-300">
              Need to check an existing ticket ID or report a safety hazard right away?
            </p>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <Button
                size="sm"
                leftIcon={<FilePlus2 className="h-3.5 w-3.5" />}
                onClick={() => navigateTo('/citizen/report')}
              >
                New Report
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="!border-charcoal-600 !bg-charcoal-850 !text-ivory-100 hover:!bg-charcoal-800"
                leftIcon={<SearchCheck className="h-3.5 w-3.5" />}
                onClick={() => navigateTo('/citizen/track')}
              >
                Track by ID
              </Button>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
