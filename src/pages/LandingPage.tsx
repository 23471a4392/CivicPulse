import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Building2,
  CheckCircle2,
  Construction,
  Copy,
  Cpu,
  Droplets,
  GitBranch,
  Lightbulb,
  ShieldAlert,
  Sparkles,
  Trash2,
  Waves,
  Zap,
} from 'lucide-react';
import { CategoryDistributionChart, WeeklyTrendsChart } from '@/components/charts/CivicCharts';
import { LandingHero } from '@/components/landing/LandingHero';
import { LiveAISandbox } from '@/components/landing/LiveAISandbox';
import { PublicFooter } from '@/components/layout/PublicFooter';
import { PublicHeader } from '@/components/layout/PublicHeader';
import { Button, Card } from '@/components/ui/Primitives';
import {
  CATEGORY_SHORT_DESC,
  DEPARTMENTS,
  ISSUE_CATEGORIES,
} from '@/config/constants';
import { useCivicPulse } from '@/context/StoreContext';
import { navigateTo } from '@/lib/router';
import { formatDurationHours, getSLAInfo } from '@/utils/format';
import type { IssueCategory } from '@/types';

const CATEGORY_ICONS: Record<IssueCategory, typeof Construction> = {
  'Road Damage': Construction,
  Garbage: Trash2,
  'Water Leakage': Droplets,
  Streetlights: Lightbulb,
  Drainage: Waves,
  'Public Sanitation': ShieldAlert,
};

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Citizen Submits Report',
    detail:
      'Citizens enter location, ward, photo evidence, and description in under 60 seconds without knowing which department owns it.',
  },
  {
    step: '02',
    title: 'CivicNLP Analyzes Risk',
    detail:
      'Rule-based tokenizer extracts hazard phrases, scores all 6 categories, assigns severity, and calculates a transparent priority score.',
  },
  {
    step: '03',
    title: 'Automated Routing & SLA',
    detail:
      'Tickets map immediately to the right department with severity-calibrated SLA deadlines and duplicate overlap checks.',
  },
  {
    step: '04',
    title: 'Escalation & Insights',
    detail:
      'Overdue cases escalate automatically with priority boosts while live analytics surface ward hotspots and preventive actions.',
  },
];

const AI_CAPABILITIES = [
  {
    icon: Cpu,
    title: 'Weighted NLP Categorization',
    desc: 'Stemming, bigram phrase matching, and configurable keyword tables route reports accurately with confidence scores.',
  },
  {
    icon: AlertTriangle,
    title: 'Safety-First Severity Engine',
    desc: 'Detects electrocution, open manholes, sinkholes, water contamination, and hospital/school proximity cues instantly.',
  },
  {
    icon: BarChart3,
    title: 'Transparent Priority Formula',
    desc: 'Shows exact weighted contributions across severity, safety risk, public impact, complaint age, and escalation penalty.',
  },
  {
    icon: Copy,
    title: 'Duplicate Cluster Detection',
    desc: 'Jaccard token similarity plus ward and location matching flags overlapping citizen submissions before crews double-deploy.',
  },
  {
    icon: Zap,
    title: 'SLA Monitor & Auto-Escalation',
    desc: 'Tracks elapsed SLA thresholds, elevates overdue complaints across levels 1–3, and dispatches in-app alerts automatically.',
  },
  {
    icon: Sparkles,
    title: 'Dynamic Civic Insights',
    desc: 'Synthesizes hotspots, bottleneck departments, resolution trends, and preventive actions directly from stored data.',
  },
];

export function LandingPage() {
  const { data } = useCivicPulse();
  const total = data.complaints.length;
  const resolved = data.complaints.filter((c) => c.status === 'Resolved').length;
  const activeEscalations = data.complaints.filter(
    (c) => c.status !== 'Resolved' && c.isEscalated,
  ).length;
  const duplicateReports = data.complaints.filter(
    (c) => c.status !== 'Resolved' && c.duplicateMatches.some((m) => !m.dismissed),
  ).length;
  const avgConfidence =
    total > 0
      ? Math.round(data.complaints.reduce((sum, c) => sum + c.aiAnalysis.confidence, 0) / total)
      : 0;
  const avgResHours = (() => {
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
  const overdueNow = data.complaints.filter(
    (c) => c.status !== 'Resolved' && getSLAInfo(c, data.aiConfig.slaWarningPercent).state === 'overdue',
  ).length;

  return (
    <div className="min-h-screen bg-ivory-100 dark:bg-charcoal-950">
      <PublicHeader />
      <LandingHero />

      {/* Live Intelligence Stats Band */}
      <section className="border-b cp-divider bg-ivory-50 dark:bg-charcoal-900">
        <div className="mx-auto grid max-w-7xl grid-cols-2 divide-y sm:grid-cols-3 lg:grid-cols-5 lg:divide-y-0 lg:divide-x cp-divider px-4 sm:px-6 lg:px-8">
          <div className="px-4 py-5">
            <p className="text-[10.5px] font-semibold uppercase tracking-wide cp-text-muted">
              Complaints Tracked
            </p>
            <p className="mt-1 font-display text-2xl font-bold cp-text-primary cp-tabular">{total}</p>
            <p className="mt-0.5 text-[11px] text-emerald-700 dark:text-emerald-400">
              {resolved} resolved ({total > 0 ? Math.round((resolved / total) * 100) : 0}%)
            </p>
          </div>
          <div className="px-4 py-5">
            <p className="text-[10.5px] font-semibold uppercase tracking-wide cp-text-muted">
              Departments Linked
            </p>
            <p className="mt-1 font-display text-2xl font-bold cp-text-primary cp-tabular">
              {DEPARTMENTS.length}
            </p>
            <p className="mt-0.5 text-[11px] cp-text-muted">Auto-routed via NLP</p>
          </div>
          <div className="px-4 py-5">
            <p className="text-[10.5px] font-semibold uppercase tracking-wide cp-text-muted">
              Mean AI Confidence
            </p>
            <p className="mt-1 font-display text-2xl font-bold text-emerald-700 dark:text-emerald-400 cp-tabular">
              {avgConfidence}%
            </p>
            <p className="mt-0.5 text-[11px] cp-text-muted">Rule-based scorer</p>
          </div>
          <div className="px-4 py-5">
            <p className="text-[10.5px] font-semibold uppercase tracking-wide cp-text-muted">
              Avg Turnaround
            </p>
            <p className="mt-1 font-display text-2xl font-bold cp-text-primary cp-tabular">
              {formatDurationHours(avgResHours)}
            </p>
            <p className="mt-0.5 text-[11px] cp-text-muted">Across closed tickets</p>
          </div>
          <div className="px-4 py-5 col-span-2 sm:col-span-1">
            <p className="text-[10.5px] font-semibold uppercase tracking-wide cp-text-muted">
              Active Escalations
            </p>
            <p className="mt-1 font-display text-2xl font-bold text-ember-600 cp-tabular">
              {Math.max(activeEscalations, overdueNow)}
            </p>
            <p className="mt-0.5 text-[11px] cp-text-muted">
              {duplicateReports} duplicate flag(s)
            </p>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="border-b cp-divider py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.14em] text-emerald-700 dark:text-emerald-400">
              End-to-End Governance Loop
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold tracking-tight cp-text-primary sm:text-3xl">
              From street report to closed SLA automatically
            </h2>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {WORKFLOW_STEPS.map((item) => (
              <Card key={item.step} className="relative flex flex-col justify-between">
                <div>
                  <span className="font-mono text-xs font-bold text-ember-600">{item.step}</span>
                  <h3 className="mt-2 font-display text-base font-bold cp-text-primary">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed cp-text-muted">{item.detail}</p>
                </div>
                <div className="mt-4 h-0.5 w-10 bg-emerald-600" />
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Interactive Live AI Sandbox */}
      <LiveAISandbox />

      {/* AI Capabilities */}
      <section id="capabilities" className="border-b cp-divider py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.14em] text-emerald-700 dark:text-emerald-400">
              Core Platform Capabilities
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold tracking-tight cp-text-primary sm:text-3xl">
              Built for accountable municipal operations
            </h2>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {AI_CAPABILITIES.map((cap) => {
              const Icon = cap.icon;
              return (
                <Card key={cap.title} className="transition-colors hover:border-emerald-600/50">
                  <div className="flex h-9 w-9 items-center justify-center rounded-md bg-charcoal-900 text-emerald-400 dark:bg-emerald-950">
                    <Icon className="h-4 w-4" />
                  </div>
                  <h3 className="mt-3 font-display text-sm font-bold cp-text-primary">
                    {cap.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed cp-text-muted">{cap.desc}</p>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* Dual Benefits: Citizens vs Government Departments */}
      <section className="border-b cp-divider bg-charcoal-900 py-16 text-ivory-100">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-lg border border-charcoal-700 bg-charcoal-950/60 p-6">
              <span className="inline-flex items-center gap-1.5 font-mono text-[10.5px] uppercase tracking-[0.14em] text-emerald-300">
                <CheckCircle2 className="h-3.5 w-3.5" />
                For Citizens
              </span>
              <h3 className="mt-2 font-display text-xl font-bold text-ivory-50">
                Report once, track every milestone transparently
              </h3>
              <ul className="mt-4 space-y-2.5 text-xs text-charcoal-300 leading-relaxed">
                {[
                  'No guessing departments — AI detects category and owner instantly.',
                  'Immediate priority score, severity classification, and SLA deadline.',
                  'Full audit timeline showing department remarks and escalation events.',
                  'Photo upload preview and local history saved across browser refreshes.',
                ].map((line) => (
                  <li key={line} className="flex items-start gap-2.5">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
              <Button
                className="mt-6"
                size="sm"
                onClick={() => navigateTo('/login?role=citizen')}
                rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
              >
                Enter Citizen Portal
              </Button>
            </div>

            <div className="rounded-lg border border-charcoal-700 bg-charcoal-950/60 p-6">
              <span className="inline-flex items-center gap-1.5 font-mono text-[10.5px] uppercase tracking-[0.14em] text-ember-400">
                <Building2 className="h-3.5 w-3.5" />
                For Municipal Departments
              </span>
              <h3 className="mt-2 font-display text-xl font-bold text-ivory-50">
                Eliminate manual triage and stop missed deadlines
              </h3>
              <ul className="mt-4 space-y-2.5 text-xs text-charcoal-300 leading-relaxed">
                {[
                  'Critical hazards rise automatically to the top of department queues.',
                  'Duplicate detection prevents sending two field crews to one pothole.',
                  'Configurable NLP keywords, priority weights, and SLA target windows.',
                  'Executive briefing exports and real-time ward hotspot intelligence.',
                ].map((line) => (
                  <li key={line} className="flex items-start gap-2.5">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-ember-400" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
              <Button
                className="mt-6"
                variant="ember"
                size="sm"
                onClick={() => navigateTo('/login?role=admin')}
                rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
              >
                Enter Admin Console
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Issue Categories */}
      <section className="border-b cp-divider py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.14em] text-emerald-700 dark:text-emerald-400">
                Automated Routing Taxonomy
              </p>
              <h2 className="mt-1 font-display text-2xl font-bold tracking-tight cp-text-primary">
                Six core infrastructure categories
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigateTo('/admin/departments')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 hover:underline dark:text-emerald-400"
            >
              <GitBranch className="h-3.5 w-3.5" />
              View department routing matrix
            </button>
          </div>

          <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {ISSUE_CATEGORIES.map((category) => {
              const Icon = CATEGORY_ICONS[category];
              const count = data.complaints.filter((c) => c.category === category).length;
              const open = data.complaints.filter(
                (c) => c.category === category && c.status !== 'Resolved',
              ).length;
              const deptId = data.aiConfig.categoryRouting[category];
              const deptName = DEPARTMENTS.find((d) => d.id === deptId)?.name ?? '';

              return (
                <button
                  key={category}
                  type="button"
                  onClick={() =>
                    navigateTo(`/admin/complaints?category=${encodeURIComponent(category)}`)
                  }
                  className="cp-surface group rounded-card p-4 text-left transition-colors hover:border-emerald-600"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="flex h-9 w-9 items-center justify-center rounded-md bg-ivory-200 text-charcoal-900 group-hover:bg-emerald-600 group-hover:text-ivory-50 transition-colors dark:bg-charcoal-800 dark:text-ivory-100">
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="font-mono text-xs font-bold cp-text-primary cp-tabular">
                      {count} logged
                    </span>
                  </div>
                  <h3 className="mt-3 font-display text-sm font-bold cp-text-primary">{category}</h3>
                  <p className="mt-1 text-xs cp-text-muted">{CATEGORY_SHORT_DESC[category]}</p>
                  <div className="mt-3 flex items-center justify-between border-t cp-divider pt-2.5 text-[11px]">
                    <span className="cp-text-secondary truncate">{deptName}</span>
                    <span className="shrink-0 font-mono text-ember-700 dark:text-ember-400">
                      {open} open
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Impact Analytics Preview */}
      <section id="impact" className="py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-7 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.14em] text-emerald-700 dark:text-emerald-400">
                Real-Time Civic Telemetry
              </p>
              <h2 className="mt-1 font-display text-2xl font-bold tracking-tight cp-text-primary">
                Impact analytics powered by live complaint data
              </h2>
            </div>
            <Button
              size="sm"
              variant="outline"
              rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
              onClick={() => navigateTo('/admin/insights')}
            >
              Explore Full Insights
            </Button>
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            <Card>
              <div className="mb-3 flex items-center justify-between">
                <h3 className="font-display text-sm font-bold cp-text-primary">
                  Complaint Distribution by Category
                </h3>
                <span className="font-mono text-[10.5px] cp-text-muted">{total} total</span>
              </div>
              <CategoryDistributionChart complaints={data.complaints} />
            </Card>
            <Card>
              <div className="mb-3 flex items-center justify-between">
                <h3 className="font-display text-sm font-bold cp-text-primary">
                  8-Week Intake vs. Resolution Trend
                </h3>
                <span className="font-mono text-[10.5px] cp-text-muted">Live store</span>
              </div>
              <WeeklyTrendsChart complaints={data.complaints} />
            </Card>
          </div>

          <div className="mt-10 rounded-lg border border-charcoal-800 bg-charcoal-950 px-6 py-8 text-ivory-50 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="font-display text-xl font-bold">
                Ready to see CivicPulse in action?
              </h3>
              <p className="mt-1 text-xs text-charcoal-300">
                Submit a real complaint as a citizen, then watch it escalate, score, and chart
                inside the Administrator Console.
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5 shrink-0">
              <Button size="md" onClick={() => navigateTo('/citizen/report')}>
                Submit Complaint
              </Button>
              <Button
                size="md"
                variant="outline"
                className="!border-charcoal-600 !bg-charcoal-900 !text-ivory-100 hover:!bg-charcoal-800"
                onClick={() => navigateTo('/admin')}
              >
                Admin Dashboard
              </Button>
            </div>
          </div>
        </div>
      </section>

      <PublicFooter />
    </div>
  );
}
