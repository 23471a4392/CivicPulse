import { DEFAULT_AI_CONFIG } from '@/config/aiDefaults';
import {
  DEFAULT_AUTOMATION_RULES,
  STORE_VERSION,
} from '@/config/constants';
import { SEED_COMPLAINTS_PART_1, type SeedComplaintSpec } from '@/data/seedComplaintsPart1';
import { SEED_COMPLAINTS_PART_2 } from '@/data/seedComplaintsPart2';
import { analyzeComplaint } from '@/services/aiEngine';
import { computeEscalationLevel } from '@/services/automationEngine';
import { findDuplicateComplaints } from '@/services/duplicateDetector';
import { createComplaintId, createUid } from '@/utils/format';
import type {
  AppNotification,
  AutomationLogEntry,
  CivicPulseStoreData,
  Complaint,
  TimelineEvent,
} from '@/types';

function addHoursIso(baseMs: number, hoursOffset: number): string {
  return new Date(baseMs + hoursOffset * 3600000).toISOString();
}

function buildSeedComplaint(spec: SeedComplaintSpec, nowMs: number): Complaint {
  const createdMs = nowMs - spec.createdHoursAgo * 3600000;
  const createdAt = new Date(createdMs).toISOString();
  const resolvedAt =
    spec.status === 'Resolved' && spec.resolvedAfterHours !== undefined
      ? addHoursIso(createdMs, spec.resolvedAfterHours)
      : undefined;

  const id = createComplaintId(spec.seq, new Date(createdMs));
  const ai = analyzeComplaint(
    {
      title: spec.title,
      description: spec.description,
      location: spec.location,
      ward: spec.ward,
      citizenSelectedCategory: spec.citizenSuggestedCategory,
      ageHours: spec.status === 'Resolved' ? spec.resolvedAfterHours ?? 12 : spec.createdHoursAgo,
    },
    DEFAULT_AI_CONFIG,
    addHoursIso(createdMs, 0.02),
  );

  const slaHours = ai.estimatedResolutionHours;
  const slaDeadlineMs = createdMs + slaHours * 3600000;
  const slaDeadline = new Date(slaDeadlineMs).toISOString();

  const isOverdueNow = spec.status !== 'Resolved' && nowMs > slaDeadlineMs;
  const overdueHours = isOverdueNow ? (nowMs - slaDeadlineMs) / 3600000 : 0;
  const isEscalated = isOverdueNow;
  const escalationLevel = isOverdueNow ? computeEscalationLevel(overdueHours) : 0;

  const finalPriority = isEscalated
    ? Math.min(100, ai.priorityScore + DEFAULT_AI_CONFIG.escalationPriorityBoost + (escalationLevel - 1) * 4)
    : ai.priorityScore;

  const timeline: TimelineEvent[] = [
    {
      id: `tl-${spec.seq}-1`,
      timestamp: createdAt,
      actor: spec.citizenName,
      actorRole: 'citizen',
      action: 'Complaint Submitted',
      detail: `Reported in ${spec.ward} at ${spec.location}.`,
      toStatus: 'Submitted',
    },
  ];

  if (spec.status !== 'Submitted') {
    timeline.push({
      id: `tl-${spec.seq}-2`,
      timestamp: addHoursIso(createdMs, 0.02),
      actor: ai.engineVersion,
      actorRole: 'ai-engine',
      action: 'AI Analysis Completed',
      detail: `Classified as ${ai.detectedCategory} (${ai.confidence}% confidence), ${ai.severity} severity, Priority ${ai.priorityScore}/100.`,
      fromStatus: 'Submitted',
      toStatus: 'AI Analyzed',
    });
  }

  if (spec.status === 'Assigned' || spec.status === 'In Progress' || spec.status === 'Resolved') {
    timeline.push({
      id: `tl-${spec.seq}-3`,
      timestamp: addHoursIso(createdMs, 0.1),
      actor: 'Automation Engine',
      actorRole: 'automation',
      action: 'Auto-Assigned Department',
      detail: `Routed to ${ai.departmentName} with ${slaHours}h SLA target.`,
      fromStatus: 'AI Analyzed',
      toStatus: 'Assigned',
    });
  }

  if (spec.status === 'In Progress' || spec.status === 'Resolved') {
    timeline.push({
      id: `tl-${spec.seq}-4`,
      timestamp: addHoursIso(createdMs, Math.min(6, (spec.resolvedAfterHours ?? spec.createdHoursAgo) * 0.4)),
      actor: ai.departmentName,
      actorRole: 'admin',
      action: 'Work Started',
      detail: `Field response crew began inspection and remediation.`,
      fromStatus: 'Assigned',
      toStatus: 'In Progress',
    });
  }

  if (spec.remarks) {
    spec.remarks.forEach((r, idx) => {
      timeline.push({
        id: `tl-${spec.seq}-r-${idx}`,
        timestamp: addHoursIso(createdMs, r.hoursAfterCreate),
        actor: r.author,
        actorRole: 'admin',
        action: 'Administrator Remark',
        detail: r.text,
      });
    });
  }

  if (isEscalated) {
    const escAt = new Date(slaDeadlineMs + 30 * 60000).toISOString();
    timeline.push({
      id: `tl-${spec.seq}-esc`,
      timestamp: escAt,
      actor: 'Automation Engine',
      actorRole: 'automation',
      action: `Auto-escalated (Level ${escalationLevel})`,
      detail: `SLA missed by ${overdueHours.toFixed(1)}h. Priority raised from ${ai.priorityScore} to ${finalPriority}.`,
    });
  }

  if (spec.status === 'Resolved' && resolvedAt) {
    timeline.push({
      id: `tl-${spec.seq}-res`,
      timestamp: resolvedAt,
      actor: ai.departmentName,
      actorRole: 'admin',
      action: 'Complaint Resolved',
      detail: `Closed after ${spec.resolvedAfterHours ?? 24}h with field verification.`,
      fromStatus: 'In Progress',
      toStatus: 'Resolved',
    });
  }

  timeline.sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());

  const updatedAt = timeline[timeline.length - 1]?.timestamp ?? createdAt;

  return {
    id,
    citizenId: spec.citizenId,
    citizenName: spec.citizenName,
    contactNumber: spec.contactNumber,
    title: spec.title,
    description: spec.description,
    category: ai.detectedCategory,
    citizenSuggestedCategory: spec.citizenSuggestedCategory,
    location: spec.location,
    ward: spec.ward,
    status: spec.status,
    severity: ai.severity,
    priorityScore: finalPriority,
    departmentId: ai.departmentId,
    departmentName: ai.departmentName,
    createdAt,
    updatedAt,
    slaHours,
    slaDeadline,
    resolvedAt,
    isEscalated,
    escalationLevel,
    escalatedAt: isEscalated ? new Date(slaDeadlineMs + 30 * 60000).toISOString() : undefined,
    aiAnalysis: {
      ...ai,
      priorityScore: finalPriority,
    },
    duplicateMatches: [],
    remarks: (spec.remarks ?? []).map((r, idx) => ({
      id: `rem-${spec.seq}-${idx}`,
      timestamp: addHoursIso(createdMs, r.hoursAfterCreate),
      author: r.author,
      department: ai.departmentName,
      text: r.text,
    })),
    timeline,
  };
}

export function createSeedStore(nowMs: number = Date.now()): CivicPulseStoreData {
  const specs = [...SEED_COMPLAINTS_PART_1, ...SEED_COMPLAINTS_PART_2];
  const baseComplaints = specs.map((spec) => buildSeedComplaint(spec, nowMs));

  // Populate genuine duplicate detections across the seed dataset
  const complaints = baseComplaints.map((c) => ({
    ...c,
    duplicateMatches:
      c.status === 'Resolved'
        ? []
        : findDuplicateComplaints(c, baseComplaints, DEFAULT_AI_CONFIG.duplicateThreshold, nowMs),
  }));

  const nowIso = new Date(nowMs).toISOString();
  const notifications: AppNotification[] = [];

  complaints
    .filter((c) => c.isEscalated && c.status !== 'Resolved')
    .slice(0, 5)
    .forEach((c, idx) => {
      notifications.push({
        id: `notif-seed-esc-${idx}`,
        type: 'escalation',
        title: `Escalated L${c.escalationLevel}: ${c.id}`,
        message: `"${c.title}" exceeded its ${c.slaHours}h SLA in ${c.departmentName}. Priority boosted to ${c.priorityScore}/100.`,
        complaintId: c.id,
        departmentId: c.departmentId,
        severity: c.severity,
        read: false,
        createdAt: c.escalatedAt ?? nowIso,
      });
    });

  complaints
    .filter((c) => c.status !== 'Resolved' && c.duplicateMatches.length > 0)
    .slice(0, 3)
    .forEach((c, idx) => {
      const top = c.duplicateMatches[0];
      notifications.push({
        id: `notif-seed-dup-${idx}`,
        type: 'duplicate',
        title: `Potential duplicate detected: ${c.id}`,
        message: `${top.similarity}% overlap with ${top.complaintId} in ${c.ward}. Review to consolidate field crews.`,
        complaintId: c.id,
        departmentId: c.departmentId,
        severity: c.severity,
        read: idx === 2,
        createdAt: new Date(nowMs - (idx + 2) * 3600000).toISOString(),
      });
    });

  complaints
    .filter((c) => c.status === 'Submitted')
    .slice(0, 2)
    .forEach((c, idx) => {
      notifications.push({
        id: `notif-seed-sub-${idx}`,
        type: 'submission',
        title: `New intake: ${c.id}`,
        message: `${c.citizenName} reported "${c.title}" (${c.severity}, Score ${c.priorityScore}).`,
        complaintId: c.id,
        departmentId: c.departmentId,
        severity: c.severity,
        read: false,
        createdAt: c.createdAt,
      });
    });

  complaints
    .filter((c) => c.status === 'Resolved')
    .slice(0, 2)
    .forEach((c, idx) => {
      notifications.push({
        id: `notif-seed-res-${idx}`,
        type: 'resolution',
        title: `Resolved: ${c.id}`,
        message: `${c.departmentName} closed "${c.title}" and updated the citizen timeline.`,
        complaintId: c.id,
        departmentId: c.departmentId,
        severity: c.severity,
        read: true,
        createdAt: c.resolvedAt ?? nowIso,
      });
    });

  notifications.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const escalatedIds = complaints.filter((c) => c.isEscalated).map((c) => c.id);
  const dupIds = complaints
    .filter((c) => c.status !== 'Resolved' && c.duplicateMatches.length > 0)
    .map((c) => c.id);

  const automationLogs: AutomationLogEntry[] = [
    {
      id: createUid('log-seed'),
      timestamp: new Date(nowMs - 45 * 60000).toISOString(),
      ruleId: 'auto_escalate',
      ruleName: 'Automatic Overdue Escalation',
      affectedComplaintIds: escalatedIds,
      summary: `Escalated ${escalatedIds.length} overdue complaint(s) and boosted priority queue scores.`,
      outcome: escalatedIds.length > 0 ? 'executed' : 'skipped',
    },
    {
      id: createUid('log-seed'),
      timestamp: new Date(nowMs - 46 * 60000).toISOString(),
      ruleId: 'duplicate_detect',
      ruleName: 'Duplicate Complaint Detection',
      affectedComplaintIds: dupIds,
      summary: `Detected ${dupIds.length} open report(s) with overlapping keywords & ward proximity.`,
      outcome: dupIds.length > 0 ? 'flagged' : 'executed',
    },
    {
      id: createUid('log-seed'),
      timestamp: new Date(nowMs - 47 * 60000).toISOString(),
      ruleId: 'auto_route',
      ruleName: 'Automatic Department Assignment',
      affectedComplaintIds: complaints.slice(0, 8).map((c) => c.id),
      summary: `Verified automated department routing across all ${complaints.length} municipal records.`,
      outcome: 'executed',
    },
    {
      id: createUid('log-seed'),
      timestamp: new Date(nowMs - 48 * 60000).toISOString(),
      ruleId: 'auto_classify',
      ruleName: 'Automatic Complaint Classification',
      affectedComplaintIds: complaints.slice(0, 6).map((c) => c.id),
      summary: `CivicNLP v2.4 completed category, severity, and priority factor scoring on intake batch.`,
      outcome: 'executed',
    },
  ];

  const rules = DEFAULT_AUTOMATION_RULES.map((r) => ({
    ...r,
    lastRunAt: new Date(nowMs - 45 * 60000).toISOString(),
  }));

  return {
    version: STORE_VERSION,
    complaints,
    notifications,
    automationRules: rules,
    automationLogs,
    aiConfig: {
      ...DEFAULT_AI_CONFIG,
      weights: { ...DEFAULT_AI_CONFIG.weights },
      slaHoursBySeverity: { ...DEFAULT_AI_CONFIG.slaHoursBySeverity },
      categoryRouting: { ...DEFAULT_AI_CONFIG.categoryRouting },
      categoryKeywords: structuredClone(DEFAULT_AI_CONFIG.categoryKeywords),
    },
    aiOverrides: [],
    settings: {
      theme: 'ivory',
      autoSweepIntervalSeconds: 60,
      compactTables: false,
      defaultCitizenScope: 'mine',
    },
    lastSweepAt: nowIso,
    nextSequenceNumber: specs.length + 1,
  };
}
