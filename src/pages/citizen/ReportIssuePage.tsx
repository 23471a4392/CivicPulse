import { useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Copy,
  FilePlus2,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { AIAnalysisCard } from '@/components/civic/AIAnalysisCard';
import { ImageUpload } from '@/components/civic/ImageUpload';
import { Button, Card, FieldWrapper, Input, Select, Textarea } from '@/components/ui/Primitives';
import { PageHeader } from '@/components/ui/States';
import { ISSUE_CATEGORIES, WARDS } from '@/config/constants';
import { useCivicPulse } from '@/context/StoreContext';
import { navigateTo } from '@/lib/router';
import { analyzeComplaint } from '@/services/aiEngine';
import { findDuplicateComplaints } from '@/services/duplicateDetector';
import { formatDateTime } from '@/utils/format';
import type { Complaint, IssueCategory } from '@/types';

interface FormErrors {
  citizenName?: string;
  contactNumber?: string;
  title?: string;
  description?: string;
  location?: string;
}

export function ReportIssuePage() {
  const { data, session, submitComplaint } = useCivicPulse();
  const [citizenName, setCitizenName] = useState(
    session?.role === 'citizen' ? session.name : 'Ananya Reddy',
  );
  const [contactNumber, setContactNumber] = useState(
    session?.role === 'citizen' ? session.phone : '9876543210',
  );
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<IssueCategory | ''>('');
  const [location, setLocation] = useState('');
  const [ward, setWard] = useState(session?.ward ?? WARDS[0]);
  const [imageDataUrl, setImageDataUrl] = useState<string | undefined>();
  const [imageName, setImageName] = useState<string | undefined>();
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitted, setSubmitted] = useState<Complaint | null>(null);

  const hasPreviewInput = title.trim().length >= 5 || description.trim().length >= 12;

  const livePreview = useMemo(() => {
    if (!hasPreviewInput) return null;
    return analyzeComplaint(
      {
        title,
        description,
        location,
        ward,
        citizenSelectedCategory: category || undefined,
      },
      data.aiConfig,
    );
  }, [hasPreviewInput, title, description, location, ward, category, data.aiConfig]);

  const liveDuplicates = useMemo(() => {
    if (!livePreview) return [];
    return findDuplicateComplaints(
      {
        title,
        description,
        category: livePreview.detectedCategory,
        ward,
        location,
      },
      data.complaints,
      data.aiConfig.duplicateThreshold,
    );
  }, [livePreview, title, description, ward, location, data.complaints, data.aiConfig.duplicateThreshold]);

  const validate = (): boolean => {
    const next: FormErrors = {};
    if (citizenName.trim().length < 2) next.citizenName = 'Enter your full name.';
    if (!/^\d{10}$/.test(contactNumber.trim())) {
      next.contactNumber = 'Enter a valid 10-digit contact number.';
    }
    if (title.trim().length < 8) {
      next.title = 'Provide a clear issue title (at least 8 characters).';
    }
    if (description.trim().length < 20) {
      next.description = 'Describe the problem in more detail (at least 20 characters).';
    }
    if (location.trim().length < 4) {
      next.location = 'Specify a street, landmark, or junction.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    const created = submitComplaint({
      citizenName,
      contactNumber,
      title,
      description,
      category,
      location,
      ward,
      imageDataUrl,
      imageName,
    });
    setSubmitted(created);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleResetForm = () => {
    setTitle('');
    setDescription('');
    setCategory('');
    setLocation('');
    setImageDataUrl(undefined);
    setImageName(undefined);
    setErrors({});
    setSubmitted(null);
  };

  if (submitted) {
    return (
      <div className="space-y-5 max-w-4xl">
        <PageHeader
          eyebrow="Complaint Logged & Analyzed"
          title={`Ticket ${submitted.id} created`}
          description={`Submitted on ${formatDateTime(submitted.createdAt)} · SLA target deadline: ${formatDateTime(submitted.slaDeadline)}`}
          actions={
            <>
              <Button
                size="sm"
                variant="outline"
                leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
                onClick={handleResetForm}
              >
                Report Another
              </Button>
              <Button
                size="sm"
                rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
                onClick={() => navigateTo(`/citizen/track/${submitted.id}`)}
              >
                Track This Complaint
              </Button>
            </>
          }
        />

        <div className="rounded-md border border-emerald-600/35 bg-emerald-50 p-4 dark:bg-emerald-950/35 flex items-start gap-3">
          <CheckCircle2 className="h-5 w-5 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
          <div className="space-y-1 text-xs">
            <p className="font-bold text-emerald-900 dark:text-emerald-200 text-sm">
              Automated intake pipeline completed successfully
            </p>
            <p className="text-charcoal-700 dark:text-ivory-200">
              Your complaint has been persisted locally, classified by CivicNLP v2.4, scored for
              priority, routed to <strong>{submitted.departmentName}</strong>, and pushed to the
              Administrator Queue and Notification Center.
            </p>
          </div>
        </div>

        <AIAnalysisCard
          analysis={submitted.aiAnalysis}
          heading={`AI Analysis Result — ${submitted.id}`}
        />

        {submitted.duplicateMatches.length > 0 && (
          <Card className="!border-ember-600/40 !bg-ember-50/70 dark:!bg-ember-900/20">
            <div className="flex items-start gap-2.5">
              <Copy className="h-4 w-4 text-ember-700 dark:text-ember-400 shrink-0 mt-0.5" />
              <div className="flex-1 space-y-2">
                <div>
                  <h3 className="text-sm font-bold text-ember-900 dark:text-ember-100">
                    Potential duplicate complaint(s) detected
                  </h3>
                  <p className="text-xs text-charcoal-700 dark:text-ivory-200">
                    Our duplicate detector identified similar recent reports nearby. Administrators
                    will review and consolidate crews if needed.
                  </p>
                </div>
                <div className="space-y-1.5">
                  {submitted.duplicateMatches.map((m) => (
                    <div
                      key={m.complaintId}
                      className="flex flex-wrap items-center justify-between gap-2 rounded border border-ember-600/25 bg-ivory-50 px-3 py-2 text-xs dark:bg-charcoal-900"
                    >
                      <div className="min-w-0">
                        <span className="font-mono font-bold text-ember-800 dark:text-ember-400">
                          {m.complaintId}
                        </span>{' '}
                        <span className="font-medium cp-text-primary">{m.title}</span>
                        <span className="ml-2 cp-text-muted">({m.status})</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="rounded bg-ember-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-ember-900">
                          {m.similarity}% match
                        </span>
                        <button
                          type="button"
                          onClick={() => navigateTo(`/citizen/track/${m.complaintId}`)}
                          className="font-semibold text-emerald-700 hover:underline dark:text-emerald-400"
                        >
                          View
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </Card>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Citizen Intake"
        title="Report a Civic Issue"
        description="Leave the category optional — CivicNLP automatically classifies your complaint, scores safety risk, assigns the responsible department, and sets an SLA deadline."
      />

      <div className="grid gap-6 lg:grid-cols-12 items-start">
        <Card className="lg:col-span-7">
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div className="grid gap-4 sm:grid-cols-2">
              <FieldWrapper
                label="Citizen Name"
                htmlFor="cp-name"
                required
                error={errors.citizenName}
              >
                <Input
                  id="cp-name"
                  value={citizenName}
                  onChange={(e) => setCitizenName(e.target.value)}
                  placeholder="Full name"
                />
              </FieldWrapper>
              <FieldWrapper
                label="Contact Number"
                htmlFor="cp-phone"
                required
                error={errors.contactNumber}
              >
                <Input
                  id="cp-phone"
                  value={contactNumber}
                  onChange={(e) => setContactNumber(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  placeholder="10-digit mobile number"
                />
              </FieldWrapper>
            </div>

            <FieldWrapper
              label="Issue Title"
              htmlFor="cp-title"
              required
              error={errors.title}
              hint="Example: Large pothole near the main road causing accidents"
            >
              <Input
                id="cp-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Summarize the issue in one crisp headline"
              />
            </FieldWrapper>

            <FieldWrapper
              label="Detailed Description"
              htmlFor="cp-desc"
              required
              error={errors.description}
              hint="Mention duration, safety hazards, nearby schools/hospitals, or traffic disruption."
            >
              <Textarea
                id="cp-desc"
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe what happened, how severe it is, and who is affected..."
              />
            </FieldWrapper>

            <div className="grid gap-4 sm:grid-cols-2">
              <FieldWrapper
                label="Issue Category (Optional)"
                htmlFor="cp-cat"
                hint="Defaults to automatic AI classification."
              >
                <Select
                  id="cp-cat"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as IssueCategory | '')}
                >
                  <option value="">Let AI Auto-Detect (Recommended)</option>
                  {ISSUE_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </Select>
              </FieldWrapper>

              <FieldWrapper label="Ward / Area" htmlFor="cp-ward" required>
                <Select id="cp-ward" value={ward} onChange={(e) => setWard(e.target.value)}>
                  {WARDS.map((w) => (
                    <option key={w} value={w}>
                      {w}
                    </option>
                  ))}
                </Select>
              </FieldWrapper>
            </div>

            <FieldWrapper
              label="Location / Landmark"
              htmlFor="cp-loc"
              required
              error={errors.location}
            >
              <Input
                id="cp-loc"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g., Opposite Railway East Gate Bus Stop"
              />
            </FieldWrapper>

            <FieldWrapper label="Photo Evidence (Optional)">
              <ImageUpload
                value={imageDataUrl}
                fileName={imageName}
                onChange={(url, name) => {
                  setImageDataUrl(url);
                  setImageName(name);
                }}
              />
            </FieldWrapper>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t cp-divider pt-4">
              <span className="text-[11px] cp-text-muted">
                All automation rules trigger instantly on submit.
              </span>
              <div className="flex gap-2">
                <Button variant="outline" size="md" onClick={handleResetForm}>
                  Clear
                </Button>
                <Button
                  type="submit"
                  size="md"
                  leftIcon={<FilePlus2 className="h-4 w-4" />}
                >
                  Submit &amp; Run AI Triage
                </Button>
              </div>
            </div>
          </form>
        </Card>

        {/* Live AI Preview Sidebar */}
        <div className="lg:col-span-5 space-y-4 lg:sticky lg:top-20">
          {livePreview ? (
            <>
              <AIAnalysisCard
                analysis={livePreview}
                heading="Live AI Pre-Submission Preview"
                compact
              />
              {liveDuplicates.length > 0 && (
                <Card className="!border-ember-600/35 !bg-ember-50/75 dark:!bg-ember-900/20">
                  <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-ember-800 dark:text-ember-400">
                    <Copy className="h-3.5 w-3.5" />
                    Similar Active Report(s) Detected
                  </p>
                  <ul className="mt-2 space-y-1.5 text-xs">
                    {liveDuplicates.slice(0, 3).map((d) => (
                      <li key={d.complaintId} className="flex items-center justify-between gap-2">
                        <span className="truncate cp-text-primary">
                          <span className="font-mono font-bold">{d.complaintId}</span> · {d.title}
                        </span>
                        <span className="shrink-0 font-mono text-[10px] font-bold text-ember-800 dark:text-ember-400">
                          {d.similarity}%
                        </span>
                      </li>
                    ))}
                  </ul>
                </Card>
              )}
            </>
          ) : (
            <Card className="space-y-3">
              <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400">
                <Sparkles className="h-4 w-4" />
                <h3 className="font-display text-sm font-bold">Real-Time AI Assist</h3>
              </div>
              <p className="text-xs leading-relaxed cp-text-muted">
                As you enter a title and description, CivicPulse previews the detected category,
                severity level, priority score, responsible department, SLA deadline, and any
                similar reports already open in your ward.
              </p>
              <div className="border-t cp-divider pt-3">
                <p className="mb-2 text-[10.5px] font-semibold uppercase tracking-wide cp-text-muted">
                  Try a sample scenario
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setTitle('Large pothole near the main road causing accidents');
                    setDescription(
                      'Deep pothole right before the bus stop causing two-wheelers to skid dangerously every morning. High accident risk for school commuters.',
                    );
                    setWard('Ward 2 - Station Road');
                    setLocation('Station Road East Bus Stop');
                  }}
                  className="w-full rounded-md border cp-divider bg-ivory-100 px-3 py-2 text-left text-xs font-medium cp-text-primary hover:border-emerald-600 dark:bg-charcoal-850"
                >
                  Fill: &ldquo;Large pothole near main road causing accidents&rdquo;
                </button>
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
