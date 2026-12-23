import { Building2, Clock, Cpu, ShieldCheck, Users } from 'lucide-react';
import { PriorityBadge, SeverityBadge } from '@/components/ui/Badges';
import { formatDurationHours } from '@/utils/format';
import type { AIAnalysisResult } from '@/types';

interface AIAnalysisCardProps {
  analysis: AIAnalysisResult;
  compact?: boolean;
  heading?: string;
}

export function AIAnalysisCard({
  analysis,
  compact = false,
  heading = 'AI Intelligence Analysis',
}: AIAnalysisCardProps) {
  return (
    <div className="rounded-card border border-emerald-600/30 bg-ivory-50 dark:bg-charcoal-900 overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b cp-divider bg-charcoal-900 px-4 py-2.5 text-ivory-50">
        <div className="flex items-center gap-2">
          <Cpu className="h-4 w-4 text-emerald-400" />
          <span className="font-display text-xs font-bold tracking-wide uppercase">
            {heading}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="font-mono text-[10.5px] text-emerald-300">
            {analysis.confidence}% confidence
          </span>
          <span className="rounded bg-charcoal-800 px-1.5 py-0.5 font-mono text-[10px] text-charcoal-300">
            {analysis.engineVersion}
          </span>
        </div>
      </div>

      <div className="p-4 space-y-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded border cp-divider bg-ivory-100/70 p-2.5 dark:bg-charcoal-850">
            <p className="text-[10px] font-semibold uppercase tracking-wide cp-text-muted">
              Detected Category
            </p>
            <p className="mt-1 text-sm font-bold cp-text-primary">{analysis.detectedCategory}</p>
            {analysis.categoryOverriddenByAI && analysis.citizenSelectedCategory && (
              <p className="mt-0.5 text-[10.5px] text-ember-700 dark:text-ember-400">
                Replaced suggestion: {analysis.citizenSelectedCategory}
              </p>
            )}
          </div>

          <div className="rounded border cp-divider bg-ivory-100/70 p-2.5 dark:bg-charcoal-850">
            <p className="text-[10px] font-semibold uppercase tracking-wide cp-text-muted">
              Severity &amp; Priority
            </p>
            <div className="mt-1.5 flex items-center gap-2 flex-wrap">
              <SeverityBadge severity={analysis.severity} />
              <PriorityBadge score={analysis.priorityScore} />
            </div>
          </div>

          <div className="rounded border cp-divider bg-ivory-100/70 p-2.5 dark:bg-charcoal-850">
            <p className="text-[10px] font-semibold uppercase tracking-wide cp-text-muted">
              Routed Department
            </p>
            <p className="mt-1 flex items-center gap-1.5 text-xs font-bold cp-text-primary">
              <Building2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span className="truncate">{analysis.departmentName}</span>
            </p>
          </div>

          <div className="rounded border cp-divider bg-ivory-100/70 p-2.5 dark:bg-charcoal-850">
            <p className="text-[10px] font-semibold uppercase tracking-wide cp-text-muted">
              SLA Deadline Target
            </p>
            <p className="mt-1 flex items-center gap-1.5 text-xs font-bold cp-text-primary cp-tabular">
              <Clock className="h-3.5 w-3.5 text-ember-600 shrink-0" />
              {formatDurationHours(analysis.estimatedResolutionHours)}
            </p>
            <p className="mt-0.5 flex items-center gap-1 text-[10.5px] cp-text-muted">
              <Users className="h-3 w-3 shrink-0" />
              <span className="truncate">{analysis.estimatedAffectedPeople}</span>
            </p>
          </div>
        </div>

        {/* Recommended Action */}
        <div className="rounded-md border border-emerald-600/25 bg-emerald-50/70 p-3 dark:bg-emerald-950/35">
          <p className="flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-wide text-emerald-800 dark:text-emerald-300">
            <ShieldCheck className="h-3.5 w-3.5" />
            Recommended Next Action
          </p>
          <p className="mt-1 text-xs leading-relaxed text-charcoal-800 dark:text-ivory-100">
            {analysis.recommendedAction}
          </p>
        </div>

        {/* Priority Score Factor Breakdown */}
        {!compact && (
          <div>
            <div className="mb-2 flex items-center justify-between">
              <h4 className="text-[11px] font-bold uppercase tracking-wide cp-text-muted">
                Priority Score Calculation Breakdown
              </h4>
              <span className="font-mono text-xs font-bold cp-text-primary cp-tabular">
                Total: {analysis.priorityScore}/100
              </span>
            </div>
            <div className="space-y-2">
              {analysis.priorityBreakdown.map((factor) => (
                <div key={factor.key} className="space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-medium cp-text-secondary">
                      {factor.label}{' '}
                      {factor.key !== 'escalationBonus' && (
                        <span className="font-mono text-[10px] cp-text-muted">
                          ({factor.weight}% wt)
                        </span>
                      )}
                    </span>
                    <span className="font-mono font-semibold cp-text-primary cp-tabular">
                      +{factor.contribution.toFixed(1)} pts
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-ivory-200 dark:bg-charcoal-800">
                    <div
                      className={
                        factor.key === 'escalationBonus'
                          ? 'h-full bg-brick-600'
                          : factor.key === 'severity'
                            ? 'h-full bg-ember-600'
                            : 'h-full bg-emerald-600'
                      }
                      style={{ width: `${Math.min(100, factor.rawScore)}%` }}
                    />
                  </div>
                  <p className="text-[10.5px] cp-text-muted">{factor.explanation}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Classification Reasoning */}
        <div>
          <h4 className="mb-1.5 text-[11px] font-bold uppercase tracking-wide cp-text-muted">
            Classification Reasoning
          </h4>
          <ul className="space-y-1 text-xs cp-text-secondary">
            {analysis.reasoning.map((line, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-600" />
                <span>{line}</span>
              </li>
            ))}
          </ul>
          {analysis.matchedKeywords.length > 0 && (
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {analysis.matchedKeywords.map((kw) => (
                <span
                  key={kw}
                  className="rounded border cp-divider bg-ivory-200/70 px-1.5 py-0.5 font-mono text-[10px] cp-text-secondary dark:bg-charcoal-800"
                >
                  {kw}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
