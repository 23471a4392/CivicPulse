import { analyzeComplaint } from '@/services/aiEngine';
import { findDuplicateComplaints } from '@/services/duplicateDetector';
import { createUid, getSLAInfo } from '@/utils/format';
import type {
  AIConfig,
  AppNotification,
  AutomationLogEntry,
  AutomationRule,
  AutomationRuleId,
  Complaint,
  SmartRecommendation,
} from '@/types';

export interface SweepResult {
  complaints: Complaint[];
  newNotifications: AppNotification[];
  newLogs: AutomationLogEntry[];
  updatedRules: AutomationRule[];
  escalatedCount: number;
  atRiskCount: number;
  duplicatePairsCount: number;
  rescoredCount: number;
  sweptAt: string;
}

function isRuleEnabled(rules: AutomationRule[], id: AutomationRuleId): boolean {
  return rules.find((r) => r.id === id)?.enabled ?? false;
}

function bumpRule(
  rules: AutomationRule[],
  id: AutomationRuleId,
  affected: number,
  sweptAt: string,
): AutomationRule[] {
  return rules.map((r) =>
    r.id === id
      ? {
          ...r,
          runCount: r.runCount + 1,
          lastRunAt: sweptAt,
          lastAffectedCount: affected,
        }
      : r,
  );
}

export function computeEscalationLevel(overdueHours: number): 1 | 2 | 3 {
  if (overdueHours >= 24) return 3;
  if (overdueHours >= 8) return 2;
  return 1;
}

export function runAutomationSweep(
  complaints: Complaint[],
  rules: AutomationRule[],
  aiConfig: AIConfig,
  existingNotifications: AppNotification[],
  nowIso: string = new Date().toISOString(),
): SweepResult {
  const nowMs = new Date(nowIso).getTime();
  const newNotifications: AppNotification[] = [];
  const newLogs: AutomationLogEntry[] = [];
  let updatedRules = [...rules];

  const notifyEnabled = isRuleEnabled(rules, 'auto_notify');
  const slaEnabled = isRuleEnabled(rules, 'sla_monitor');
  const escalateEnabled = isRuleEnabled(rules, 'auto_escalate');
  const dupEnabled = isRuleEnabled(rules, 'duplicate_detect');
  const queueEnabled = isRuleEnabled(rules, 'priority_queue');

  const escalatedIds: string[] = [];
  const atRiskIds: string[] = [];
  const dupFlaggedIds: string[] = [];
  const rescoredIds: string[] = [];

  const nextComplaints = complaints.map((c) => {
    if (c.status === 'Resolved') return c;

    let updated = { ...c };
    const sla = getSLAInfo(updated, aiConfig.slaWarningPercent, nowMs);
    const ageHours = Math.max(0, (nowMs - new Date(updated.createdAt).getTime()) / 3600000);

    // 1. SLA Warning detection (idempotent notification)
    if (slaEnabled && sla.state === 'at_risk') {
      atRiskIds.push(updated.id);
      const alreadyWarned = existingNotifications.some(
        (n) => n.type === 'sla_warning' && n.complaintId === updated.id,
      );
      if (notifyEnabled && !alreadyWarned) {
        newNotifications.push({
          id: createUid('notif'),
          type: 'sla_warning',
          title: `SLA at risk: ${updated.id}`,
          message: `"${updated.title}" has reached ${sla.elapsedPercent}% of its ${updated.slaHours}h SLA (${sla.label}).`,
          complaintId: updated.id,
          departmentId: updated.departmentId,
          severity: updated.severity,
          read: false,
          createdAt: nowIso,
        });
      }
    }

    // 2. Automatic Overdue Escalation
    if (escalateEnabled && sla.state === 'overdue') {
      const overdueHours = Math.abs(sla.remainingMs) / 3600000;
      const targetLevel = computeEscalationLevel(overdueHours);
      const needsEscalationBump = !updated.isEscalated || targetLevel > updated.escalationLevel;

      if (needsEscalationBump) {
        const boostedPriority = Math.min(
          100,
          updated.priorityScore +
            (updated.isEscalated ? 4 : aiConfig.escalationPriorityBoost),
        );
        const escalatedTimeline = [
          ...updated.timeline,
          {
            id: createUid('tl'),
            timestamp: nowIso,
            actor: 'Automation Engine',
            actorRole: 'automation' as const,
            action: updated.isEscalated
              ? `Escalated to Level ${targetLevel}`
              : `Auto-escalated (Level ${targetLevel})`,
            detail: `SLA missed by ${overdueHours.toFixed(1)}h. Priority raised from ${updated.priorityScore} to ${boostedPriority}.`,
          },
        ];

        updated = {
          ...updated,
          isEscalated: true,
          escalationLevel: targetLevel,
          escalatedAt: updated.escalatedAt ?? nowIso,
          priorityScore: boostedPriority,
          updatedAt: nowIso,
          timeline: escalatedTimeline,
        };
        escalatedIds.push(updated.id);

        if (notifyEnabled) {
          newNotifications.push({
            id: createUid('notif'),
            type: 'escalation',
            title: `Escalated L${targetLevel}: ${updated.id}`,
            message: `Overdue by ${overdueHours.toFixed(1)}h in ${updated.departmentName}. Priority boosted to ${boostedPriority}/100.`,
            complaintId: updated.id,
            departmentId: updated.departmentId,
            severity: updated.severity,
            read: false,
            createdAt: nowIso,
          });
        }
      }
    }

    // 3. Dynamic Priority Age Refresh
    if (queueEnabled) {
      const analysis = analyzeComplaint(
        {
          title: updated.title,
          description: updated.description,
          location: updated.location,
          ward: updated.ward,
          citizenSelectedCategory: updated.citizenSuggestedCategory,
          ageHours,
          isEscalated: updated.isEscalated,
          escalationLevel: updated.escalationLevel,
        },
        aiConfig,
        updated.aiAnalysis.analyzedAt,
      );
      if (Math.abs(analysis.priorityScore - updated.priorityScore) >= 2 && !updated.aiOverridden) {
        updated = {
          ...updated,
          priorityScore: analysis.priorityScore,
          aiAnalysis: {
            ...updated.aiAnalysis,
            priorityScore: analysis.priorityScore,
            priorityLabel: analysis.priorityLabel,
            priorityBreakdown: analysis.priorityBreakdown,
          },
        };
        rescoredIds.push(updated.id);
      }
    }

    return updated;
  });

  // 4. Duplicate scan across open complaints (preserving dismissed flags)
  let totalDuplicatePairs = 0;
  const finalComplaints = dupEnabled
    ? nextComplaints.map((c) => {
        if (c.status === 'Resolved') return c;
        const fresh = findDuplicateComplaints(c, nextComplaints, aiConfig.duplicateThreshold, nowMs);
        const dismissedIds = new Set(
          c.duplicateMatches.filter((m) => m.dismissed).map((m) => m.complaintId),
        );
        const merged = fresh.map((m) => ({
          ...m,
          dismissed: dismissedIds.has(m.complaintId),
        }));
        const activeCount = merged.filter((m) => !m.dismissed).length;
        if (activeCount > 0) {
          dupFlaggedIds.push(c.id);
          totalDuplicatePairs += activeCount;
        }
        return {
          ...c,
          duplicateMatches: merged,
        };
      })
    : nextComplaints;

  // Record logs and bump rule execution counters
  if (slaEnabled) {
    updatedRules = bumpRule(updatedRules, 'sla_monitor', atRiskIds.length, nowIso);
    newLogs.push({
      id: createUid('log'),
      timestamp: nowIso,
      ruleId: 'sla_monitor',
      ruleName: 'SLA Threshold Monitoring',
      affectedComplaintIds: atRiskIds,
      summary:
        atRiskIds.length > 0
          ? `Identified ${atRiskIds.length} complaint(s) above ${aiConfig.slaWarningPercent}% SLA window.`
          : 'All open complaints remain within safe SLA threshold.',
      outcome: atRiskIds.length > 0 ? 'flagged' : 'executed',
    });
  }

  if (escalateEnabled) {
    updatedRules = bumpRule(updatedRules, 'auto_escalate', escalatedIds.length, nowIso);
    newLogs.push({
      id: createUid('log'),
      timestamp: nowIso,
      ruleId: 'auto_escalate',
      ruleName: 'Automatic Overdue Escalation',
      affectedComplaintIds: escalatedIds,
      summary:
        escalatedIds.length > 0
          ? `Escalated ${escalatedIds.length} overdue complaint(s) and increased priority scores.`
          : 'No new overdue complaints required escalation.',
      outcome: escalatedIds.length > 0 ? 'executed' : 'skipped',
    });
  }

  if (dupEnabled) {
    updatedRules = bumpRule(updatedRules, 'duplicate_detect', dupFlaggedIds.length, nowIso);
    newLogs.push({
      id: createUid('log'),
      timestamp: nowIso,
      ruleId: 'duplicate_detect',
      ruleName: 'Duplicate Complaint Detection',
      affectedComplaintIds: dupFlaggedIds,
      summary:
        dupFlaggedIds.length > 0
          ? `Flagged ${dupFlaggedIds.length} report(s) with potential overlapping complaints (threshold ${Math.round(aiConfig.duplicateThreshold * 100)}%).`
          : 'No overlapping complaints detected above similarity threshold.',
      outcome: dupFlaggedIds.length > 0 ? 'flagged' : 'executed',
    });
  }

  if (queueEnabled) {
    updatedRules = bumpRule(updatedRules, 'priority_queue', rescoredIds.length, nowIso);
    newLogs.push({
      id: createUid('log'),
      timestamp: nowIso,
      ruleId: 'priority_queue',
      ruleName: 'Priority-Based Processing Queue',
      affectedComplaintIds: rescoredIds,
      summary: `Rebalanced active priority queue (${rescoredIds.length} age-adjusted score update(s)).`,
      outcome: 'executed',
    });
  }

  if (notifyEnabled && newNotifications.length > 0) {
    updatedRules = bumpRule(updatedRules, 'auto_notify', newNotifications.length, nowIso);
  }

  return {
    complaints: finalComplaints,
    newNotifications,
    newLogs,
    updatedRules,
    escalatedCount: escalatedIds.length,
    atRiskCount: atRiskIds.length,
    duplicatePairsCount: Math.ceil(totalDuplicatePairs / 2),
    rescoredCount: rescoredIds.length,
    sweptAt: nowIso,
  };
}

export function getSmartRecommendations(
  complaint: Complaint,
  warningPercent = 75,
  nowMs: number = Date.now(),
): SmartRecommendation[] {
  const recs: SmartRecommendation[] = [];
  if (complaint.status === 'Resolved') {
    return [
      {
        id: 'rec-closed',
        label: 'Case resolved — monitor ward recurrence',
        rationale:
          'Verify no similar reports emerge in this ward within the next 14 days to confirm durable fix.',
        urgency: 'routine',
        actionType: 'review_ai',
      },
    ];
  }

  const sla = getSLAInfo(complaint, warningPercent, nowMs);
  const activeDuplicates = complaint.duplicateMatches.filter((m) => !m.dismissed);

  if (sla.state === 'overdue' && !complaint.isEscalated) {
    recs.push({
      id: 'rec-escalate',
      label: 'Escalate overdue complaint now',
      rationale: `SLA breached (${sla.label}). Boost priority and notify department head immediately.`,
      urgency: 'immediate',
      actionType: 'escalate',
    });
  }

  if (complaint.severity === 'Critical' && complaint.status !== 'In Progress') {
    recs.push({
      id: 'rec-dispatch',
      label: `Dispatch ${complaint.departmentName} crew`,
      rationale:
        'Critical public-safety complaint requires immediate field crew assignment and status transition to In Progress.',
      urgency: 'immediate',
      actionType: 'mark_in_progress',
    });
  } else if (complaint.status === 'Submitted' || complaint.status === 'AI Analyzed') {
    recs.push({
      id: 'rec-assign',
      label: `Confirm assignment to ${complaint.departmentName}`,
      rationale: `AI confidence is ${complaint.aiAnalysis.confidence}%. Confirm department routing to initiate SLA execution.`,
      urgency: sla.state === 'at_risk' ? 'immediate' : 'soon',
      actionType: 'assign_department',
    });
  } else if (complaint.status === 'Assigned') {
    recs.push({
      id: 'rec-progress',
      label: 'Move ticket to In Progress',
      rationale:
        sla.state === 'overdue' || sla.state === 'at_risk'
          ? `SLA pressure is elevated (${sla.label}). Field team acknowledgment needed now.`
          : 'Begin active resolution and log field engineer arrival remark.',
      urgency: sla.state === 'on_track' ? 'soon' : 'immediate',
      actionType: 'mark_in_progress',
    });
  }

  if (activeDuplicates.length > 0) {
    recs.push({
      id: 'rec-dup',
      label: `Review ${activeDuplicates.length} potential duplicate${activeDuplicates.length > 1 ? 's' : ''}`,
      rationale: `Top overlap: ${activeDuplicates[0].complaintId} (${activeDuplicates[0].similarity}% similarity). Link or dismiss to avoid split crews.`,
      urgency: 'soon',
      actionType: 'review_duplicate',
    });
  }

  if (complaint.aiAnalysis.confidence < 62 && !complaint.aiOverridden) {
    recs.push({
      id: 'rec-ai-review',
      label: 'Verify low-confidence AI triage',
      rationale: `Classification confidence is ${complaint.aiAnalysis.confidence}%. Manual check prevents misrouted dispatch.`,
      urgency: 'soon',
      actionType: 'review_ai',
    });
  }

  if (complaint.status === 'In Progress') {
    recs.push({
      id: 'rec-resolve',
      label: 'Close with completion remark',
      rationale: 'Once field repair is verified, mark Resolved to close SLA clock and notify citizen.',
      urgency: 'routine',
      actionType: 'resolve',
    });
  }

  return recs.slice(0, 4);
}
