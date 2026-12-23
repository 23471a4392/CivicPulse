import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { DEPARTMENT_NAME_BY_ID } from '@/config/constants';
import { createSeedStore } from '@/data/seedData';
import { analyzeComplaint } from '@/services/aiEngine';
import {
  computeEscalationLevel,
  runAutomationSweep,
  type SweepResult,
} from '@/services/automationEngine';
import { findDuplicateComplaints } from '@/services/duplicateDetector';
import {
  loadSession,
  loadStoreData,
  parseBackupJson,
  saveSession,
  saveStoreData,
} from '@/services/storageService';
import { createComplaintId, createUid } from '@/utils/format';
import type {
  AIConfig,
  AppNotification,
  AppSettings,
  AutomationLogEntry,
  AutomationRuleId,
  CivicPulseStoreData,
  Complaint,
  ComplaintInput,
  ComplaintStatus,
  DepartmentId,
  IssueCategory,
  SeverityLevel,
  TimelineEvent,
  UserSession,
} from '@/types';

export interface ToastMessage {
  id: string;
  tone: 'success' | 'error' | 'warning' | 'info';
  title: string;
  detail?: string;
}

export interface AIOverridePayload {
  complaintId: string;
  category: IssueCategory;
  severity: SeverityLevel;
  departmentId: DepartmentId;
  reason: string;
}

export interface CivicPulseContextValue {
  data: CivicPulseStoreData;
  session: UserSession | null;
  toasts: ToastMessage[];
  unreadCount: number;
  activeEscalationCount: number;
  storageError: string | null;
  pushToast: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;
  login: (user: UserSession) => void;
  logout: () => void;
  submitComplaint: (input: ComplaintInput) => Complaint;
  updateComplaintStatus: (id: string, status: ComplaintStatus, note?: string) => void;
  assignDepartment: (id: string, departmentId: DepartmentId, note?: string) => void;
  addRemark: (id: string, text: string) => void;
  escalateComplaintManually: (id: string, reason?: string) => void;
  overrideAIClassification: (payload: AIOverridePayload) => void;
  dismissDuplicateMatch: (complaintId: string, duplicateId: string) => void;
  linkAsDuplicate: (complaintId: string, primaryId: string) => void;
  deleteComplaint: (id: string) => void;
  runSweep: (silent?: boolean) => SweepResult;
  toggleAutomationRule: (ruleId: AutomationRuleId) => void;
  updateAIConfig: (next: AIConfig) => void;
  rescoreAllOpenComplaints: () => number;
  updateSettings: (partial: Partial<AppSettings>) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  clearReadNotifications: () => void;
  resetDemoData: () => void;
  importBackupJson: (jsonText: string) => { ok: boolean; error?: string };
}

const CivicPulseContext = createContext<CivicPulseContextValue | null>(null);

export function CivicPulseProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<CivicPulseStoreData>(() => loadStoreData());
  const [session, setSession] = useState<UserSession | null>(() => loadSession());
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [storageError, setStorageError] = useState<string | null>(null);
  const dataRef = useRef(data);
  const sessionRef = useRef(session);
  const initialSweepDone = useRef(false);

  dataRef.current = data;
  sessionRef.current = session;

  const pushToast = useCallback((toast: Omit<ToastMessage, 'id'>) => {
    const id = createUid('toast');
    setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  // Persist store on every change
  useEffect(() => {
    const res = saveStoreData(data);
    if (!res.ok) {
      setStorageError(res.error ?? 'LocalStorage quota reached.');
    } else if (storageError) {
      setStorageError(null);
    }
  }, [data, storageError]);

  // Apply theme class to root HTML element
  useEffect(() => {
    const root = document.documentElement;
    if (data.settings.theme === 'charcoal') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [data.settings.theme]);

  const login = useCallback(
    (user: UserSession) => {
      setSession(user);
      saveSession(user);
      pushToast({
        tone: 'success',
        title: `Signed in as ${user.name}`,
        detail: user.role === 'admin' ? user.title ?? 'Administrator Workspace' : user.ward,
      });
    },
    [pushToast],
  );

  const logout = useCallback(() => {
    setSession(null);
    saveSession(null);
    pushToast({ tone: 'info', title: 'Signed out of demo session' });
  }, [pushToast]);

  const runSweep = useCallback(
    (silent = false): SweepResult => {
      const current = dataRef.current;
      const result = runAutomationSweep(
        current.complaints,
        current.automationRules,
        current.aiConfig,
        current.notifications,
      );

      setData((prev) => ({
        ...prev,
        complaints: result.complaints,
        notifications: [...result.newNotifications, ...prev.notifications].slice(0, 120),
        automationRules: result.updatedRules,
        automationLogs: [...result.newLogs, ...prev.automationLogs].slice(0, 100),
        lastSweepAt: result.sweptAt,
      }));

      if (!silent) {
        pushToast({
          tone: result.escalatedCount > 0 ? 'warning' : 'success',
          title: 'Automation sweep completed',
          detail: `${result.escalatedCount} escalated · ${result.atRiskCount} SLA at risk · ${result.duplicatePairsCount} duplicate cluster(s)`,
        });
      }
      return result;
    },
    [pushToast],
  );

  // Run one idempotent sweep on initial load + periodic background sweep
  useEffect(() => {
    if (!initialSweepDone.current) {
      initialSweepDone.current = true;
      if (dataRef.current.aiConfig.autoRunSweep) {
        runSweep(true);
      }
    }
    const intervalMs = Math.max(30, data.settings.autoSweepIntervalSeconds) * 1000;
    const timer = window.setInterval(() => {
      if (dataRef.current.aiConfig.autoRunSweep) {
        runSweep(true);
      }
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [data.settings.autoSweepIntervalSeconds, runSweep]);

  const submitComplaint = useCallback(
    (input: ComplaintInput): Complaint => {
      const current = dataRef.current;
      const activeSession = sessionRef.current;
      const nowIso = new Date().toISOString();
      const nowMs = new Date(nowIso).getTime();

      const autoClassifyEnabled =
        current.automationRules.find((r) => r.id === 'auto_classify')?.enabled ?? true;
      const autoRouteEnabled =
        current.automationRules.find((r) => r.id === 'auto_route')?.enabled ?? true;
      const dupEnabled =
        current.automationRules.find((r) => r.id === 'duplicate_detect')?.enabled ?? true;
      const notifyEnabled =
        current.automationRules.find((r) => r.id === 'auto_notify')?.enabled ?? true;

      const ai = analyzeComplaint(
        {
          title: input.title,
          description: input.description,
          location: input.location,
          ward: input.ward,
          citizenSelectedCategory: input.category || undefined,
          ageHours: 0,
        },
        current.aiConfig,
        nowIso,
      );

      const category: IssueCategory = autoClassifyEnabled
        ? ai.detectedCategory
        : (input.category as IssueCategory) || ai.detectedCategory;

      const departmentId: DepartmentId = autoRouteEnabled
        ? ai.departmentId
        : current.aiConfig.categoryRouting[category];
      const departmentName = DEPARTMENT_NAME_BY_ID[departmentId];
      const slaHours = ai.estimatedResolutionHours;
      const slaDeadline = new Date(nowMs + slaHours * 3600000).toISOString();
      const id = createComplaintId(current.nextSequenceNumber, new Date(nowMs));

      const duplicates = dupEnabled
        ? findDuplicateComplaints(
            {
              title: input.title,
              description: input.description,
              category,
              ward: input.ward,
              location: input.location,
            },
            current.complaints,
            current.aiConfig.duplicateThreshold,
            nowMs,
          )
        : [];

      const initialStatus: ComplaintStatus = autoRouteEnabled
        ? 'Assigned'
        : autoClassifyEnabled
          ? 'AI Analyzed'
          : 'Submitted';

      const timeline: TimelineEvent[] = [
        {
          id: createUid('tl'),
          timestamp: nowIso,
          actor: input.citizenName,
          actorRole: 'citizen',
          action: 'Complaint Submitted',
          detail: `Reported in ${input.ward} at ${input.location}.`,
          toStatus: 'Submitted',
        },
      ];

      if (autoClassifyEnabled) {
        timeline.push({
          id: createUid('tl'),
          timestamp: new Date(nowMs + 1000).toISOString(),
          actor: ai.engineVersion,
          actorRole: 'ai-engine' as const,
          action: 'AI Analysis Completed',
          detail: `Detected ${category} (${ai.confidence}% confidence), ${ai.severity} severity, Priority ${ai.priorityScore}/100.`,
          fromStatus: 'Submitted' as ComplaintStatus,
          toStatus: 'AI Analyzed' as ComplaintStatus,
        });
      }

      if (autoRouteEnabled) {
        timeline.push({
          id: createUid('tl'),
          timestamp: new Date(nowMs + 2000).toISOString(),
          actor: 'Automation Engine',
          actorRole: 'automation' as const,
          action: 'Auto-Assigned Department',
          detail: `Routed automatically to ${departmentName} (${slaHours}h SLA).`,
          fromStatus: 'AI Analyzed' as ComplaintStatus,
          toStatus: 'Assigned' as ComplaintStatus,
        });
      }

      const newComplaint: Complaint = {
        id,
        citizenId: activeSession?.role === 'citizen' ? activeSession.id : `cit-${input.contactNumber}`,
        citizenName: input.citizenName.trim(),
        contactNumber: input.contactNumber.trim(),
        title: input.title.trim(),
        description: input.description.trim(),
        category,
        citizenSuggestedCategory: input.category ? (input.category as IssueCategory) : undefined,
        location: input.location.trim(),
        ward: input.ward,
        imageDataUrl: input.imageDataUrl,
        imageName: input.imageName,
        status: initialStatus,
        severity: ai.severity,
        priorityScore: ai.priorityScore,
        departmentId,
        departmentName,
        createdAt: nowIso,
        updatedAt: nowIso,
        slaHours,
        slaDeadline,
        isEscalated: false,
        escalationLevel: 0,
        aiAnalysis: ai,
        duplicateMatches: duplicates,
        remarks: [],
        timeline,
      };

      const newNotifications: AppNotification[] = [];
      if (notifyEnabled) {
        newNotifications.push({
          id: createUid('notif'),
          type: 'submission',
          title: `New complaint ${id} (${ai.severity})`,
          message: `${input.citizenName} reported "${newComplaint.title}" → routed to ${departmentName} (Score ${ai.priorityScore}).`,
          complaintId: id,
          departmentId,
          severity: ai.severity,
          read: false,
          createdAt: nowIso,
        });
        if (autoRouteEnabled) {
          newNotifications.push({
            id: createUid('notif'),
            type: 'assignment',
            title: `Assigned to ${departmentName}`,
            message: `${id} auto-assigned with a ${slaHours}h resolution target.`,
            complaintId: id,
            departmentId,
            severity: ai.severity,
            read: false,
            createdAt: nowIso,
          });
        }
        if (duplicates.length > 0) {
          newNotifications.push({
            id: createUid('notif'),
            type: 'duplicate',
            title: `Possible duplicate flagged: ${id}`,
            message: `${duplicates[0].similarity}% similarity match with ${duplicates[0].complaintId}.`,
            complaintId: id,
            departmentId,
            severity: ai.severity,
            read: false,
            createdAt: nowIso,
          });
        }
      }

      const newLog = {
        id: createUid('log'),
        timestamp: nowIso,
        ruleId: 'auto_classify' as AutomationRuleId,
        ruleName: 'Intake Triage & Routing Pipeline',
        affectedComplaintIds: [id],
        summary: `Processed ${id}: ${category} / ${ai.severity} / Score ${ai.priorityScore} → ${departmentName}${duplicates.length > 0 ? ` (${duplicates.length} duplicate candidate(s))` : ''}.`,
        outcome: duplicates.length > 0 ? ('flagged' as const) : ('executed' as const),
      };

      setData((prev) => ({
        ...prev,
        complaints: [newComplaint, ...prev.complaints],
        notifications: [...newNotifications, ...prev.notifications].slice(0, 120),
        automationLogs: [newLog, ...prev.automationLogs].slice(0, 100),
        automationRules: prev.automationRules.map((r) => {
          if (r.id === 'auto_classify' && autoClassifyEnabled) {
            return { ...r, runCount: r.runCount + 1, lastRunAt: nowIso, lastAffectedCount: 1 };
          }
          if (r.id === 'auto_route' && autoRouteEnabled) {
            return { ...r, runCount: r.runCount + 1, lastRunAt: nowIso, lastAffectedCount: 1 };
          }
          if (r.id === 'duplicate_detect' && dupEnabled) {
            return {
              ...r,
              runCount: r.runCount + 1,
              lastRunAt: nowIso,
              lastAffectedCount: duplicates.length,
            };
          }
          if (r.id === 'auto_notify' && notifyEnabled) {
            return {
              ...r,
              runCount: r.runCount + 1,
              lastRunAt: nowIso,
              lastAffectedCount: newNotifications.length,
            };
          }
          return r;
        }),
        nextSequenceNumber: prev.nextSequenceNumber + 1,
      }));

      pushToast({
        tone: duplicates.length > 0 ? 'warning' : 'success',
        title: `Complaint ${id} submitted & analyzed`,
        detail: `${category} · ${ai.severity} · Assigned to ${departmentName}`,
      });

      return newComplaint;
    },
    [pushToast],
  );

  const updateComplaintStatus = useCallback(
    (id: string, status: ComplaintStatus, note?: string) => {
      const actor = sessionRef.current?.name ?? 'Administrator';
      const nowIso = new Date().toISOString();

      setData((prev) => {
        const target = prev.complaints.find((c) => c.id === id);
        if (!target) return prev;
        const fromStatus = target.status;
        if (fromStatus === status && !note) return prev;

        const isResolving = status === 'Resolved';
        const isReopening = fromStatus === 'Resolved' && status !== 'Resolved';

        const updated: Complaint = {
          ...target,
          status,
          updatedAt: nowIso,
          resolvedAt: isResolving ? nowIso : isReopening ? undefined : target.resolvedAt,
          timeline: [
            ...target.timeline,
            {
              id: createUid('tl'),
              timestamp: nowIso,
              actor,
              actorRole: 'admin',
              action: isReopening ? `Reopened → ${status}` : `Status updated to ${status}`,
              detail:
                note?.trim() || `Lifecycle moved from ${fromStatus} to ${status} by ${actor}.`,
              fromStatus,
              toStatus: status,
            },
          ],
          remarks: note?.trim()
            ? [
                ...target.remarks,
                {
                  id: createUid('rem'),
                  timestamp: nowIso,
                  author: actor,
                  department: target.departmentName,
                  text: note.trim(),
                },
              ]
            : target.remarks,
        };

        const notifications = [...prev.notifications];
        if (isResolving) {
          notifications.unshift({
            id: createUid('notif'),
            type: 'resolution',
            title: `Resolved: ${id}`,
            message: `${actor} resolved "${target.title}" in ${target.departmentName}.`,
            complaintId: id,
            departmentId: target.departmentId,
            severity: target.severity,
            read: false,
            createdAt: nowIso,
          });
        }

        return {
          ...prev,
          complaints: prev.complaints.map((c) => (c.id === id ? updated : c)),
          notifications: notifications.slice(0, 120),
        };
      });

      pushToast({
        tone: status === 'Resolved' ? 'success' : 'info',
        title: `${id} moved to ${status}`,
        detail: note?.trim() ? 'Remark added to audit timeline.' : undefined,
      });
    },
    [pushToast],
  );

  const assignDepartment = useCallback(
    (id: string, departmentId: DepartmentId, note?: string) => {
      const actor = sessionRef.current?.name ?? 'Administrator';
      const nowIso = new Date().toISOString();
      const departmentName = DEPARTMENT_NAME_BY_ID[departmentId];

      setData((prev) => {
        const target = prev.complaints.find((c) => c.id === id);
        if (!target) return prev;
        const prevDept = target.departmentName;
        const nextStatus: ComplaintStatus =
          target.status === 'Submitted' || target.status === 'AI Analyzed'
            ? 'Assigned'
            : target.status;

        const updated: Complaint = {
          ...target,
          departmentId,
          departmentName,
          status: nextStatus,
          updatedAt: nowIso,
          timeline: [
            ...target.timeline,
            {
              id: createUid('tl'),
              timestamp: nowIso,
              actor,
              actorRole: 'admin',
              action:
                prevDept === departmentName
                  ? `Confirmed assignment: ${departmentName}`
                  : `Reassigned to ${departmentName}`,
              detail: note?.trim() || `Transferred ownership from ${prevDept} to ${departmentName}.`,
              fromStatus: target.status,
              toStatus: nextStatus,
            },
          ],
        };

        const notif: AppNotification = {
          id: createUid('notif'),
          type: 'assignment',
          title: `${id} routed to ${departmentName}`,
          message: `${actor} assigned "${target.title}" to ${departmentName}.`,
          complaintId: id,
          departmentId,
          severity: target.severity,
          read: false,
          createdAt: nowIso,
        };

        return {
          ...prev,
          complaints: prev.complaints.map((c) => (c.id === id ? updated : c)),
          notifications: [notif, ...prev.notifications].slice(0, 120),
        };
      });

      pushToast({
        tone: 'success',
        title: `${id} assigned to ${departmentName}`,
      });
    },
    [pushToast],
  );

  const addRemark = useCallback(
    (id: string, text: string) => {
      const cleaned = text.trim();
      if (!cleaned) return;
      const actor = sessionRef.current?.name ?? 'Administrator';
      const nowIso = new Date().toISOString();

      setData((prev) => ({
        ...prev,
        complaints: prev.complaints.map((c) => {
          if (c.id !== id) return c;
          return {
            ...c,
            updatedAt: nowIso,
            remarks: [
              ...c.remarks,
              {
                id: createUid('rem'),
                timestamp: nowIso,
                author: actor,
                department: c.departmentName,
                text: cleaned,
              },
            ],
            timeline: [
              ...c.timeline,
              {
                id: createUid('tl'),
                timestamp: nowIso,
                actor,
                actorRole: 'admin',
                action: 'Administrator Remark',
                detail: cleaned,
              },
            ],
          };
        }),
      }));

      pushToast({ tone: 'success', title: `Remark added to ${id}` });
    },
    [pushToast],
  );

  const escalateComplaintManually = useCallback(
    (id: string, reason?: string) => {
      const actor = sessionRef.current?.name ?? 'Administrator';
      const nowIso = new Date().toISOString();

      setData((prev) => {
        const target = prev.complaints.find((c) => c.id === id);
        if (!target || target.status === 'Resolved') return prev;
        const overdueHrs = Math.max(
          0,
          (Date.now() - new Date(target.slaDeadline).getTime()) / 3600000,
        );
        const nextLevel = Math.min(
          3,
          Math.max(target.escalationLevel + 1, computeEscalationLevel(overdueHrs)),
        ) as 1 | 2 | 3;
        const boosted = Math.min(100, target.priorityScore + prev.aiConfig.escalationPriorityBoost);

        const updated: Complaint = {
          ...target,
          isEscalated: true,
          escalationLevel: nextLevel,
          escalatedAt: target.escalatedAt ?? nowIso,
          priorityScore: boosted,
          updatedAt: nowIso,
          timeline: [
            ...target.timeline,
            {
              id: createUid('tl'),
              timestamp: nowIso,
              actor,
              actorRole: 'admin',
              action: `Manually Escalated (Level ${nextLevel})`,
              detail:
                reason?.trim() ||
                `Escalated by ${actor}. Priority boosted from ${target.priorityScore} to ${boosted}/100.`,
            },
          ],
        };

        const notif: AppNotification = {
          id: createUid('notif'),
          type: 'escalation',
          title: `Manual Escalation L${nextLevel}: ${id}`,
          message: `${actor} escalated "${target.title}". Priority is now ${boosted}/100.`,
          complaintId: id,
          departmentId: target.departmentId,
          severity: target.severity,
          read: false,
          createdAt: nowIso,
        };

        return {
          ...prev,
          complaints: prev.complaints.map((c) => (c.id === id ? updated : c)),
          notifications: [notif, ...prev.notifications].slice(0, 120),
        };
      });

      pushToast({ tone: 'warning', title: `${id} escalated and priority boosted` });
    },
    [pushToast],
  );

  const overrideAIClassification = useCallback(
    (payload: AIOverridePayload) => {
      const actor = sessionRef.current?.name ?? 'Administrator';
      const nowIso = new Date().toISOString();

      setData((prev) => {
        const target = prev.complaints.find((c) => c.id === payload.complaintId);
        if (!target) return prev;
        const newDeptName = DEPARTMENT_NAME_BY_ID[payload.departmentId];
        const newSlaHours = prev.aiConfig.slaHoursBySeverity[payload.severity];
        const newDeadline = new Date(
          new Date(target.createdAt).getTime() + newSlaHours * 3600000,
        ).toISOString();

        const sevScoreMap: Record<SeverityLevel, number> = {
          Critical: 92,
          High: 76,
          Medium: 54,
          Low: 30,
        };
        const adjustedPriority = Math.min(
          100,
          Math.max(sevScoreMap[payload.severity], target.isEscalated ? 85 : sevScoreMap[payload.severity]),
        );

        const overrideRecord = {
          id: createUid('ovr'),
          complaintId: target.id,
          timestamp: nowIso,
          adminName: actor,
          previousCategory: target.category,
          newCategory: payload.category,
          previousSeverity: target.severity,
          newSeverity: payload.severity,
          previousDepartmentId: target.departmentId,
          newDepartmentId: payload.departmentId,
          reason: payload.reason.trim() || 'Manual administrator correction',
        };

        const updated: Complaint = {
          ...target,
          category: payload.category,
          severity: payload.severity,
          departmentId: payload.departmentId,
          departmentName: newDeptName,
          slaHours: newSlaHours,
          slaDeadline: newDeadline,
          priorityScore: adjustedPriority,
          aiOverridden: true,
          updatedAt: nowIso,
          timeline: [
            ...target.timeline,
            {
              id: createUid('tl'),
              timestamp: nowIso,
              actor,
              actorRole: 'admin',
              action: 'AI Classification Corrected',
              detail: `${target.category}/${target.severity} → ${payload.category}/${payload.severity} (${newDeptName}). Reason: ${overrideRecord.reason}`,
            },
          ],
        };

        const notif: AppNotification = {
          id: createUid('notif'),
          type: 'override',
          title: `AI override saved: ${target.id}`,
          message: `${actor} updated classification to ${payload.category} (${payload.severity}) → ${newDeptName}.`,
          complaintId: target.id,
          departmentId: payload.departmentId,
          severity: payload.severity,
          read: false,
          createdAt: nowIso,
        };

        return {
          ...prev,
          complaints: prev.complaints.map((c) => (c.id === target.id ? updated : c)),
          aiOverrides: [overrideRecord, ...prev.aiOverrides].slice(0, 100),
          notifications: [notif, ...prev.notifications].slice(0, 120),
        };
      });

      pushToast({
        tone: 'success',
        title: `AI classification updated for ${payload.complaintId}`,
        detail: 'Saved to override audit log.',
      });
    },
    [pushToast],
  );

  const dismissDuplicateMatch = useCallback(
    (complaintId: string, duplicateId: string) => {
      setData((prev) => ({
        ...prev,
        complaints: prev.complaints.map((c) => {
          if (c.id !== complaintId) return c;
          return {
            ...c,
            duplicateMatches: c.duplicateMatches.map((m) =>
              m.complaintId === duplicateId ? { ...m, dismissed: true } : m,
            ),
          };
        }),
      }));
      pushToast({ tone: 'info', title: `Duplicate alert dismissed (${duplicateId})` });
    },
    [pushToast],
  );

  const linkAsDuplicate = useCallback(
    (complaintId: string, primaryId: string) => {
      const actor = sessionRef.current?.name ?? 'Administrator';
      const nowIso = new Date().toISOString();
      setData((prev) => ({
        ...prev,
        complaints: prev.complaints.map((c) => {
          if (c.id !== complaintId) return c;
          return {
            ...c,
            linkedDuplicateOf: primaryId,
            updatedAt: nowIso,
            timeline: [
              ...c.timeline,
              {
                id: createUid('tl'),
                timestamp: nowIso,
                actor,
                actorRole: 'admin',
                action: `Linked to Primary Case ${primaryId}`,
                detail: `Confirmed duplicate overlap; consolidated tracking under ${primaryId}.`,
              },
            ],
          };
        }),
      }));
      pushToast({
        tone: 'success',
        title: `Linked ${complaintId} to ${primaryId}`,
      });
    },
    [pushToast],
  );

  const deleteComplaint = useCallback(
    (id: string) => {
      setData((prev) => ({
        ...prev,
        complaints: prev.complaints.filter((c) => c.id !== id),
        notifications: prev.notifications.filter((n) => n.complaintId !== id),
      }));
      pushToast({ tone: 'info', title: `Deleted complaint ${id}` });
    },
    [pushToast],
  );

  const toggleAutomationRule = useCallback(
    (ruleId: AutomationRuleId) => {
      setData((prev) => ({
        ...prev,
        automationRules: prev.automationRules.map((r) =>
          r.id === ruleId ? { ...r, enabled: !r.enabled } : r,
        ),
      }));
    },
    [],
  );

  const updateAIConfig = useCallback(
    (next: AIConfig) => {
      setData((prev) => ({
        ...prev,
        aiConfig: next,
      }));
      pushToast({
        tone: 'success',
        title: 'AI Engine configuration saved',
        detail: 'Updated weights, SLA targets, and keyword rules.',
      });
    },
    [pushToast],
  );

  const rescoreAllOpenComplaints = useCallback((): number => {
    const current = dataRef.current;
    const nowIso = new Date().toISOString();
    const nowMs = new Date(nowIso).getTime();
    let updatedCount = 0;

    const rescored = current.complaints.map((c) => {
      if (c.status === 'Resolved' || c.aiOverridden) return c;
      const ageHours = Math.max(0, (nowMs - new Date(c.createdAt).getTime()) / 3600000);
      const ai = analyzeComplaint(
        {
          title: c.title,
          description: c.description,
          location: c.location,
          ward: c.ward,
          citizenSelectedCategory: c.citizenSuggestedCategory,
          ageHours,
          isEscalated: c.isEscalated,
          escalationLevel: c.escalationLevel,
        },
        current.aiConfig,
        nowIso,
      );
      const slaDeadline = new Date(
        new Date(c.createdAt).getTime() + ai.estimatedResolutionHours * 3600000,
      ).toISOString();
      updatedCount += 1;
      return {
        ...c,
        category: ai.detectedCategory,
        severity: ai.severity,
        priorityScore: ai.priorityScore,
        departmentId: ai.departmentId,
        departmentName: ai.departmentName,
        slaHours: ai.estimatedResolutionHours,
        slaDeadline,
        aiAnalysis: ai,
      };
    });

    setData((prev) => {
      const rescoreLog: AutomationLogEntry = {
        id: createUid('log'),
        timestamp: nowIso,
        ruleId: 'auto_classify',
        ruleName: 'Full Open-Queue AI Re-score',
        affectedComplaintIds: rescored
          .filter((c) => c.status !== 'Resolved' && !c.aiOverridden)
          .map((c) => c.id),
        summary: `Re-evaluated ${updatedCount} open non-overridden complaint(s) using updated AI rules.`,
        outcome: 'executed',
      };
      return {
        ...prev,
        complaints: rescored,
        automationLogs: [rescoreLog, ...prev.automationLogs].slice(0, 100),
      };
    });

    pushToast({
      tone: 'success',
      title: `Re-scored ${updatedCount} open complaint(s)`,
      detail: 'Skipped resolved and manually overridden records.',
    });
    return updatedCount;
  }, [pushToast]);

  const updateSettings = useCallback((partial: Partial<AppSettings>) => {
    setData((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...partial },
    }));
  }, []);

  const markNotificationRead = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    }));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setData((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
    pushToast({ tone: 'info', title: 'All notifications marked read' });
  }, [pushToast]);

  const clearReadNotifications = useCallback(() => {
    setData((prev) => ({
      ...prev,
      notifications: prev.notifications.filter((n) => !n.read),
    }));
    pushToast({ tone: 'info', title: 'Cleared read notifications' });
  }, [pushToast]);

  const resetDemoData = useCallback(() => {
    const fresh = createSeedStore();
    setData(fresh);
    saveStoreData(fresh);
    pushToast({
      tone: 'success',
      title: 'Demo dataset restored',
      detail: `${fresh.complaints.length} seeded complaints loaded.`,
    });
  }, [pushToast]);

  const importBackupJson = useCallback(
    (jsonText: string): { ok: boolean; error?: string } => {
      const parsed = parseBackupJson(jsonText);
      if (!parsed.ok) {
        pushToast({ tone: 'error', title: 'Import failed', detail: parsed.error });
        return { ok: false, error: parsed.error };
      }
      setData(parsed.data);
      saveStoreData(parsed.data);
      pushToast({
        tone: 'success',
        title: 'Backup imported successfully',
        detail: `${parsed.data.complaints.length} complaint(s) restored.`,
      });
      return { ok: true };
    },
    [pushToast],
  );

  const unreadCount = useMemo(
    () => data.notifications.filter((n) => !n.read).length,
    [data.notifications],
  );

  const activeEscalationCount = useMemo(
    () => data.complaints.filter((c) => c.status !== 'Resolved' && c.isEscalated).length,
    [data.complaints],
  );

  const value = useMemo<CivicPulseContextValue>(
    () => ({
      data,
      session,
      toasts,
      unreadCount,
      activeEscalationCount,
      storageError,
      pushToast,
      dismissToast,
      login,
      logout,
      submitComplaint,
      updateComplaintStatus,
      assignDepartment,
      addRemark,
      escalateComplaintManually,
      overrideAIClassification,
      dismissDuplicateMatch,
      linkAsDuplicate,
      deleteComplaint,
      runSweep,
      toggleAutomationRule,
      updateAIConfig,
      rescoreAllOpenComplaints,
      updateSettings,
      markNotificationRead,
      markAllNotificationsRead,
      clearReadNotifications,
      resetDemoData,
      importBackupJson,
    }),
    [
      data,
      session,
      toasts,
      unreadCount,
      activeEscalationCount,
      storageError,
      pushToast,
      dismissToast,
      login,
      logout,
      submitComplaint,
      updateComplaintStatus,
      assignDepartment,
      addRemark,
      escalateComplaintManually,
      overrideAIClassification,
      dismissDuplicateMatch,
      linkAsDuplicate,
      deleteComplaint,
      runSweep,
      toggleAutomationRule,
      updateAIConfig,
      rescoreAllOpenComplaints,
      updateSettings,
      markNotificationRead,
      markAllNotificationsRead,
      clearReadNotifications,
      resetDemoData,
      importBackupJson,
    ],
  );

  return <CivicPulseContext.Provider value={value}>{children}</CivicPulseContext.Provider>;
}

export function useCivicPulse(): CivicPulseContextValue {
  const ctx = useContext(CivicPulseContext);
  if (!ctx) {
    throw new Error('useCivicPulse must be used within CivicPulseProvider');
  }
  return ctx;
}
