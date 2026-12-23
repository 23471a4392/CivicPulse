import { useMemo, useState } from 'react';
import { Building2, Mail, Phone, UserCheck } from 'lucide-react';
import {
  DepartmentWorkloadChart,
  ResolutionPerformanceChart,
} from '@/components/charts/CivicCharts';
import { PriorityBadge, SLAIndicator, SeverityBadge, StatusBadge } from '@/components/ui/Badges';
import { SlideDrawer } from '@/components/ui/Overlays';
import { Card, Select } from '@/components/ui/Primitives';
import { PageHeader } from '@/components/ui/States';
import { DEPARTMENTS } from '@/config/constants';
import { useCivicPulse } from '@/context/StoreContext';
import { computeDepartmentMetrics } from '@/services/insightsEngine';
import { classNames, formatDurationHours } from '@/utils/format';
import type { DepartmentId } from '@/types';

export function DepartmentsPage() {
  const { data, assignDepartment } = useCivicPulse();
  const [activeDeptId, setActiveDeptId] = useState<DepartmentId | null>(null);

  const metrics = useMemo(
    () => computeDepartmentMetrics(data.complaints, data.aiConfig.slaWarningPercent),
    [data.complaints, data.aiConfig.slaWarningPercent],
  );

  const activeDept = activeDeptId
    ? metrics.find((m) => m.department.id === activeDeptId) ?? null
    : null;

  const activeComplaints = useMemo(() => {
    if (!activeDeptId) return [];
    return data.complaints
      .filter((c) => c.departmentId === activeDeptId)
      .sort((a, b) => b.priorityScore - a.priorityScore);
  }, [data.complaints, activeDeptId]);

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Municipal Operations"
        title="Department Management"
        description="Monitor live workloads, average turnaround times, SLA compliance, and reassign complaints across the 5 civic departments."
      />

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <h2 className="mb-3 font-display text-sm font-bold cp-text-primary">
            Department Workload Breakdown
          </h2>
          <DepartmentWorkloadChart complaints={data.complaints} />
        </Card>
        <Card>
          <h2 className="mb-3 font-display text-sm font-bold cp-text-primary">
            Performance &amp; SLA Compliance (%)
          </h2>
          <ResolutionPerformanceChart complaints={data.complaints} />
        </Card>
      </div>

      {/* Department Cards Grid */}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {metrics.map((m) => (
          <Card
            key={m.department.id}
            className="flex flex-col justify-between space-y-4 transition-colors hover:border-emerald-600/60"
          >
            <div className="space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-charcoal-900 text-emerald-400 dark:bg-emerald-950">
                    <Building2 className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="truncate font-display text-sm font-bold cp-text-primary">
                      {m.department.name}
                    </h3>
                    <p className="text-[11px] cp-text-muted truncate">
                      {m.department.categories.join(', ')}
                    </p>
                  </div>
                </div>
                <span
                  className={classNames(
                    'rounded border px-2 py-0.5 font-mono text-xs font-bold cp-tabular',
                    m.performancePercent >= 70
                      ? 'border-emerald-600/30 bg-emerald-50 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300'
                      : m.performancePercent >= 45
                        ? 'border-ember-600/30 bg-ember-50 text-ember-800 dark:bg-ember-900/35 dark:text-ember-100'
                        : 'border-brick-600/30 bg-brick-50 text-brick-700 dark:bg-brick-700/25 dark:text-brick-100',
                  )}
                >
                  {m.performancePercent}%
                </span>
              </div>

              <p className="text-xs cp-text-muted leading-relaxed">{m.department.description}</p>

              <div className="grid grid-cols-3 gap-2 pt-1 text-center">
                <div className="rounded border cp-divider bg-ivory-100/80 py-2 dark:bg-charcoal-850">
                  <p className="font-display text-base font-bold cp-text-primary cp-tabular">
                    {m.assigned}
                  </p>
                  <p className="text-[10px] uppercase tracking-wide cp-text-muted">Assigned</p>
                </div>
                <div className="rounded border cp-divider bg-ivory-100/80 py-2 dark:bg-charcoal-850">
                  <p className="font-display text-base font-bold text-ember-700 dark:text-ember-400 cp-tabular">
                    {m.pending}
                  </p>
                  <p className="text-[10px] uppercase tracking-wide cp-text-muted">Pending</p>
                </div>
                <div className="rounded border cp-divider bg-ivory-100/80 py-2 dark:bg-charcoal-850">
                  <p className="font-display text-base font-bold text-emerald-700 dark:text-emerald-400 cp-tabular">
                    {m.resolved}
                  </p>
                  <p className="text-[10px] uppercase tracking-wide cp-text-muted">Resolved</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs pt-1">
                <div className="flex items-center justify-between rounded border cp-divider px-2.5 py-1.5">
                  <span className="cp-text-muted">Overdue</span>
                  <span
                    className={classNames(
                      'font-mono font-bold cp-tabular',
                      m.overdue > 0 ? 'text-brick-700 dark:text-brick-100' : 'cp-text-primary',
                    )}
                  >
                    {m.overdue}
                  </span>
                </div>
                <div className="flex items-center justify-between rounded border cp-divider px-2.5 py-1.5">
                  <span className="cp-text-muted">Avg Time</span>
                  <span className="font-mono font-bold cp-text-primary cp-tabular">
                    {formatDurationHours(m.avgResolutionHours)}
                  </span>
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-[10.5px]">
                  <span className="cp-text-muted">Active Capacity Utilization</span>
                  <span className="font-mono font-semibold cp-text-primary cp-tabular">
                    {m.utilizationPercent}% ({m.pending + m.inProgress}/{m.department.capacityTarget})
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-ivory-200 dark:bg-charcoal-800">
                  <div
                    className={
                      m.utilizationPercent >= 80
                        ? 'h-full bg-brick-600'
                        : m.utilizationPercent >= 55
                          ? 'h-full bg-ember-600'
                          : 'h-full bg-emerald-600'
                    }
                    style={{ width: `${Math.min(100, m.utilizationPercent)}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="space-y-2 border-t cp-divider pt-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] cp-text-muted">
                <span className="inline-flex items-center gap-1">
                  <UserCheck className="h-3 w-3" /> {m.department.leadOfficer}
                </span>
                <span className="inline-flex items-center gap-1 font-mono">
                  <Phone className="h-3 w-3" /> {m.department.helpline}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setActiveDeptId(m.department.id)}
                className="w-full rounded-md border cp-divider bg-ivory-100 py-1.5 text-xs font-semibold cp-text-primary transition-colors hover:border-emerald-600 hover:bg-emerald-50/50 dark:bg-charcoal-850 dark:hover:bg-charcoal-800"
              >
                Manage Workload &amp; Reassign ({m.assigned})
              </button>
            </div>
          </Card>
        ))}
      </div>

      {/* Workload & Reassignment Drawer */}
      <SlideDrawer
        open={!!activeDept}
        title={activeDept ? `${activeDept.department.name} Workload` : ''}
        subtitle={
          activeDept
            ? `${activeDept.department.leadOfficer} · ${activeDept.department.contactEmail}`
            : ''
        }
        onClose={() => setActiveDeptId(null)}
        widthClass="max-w-2xl"
      >
        {activeDept && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-3 rounded-md border cp-divider bg-ivory-50 px-3.5 py-2.5 text-xs dark:bg-charcoal-900">
              <span className="inline-flex items-center gap-1 cp-text-secondary">
                <Mail className="h-3.5 w-3.5" /> {activeDept.department.contactEmail}
              </span>
              <span className="font-mono cp-text-muted">SLA Met: {activeDept.slaCompliancePercent}%</span>
              <span className="font-mono cp-text-muted">
                Avg Time: {formatDurationHours(activeDept.avgResolutionHours)}
              </span>
            </div>

            <div className="space-y-2.5">
              {activeComplaints.length === 0 ? (
                <p className="py-10 text-center text-xs cp-text-muted">
                  No complaints currently assigned to this department.
                </p>
              ) : (
                activeComplaints.map((c) => (
                  <div key={c.id} className="cp-surface rounded-md p-3 space-y-2.5">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-mono text-[11px] font-bold cp-text-muted">
                            {c.id}
                          </span>
                          <SeverityBadge severity={c.severity} />
                          <StatusBadge status={c.status} />
                          <PriorityBadge score={c.priorityScore} />
                        </div>
                        <p className="mt-1 text-xs font-semibold cp-text-primary">{c.title}</p>
                        <p className="text-[11px] cp-text-muted">{c.ward}</p>
                      </div>
                      <SLAIndicator
                        complaint={c}
                        warningPercent={data.aiConfig.slaWarningPercent}
                      />
                    </div>
                    <div className="flex items-center gap-2 border-t cp-divider pt-2">
                      <span className="text-[10.5px] font-semibold uppercase tracking-wide cp-text-muted shrink-0">
                        Reassign to:
                      </span>
                      <Select
                        value={c.departmentId}
                        onChange={(e) =>
                          assignDepartment(
                            c.id,
                            e.target.value as DepartmentId,
                            `Rebalanced from ${activeDept.department.name} workload panel.`,
                          )
                        }
                        className="h-8 text-xs"
                      >
                        {DEPARTMENTS.map((d) => (
                          <option key={d.id} value={d.id}>
                            {d.name}
                          </option>
                        ))}
                      </Select>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </SlideDrawer>
    </div>
  );
}
