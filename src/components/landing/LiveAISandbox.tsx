import { useMemo, useState } from 'react';
import { Copy, Cpu, Sparkles } from 'lucide-react';
import { AIAnalysisCard } from '@/components/civic/AIAnalysisCard';
import { Textarea, Input, Select } from '@/components/ui/Primitives';
import { WARDS } from '@/config/constants';
import { useCivicPulse } from '@/context/StoreContext';
import { analyzeComplaint } from '@/services/aiEngine';
import { findDuplicateComplaints } from '@/services/duplicateDetector';

const SAMPLE_PROMPTS = [
  {
    label: 'Road Accident Hazard',
    title: 'Large pothole near the main road causing accidents',
    description:
      'Deep pothole on the main road near Station Road bus stop causing two-wheelers to skid during peak traffic.',
    ward: 'Ward 2 - Station Road',
    location: 'Station Road Bus Stop',
  },
  {
    label: 'Live Wire Outage',
    title: 'Exposed live wire from broken streetlight pole',
    description:
      'Storm damaged streetlight near school entrance with sparking live wire at shoulder height. Electrocution danger.',
    ward: 'Ward 3 - Greenfield Colony',
    location: 'Greenfield School Gate',
  },
  {
    label: 'Water Contamination',
    title: 'Muddy drinking water leaking from burst pipeline',
    description:
      'Tap water is contaminated with foul sewage smell across entire colony after pipe burst near Old Town junction.',
    ward: 'Ward 7 - Old Town Square',
    location: 'Old Town Tank Line',
  },
  {
    label: 'Market Garbage',
    title: 'Garbage overflow behind Central Market bins',
    description:
      'Community trash bins overflowing with rotting waste for 3 days, strong foul smell attracting flies and stray animals.',
    ward: 'Ward 1 - Central Market',
    location: 'Central Market Gate 3',
  },
];

export function LiveAISandbox() {
  const { data } = useCivicPulse();
  const [title, setTitle] = useState(SAMPLE_PROMPTS[0].title);
  const [description, setDescription] = useState(SAMPLE_PROMPTS[0].description);
  const [ward, setWard] = useState(SAMPLE_PROMPTS[0].ward);
  const [location, setLocation] = useState(SAMPLE_PROMPTS[0].location);

  const analysis = useMemo(
    () => analyzeComplaint({ title, description, ward, location }, data.aiConfig),
    [title, description, ward, location, data.aiConfig],
  );

  const duplicates = useMemo(
    () =>
      findDuplicateComplaints(
        { title, description, category: analysis.detectedCategory, ward, location },
        data.complaints,
        data.aiConfig.duplicateThreshold,
      ),
    [title, description, analysis.detectedCategory, ward, location, data.complaints, data.aiConfig.duplicateThreshold],
  );

  return (
    <section id="ai-sandbox" className="border-b cp-divider bg-ivory-200/55 py-16 dark:bg-charcoal-900/60">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.14em] text-emerald-700 dark:text-emerald-400">
              Interactive NLP Simulation
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold tracking-tight cp-text-primary sm:text-3xl">
              Test the AI Intelligence Engine live
            </h2>
            <p className="mt-1 max-w-2xl text-sm cp-text-muted">
              Type any infrastructure complaint below. CivicNLP v2.4 executes the exact tokenizer,
              keyword scorer, severity rules, priority formula, and duplicate detector used in the
              platform.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded border cp-divider bg-ivory-50 px-2.5 py-1 font-mono text-[10.5px] cp-text-secondary dark:bg-charcoal-850">
            <Sparkles className="h-3.5 w-3.5 text-emerald-600" />
            100% deterministic · runs locally
          </span>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-5 cp-surface rounded-card p-5 space-y-4">
            <div className="flex flex-wrap gap-1.5">
              {SAMPLE_PROMPTS.map((sample) => (
                <button
                  key={sample.label}
                  type="button"
                  onClick={() => {
                    setTitle(sample.title);
                    setDescription(sample.description);
                    setWard(sample.ward);
                    setLocation(sample.location);
                  }}
                  className="rounded border cp-divider bg-ivory-100 px-2 py-1 text-[11px] font-medium cp-text-secondary transition-colors hover:border-emerald-600 hover:text-emerald-800 dark:bg-charcoal-850 dark:hover:text-emerald-300"
                >
                  {sample.label}
                </button>
              ))}
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold uppercase tracking-wide cp-text-muted">
                Complaint Title
              </label>
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Describe the headline problem..."
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold uppercase tracking-wide cp-text-muted">
                Detailed Description
              </label>
              <Textarea
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Include scale, safety hazard, duration, or affected facilities..."
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold uppercase tracking-wide cp-text-muted">
                  Ward
                </label>
                <Select value={ward} onChange={(e) => setWard(e.target.value)}>
                  {WARDS.map((w) => (
                    <option key={w} value={w}>
                      {w}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold uppercase tracking-wide cp-text-muted">
                  Landmark / Location
                </label>
                <Input
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Bus stop, junction..."
                />
              </div>
            </div>

            {duplicates.length > 0 && (
              <div className="rounded-md border border-ember-600/30 bg-ember-50 p-3 dark:bg-ember-900/25">
                <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-ember-800 dark:text-ember-400">
                  <Copy className="h-3.5 w-3.5" />
                  Live Duplicate Detection ({duplicates.length} match)
                </p>
                <ul className="mt-1.5 space-y-1 text-xs text-charcoal-800 dark:text-ivory-100">
                  {duplicates.slice(0, 2).map((d) => (
                    <li key={d.complaintId} className="flex items-center justify-between gap-2">
                      <span className="truncate">
                        <span className="font-mono font-semibold">{d.complaintId}</span> · {d.title}
                      </span>
                      <span className="shrink-0 rounded bg-ember-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-ember-900 dark:bg-ember-800/50 dark:text-ember-100">
                        {d.similarity}%
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <div className="lg:col-span-7">
            {title.trim() || description.trim() ? (
              <AIAnalysisCard analysis={analysis} heading="Real-Time Triage Output" />
            ) : (
              <div className="cp-surface flex h-full min-h-[260px] flex-col items-center justify-center rounded-card p-8 text-center">
                <Cpu className="mb-2 h-7 w-7 cp-text-muted" />
                <p className="text-sm font-semibold cp-text-primary">Enter a complaint to inspect AI triage</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
