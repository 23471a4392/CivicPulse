import { useMemo, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Cpu, Plus, RefreshCw, RotateCcw, Save, SlidersHorizontal, X } from 'lucide-react';
import { AIAnalysisCard } from '@/components/civic/AIAnalysisCard';
import { Button, Card, FieldWrapper, Input, Select, Textarea } from '@/components/ui/Primitives';
import { PageHeader, StatCard } from '@/components/ui/States';
import { DEFAULT_AI_CONFIG } from '@/config/aiDefaults';
import {
  CATEGORY_CHART_COLORS,
  DEPARTMENT_NAME_BY_ID,
  ISSUE_CATEGORIES,
  SEVERITY_LEVELS,
} from '@/config/constants';
import { useCivicPulse } from '@/context/StoreContext';
import { analyzeComplaint } from '@/services/aiEngine';
import { classNames, formatDateTime } from '@/utils/format';
import type { AIConfig, IssueCategory, SeverityLevel } from '@/types';

export function AIIntelligencePage() {
  const { data, updateAIConfig, rescoreAllOpenComplaints } = useCivicPulse();
  const [tab, setTab] = useState<'playground' | 'config' | 'audit'>('playground');

  // Playground state
  const [pgTitle, setPgTitle] = useState('Large pothole near the main road causing accidents.');
  const [pgDesc, setPgDesc] = useState(
    'Deep broken asphalt near the school junction forcing buses to swerve into oncoming lane.',
  );
  const [pgLocation, setPgLocation] = useState('Main Road School Junction');
  const [pgWard, setPgWard] = useState('Ward 2 - Station Road');

  // Editable config draft
  const [draft, setDraft] = useState<AIConfig>(() => structuredClone(data.aiConfig));
  const [kwCategory, setKwCategory] = useState<IssueCategory>('Road Damage');
  const [newKeyword, setNewKeyword] = useState('');

  const analysis = useMemo(
    () =>
      analyzeComplaint(
        { title: pgTitle, description: pgDesc, location: pgLocation, ward: pgWard },
        data.aiConfig,
      ),
    [pgTitle, pgDesc, pgLocation, pgWard, data.aiConfig],
  );

  const probData = analysis.categoryScores.map((c) => ({
    name: c.category,
    probability: c.probability,
    rawScore: c.rawScore,
    color: CATEGORY_CHART_COLORS[c.category],
  }));

  const agreementRate = useMemo(() => {
    const total = data.complaints.length;
    if (total === 0) return 100;
    const overridden = data.complaints.filter((c) => c.aiOverridden).length;
    return Math.round(((total - overridden) / total) * 100);
  }, [data.complaints]);

  const meanConfidence = useMemo(() => {
    if (data.complaints.length === 0) return 0;
    return Math.round(
      data.complaints.reduce((sum, c) => sum + c.aiAnalysis.confidence, 0) / data.complaints.length,
    );
  }, [data.complaints]);

  const handleSaveConfig = () => {
    updateAIConfig(structuredClone(draft));
  };

  const handleAddKeyword = () => {
    const cleaned = newKeyword.trim().toLowerCase();
    if (!cleaned) return;
    setDraft((prev) => {
      const rule = prev.categoryKeywords[kwCategory];
      if (rule.primary.includes(cleaned)) return prev;
      return {
        ...prev,
        categoryKeywords: {
          ...prev.categoryKeywords,
          [kwCategory]: {
            ...rule,
            primary: [...rule.primary, cleaned],
          },
        },
      };
    });
    setNewKeyword('');
  };

  const handleRemoveKeyword = (term: string) => {
    setDraft((prev) => ({
      ...prev,
      categoryKeywords: {
        ...prev.categoryKeywords,
        [kwCategory]: {
          ...prev.categoryKeywords[kwCategory],
          primary: prev.categoryKeywords[kwCategory].primary.filter((k) => k !== term),
        },
      },
    }));
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="CivicNLP v2.4 Engine"
        title="AI Intelligence Studio"
        description="Inspect rule-based NLP classification probabilities, tune scoring weights and SLA policies, manage trigger keywords, and audit administrator overrides."
        actions={
          <Button
            size="sm"
            variant="outline"
            leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
            onClick={() => rescoreAllOpenComplaints()}
          >
            Re-score Open Queue
          </Button>
        }
      />

      <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Mean Confidence"
          value={`${meanConfidence}%`}
          subtext="Across all tracked reports"
          accent="emerald"
        />
        <StatCard
          label="AI Agreement Rate"
          value={`${agreementRate}%`}
          subtext={`${data.aiOverrides.length} admin override(s)`}
          accent="charcoal"
        />
        <StatCard
          label="Duplicate Threshold"
          value={`${Math.round(data.aiConfig.duplicateThreshold * 100)}%`}
          subtext="Weighted similarity cutoff"
          accent="ember"
        />
        <StatCard
          label="Escalation Boost"
          value={`+${data.aiConfig.escalationPriorityBoost} pts`}
          subtext="Applied on SLA breach"
          accent="brick"
        />
      </div>

      {/* Tabs */}
      <div className="flex gap-1 border-b cp-divider">
        {(
          [
            ['playground', 'Live NLP Playground'],
            ['config', 'Rules, Weights & Keywords'],
            ['audit', `Override Audit Log (${data.aiOverrides.length})`],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={classNames(
              'border-b-2 px-3.5 py-2.5 text-xs font-semibold transition-colors',
              tab === key
                ? 'border-emerald-600 text-emerald-800 dark:text-emerald-300'
                : 'border-transparent cp-text-muted hover:cp-text-primary',
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'playground' && (
        <div className="grid gap-5 lg:grid-cols-12">
          <div className="lg:col-span-5 space-y-4">
            <Card className="space-y-3.5">
              <div className="flex items-center gap-2">
                <Cpu className="h-4 w-4 text-emerald-600" />
                <h2 className="font-display text-sm font-bold cp-text-primary">Test Input</h2>
              </div>
              <FieldWrapper label="Title">
                <Input value={pgTitle} onChange={(e) => setPgTitle(e.target.value)} />
              </FieldWrapper>
              <FieldWrapper label="Description">
                <Textarea rows={4} value={pgDesc} onChange={(e) => setPgDesc(e.target.value)} />
              </FieldWrapper>
              <div className="grid gap-3 sm:grid-cols-2">
                <FieldWrapper label="Location">
                  <Input value={pgLocation} onChange={(e) => setPgLocation(e.target.value)} />
                </FieldWrapper>
                <FieldWrapper label="Ward">
                  <Input value={pgWard} onChange={(e) => setPgWard(e.target.value)} />
                </FieldWrapper>
              </div>
            </Card>

            <Card>
              <h3 className="mb-3 font-display text-sm font-bold cp-text-primary">
                Category Probability Distribution
              </h3>
              <div className="h-[220px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={probData}
                    layout="vertical"
                    margin={{ top: 4, right: 16, left: 6, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#DDD5C5" horizontal={false} />
                    <XAxis type="number" domain={[0, 100]} unit="%" tick={{ fontSize: 10 }} />
                    <YAxis dataKey="name" type="category" width={112} tick={{ fontSize: 10.5 }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#1C1F1D',
                        border: '1px solid #353C38',
                        borderRadius: '6px',
                        color: '#F3EFE6',
                        fontSize: '11px',
                      }}
                    />
                    <Bar dataKey="probability" name="Share %" radius={[0, 4, 4, 0]} maxBarSize={18}>
                      {probData.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>

          <div className="lg:col-span-7">
            <AIAnalysisCard analysis={analysis} heading="Full Triage Explanation" />
          </div>
        </div>
      )}

      {tab === 'config' && (
        <div className="space-y-5">
          <div className="grid gap-5 lg:grid-cols-2">
            <Card className="space-y-4">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="h-4 w-4 text-emerald-600" />
                <h2 className="font-display text-sm font-bold cp-text-primary">
                  Priority Scoring Weights
                </h2>
              </div>
              <p className="text-xs cp-text-muted">
                Weights are automatically normalized to sum to 100% during priority calculation.
              </p>

              {(
                [
                  ['severity', 'Severity Level Weight'],
                  ['safetyRisk', 'Public Safety Risk Weight'],
                  ['publicImpact', 'Public Impact / Scale Weight'],
                  ['complaintAge', 'Complaint Age / SLA Weight'],
                ] as const
              ).map(([key, label]) => (
                <div key={key} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="font-medium cp-text-secondary">{label}</span>
                    <span className="font-mono font-bold cp-text-primary">
                      {draft.weights[key]}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={5}
                    max={70}
                    value={draft.weights[key]}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        weights: { ...prev.weights, [key]: Number(e.target.value) },
                      }))
                    }
                    className="w-full accent-emerald-600"
                  />
                </div>
              ))}

              <div className="grid gap-3 sm:grid-cols-2 border-t cp-divider pt-3">
                <FieldWrapper label="Duplicate Cutoff (%)">
                  <Input
                    type="number"
                    min={20}
                    max={85}
                    value={Math.round(draft.duplicateThreshold * 100)}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        duplicateThreshold: Math.min(0.85, Math.max(0.2, Number(e.target.value) / 100)),
                      }))
                    }
                  />
                </FieldWrapper>
                <FieldWrapper label="Escalation Boost (pts)">
                  <Input
                    type="number"
                    min={5}
                    max={30}
                    value={draft.escalationPriorityBoost}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        escalationPriorityBoost: Math.min(30, Math.max(5, Number(e.target.value))),
                      }))
                    }
                  />
                </FieldWrapper>
              </div>
            </Card>

            <Card className="space-y-4">
              <h2 className="font-display text-sm font-bold cp-text-primary">
                SLA Resolution Targets (Hours)
              </h2>
              <p className="text-xs cp-text-muted">
                Deadlines computed automatically at intake based on detected severity.
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                {SEVERITY_LEVELS.map((sev: SeverityLevel) => (
                  <FieldWrapper key={sev} label={`${sev} SLA (hours)`}>
                    <Input
                      type="number"
                      min={2}
                      max={336}
                      value={draft.slaHoursBySeverity[sev]}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          slaHoursBySeverity: {
                            ...prev.slaHoursBySeverity,
                            [sev]: Math.max(2, Number(e.target.value) || 24),
                          },
                        }))
                      }
                    />
                  </FieldWrapper>
                ))}
              </div>
              <FieldWrapper label="SLA Warning Threshold (%)">
                <Input
                  type="number"
                  min={40}
                  max={95}
                  value={draft.slaWarningPercent}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      slaWarningPercent: Math.min(95, Math.max(40, Number(e.target.value) || 75)),
                    }))
                  }
                />
              </FieldWrapper>
            </Card>
          </div>

          <Card className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-sm font-bold cp-text-primary">
                  Category Trigger Keyword Editor
                </h2>
                <p className="text-xs cp-text-muted">
                  Customize primary NLP keywords used to score incoming complaints.
                </p>
              </div>
              <Select
                value={kwCategory}
                onChange={(e) => setKwCategory(e.target.value as IssueCategory)}
                className="w-auto min-w-[180px]"
              >
                {ISSUE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </Select>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {draft.categoryKeywords[kwCategory].primary.map((kw) => (
                <span
                  key={kw}
                  className="inline-flex items-center gap-1 rounded border cp-divider bg-ivory-100 px-2 py-1 font-mono text-[11px] cp-text-primary dark:bg-charcoal-850"
                >
                  {kw}
                  <button
                    type="button"
                    onClick={() => handleRemoveKeyword(kw)}
                    aria-label={`Remove ${kw}`}
                    className="text-charcoal-400 hover:text-brick-600"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>

            <div className="flex gap-2 max-w-md">
              <Input
                value={newKeyword}
                onChange={(e) => setNewKeyword(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddKeyword();
                  }
                }}
                placeholder="Add primary keyword (e.g., crater)"
              />
              <Button size="md" variant="outline" leftIcon={<Plus className="h-3.5 w-3.5" />} onClick={handleAddKeyword}>
                Add
              </Button>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 border-t cp-divider pt-4">
              <Button
                size="sm"
                variant="outline"
                leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
                onClick={() => setDraft(structuredClone(DEFAULT_AI_CONFIG))}
              >
                Restore Defaults
              </Button>
              <Button
                size="sm"
                leftIcon={<Save className="h-3.5 w-3.5" />}
                onClick={handleSaveConfig}
              >
                Save AI Configuration
              </Button>
            </div>
          </Card>
        </div>
      )}

      {tab === 'audit' && (
        <Card padded={false}>
          <div className="border-b cp-divider px-4 py-3">
            <h2 className="font-display text-sm font-bold cp-text-primary">
              Administrator AI Override History
            </h2>
            <p className="text-xs cp-text-muted">
              Every manual correction feeds future supervised retraining benchmarks.
            </p>
          </div>
          {data.aiOverrides.length === 0 ? (
            <div className="px-4 py-12 text-center text-xs cp-text-muted">
              No AI overrides recorded yet. Open any complaint in Complaint Management → AI
              Analysis &amp; Override to record a correction.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-left text-xs">
                <thead className="border-b cp-divider bg-ivory-200/50 text-[10.5px] uppercase tracking-wide cp-text-muted dark:bg-charcoal-850">
                  <tr>
                    <th className="px-4 py-2.5 font-semibold">Timestamp</th>
                    <th className="px-4 py-2.5 font-semibold">Ticket</th>
                    <th className="px-4 py-2.5 font-semibold">Previous → New</th>
                    <th className="px-4 py-2.5 font-semibold">Department</th>
                    <th className="px-4 py-2.5 font-semibold">Admin</th>
                    <th className="px-4 py-2.5 font-semibold">Reason</th>
                  </tr>
                </thead>
                <tbody className="divide-y cp-divider">
                  {data.aiOverrides.map((o) => (
                    <tr key={o.id}>
                      <td className="px-4 py-2.5 font-mono text-[10.5px] cp-text-muted whitespace-nowrap">
                        {formatDateTime(o.timestamp)}
                      </td>
                      <td className="px-4 py-2.5 font-mono font-semibold cp-text-primary">
                        {o.complaintId}
                      </td>
                      <td className="px-4 py-2.5 cp-text-secondary">
                        {o.previousCategory}/{o.previousSeverity} →{' '}
                        <strong className="cp-text-primary">
                          {o.newCategory}/{o.newSeverity}
                        </strong>
                      </td>
                      <td className="px-4 py-2.5 cp-text-secondary">
                        {DEPARTMENT_NAME_BY_ID[o.newDepartmentId]}
                      </td>
                      <td className="px-4 py-2.5 cp-text-secondary">{o.adminName}</td>
                      <td className="px-4 py-2.5 cp-text-muted max-w-[240px]">{o.reason}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
