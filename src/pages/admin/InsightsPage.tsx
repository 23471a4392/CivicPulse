import { useMemo } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Download,
  Flame,
  MapPin,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import {
  AreaAnalysisChart,
  CategoryDistributionChart,
  WeeklyTrendsChart,
} from '@/components/charts/CivicCharts';
import { Button, Card } from '@/components/ui/Primitives';
import { PageHeader } from '@/components/ui/States';
import { useCivicPulse } from '@/context/StoreContext';
import { navigateTo } from '@/lib/router';
import {
  computeDepartmentMetrics,
  generateCivicInsights,
  generateInsightsMarkdownReport,
} from '@/services/insightsEngine';
import { classNames, downloadTextFile, getSLAInfo } from '@/utils/format';

export function InsightsPage() {
  const { data, pushToast } = useCivicPulse();

  const insights = useMemo(
    () => generateCivicInsights(data.complaints, data.aiConfig.slaWarningPercent),
    [data.complaints, data.aiConfig.slaWarningPercent],
  );

  const deptMetrics = useMemo(
    () => computeDepartmentMetrics(data.complaints, data.aiConfig.slaWarningPercent),
    [data.complaints, data.aiConfig.slaWarningPercent],
  );

  const wardTable = useMemo(() => {
    const map = new Map<
      string,
      { total: number; open: number; overdue: number; critical: number; topCat: Record<string, number> }
    >();
    data.complaints.forEach((c) => {
      const entry = map.get(c.ward) ?? {
        total: 0,
        open: 0,
        overdue: 0,
        critical: 0,
        topCat: {},
      };
      entry.total += 1;
      if (c.status !== 'Resolved') {
        entry.open += 1;
        if (getSLAInfo(c, data.aiConfig.slaWarningPercent).state === 'overdue') entry.overdue += 1;
        if (c.severity === 'Critical') entry.critical += 1;
      }
      entry.topCat[c.category] = (entry.topCat[c.category] ?? 0) + 1;
      map.set(c.ward, entry);
    });
    return Array.from(map.entries())
      .map(([ward, s]) => ({
        ward,
        ...s,
        dominant: Object.entries(s.topCat).sort((a, b) => b[1] - a[1])[0]?.[0] ?? '—',
      }))
      .sort((a, b) => b.total - a.total || b.overdue - a.overdue);
  }, [data.complaints, data.aiConfig.slaWarningPercent]);

  const handleExportReport = () => {
    const md = generateInsightsMarkdownReport(data.complaints, insights, deptMetrics);
    downloadTextFile(
      `civicpulse-insights-${new Date().toISOString().slice(0, 10)}.md`,
      md,
      'text/markdown;charset=utf-8;',
    );
    pushToast({ tone: 'success', title: 'Executive briefing exported (.md)' });
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Dynamic Pattern Intelligence"
        title="Civic Intelligence & Insights"
        description="Every insight below is generated live from stored complaint records, SLA statuses, department queues, and ward-category clusters — zero hardcoded summaries."
        actions={
          <Button
            size="sm"
            variant="secondary"
            leftIcon={<Download className="h-3.5 w-3.5" />}
            onClick={handleExportReport}
          >
            Export Executive Briefing
          </Button>
        }
      />

      {/* Dynamic Insights Grid */}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {insights.map((ins) => {
          const badgeStyle = {
            critical:
              'border-brick-600/30 bg-brick-50 text-brick-700 dark:bg-brick-700/25 dark:text-brick-100',
            warning:
              'border-ember-600/30 bg-ember-50 text-ember-800 dark:bg-ember-900/35 dark:text-ember-100',
            positive:
              'border-emerald-600/30 bg-emerald-50 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300',
            info: 'border-ivory-300 bg-ivory-200/70 text-charcoal-800 dark:border-charcoal-600 dark:bg-charcoal-800 dark:text-ivory-100',
          }[ins.severity];

          const Icon =
            ins.type === 'hotspot'
              ? MapPin
              : ins.type === 'attention'
                ? Flame
                : ins.type === 'trend'
                  ? TrendingUp
                  : ins.type === 'preventive'
                    ? ShieldCheck
                    : ins.type === 'workload'
                      ? AlertTriangle
                      : Sparkles;

          return (
            <Card key={ins.id} className="flex flex-col justify-between space-y-3">
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <span
                    className={classNames(
                      'inline-flex items-center gap-1 rounded border px-2 py-0.5 font-mono text-[10px] font-bold uppercase',
                      badgeStyle,
                    )}
                  >
                    <Icon className="h-3 w-3" />
                    {ins.type}
                  </span>
                  <span className="font-mono text-xs font-bold cp-text-primary cp-tabular text-right">
                    {ins.metricValue}
                  </span>
                </div>

                <h3 className="font-display text-sm font-bold cp-text-primary">{ins.title}</h3>
                <p className="text-xs cp-text-secondary leading-relaxed">{ins.summary}</p>
              </div>

              <div className="space-y-2.5 border-t cp-divider pt-3">
                <p className="text-[11.5px] cp-text-primary">
                  <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                    Action:{' '}
                  </span>
                  {ins.recommendation}
                </p>

                {ins.evidenceIds.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {ins.evidenceIds.map((id) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => navigateTo(`/admin/complaints?open=${id}`)}
                        className="inline-flex items-center gap-0.5 rounded border cp-divider bg-ivory-100 px-1.5 py-0.5 font-mono text-[10px] cp-text-secondary hover:border-emerald-600 hover:text-emerald-700 dark:bg-charcoal-850"
                      >
                        {id}
                        <ArrowUpRight className="h-2.5 w-2.5" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </Card>
          );
        })}
      </div>

      {/* Supporting Charts */}
      <div className="grid gap-5 lg:grid-cols-3">
        <Card>
          <h2 className="mb-3 font-display text-sm font-bold cp-text-primary">
            Issue Frequency Mix
          </h2>
          <CategoryDistributionChart complaints={data.complaints} />
        </Card>
        <Card>
          <h2 className="mb-3 font-display text-sm font-bold cp-text-primary">
            Intake vs Resolution Velocity
          </h2>
          <WeeklyTrendsChart complaints={data.complaints} />
        </Card>
        <Card>
          <h2 className="mb-3 font-display text-sm font-bold cp-text-primary">
            Ward Concentration
          </h2>
          <AreaAnalysisChart complaints={data.complaints} />
        </Card>
      </div>

      {/* Hotspot Ward Table */}
      <Card padded={false}>
        <div className="border-b cp-divider px-4 py-3">
          <h2 className="font-display text-sm font-bold cp-text-primary">
            Ward-Level Hotspot Ranking
          </h2>
          <p className="text-xs cp-text-muted">
            Ranks municipal wards by repeated complaint density, open load, and overdue SLA counts.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-xs">
            <thead className="border-b cp-divider bg-ivory-200/50 text-[10.5px] uppercase tracking-wide cp-text-muted dark:bg-charcoal-850">
              <tr>
                <th className="px-4 py-2.5 font-semibold">Ward / Area</th>
                <th className="px-4 py-2.5 font-semibold">Dominant Category</th>
                <th className="px-4 py-2.5 font-semibold text-right">Total</th>
                <th className="px-4 py-2.5 font-semibold text-right">Open</th>
                <th className="px-4 py-2.5 font-semibold text-right">Critical</th>
                <th className="px-4 py-2.5 font-semibold text-right">Overdue</th>
                <th className="px-4 py-2.5 font-semibold text-right">Risk Status</th>
              </tr>
            </thead>
            <tbody className="divide-y cp-divider">
              {wardTable.map((w) => {
                const risk =
                  w.overdue > 0 || w.critical > 0
                    ? 'Elevated'
                    : w.total >= 3
                      ? 'Watch'
                      : 'Normal';
                return (
                  <tr key={w.ward}>
                    <td className="px-4 py-2.5 font-semibold cp-text-primary">{w.ward}</td>
                    <td className="px-4 py-2.5 cp-text-secondary">{w.dominant}</td>
                    <td className="px-4 py-2.5 text-right font-mono cp-tabular">{w.total}</td>
                    <td className="px-4 py-2.5 text-right font-mono cp-tabular">{w.open}</td>
                    <td className="px-4 py-2.5 text-right font-mono cp-tabular">{w.critical}</td>
                    <td
                      className={classNames(
                        'px-4 py-2.5 text-right font-mono font-bold cp-tabular',
                        w.overdue > 0 ? 'text-brick-700 dark:text-brick-100' : 'cp-text-muted',
                      )}
                    >
                      {w.overdue}
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <span
                        className={classNames(
                          'rounded border px-2 py-0.5 text-[10.5px] font-semibold',
                          risk === 'Elevated'
                            ? 'border-brick-600/30 bg-brick-50 text-brick-700'
                            : risk === 'Watch'
                              ? 'border-ember-600/30 bg-ember-50 text-ember-800'
                              : 'border-emerald-600/30 bg-emerald-50 text-emerald-800',
                        )}
                      >
                        {risk}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
