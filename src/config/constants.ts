import type {
  AutomationRule,
  ComplaintStatus,
  DepartmentId,
  DepartmentMeta,
  DepartmentName,
  IssueCategory,
  SeverityLevel,
  UserSession,
} from '@/types';

export const STORE_VERSION = 1;
export const STORAGE_KEY = 'civicpulse_store_v1';
export const SESSION_STORAGE_KEY = 'civicpulse_session_v1';

export const ISSUE_CATEGORIES: IssueCategory[] = [
  'Road Damage',
  'Garbage',
  'Water Leakage',
  'Streetlights',
  'Drainage',
  'Public Sanitation',
];

export const SEVERITY_LEVELS: SeverityLevel[] = ['Critical', 'High', 'Medium', 'Low'];

export const COMPLAINT_STATUSES: ComplaintStatus[] = [
  'Submitted',
  'AI Analyzed',
  'Assigned',
  'In Progress',
  'Resolved',
];

export const DEPARTMENTS: DepartmentMeta[] = [
  {
    id: 'roads',
    name: 'Roads & Infrastructure',
    shortName: 'Roads',
    leadOfficer: 'Eng. Kavitha Rao',
    contactEmail: 'roads@civicpulse.gov.demo',
    helpline: '1800-120-4401',
    capacityTarget: 10,
    categories: ['Road Damage'],
    description: 'Maintains arterial roads, potholes, footpaths, speed breakers, and surface resurfacing.',
  },
  {
    id: 'sanitation',
    name: 'Sanitation Department',
    shortName: 'Sanitation',
    leadOfficer: 'Rajeshwari Iyer',
    contactEmail: 'sanitation@civicpulse.gov.demo',
    helpline: '1800-120-4402',
    capacityTarget: 12,
    categories: ['Garbage', 'Public Sanitation'],
    description: 'Manages solid waste collection, overflowing bins, public restrooms, and market hygiene.',
  },
  {
    id: 'water',
    name: 'Water Supply Department',
    shortName: 'Water Supply',
    leadOfficer: 'Suresh Menon',
    contactEmail: 'water@civicpulse.gov.demo',
    helpline: '1800-120-4403',
    capacityTarget: 8,
    categories: ['Water Leakage'],
    description: 'Operates distribution mains, valve repairs, contamination checks, and pressure restoration.',
  },
  {
    id: 'electrical',
    name: 'Electrical Department',
    shortName: 'Electrical',
    leadOfficer: 'Arvind Chatterjee',
    contactEmail: 'electrical@civicpulse.gov.demo',
    helpline: '1800-120-4404',
    capacityTarget: 8,
    categories: ['Streetlights'],
    description: 'Maintains LED streetlights, feeder pillars, timer panels, and dark-spot safety audits.',
  },
  {
    id: 'drainage',
    name: 'Public Health & Drainage',
    shortName: 'Drainage',
    leadOfficer: 'Dr. Farhan Siddiqui',
    contactEmail: 'drainage@civicpulse.gov.demo',
    helpline: '1800-120-4405',
    capacityTarget: 9,
    categories: ['Drainage'],
    description: 'Handles stormwater drains, sewage lines, manhole safety, desilting, and vector control.',
  },
];

export const DEPARTMENT_BY_ID: Record<DepartmentId, DepartmentMeta> = DEPARTMENTS.reduce(
  (acc, dept) => {
    acc[dept.id] = dept;
    return acc;
  },
  {} as Record<DepartmentId, DepartmentMeta>,
);

export const DEPARTMENT_NAME_BY_ID: Record<DepartmentId, DepartmentName> = DEPARTMENTS.reduce(
  (acc, dept) => {
    acc[dept.id] = dept.name;
    return acc;
  },
  {} as Record<DepartmentId, DepartmentName>,
);

export const DEFAULT_CATEGORY_ROUTING: Record<IssueCategory, DepartmentId> = {
  'Road Damage': 'roads',
  Garbage: 'sanitation',
  'Water Leakage': 'water',
  Streetlights: 'electrical',
  Drainage: 'drainage',
  'Public Sanitation': 'sanitation',
};

export const DEFAULT_SLA_HOURS: Record<SeverityLevel, number> = {
  Critical: 12,
  High: 24,
  Medium: 72,
  Low: 120,
};

export const WARDS: string[] = [
  'Ward 1 - Central Market',
  'Ward 2 - Station Road',
  'Ward 3 - Greenfield Colony',
  'Ward 4 - Lakeview East',
  'Ward 5 - Nehru Nagar',
  'Ward 6 - Industrial Estate',
  'Ward 7 - Old Town Square',
  'Ward 8 - University Enclave',
  'Ward 9 - Riverfront West',
  'Ward 10 - Civic Center',
  'Ward 11 - Hillside Avenue',
  'Ward 12 - Tech Park Corridor',
];

export const CATEGORY_SHORT_DESC: Record<IssueCategory, string> = {
  'Road Damage': 'Potholes, cracked asphalt, sinkholes, and damaged footpaths.',
  Garbage: 'Overflowing community bins, illegal dumping, and missed pickups.',
  'Water Leakage': 'Burst mains, valve leaks, water wastage, and supply contamination.',
  Streetlights: 'Outages, flickering poles, exposed wiring, and unlit intersections.',
  Drainage: 'Blocked stormwater drains, open manholes, and sewage backups.',
  'Public Sanitation': 'Public toilet upkeep, market hygiene, and stagnant waste zones.',
};

export const CATEGORY_CHART_COLORS: Record<IssueCategory, string> = {
  'Road Damage': '#1E7A5F',
  Garbage: '#C96A32',
  'Water Leakage': '#4F665B',
  Streetlights: '#B88B3B',
  Drainage: '#A63D34',
  'Public Sanitation': '#6E7D6F',
};

export const SEVERITY_CHART_COLORS: Record<SeverityLevel, string> = {
  Critical: '#A63D34',
  High: '#C96A32',
  Medium: '#B88B3B',
  Low: '#1E7A5F',
};

export const DEFAULT_AUTOMATION_RULES: AutomationRule[] = [
  {
    id: 'auto_classify',
    name: 'Automatic Complaint Classification',
    description:
      'Runs the rule-based NLP tokenizer, keyword scorer, and severity classifier on every incoming report.',
    enabled: true,
    runCount: 30,
    lastAffectedCount: 30,
  },
  {
    id: 'auto_route',
    name: 'Automatic Department Assignment',
    description:
      'Maps detected categories directly to the responsible municipal department and lead officer.',
    enabled: true,
    runCount: 30,
    lastAffectedCount: 30,
  },
  {
    id: 'priority_queue',
    name: 'Priority-Based Processing Queue',
    description:
      'Continuously orders open queues using weighted severity, safety risk, public impact, and complaint age.',
    enabled: true,
    runCount: 18,
    lastAffectedCount: 20,
  },
  {
    id: 'sla_monitor',
    name: 'SLA Threshold Monitoring',
    description:
      'Flags open complaints approaching their resolution deadline and emits proactive warning alerts.',
    enabled: true,
    runCount: 14,
    lastAffectedCount: 4,
  },
  {
    id: 'auto_escalate',
    name: 'Automatic Overdue Escalation',
    description:
      'Marks overdue complaints as escalated, raises escalation level (1–3), boosts priority score, and logs alerts.',
    enabled: true,
    runCount: 12,
    lastAffectedCount: 5,
  },
  {
    id: 'duplicate_detect',
    name: 'Duplicate Complaint Detection',
    description:
      'Cross-checks keywords, category, ward, and location tokens to flag overlapping reports for consolidation.',
    enabled: true,
    runCount: 30,
    lastAffectedCount: 6,
  },
  {
    id: 'smart_recommend',
    name: 'Smart Action Recommendations',
    description:
      'Synthesizes contextual next-best actions for administrators based on severity, SLA state, and duplicates.',
    enabled: true,
    runCount: 24,
    lastAffectedCount: 20,
  },
  {
    id: 'auto_notify',
    name: 'Automated Notification Dispatch',
    description:
      'Creates structured in-app notifications on submission, assignment, SLA risk, escalation, and resolution.',
    enabled: true,
    runCount: 42,
    lastAffectedCount: 42,
  },
];

export const DEMO_USERS: UserSession[] = [
  {
    id: 'cit-ananya',
    role: 'citizen',
    name: 'Ananya Reddy',
    phone: '9876543210',
    ward: 'Ward 2 - Station Road',
    email: 'ananya.reddy@citizen.demo',
  },
  {
    id: 'cit-rohan',
    role: 'citizen',
    name: 'Rohan Kulkarni',
    phone: '9822014455',
    ward: 'Ward 4 - Lakeview East',
    email: 'rohan.k@citizen.demo',
  },
  {
    id: 'cit-meera',
    role: 'citizen',
    name: 'Meera Nair',
    phone: '9845123490',
    ward: 'Ward 1 - Central Market',
    email: 'meera.nair@citizen.demo',
  },
  {
    id: 'adm-director',
    role: 'admin',
    name: 'Vikram Deshmukh',
    phone: '9800100100',
    ward: 'Ward 10 - Civic Center',
    email: 'director@civicpulse.gov.demo',
    title: 'Municipal Operations Director',
  },
  {
    id: 'adm-roads',
    role: 'admin',
    name: 'Eng. Kavitha Rao',
    phone: '9800100101',
    ward: 'Ward 10 - Civic Center',
    email: 'roads@civicpulse.gov.demo',
    departmentId: 'roads',
    title: 'Lead — Roads & Infrastructure',
  },
];
