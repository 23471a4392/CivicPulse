import { useMemo } from 'react';
import {
  CheckCircle2,
  Copy,
  Link2,
  Play,
  Power,
  X,
  Zap,
} from 'lucide-react';
import { Button, Card } from '@/components/ui/Primitives';
import { PageHeader, StatCard } from '@/components/ui/States';
import { useCivicPulse } from '@/context/StoreContext';
import { navigateTo } from '@/lib/router';
import { classNames, formatDateTime, formatRelativeTime } from '@/utils/format';

export function AutomationCenterPage() {
  const {
    data,
    runSweep,
    toggleAutomationRule,
    dismissDuplicateMatch,
    linkAsDuplicate,
  } = useCivicPulse();

  const activeRules = data.automationRules.filter((r) => r.enabled).length;
  const totalRuns = data.automationRules.reduce((s, r) => s + r.runCount, 0);

  const duplicateAlerts = useMemo(() => {
    const items: Array<{
      complaintId: string;
      title: string;
      ward: string;
      matchId: string;
      matchTitle: string;
      similarity: number;
      sharedKeywords: string[];
    }> = [];
    data.complaints
      .filter((c) => c.status !== 'Resolved' && !c.linkedDuplicateOf)
      .forEach((c) => {
        c.duplicateMatches
          .filter((m) => !m.dismissed)
          .forEach((m) => {
            items.push({
              complaintId: c.id,
              title: c.title,
              ward: c.ward,
              matchId: m.complaintId,
              matchTitle: m.title,
              similarity: m.similarity,
              sharedKeywords: m.sharedKeywords,
            });
          });
      });
    return items.sort((a, b) => b.similarity - a.similarity);
  }, [data.complaints]);

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Workflow Orchestration"
        title="Automation Center"
        description="Control real automated governance workflows: classification, routing, priority queuing, SLA monitoring, auto-escalation, duplicate detection, smart recommendations, and notifications."
        actions={
          <Button
            size="sm"
            leftIcon={<Play className="h-3.5 w-3.5" />}
            onClick={() => runSweep(false)}
          >
            Run Automation Sweep Now
          </Button>
        }
      />

      <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Active Workflows"
          value={`${activeRules}/${data.automationRules.length}`}
          subtext="Toggle any workflow live"
          accent="emerald"
        />
        <StatCard
          label="Cumulative Runs"
          value={totalRuns}
          subtext="Rule executions recorded"
          accent="charcoal"
        />
        <StatCard
          label="Open Duplicate Flags"
          value={duplicateAlerts.length}
          subtext={`Threshold ${Math.round(data.aiConfig.duplicateThreshold * 100)}%`}
          accent={duplicateAlerts.length > 0 ? 'ember' : 'emerald'}
        />
        <StatCard
          label="Last Sweep"
          value={formatRelativeTime(data.lastSweepAt)}
          subtext={formatDateTime(data.lastSweepAt)}
          accent="neutral"
        />
      </div>

      {/* 8 Automation Rules Grid */}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {data.automationRules.map((rule) => (
          <Card
            key={rule.id}
            className={classNames(
              'flex flex-col justify-between space-y-3',
              !rule.enabled && 'opacity-70',
            )}
          >
            <div className="space-y-2">
              <div className="flex items-start justify-between gap-2">
                <span
                  className={classNames(
                    'flex h-8 w-8 items-center justify-center rounded-md',
                    rule.enabled
                      ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300'
                      : 'bg-ivory-200 text-charcoal-500 dark:bg-charcoal-800',
                  )}
                >
                  <Zap className="h-4 w-4" />
                </span>
                <button
                  type="button"
                  onClick={() => toggleAutomationRule(rule.id)}
                  aria-label={`${rule.enabled ? 'Pause' : 'Enable'} ${rule.name}`}
                  className={classNames(
                    'inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[10.5px] font-semibold transition-colors',
                    rule.enabled
                      ? 'border-emerald-600/30 bg-emerald-50 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300'
                      : 'cp-divider bg-ivory-200 cp-text-muted dark:bg-charcoal-800',
                  )}
                >
                  <Power className="h-3 w-3" />
                  {rule.enabled ? 'Active' : 'Paused'}
                </button>
              </div>
              <h3 className="font-display text-xs font-bold cp-text-primary leading-snug">
                {rule.name}
              </h3>
              <p className="text-[11px] cp-text-muted leading-relaxed">{rule.description}</p>
            </div>

            <div className="flex items-center justify-between border-t cp-divider pt-2.5 font-mono text-[10px] cp-text-muted">
              <span>{rule.runCount} runs</span>
              <span>
                Last: {rule.lastAffectedCount} item{rule.lastAffectedCount === 1 ? '' : 's'}
              </span>
            </div>
          </Card>
        ))}
      </div>

      {/* Duplicate Clusters Manager & Execution Log */}
      <div className="grid gap-5 lg:grid-cols-12">
        <Card className="lg:col-span-5" padded={false}>
          <div className="flex items-center justify-between border-b cp-divider px-4 py-3">
            <h2 className="flex items-center gap-1.5 font-display text-sm font-bold cp-text-primary">
              <Copy className="h-4 w-4 text-ember-600" />
              Detected Duplicate Pairs ({duplicateAlerts.length})
            </h2>
          </div>
          {duplicateAlerts.length === 0 ? (
            <div className="px-4 py-10 text-center text-xs cp-text-muted">
              <CheckCircle2 className="mx-auto mb-2 h-6 w-6 text-emerald-600" />
              No active duplicate candidates above similarity threshold.
            </div>
          ) : (
            <div className="max-h-[420px] divide-y cp-divider overflow-y-auto">
              {duplicateAlerts.map((pair) => (
                <div key={`${pair.complaintId}-${pair.matchId}`} className="p-3.5 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="text-xs min-w-0">
                      <button
                        type="button"
                        onClick={() => navigateTo(`/admin/complaints?open=${pair.complaintId}`)}
                        className="font-mono font-bold text-emerald-700 hover:underline dark:text-emerald-400"
                      >
                        {pair.complaintId}
                      </button>{' '}
                      <span className="cp-text-muted">↔</span>{' '}
                      <button
                        type="button"
                        onClick={() => navigateTo(`/admin/complaints?open=${pair.matchId}`)}
                        className="font-mono font-bold text-emerald-700 hover:underline dark:text-emerald-400"
                      >
                        {pair.matchId}
                      </button>
                      <p className="mt-1 font-medium cp-text-primary truncate">{pair.title}</p>
                      <p className="text-[11px] cp-text-muted truncate">vs. {pair.matchTitle}</p>
                      {pair.sharedKeywords.length > 0 && (
                        <p className="mt-0.5 font-mono text-[10px] cp-text-muted">
                          Shared: {pair.sharedKeywords.join(', ')}
                        </p>
                      )}
                    </div>
                    <span className="shrink-0 rounded bg-ember-100 px-1.5 py-0.5 font-mono text-[10.5px] font-bold text-ember-900">
                      {pair.similarity}%
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => linkAsDuplicate(pair.complaintId, pair.matchId)}
                      className="inline-flex items-center gap-1 rounded border cp-divider bg-ivory-100 px-2 py-1 text-[11px] font-semibold cp-text-primary hover:border-emerald-600 dark:bg-charcoal-850"
                    >
                      <Link2 className="h-3 w-3" /> Link Duplicate
                    </button>
                    <button
                      type="button"
                      onClick={() => dismissDuplicateMatch(pair.complaintId, pair.matchId)}
                      className="inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] cp-text-muted hover:cp-text-primary"
                    >
                      <X className="h-3 w-3" /> Dismiss
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="lg:col-span-7" padded={false}>
          <div className="border-b cp-divider px-4 py-3">
            <h2 className="font-display text-sm font-bold cp-text-primary">
              Live Automation Execution Log ({data.automationLogs.length})
            </h2>
          </div>
          <div className="max-h-[420px] overflow-x-auto overflow-y-auto">
            <table className="w-full min-w-[540px] text-left text-xs">
              <thead className="sticky top-0 border-b cp-divider bg-ivory-200 text-[10px] uppercase tracking-wide cp-text-muted dark:bg-charcoal-850">
                <tr>
                  <th className="px-4 py-2 font-semibold">Time</th>
                  <th className="px-4 py-2 font-semibold">Workflow</th>
                  <th className="px-4 py-2 font-semibold">Outcome</th>
                  <th className="px-4 py-2 font-semibold">Summary</th>
                </tr>
              </thead>
              <tbody className="divide-y cp-divider">
                {data.automationLogs.map((log) => (
                  <tr key={log.id}>
                    <td className="px-4 py-2.5 font-mono text-[10.5px] cp-text-muted whitespace-nowrap">
                      {formatRelativeTime(log.timestamp)}
                    </td>
                    <td className="px-4 py-2.5 font-semibold cp-text-primary whitespace-nowrap">
                      {log.ruleName}
                    </td>
                    <td className="px-4 py-2.5">
                      <span
                        className={classNames(
                          'rounded border px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase',
                          log.outcome === 'executed'
                            ? 'border-emerald-600/30 bg-emerald-50 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300'
                            : log.outcome === 'flagged'
                              ? 'border-ember-600/30 bg-ember-50 text-ember-800 dark:bg-ember-900/35 dark:text-ember-100'
                              : 'cp-divider bg-ivory-200 cp-text-muted dark:bg-charcoal-800',
                        )}
                      >
                        {log.outcome}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-[11.5px] cp-text-secondary">
                      {log.summary}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  );
}
