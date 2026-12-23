import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  MapPin,
  MessageSquare,
  Phone,
  Search,
  User,
} from 'lucide-react';
import { AIAnalysisCard } from '@/components/civic/AIAnalysisCard';
import { AuditTimeline, LifecycleStepper } from '@/components/civic/TimelineStepper';
import { PriorityBadge, SLAIndicator, SeverityBadge, StatusBadge } from '@/components/ui/Badges';
import { Button, Card, Input } from '@/components/ui/Primitives';
import { EmptyState, PageHeader } from '@/components/ui/States';
import { DEPARTMENT_BY_ID } from '@/config/constants';
import { useCivicPulse } from '@/context/StoreContext';
import { navigateTo } from '@/lib/router';
import { formatDateTime, getSLAInfo } from '@/utils/format';

export function TrackComplaintPage({ initialId }: { initialId?: string }) {
  const { data } = useCivicPulse();
  const [query, setQuery] = useState(initialId ?? '');
  const [selectedId, setSelectedId] = useState(initialId ?? data.complaints[0]?.id ?? '');

  useEffect(() => {
    if (initialId) {
      setQuery(initialId);
      setSelectedId(initialId);
    }
  }, [initialId]);

  const matchedComplaint = data.complaints.find(
    (c) => c.id.toLowerCase() === selectedId.trim().toLowerCase(),
  );

  const handleLookup = (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim().toLowerCase();
    if (!q) return;
    const hit = data.complaints.find(
      (c) =>
        c.id.toLowerCase() === q ||
        c.contactNumber === q ||
        c.title.toLowerCase().includes(q),
    );
    if (hit) {
      setSelectedId(hit.id);
      navigateTo(`/citizen/track/${hit.id}`, true);
    } else {
      setSelectedId(query.trim());
    }
  };

  const sla = matchedComplaint
    ? getSLAInfo(matchedComplaint, data.aiConfig.slaWarningPercent)
    : null;
  const deptMeta = matchedComplaint ? DEPARTMENT_BY_ID[matchedComplaint.departmentId] : null;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Live Status Lookup"
        title="Track Complaint"
        description="Inspect lifecycle milestones, SLA remaining time, AI classification details, administrator remarks, and full audit history."
      />

      <Card>
        <form onSubmit={handleLookup} className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 cp-text-muted" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Enter Complaint ID (e.g., CP-2026-0001), phone number, or keyword..."
              className="pl-9"
            />
          </div>
          <Button type="submit" size="md">
            Track Ticket
          </Button>
        </form>

        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-medium cp-text-muted">Quick jump:</span>
          {data.complaints.slice(0, 6).map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => {
                setQuery(c.id);
                setSelectedId(c.id);
                navigateTo(`/citizen/track/${c.id}`, true);
              }}
              className="rounded border cp-divider bg-ivory-100 px-2 py-0.5 font-mono text-[10.5px] cp-text-secondary hover:border-emerald-600 dark:bg-charcoal-850"
            >
              {c.id}
            </button>
          ))}
        </div>
      </Card>

      {!matchedComplaint ? (
        <EmptyState
          icon={<Search className="h-5 w-5" />}
          title="Ticket not found"
          description={`No complaint matched "${selectedId}". Select a quick-jump ID above or verify the exact ticket code.`}
        />
      ) : (
        <div className="space-y-5">
          <Card className="space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-bold text-emerald-700 dark:text-emerald-400">
                    {matchedComplaint.id}
                  </span>
                  <SeverityBadge severity={matchedComplaint.severity} />
                  <StatusBadge status={matchedComplaint.status} />
                  <PriorityBadge score={matchedComplaint.priorityScore} />
                  {matchedComplaint.isEscalated && (
                    <span className="inline-flex items-center gap-1 rounded border border-brick-600/30 bg-brick-50 px-2 py-0.5 text-[11px] font-semibold text-brick-700 dark:bg-brick-700/25 dark:text-brick-100">
                      <AlertTriangle className="h-3 w-3" />
                      Escalated L{matchedComplaint.escalationLevel}
                    </span>
                  )}
                </div>
                <h2 className="font-display text-lg font-bold cp-text-primary">
                  {matchedComplaint.title}
                </h2>
                <p className="text-xs cp-text-secondary leading-relaxed max-w-3xl">
                  {matchedComplaint.description}
                </p>
              </div>
              <div className="text-left sm:text-right space-y-1">
                <SLAIndicator
                  complaint={matchedComplaint}
                  warningPercent={data.aiConfig.slaWarningPercent}
                />
                <p className="font-mono text-[10.5px] cp-text-muted">
                  SLA due: {formatDateTime(matchedComplaint.slaDeadline)}
                </p>
              </div>
            </div>

            <div className="border-t cp-divider pt-4">
              <LifecycleStepper status={matchedComplaint.status} />
            </div>

            {/* SLA Progress bar */}
            {sla && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-semibold cp-text-muted uppercase tracking-wide">
                    SLA Window Progress ({matchedComplaint.slaHours}h target)
                  </span>
                  <span className="font-mono font-semibold cp-text-primary cp-tabular">
                    {Math.min(100, sla.elapsedPercent)}% elapsed
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-ivory-200 dark:bg-charcoal-800">
                  <div
                    className={
                      sla.state === 'overdue' || sla.state === 'breached'
                        ? 'h-full bg-brick-600'
                        : sla.state === 'at_risk'
                          ? 'h-full bg-ember-600'
                          : 'h-full bg-emerald-600'
                    }
                    style={{ width: `${Math.min(100, sla.elapsedPercent)}%` }}
                  />
                </div>
              </div>
            )}

            {/* Metadata Grid */}
            <div className="grid gap-3 sm:grid-cols-3 border-t cp-divider pt-4 text-xs">
              <div className="flex items-start gap-2">
                <MapPin className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold cp-text-primary">{matchedComplaint.ward}</p>
                  <p className="cp-text-muted">{matchedComplaint.location}</p>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <Building2 className="h-4 w-4 text-ember-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold cp-text-primary">{matchedComplaint.departmentName}</p>
                  <p className="cp-text-muted">
                    {deptMeta?.leadOfficer} · {deptMeta?.helpline}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <User className="h-4 w-4 text-charcoal-500 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold cp-text-primary">{matchedComplaint.citizenName}</p>
                  <p className="cp-text-muted inline-flex items-center gap-1">
                    <Phone className="h-3 w-3" /> {matchedComplaint.contactNumber}
                  </p>
                </div>
              </div>
            </div>

            {matchedComplaint.imageDataUrl && (
              <div className="border-t cp-divider pt-4">
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide cp-text-muted">
                  Uploaded Photo Evidence
                </p>
                <img
                  src={matchedComplaint.imageDataUrl}
                  alt={matchedComplaint.imageName ?? 'Complaint evidence'}
                  className="max-h-64 rounded-md border cp-divider object-cover"
                />
              </div>
            )}
          </Card>

          <div className="grid gap-5 lg:grid-cols-12">
            <div className="lg:col-span-7 space-y-5">
              <AIAnalysisCard
                analysis={matchedComplaint.aiAnalysis}
                heading="AI Classification & Priority Audit"
              />

              <Card>
                <h3 className="mb-3 flex items-center gap-1.5 font-display text-sm font-bold cp-text-primary">
                  <MessageSquare className="h-4 w-4 text-emerald-600" />
                  Department Remarks ({matchedComplaint.remarks.length})
                </h3>
                {matchedComplaint.remarks.length === 0 ? (
                  <p className="text-xs cp-text-muted">
                    No department remarks posted yet. Updates appear here as field teams respond.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {matchedComplaint.remarks.map((r) => (
                      <div
                        key={r.id}
                        className="rounded-md border cp-divider bg-ivory-100/70 p-3 dark:bg-charcoal-850"
                      >
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span className="font-semibold cp-text-primary">
                            {r.author}
                            {r.department && (
                              <span className="ml-1 font-normal cp-text-muted">
                                · {r.department}
                              </span>
                            )}
                          </span>
                          <span className="font-mono text-[10px] cp-text-muted">
                            {formatDateTime(r.timestamp)}
                          </span>
                        </div>
                        <p className="mt-1 text-xs cp-text-secondary leading-relaxed">{r.text}</p>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            </div>

            <div className="lg:col-span-5">
              <Card>
                <h3 className="mb-4 font-display text-sm font-bold cp-text-primary">
                  Full Lifecycle Timeline
                </h3>
                <AuditTimeline events={matchedComplaint.timeline} />
              </Card>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
