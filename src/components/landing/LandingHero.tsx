import { AlertTriangle, ArrowRight, CheckCircle2, Cpu, FilePlus2, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/Primitives';
import { PriorityBadge, SeverityBadge } from '@/components/ui/Badges';
import { useCivicPulse } from '@/context/StoreContext';
import { navigateTo } from '@/lib/router';
import { formatDurationHours, getSLAInfo } from '@/utils/format';

export function LandingHero() {
  const { data } = useCivicPulse();
  const openComplaints = data.complaints.filter((c) => c.status !== 'Resolved');
  const resolvedCount = data.complaints.filter((c) => c.status === 'Resolved').length;
  const overdueCount = openComplaints.filter(
    (c) => getSLAInfo(c, data.aiConfig.slaWarningPercent).state === 'overdue',
  ).length;
  const topPriority = [...openComplaints].sort((a, b) => b.priorityScore - a.priorityScore).slice(0, 3);
  const avgResolutionHours = (() => {
    const res = data.complaints.filter((c) => c.status === 'Resolved' && c.resolvedAt);
    if (res.length === 0) return 0;
    return (
      res.reduce(
        (acc, c) =>
          acc +
          Math.max(
            0.5,
            (new Date(c.resolvedAt!).getTime() - new Date(c.createdAt).getTime()) / 3600000,
          ),
        0,
      ) / res.length
    );
  })();

  return (
    <section className="relative overflow-hidden border-b border-charcoal-800 bg-charcoal-950 text-ivory-50 cp-grid-pattern">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:items-center lg:gap-12 lg:py-20 lg:px-8">
        <div className="lg:col-span-7 space-y-5">
          <span className="inline-flex items-center gap-2 rounded border border-emerald-500/35 bg-emerald-950/60 px-2.5 py-1 font-mono text-[10.5px] font-medium uppercase tracking-[0.14em] text-emerald-300">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse-dot" />
            Municipal Intelligence Platform · Live Demo
          </span>

          <h1 className="font-display text-3xl font-bold leading-[1.12] tracking-tight text-ivory-50 sm:text-5xl">
            Every civic issue triaged, routed, and{' '}
            <span className="text-emerald-400">resolved on SLA.</span>
          </h1>

          <p className="max-w-xl text-sm leading-relaxed text-charcoal-300 sm:text-base">
            CivicPulse turns raw citizen infrastructure complaints into structured, prioritized
            department workflows. Automated rule-based NLP analyzes risk, detects duplicates,
            enforces resolution deadlines, and escalates overdue cases without manual bottlenecks.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Button
              size="lg"
              variant="primary"
              leftIcon={<FilePlus2 className="h-4 w-4" />}
              onClick={() => navigateTo('/citizen/report')}
            >
              Report an Issue
            </Button>
            <Button
              size="lg"
              variant="outline"
              rightIcon={<ArrowRight className="h-4 w-4" />}
              className="!border-charcoal-600 !bg-charcoal-900 !text-ivory-100 hover:!bg-charcoal-800"
              onClick={() => navigateTo('/admin')}
            >
              Open Admin Console
            </Button>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-3 text-xs text-charcoal-300">
            <span className="inline-flex items-center gap-1.5">
              <Cpu className="h-3.5 w-3.5 text-emerald-400" />
              Zero external API keys
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
              Transparent scoring logic
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-ember-400" />
              Browser-persistent data
            </span>
          </div>
        </div>

        {/* Live Intelligence Snapshot Panel */}
        <div className="lg:col-span-5">
          <div className="rounded-lg border border-charcoal-700 bg-charcoal-900/95 shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between border-b border-charcoal-800 px-4 py-2.5">
              <span className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-ivory-200">
                Live Priority Queue
              </span>
              <span className="inline-flex items-center gap-1.5 font-mono text-[10px] text-emerald-300">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                SYNCED TO STORE
              </span>
            </div>

            <div className="grid grid-cols-3 divide-x divide-charcoal-800 border-b border-charcoal-800 bg-charcoal-950/60">
              <div className="px-3.5 py-3">
                <p className="text-[10px] uppercase tracking-wide text-charcoal-400">Active</p>
                <p className="mt-0.5 font-display text-xl font-bold text-ivory-50 cp-tabular">
                  {openComplaints.length}
                </p>
              </div>
              <div className="px-3.5 py-3">
                <p className="text-[10px] uppercase tracking-wide text-charcoal-400">Escalated</p>
                <p className="mt-0.5 font-display text-xl font-bold text-ember-400 cp-tabular">
                  {overdueCount}
                </p>
              </div>
              <div className="px-3.5 py-3">
                <p className="text-[10px] uppercase tracking-wide text-charcoal-400">Avg Close</p>
                <p className="mt-0.5 font-display text-xl font-bold text-emerald-400 cp-tabular">
                  {formatDurationHours(avgResolutionHours)}
                </p>
              </div>
            </div>

            <div className="divide-y divide-charcoal-800/90">
              {topPriority.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateTo(`/admin/complaints?open=${item.id}`)}
                  className="flex w-full items-start justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-charcoal-800/60"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[10.5px] text-charcoal-400">{item.id}</span>
                      <SeverityBadge severity={item.severity} />
                      {item.isEscalated && (
                        <span className="inline-flex items-center gap-0.5 font-mono text-[10px] text-ember-400">
                          <AlertTriangle className="h-2.5 w-2.5" />L{item.escalationLevel}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 truncate text-xs font-medium text-ivory-100">{item.title}</p>
                    <p className="mt-0.5 text-[11px] text-charcoal-400 truncate">
                      {item.departmentName} · {item.ward.split(' - ')[0]}
                    </p>
                  </div>
                  <div className="shrink-0 pt-0.5">
                    <PriorityBadge score={item.priorityScore} />
                  </div>
                </button>
              ))}
            </div>

            <div className="flex items-center justify-between border-t border-charcoal-800 bg-charcoal-950/60 px-4 py-2.5 text-[11px] text-charcoal-400">
              <span>{resolvedCount} resolved cases logged</span>
              <button
                type="button"
                onClick={() => navigateTo('/admin/complaints')}
                className="font-medium text-emerald-400 hover:text-emerald-300"
              >
                Inspect full queue →
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
