export type IssueCategory =
  | 'Road Damage'
  | 'Garbage'
  | 'Water Leakage'
  | 'Streetlights'
  | 'Drainage'
  | 'Public Sanitation';

export type SeverityLevel = 'Critical' | 'High' | 'Medium' | 'Low';

export type ComplaintStatus =
  | 'Submitted'
  | 'AI Analyzed'
  | 'Assigned'
  | 'In Progress'
  | 'Resolved';

export type DepartmentId =
  | 'roads'
  | 'sanitation'
  | 'water'
  | 'electrical'
  | 'drainage';

export type DepartmentName =
  | 'Roads & Infrastructure'
  | 'Sanitation Department'
  | 'Water Supply Department'
  | 'Electrical Department'
  | 'Public Health & Drainage';

export type SLAState = 'on_track' | 'at_risk' | 'overdue' | 'met' | 'breached';

export type UserRole = 'citizen' | 'admin';

export type ThemeMode = 'ivory' | 'charcoal';

export interface UserSession {
  id: string;
  role: UserRole;
  name: string;
  phone: string;
  ward: string;
  email?: string;
  departmentId?: DepartmentId;
  title?: string;
}

export interface PriorityFactorBreakdown {
  key: 'severity' | 'safetyRisk' | 'publicImpact' | 'complaintAge' | 'escalationBonus';
  label: string;
  rawScore: number;
  weight: number;
  contribution: number;
  explanation: string;
}

export interface CategoryScore {
  category: IssueCategory;
  rawScore: number;
  probability: number;
  matchedTerms: string[];
}

export interface AIAnalysisResult {
  detectedCategory: IssueCategory;
  citizenSelectedCategory?: IssueCategory;
  categoryOverriddenByAI: boolean;
  confidence: number;
  categoryScores: CategoryScore[];
  severity: SeverityLevel;
  severitySignals: string[];
  safetyRiskScore: number;
  publicImpactScore: number;
  estimatedAffectedPeople: string;
  priorityScore: number;
  priorityLabel: 'Critical' | 'High' | 'Medium' | 'Low';
  priorityBreakdown: PriorityFactorBreakdown[];
  departmentId: DepartmentId;
  departmentName: DepartmentName;
  recommendedAction: string;
  estimatedResolutionHours: number;
  reasoning: string[];
  matchedKeywords: string[];
  analyzedAt: string;
  engineVersion: string;
}

export interface DuplicateMatch {
  complaintId: string;
  title: string;
  ward: string;
  location: string;
  category: IssueCategory;
  status: ComplaintStatus;
  similarity: number;
  sharedKeywords: string[];
  sameWard: boolean;
  sameCategory: boolean;
  dismissed?: boolean;
}

export interface TimelineEvent {
  id: string;
  timestamp: string;
  actor: string;
  actorRole: 'citizen' | 'admin' | 'ai-engine' | 'automation';
  action: string;
  detail: string;
  fromStatus?: ComplaintStatus;
  toStatus?: ComplaintStatus;
}

export interface AdminRemark {
  id: string;
  timestamp: string;
  author: string;
  department?: DepartmentName;
  text: string;
}

export interface AIOverrideRecord {
  id: string;
  complaintId: string;
  timestamp: string;
  adminName: string;
  previousCategory: IssueCategory;
  newCategory: IssueCategory;
  previousSeverity: SeverityLevel;
  newSeverity: SeverityLevel;
  previousDepartmentId: DepartmentId;
  newDepartmentId: DepartmentId;
  reason: string;
}

export interface Complaint {
  id: string;
  citizenId: string;
  citizenName: string;
  contactNumber: string;
  title: string;
  description: string;
  category: IssueCategory;
  citizenSuggestedCategory?: IssueCategory;
  location: string;
  ward: string;
  imageDataUrl?: string;
  imageName?: string;
  status: ComplaintStatus;
  severity: SeverityLevel;
  priorityScore: number;
  departmentId: DepartmentId;
  departmentName: DepartmentName;
  createdAt: string;
  updatedAt: string;
  slaHours: number;
  slaDeadline: string;
  resolvedAt?: string;
  isEscalated: boolean;
  escalationLevel: 0 | 1 | 2 | 3;
  escalatedAt?: string;
  aiAnalysis: AIAnalysisResult;
  aiOverridden?: boolean;
  duplicateMatches: DuplicateMatch[];
  linkedDuplicateOf?: string;
  remarks: AdminRemark[];
  timeline: TimelineEvent[];
}

export interface ComplaintInput {
  citizenName: string;
  contactNumber: string;
  title: string;
  description: string;
  category?: IssueCategory | '';
  location: string;
  ward: string;
  imageDataUrl?: string;
  imageName?: string;
}

export type NotificationType =
  | 'submission'
  | 'assignment'
  | 'escalation'
  | 'resolution'
  | 'duplicate'
  | 'sla_warning'
  | 'override';

export interface AppNotification {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  complaintId?: string;
  departmentId?: DepartmentId;
  severity?: SeverityLevel;
  read: boolean;
  createdAt: string;
}

export type AutomationRuleId =
  | 'auto_classify'
  | 'auto_route'
  | 'priority_queue'
  | 'sla_monitor'
  | 'auto_escalate'
  | 'duplicate_detect'
  | 'smart_recommend'
  | 'auto_notify';

export interface AutomationRule {
  id: AutomationRuleId;
  name: string;
  description: string;
  enabled: boolean;
  runCount: number;
  lastRunAt?: string;
  lastAffectedCount: number;
}

export interface AutomationLogEntry {
  id: string;
  timestamp: string;
  ruleId: AutomationRuleId;
  ruleName: string;
  affectedComplaintIds: string[];
  summary: string;
  outcome: 'executed' | 'skipped' | 'flagged';
}

export interface PriorityWeights {
  severity: number;
  safetyRisk: number;
  publicImpact: number;
  complaintAge: number;
}

export interface CategoryKeywordRule {
  primary: string[];
  secondary: string[];
  phrases: string[];
  baseSafetyRisk: number;
}

export interface AIConfig {
  weights: PriorityWeights;
  slaHoursBySeverity: Record<SeverityLevel, number>;
  categoryRouting: Record<IssueCategory, DepartmentId>;
  categoryKeywords: Record<IssueCategory, CategoryKeywordRule>;
  duplicateThreshold: number;
  slaWarningPercent: number;
  escalationPriorityBoost: number;
  autoRunSweep: boolean;
}

export interface DepartmentMeta {
  id: DepartmentId;
  name: DepartmentName;
  shortName: string;
  leadOfficer: string;
  contactEmail: string;
  helpline: string;
  capacityTarget: number;
  categories: IssueCategory[];
  description: string;
}

export interface DepartmentMetrics {
  department: DepartmentMeta;
  assigned: number;
  pending: number;
  inProgress: number;
  resolved: number;
  overdue: number;
  criticalOpen: number;
  avgResolutionHours: number;
  slaCompliancePercent: number;
  performancePercent: number;
  utilizationPercent: number;
}

export interface SmartRecommendation {
  id: string;
  label: string;
  rationale: string;
  urgency: 'immediate' | 'soon' | 'routine';
  actionType:
    | 'escalate'
    | 'mark_in_progress'
    | 'assign_department'
    | 'resolve'
    | 'review_duplicate'
    | 'review_ai';
}

export interface CivicInsight {
  id: string;
  type: 'issue' | 'hotspot' | 'workload' | 'attention' | 'trend' | 'preventive';
  severity: 'critical' | 'warning' | 'positive' | 'info';
  title: string;
  metricValue: string;
  summary: string;
  evidenceIds: string[];
  recommendation: string;
}

export interface AppSettings {
  theme: ThemeMode;
  autoSweepIntervalSeconds: number;
  compactTables: boolean;
  defaultCitizenScope: 'mine' | 'city';
}

export interface CivicPulseStoreData {
  version: number;
  complaints: Complaint[];
  notifications: AppNotification[];
  automationRules: AutomationRule[];
  automationLogs: AutomationLogEntry[];
  aiConfig: AIConfig;
  aiOverrides: AIOverrideRecord[];
  settings: AppSettings;
  lastSweepAt: string;
  nextSequenceNumber: number;
}
