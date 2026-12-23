import { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  Clock,
  FilePlus2,
  Flame,
  Gauge,
  RefreshCw,
} from 'lucide-react';
import { ComplaintDetailDrawer } from '@/components/admin/ComplaintDetailDrawer';
import {
  AreaAnalysisChart,
  CategoryDistributionChart,
  DepartmentWorkloadChart,
  ResolutionPerformanceChart,
  SeverityDistributionChart,
  WeeklyTrendsChart,
} from '@/components/charts/CivicCharts';
import { PriorityBadge, SLAIndicator, SeverityBadge, StatusBadge } from '@/components/ui/Badges';
import { Button, Card } from '@/components/ui/Primitives';
import { PageHeader, StatCard } from '@/components/ui/States';
import { useCivicPulse } from '@/context/StoreContext';
import { navigateTo } from '@/lib/router';
import { computeDepartmentMetrics } from '@/services/insightsEngine';
import { formatDurationHours, getSLAInfo } from '@/utils/format';

export function AdminOverviewPage() {
  const { data, runSweep } = useCivicPulse();
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const stats = useMemo(() => {
    const total = data.complaints.length;
    const newCount = data.complaints.filter(
      (c) => c.status === 'Submitted' || c.status === 'AI Analyzed',
    ).length;
    const critical = data.complaints.filter(
      (c) => c.status !== 'Resolved' && c.severity === 'Critical',
    ).length;
    const inProgress = data.complaints.filter((c) => c.status === 'In Progress').length;
    const resolvedItems = data.complaints.filter((c) => c.status === 'Resolved');
    const resolved = resolvedItems.length;
    const overdue = data.complaints.filter(
      (c) =>
        c.status !== 'Resolved' &&
        getSLAInfo(c, data.aiConfig.slaWarningPercent).state === 'overdue',
    ).length;

    const avgResHours =
      resolvedItems.length > 0
        ? resolvedItems.reduce((sum, c) => {
            const start = new Date(c.createdAt).getTime();
            const end = c.resolvedAt ? new Date(c.resolvedAt).getTime() : Date.now();
            return sum + Math.max(0.5, (end - start) / 3600000);
          }, 0) / resolvedItems.length
        : 0;

    const deptMetrics = computeDepartmentMetrics(data.complaints, data.aiConfig.slaWarningPercent);
    const avgDeptPerf =
      deptMetrics.length > 0
        ? Math.round(
            deptMetrics.reduce((s, d) => s + d.performancePercent, 0) / deptMetrics.length,
          )
        : 100;

    return {
      total,
      newCount,
      critical,
      inProgress,
      resolved,
      overdue,
      avgResHours,
      avgDeptPerf,
      deptMetrics,
    };
  }, [data.complaints, data.aiConfig.slaWarningPercent]);

  const priorityQueue = useMemo(
    () =>
      data.complaints
        .filter((c) => c.status !== 'Resolved')
        .sort((a, b) => b.priorityScore - a.priorityScore)
        .slice(0, 7),
    [data.complaints],
  );

  const selectedComplaint = selectedId
    ? data.complaints.find((c) => c.id === selectedId) ?? null
    : null;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Command Center"
        title="Administrator Overview"
        description="Live municipal complaint telemetry, automated SLA escalations, department workloads, and resolution analytics."
        actions={
          <>
            <Button
              size="sm"
              variant="outline"
              leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
              onClick={() => runSweep(false)}
            >
              Run SLA Sweep
            </Button>
            <Button
              size="sm"
              rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
              onClick={() => navigateTo('/admin/complaints')}
            >
              Manage Queue
            </Button>
          </>
        }
      />

      {/* Escalation Alert Banner */}
      {stats.overdue > 0 && (
        <div className="flex flex-col gap-3 rounded-md border border-brick-600/35 bg-brick-50 px-4 py-3 sm:flex-row sm:items-center sm:justify-between dark:bg-brick-700/20">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="h-4 w-4 text-brick-700 dark:text-brick-100 shrink-0 mt-0.5" />
            <p className="text-xs text-brick-700 dark:text-brick-100">
              <strong>{stats.overdue} overdue complaint(s)</strong> have breached their SLA target
              and been prioritized automatically by the Escalation Engine.
            </p>
          </div>
          <Button
            size="sm"
            variant="danger"
            onClick={() => navigateTo('/admin/complaints?filter=overdue')}
          >
            Inspect Overdue
          </Button>
        </div>
      )}

      {/* 8 KPI Cards */}
      <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total Complaints"
          value={stats.total}
          subtext="All active & closed records"
          accent="charcoal"
          icon={<ClipboardList className="h-4 w-4" />}
          onClick={() => navigateTo('/admin/complaints')}
        />
        <StatCard
          label="New / Unassigned"
          value={stats.newCount}
          subtext="Submitted or AI Analyzed"
          accent="neutral"
          icon={<FilePlus2 className="h-4 w-4" />}
          onClick={() => navigateTo('/admin/complaints?filter=new')}
        />
        <StatCard
          label="Critical Open"
          value={stats.critical}
          subtext="High-risk safety tickets"
          accent="brick"
          icon={<Flame className="h-4 w-4" />}
          onClick={() => navigateTo('/admin/complaints?severity=Critical')}
        />
        <StatCard
          label="In Progress"
          value={stats.inProgress}
          subtext="Active field response"
          accent="ember"
          icon={<Activity className="h-4 w-4" />}
          onClick={() => navigateTo('/admin/complaints?status=In%20Progress')}
        />
        <StatCard
          label="Resolved"
          value={stats.resolved}
          subtext={`${stats.total > 0 ? Math.round((stats.resolved / stats.total) * 100) : 0}% overall closure`}
          accent="emerald"
          icon={<CheckCircle2 className="h-4 w-4" />}
          onClick={() => navigateTo('/admin/complaints?status=Resolved')}
        />
        <StatCard
          label="Overdue / Escalated"
          value={stats.overdue}
          subtext="Past SLA resolution window"
          accent={stats.overdue > 0 ? 'brick' : 'emerald'}
          icon={<AlertTriangle className="h-4 w-4" />}
          onClick={() => navigateTo('/admin/complaints?filter=overdue')}
        />
        <StatCard
          label="Avg Resolution Time"
          value={formatDurationHours(stats.avgResHours)}
          subtext="Across resolved tickets"
          accent="charcoal"
          icon={<Clock className="h-4 w-4" />}
        />
        <StatCard
          label="Dept Performance"
          value={`${stats.avgDeptPerf}%`}
          subtext="Mean score (5 departments)"
          accent="emerald"
          icon={<Gauge className="h-4 w-4" />}
          onClick={() => navigateTo('/admin/departments')}
        />
      </div>

      {/* Charts Grid — Row 1 */}
      <div className="grid gap-5 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-sm font-bold cp-text-primary">
              Complaint Distribution by Category
            </h2>
            <span className="font-mono text-[10.5px] cp-text-muted">Live</span>
          </div>
          <CategoryDistributionChart complaints={data.complaints} />
        </Card>

        <Card className="lg:col-span-3">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-sm font-bold cp-text-primary">
              Severity Distribution
            </h2>
          </div>
          <SeverityDistributionChart complaints={data.complaints} />
        </Card>

        <Card className="lg:col-span-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-sm font-bold cp-text-primary">
              Department Workload
            </h2>
          </div>
          <DepartmentWorkloadChart complaints={data.complaints} />
        </Card>
      </div>

      {/* Charts Grid — Row 2 */}
      <div className="grid gap-5 lg:grid-cols-3">
        <Card>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-sm font-bold cp-text-primary">
              Weekly Complaint Trends
            </h2>
            <span className="font-mono text-[10.5px] cp-text-muted">Last 8 wks</span>
          </div>
          <WeeklyTrendsChart complaints={data.complaints} />
        </Card>

        <Card>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-sm font-bold cp-text-primary">
              Resolution Performance
            </h2>
            <span className="font-mono text-[10.5px] cp-text-muted">Score vs SLA</span>
          </div>
          <ResolutionPerformanceChart complaints={data.complaints} />
        </Card>

        <Card>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-sm font-bold cp-text-primary">
              Area-wise Analysis
            </h2>
            <span className="font-mono text-[10.5px] cp-text-muted">Top wards</span>
          </div>
          <AreaAnalysisChart complaints={data.complaints} />
        </Card>
      </div>

      {/* Priority Queue & Department Scorecard */}
      <div className="grid gap-5 lg:grid-cols-12">
        <Card className="lg:col-span-8" padded={false}>
          <div className="flex items-center justify-between border-b cp-divider px-4 py-3">
            <div>
              <h2 className="font-display text-sm font-bold cp-text-primary">
                Automated Priority Queue
              </h2>
              <p className="text-[11px] cp-text-muted">
                Highest-risk open tickets ranked dynamically by priority score
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigateTo('/admin/complaints')}
              className="text-xs font-semibold text-emerald-700 hover:underline dark:text-emerald-400"
            >
              Open full table →
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-xs">
              <thead className="border-b cp-divider bg-ivory-200/50 text-[10px] uppercase tracking-wide cp-text-muted dark:bg-charcoal-850">
                <tr>
                  <th className="px-4 py-2 font-semibold">ID</th>
                  <th className="px-4 py-2 font-semibold">Issue</th>
                  <th className="px-4 py-2 font-semibold">Severity</th>
                  <th className="px-4 py-2 font-semibold">Score</th>
                  <th className="px-4 py-2 font-semibold">Status</th>
                  <th className="px-4 py-2 font-semibold">SLA</th>
                </tr>
              </thead>
              <tbody className="divide-y cp-divider">
                {priorityQueue.map((c) => (
                  <tr
                    key={c.id}
                    onClick={() => setSelectedId(c.id)}
                    className="cursor-pointer hover:bg-ivory-200/40 dark:hover:bg-charcoal-850"
                  >
                    <td className="px-4 py-2.5 font-mono font-semibold cp-text-primary whitespace-nowrap">
                      {c.id}
                    </td>
                    <td className="px-4 py-2.5 max-w-[240px]">
                      <p className="truncate font-medium cp-text-primary">{c.title}</p>
                      <p className="truncate text-[10.5px] cp-text-muted">
                        {c.departmentName} · {c.ward.split(' - ')[0]}
                      </p>
                    </td>
                    <td className="px-4 py-2.5">
                      <SeverityBadge severity={c.severity} />
                    </td>
                    <td className="px-4 py-2.5">
                      <PriorityBadge score={c.priorityScore} />
                    </td>
                    <td className="px-4 py-2.5">
                      <StatusBadge status={c.status} />
                    </td>
                    <td className="px-4 py-2.5">
                      <SLAIndicator complaint={c} warningPercent={data.aiConfig.slaWarningPercent} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card className="lg:col-span-4" padded={false}>
          <div className="flex items-center justify-between border-b cp-divider px-4 py-3">
            <h2 className="font-display text-sm font-bold cp-text-primary">Department Health</h2>
            <button
              type="button"
              onClick={() => navigateTo('/admin/departments')}
              className="text-xs font-semibold text-emerald-700 hover:underline dark:text-emerald-400"
            >
              Details →
            </button>
          </div>
          <div className="divide-y cp-divider">
            {stats.deptMetrics.map((d) => (
              <div key={d.department.id} className="px-4 py-3 space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold cp-text-primary truncate pr-2">
                    {d.department.name}
                  </span>
                  <span className="font-mono font-bold cp-text-primary cp-tabular">
                    {d.performancePercent}%
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-ivory-200 dark:bg-charcoal-800">
                  <div
                    className={
                      d.performancePercent >= 70
                        ? 'h-full bg-emerald-600'
                        : d.performancePercent >= 45
                          ? 'h-full bg-ember-600'
                          : 'h-full bg-brick-600'
                    }
                    style={{ width: `${d.performancePercent}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[10.5px] cp-text-muted">
                  <span>
                    {d.pending + d.inProgress} active · {d.resolved} closed
                  </span>
                  <span className={d.overdue > 0 ? 'font-semibold text-brick-700 dark:text-brick-100' : ''}>
                    {d.overdue} overdue
                  </span>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <ComplaintDetailDrawer
        complaint={selectedComplaint}
        onClose={() => setSelectedId(null)}
        onOpenComplaint={(id) => setSelectedId(id)}
      />
    </div>
  );
}
