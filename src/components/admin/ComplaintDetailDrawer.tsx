import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  Cpu,
  Link2,
  MapPin,
  MessageSquarePlus,
  Phone,
  Sparkles,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { AIAnalysisCard } from '@/components/civic/AIAnalysisCard';
import { AuditTimeline, LifecycleStepper } from '@/components/civic/TimelineStepper';
import { PriorityBadge, SLAIndicator, SeverityBadge, StatusBadge } from '@/components/ui/Badges';
import { ConfirmDialog, SlideDrawer } from '@/components/ui/Overlays';
import { Button, FieldWrapper, Select, Textarea } from '@/components/ui/Primitives';
import {
  COMPLAINT_STATUSES,
  DEPARTMENTS,
  ISSUE_CATEGORIES,
  SEVERITY_LEVELS,
} from '@/config/constants';
import { useCivicPulse } from '@/context/StoreContext';
import { getSmartRecommendations } from '@/services/automationEngine';
import { classNames, formatDateTime } from '@/utils/format';
import type {
  Complaint,
  ComplaintStatus,
  DepartmentId,
  IssueCategory,
  SeverityLevel,
  SmartRecommendation,
} from '@/types';

interface ComplaintDetailDrawerProps {
  complaint: Complaint | null;
  onClose: () => void;
  onOpenComplaint?: (id: string) => void;
}

export function ComplaintDetailDrawer({
  complaint,
  onClose,
  onOpenComplaint,
}: ComplaintDetailDrawerProps) {
  const {
    data,
    updateComplaintStatus,
    assignDepartment,
    addRemark,
    escalateComplaintManually,
    overrideAIClassification,
    dismissDuplicateMatch,
    linkAsDuplicate,
    deleteComplaint,
  } = useCivicPulse();

  const [tab, setTab] = useState<'overview' | 'ai' | 'timeline'>('overview');
  const [remarkText, setRemarkText] = useState('');
  const [statusNote, setStatusNote] = useState('');
  const [overrideOpen, setOverrideOpen] = useState(false);
  const [ovCategory, setOvCategory] = useState<IssueCategory>('Road Damage');
  const [ovSeverity, setOvSeverity] = useState<SeverityLevel>('Medium');
  const [ovDept, setOvDept] = useState<DepartmentId>('roads');
  const [ovReason, setOvReason] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (complaint) {
      setOvCategory(complaint.category);
      setOvSeverity(complaint.severity);
      setOvDept(complaint.departmentId);
      setOvReason('');
      setOverrideOpen(false);
      setRemarkText('');
      setStatusNote('');
      setTab('overview');
    }
  }, [complaint?.id]);

  if (!complaint) return null;

  const recommendations = getSmartRecommendations(complaint, data.aiConfig.slaWarningPercent);
  const activeDuplicates = complaint.duplicateMatches.filter((m) => !m.dismissed);

  const handleRecAction = (rec: SmartRecommendation) => {
    switch (rec.actionType) {
      case 'escalate':
        escalateComplaintManually(complaint.id, rec.rationale);
        break;
      case 'assign_department':
        assignDepartment(complaint.id, complaint.departmentId, 'Confirmed via smart recommendation.');
        break;
      case 'mark_in_progress':
        updateComplaintStatus(complaint.id, 'In Progress', 'Crew dispatched via smart recommendation.');
        break;
      case 'resolve':
        updateComplaintStatus(complaint.id, 'Resolved', statusNote || 'Marked resolved after verification.');
        break;
      case 'review_duplicate':
        setTab('overview');
        break;
      case 'review_ai':
        setTab('ai');
        setOverrideOpen(true);
        break;
    }
  };

  const handleOverrideSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    overrideAIClassification({
      complaintId: complaint.id,
      category: ovCategory,
      severity: ovSeverity,
      departmentId: ovDept,
      reason: ovReason.trim() || 'Administrator adjusted AI classification',
    });
    setOverrideOpen(false);
  };

  const handleAddRemark = (e: React.FormEvent) => {
    e.preventDefault();
    if (!remarkText.trim()) return;
    addRemark(complaint.id, remarkText);
    setRemarkText('');
  };

  return (
    <>
      <SlideDrawer
        open={!!complaint}
        title={`${complaint.id} — ${complaint.title}`}
        subtitle={`${complaint.ward} · ${complaint.location} · Logged ${formatDateTime(complaint.createdAt)}`}
        onClose={onClose}
        headerRight={
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setConfirmDelete(true)}
            className="!text-brick-600 hover:!bg-brick-50 dark:hover:!bg-brick-700/25"
            aria-label="Delete complaint"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        }
      >
        <div className="space-y-4">
          {/* Status Ribbon */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border cp-divider bg-ivory-50 px-3.5 py-2.5 dark:bg-charcoal-900">
            <div className="flex flex-wrap items-center gap-2">
              <SeverityBadge severity={complaint.severity} />
              <StatusBadge status={complaint.status} />
              <PriorityBadge score={complaint.priorityScore} />
              {complaint.aiOverridden && (
                <span className="rounded border border-emerald-600/30 bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300">
                  AI Adjusted
                </span>
              )}
              {complaint.linkedDuplicateOf && (
                <button
                  type="button"
                  onClick={() => onOpenComplaint?.(complaint.linkedDuplicateOf!)}
                  className="inline-flex items-center gap-1 rounded border border-ember-600/30 bg-ember-50 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-ember-800 hover:underline"
                >
                  <Link2 className="h-2.5 w-2.5" />
                  Dup of {complaint.linkedDuplicateOf}
                </button>
              )}
            </div>
            <SLAIndicator complaint={complaint} warningPercent={data.aiConfig.slaWarningPercent} />
          </div>

          <div className="rounded-md border cp-divider bg-ivory-50 px-3.5 py-3 dark:bg-charcoal-900">
            <LifecycleStepper status={complaint.status} />
          </div>

          {/* Drawer Tabs */}
          <div className="flex gap-1 border-b cp-divider">
            {(
              [
                ['overview', 'Operations & Actions'],
                ['ai', 'AI Analysis & Override'],
                ['timeline', `Timeline (${complaint.timeline.length})`],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                className={classNames(
                  'border-b-2 px-3 py-2 text-xs font-semibold transition-colors',
                  tab === key
                    ? 'border-emerald-600 text-emerald-800 dark:text-emerald-300'
                    : 'border-transparent cp-text-muted hover:cp-text-primary',
                )}
              >
                {label}
              </button>
            ))}
          </div>

          {tab === 'overview' && (
            <div className="space-y-4">
              {/* Smart Recommendations */}
              {recommendations.length > 0 && (
                <div className="rounded-md border border-emerald-600/30 bg-emerald-50/55 p-3.5 dark:bg-emerald-950/30 space-y-2.5">
                  <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-emerald-800 dark:text-emerald-300">
                    <Sparkles className="h-3.5 w-3.5" />
                    Smart Recommendations
                  </p>
                  <div className="space-y-2">
                    {recommendations.map((rec) => (
                      <div
                        key={rec.id}
                        className="flex flex-col gap-2 rounded border cp-divider bg-ivory-50 p-2.5 sm:flex-row sm:items-center sm:justify-between dark:bg-charcoal-900"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-semibold cp-text-primary">{rec.label}</p>
                          <p className="text-[11px] cp-text-muted">{rec.rationale}</p>
                        </div>
                        <Button
                          size="sm"
                          variant={rec.urgency === 'immediate' ? 'ember' : 'outline'}
                          onClick={() => handleRecAction(rec)}
                        >
                          Execute
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Citizen description + evidence */}
              <div className="cp-surface rounded-md p-3.5 space-y-3">
                <p className="text-xs cp-text-secondary leading-relaxed">{complaint.description}</p>
                <div className="grid gap-2 sm:grid-cols-2 border-t cp-divider pt-2.5 text-[11px] cp-text-muted">
                  <span className="inline-flex items-center gap-1.5">
                    <User className="h-3.5 w-3.5" /> {complaint.citizenName}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Phone className="h-3.5 w-3.5" /> {complaint.contactNumber}
                  </span>
                  <span className="inline-flex items-center gap-1.5 sm:col-span-2">
                    <MapPin className="h-3.5 w-3.5" /> {complaint.location} ({complaint.ward})
                  </span>
                </div>
                {complaint.imageDataUrl && (
                  <img
                    src={complaint.imageDataUrl}
                    alt={complaint.imageName ?? 'Attached photo'}
                    className="max-h-52 w-full rounded border cp-divider object-cover"
                  />
                )}
              </div>

              {/* Status & Department Controls */}
              <div className="cp-surface rounded-md p-3.5 space-y-3">
                <div className="grid gap-3 sm:grid-cols-2">
                  <FieldWrapper label="Update Lifecycle Status">
                    <Select
                      value={complaint.status}
                      onChange={(e) =>
                        updateComplaintStatus(
                          complaint.id,
                          e.target.value as ComplaintStatus,
                          statusNote || undefined,
                        )
                      }
                    >
                      {COMPLAINT_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </Select>
                  </FieldWrapper>

                  <FieldWrapper label="Assigned Department">
                    <Select
                      value={complaint.departmentId}
                      onChange={(e) =>
                        assignDepartment(complaint.id, e.target.value as DepartmentId)
                      }
                    >
                      {DEPARTMENTS.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.name}
                        </option>
                      ))}
                    </Select>
                  </FieldWrapper>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {complaint.status !== 'Resolved' && (
                    <>
                      <Button
                        size="sm"
                        variant="primary"
                        leftIcon={<CheckCircle2 className="h-3.5 w-3.5" />}
                        onClick={() =>
                          updateComplaintStatus(
                            complaint.id,
                            'Resolved',
                            statusNote || 'Resolved and verified by municipal operations.',
                          )
                        }
                      >
                        Mark Resolved
                      </Button>
                      <Button
                        size="sm"
                        variant="ember"
                        leftIcon={<AlertTriangle className="h-3.5 w-3.5" />}
                        onClick={() =>
                          escalateComplaintManually(complaint.id, 'Escalated from detail console.')
                        }
                      >
                        Escalate Priority
                      </Button>
                    </>
                  )}
                  <Button
                    size="sm"
                    variant="outline"
                    leftIcon={<Cpu className="h-3.5 w-3.5" />}
                    onClick={() => {
                      setTab('ai');
                      setOverrideOpen(true);
                    }}
                  >
                    Correct AI Triage
                  </Button>
                </div>
              </div>

              {/* Potential Duplicates */}
              {activeDuplicates.length > 0 && (
                <div className="rounded-md border border-ember-600/35 bg-ember-50/70 p-3.5 dark:bg-ember-900/20 space-y-2.5">
                  <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-ember-800 dark:text-ember-400">
                    <Copy className="h-3.5 w-3.5" />
                    Duplicate Candidates ({activeDuplicates.length})
                  </p>
                  <div className="space-y-2">
                    {activeDuplicates.map((dup) => (
                      <div
                        key={dup.complaintId}
                        className="rounded border border-ember-600/25 bg-ivory-50 p-2.5 dark:bg-charcoal-900 space-y-1.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <button
                              type="button"
                              onClick={() => onOpenComplaint?.(dup.complaintId)}
                              className="font-mono text-xs font-bold text-emerald-700 hover:underline dark:text-emerald-400"
                            >
                              {dup.complaintId}
                            </button>
                            <p className="text-xs font-medium cp-text-primary">{dup.title}</p>
                            <p className="text-[10.5px] cp-text-muted">
                              {dup.status} · Shared: {dup.sharedKeywords.join(', ') || 'category/ward'}
                            </p>
                          </div>
                          <span className="shrink-0 rounded bg-ember-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-ember-900">
                            {dup.similarity}%
                          </span>
                        </div>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => linkAsDuplicate(complaint.id, dup.complaintId)}
                            className="inline-flex items-center gap-1 rounded border cp-divider bg-ivory-100 px-2 py-0.5 text-[11px] font-semibold cp-text-primary hover:border-emerald-600 dark:bg-charcoal-850"
                          >
                            <Link2 className="h-3 w-3" /> Link as Duplicate
                          </button>
                          <button
                            type="button"
                            onClick={() => dismissDuplicateMatch(complaint.id, dup.complaintId)}
                            className="inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] cp-text-muted hover:cp-text-primary"
                          >
                            <X className="h-3 w-3" /> Dismiss
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Administrator Remarks */}
              <div className="cp-surface rounded-md p-3.5 space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wide cp-text-muted">
                  Administrator Remarks ({complaint.remarks.length})
                </h4>
                <form onSubmit={handleAddRemark} className="space-y-2">
                  <Textarea
                    rows={2}
                    value={remarkText}
                    onChange={(e) => {
                      setRemarkText(e.target.value);
                      setStatusNote(e.target.value);
                    }}
                    placeholder="Add inspection update, crew dispatch note, or resolution summary..."
                  />
                  <Button
                    type="submit"
                    size="sm"
                    variant="secondary"
                    disabled={!remarkText.trim()}
                    leftIcon={<MessageSquarePlus className="h-3.5 w-3.5" />}
                  >
                    Post Remark
                  </Button>
                </form>

                {complaint.remarks.length > 0 && (
                  <div className="space-y-2 border-t cp-divider pt-3">
                    {complaint.remarks.map((r) => (
                      <div
                        key={r.id}
                        className="rounded border cp-divider bg-ivory-100/70 p-2.5 text-xs dark:bg-charcoal-850"
                      >
                        <div className="flex items-center justify-between gap-2 text-[10.5px]">
                          <span className="font-semibold cp-text-primary">{r.author}</span>
                          <span className="font-mono cp-text-muted">
                            {formatDateTime(r.timestamp)}
                          </span>
                        </div>
                        <p className="mt-1 cp-text-secondary">{r.text}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'ai' && (
            <div className="space-y-4">
              <AIAnalysisCard
                analysis={complaint.aiAnalysis}
                heading="CivicNLP Original Analysis"
              />

              <div className="cp-surface rounded-md p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-display text-sm font-bold cp-text-primary">
                      Administrator AI Classification Override
                    </h4>
                    <p className="text-xs cp-text-muted">
                      Corrections adjust category, severity, SLA target, and record an audit log in
                      AI Intelligence Studio.
                    </p>
                  </div>
                  {!overrideOpen && (
                    <Button size="sm" variant="outline" onClick={() => setOverrideOpen(true)}>
                      Edit Classification
                    </Button>
                  )}
                </div>

                {overrideOpen && (
                  <form onSubmit={handleOverrideSubmit} className="space-y-3 border-t cp-divider pt-3">
                    <div className="grid gap-3 sm:grid-cols-3">
                      <FieldWrapper label="Category">
                        <Select
                          value={ovCategory}
                          onChange={(e) => setOvCategory(e.target.value as IssueCategory)}
                        >
                          {ISSUE_CATEGORIES.map((cat) => (
                            <option key={cat} value={cat}>
                              {cat}
                            </option>
                          ))}
                        </Select>
                      </FieldWrapper>
                      <FieldWrapper label="Severity">
                        <Select
                          value={ovSeverity}
                          onChange={(e) => setOvSeverity(e.target.value as SeverityLevel)}
                        >
                          {SEVERITY_LEVELS.map((sev) => (
                            <option key={sev} value={sev}>
                              {sev}
                            </option>
                          ))}
                        </Select>
                      </FieldWrapper>
                      <FieldWrapper label="Department">
                        <Select
                          value={ovDept}
                          onChange={(e) => setOvDept(e.target.value as DepartmentId)}
                        >
                          {DEPARTMENTS.map((d) => (
                            <option key={d.id} value={d.id}>
                              {d.name}
                            </option>
                          ))}
                        </Select>
                      </FieldWrapper>
                    </div>
                    <FieldWrapper label="Reason for Override">
                      <Textarea
                        rows={2}
                        value={ovReason}
                        onChange={(e) => setOvReason(e.target.value)}
                        placeholder="Explain why manual correction is needed..."
                      />
                    </FieldWrapper>
                    <div className="flex justify-end gap-2">
                      <Button size="sm" variant="outline" onClick={() => setOverrideOpen(false)}>
                        Cancel
                      </Button>
                      <Button type="submit" size="sm">
                        Save Override
                      </Button>
                    </div>
                  </form>
                )}
              </div>
            </div>
          )}

          {tab === 'timeline' && (
            <div className="pt-1">
              <AuditTimeline events={complaint.timeline} />
            </div>
          )}
        </div>
      </SlideDrawer>

      <ConfirmDialog
        open={confirmDelete}
        title={`Delete ${complaint.id}?`}
        message="This permanently removes the complaint record and its linked notifications from LocalStorage."
        confirmLabel="Delete Complaint"
        onConfirm={() => {
          deleteComplaint(complaint.id);
          onClose();
        }}
        onCancel={() => setConfirmDelete(false)}
      />
    </>
  );
}
