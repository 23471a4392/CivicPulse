import type { Complaint, SLAState, SeverityLevel } from '@/types';

export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatShortDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
  }).format(date);
}

export function formatRelativeTime(iso: string, nowMs: number = Date.now()): string {
  const ts = new Date(iso).getTime();
  if (Number.isNaN(ts)) return '—';
  const diffSec = Math.round((nowMs - ts) / 1000);
  if (diffSec < 60) return 'just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 30) return `${diffDay}d ago`;
  return formatShortDate(iso);
}

export function formatDurationHours(hours: number): string {
  if (!Number.isFinite(hours) || hours < 0) return '—';
  if (hours < 1) return `${Math.max(1, Math.round(hours * 60))}m`;
  if (hours < 48) return `${hours.toFixed(1)}h`;
  const days = Math.floor(hours / 24);
  const rem = Math.round(hours % 24);
  return rem > 0 ? `${days}d ${rem}h` : `${days}d`;
}

export function getSLAInfo(
  complaint: Pick<Complaint, 'createdAt' | 'slaDeadline' | 'status' | 'resolvedAt'>,
  warningPercent = 75,
  nowMs: number = Date.now(),
): {
  state: SLAState;
  label: string;
  remainingMs: number;
  elapsedPercent: number;
} {
  const start = new Date(complaint.createdAt).getTime();
  const deadline = new Date(complaint.slaDeadline).getTime();
  const total = Math.max(1, deadline - start);

  if (complaint.status === 'Resolved') {
    const resolvedTs = complaint.resolvedAt ? new Date(complaint.resolvedAt).getTime() : nowMs;
    const diffMs = deadline - resolvedTs;
    const elapsedPercent = Math.min(100, Math.max(0, Math.round(((resolvedTs - start) / total) * 100)));
    if (diffMs >= 0) {
      return {
        state: 'met',
        label: 'Met SLA',
        remainingMs: diffMs,
        elapsedPercent,
      };
    }
    return {
      state: 'breached',
      label: `Late ${formatDurationHours(Math.abs(diffMs) / 3600000)}`,
      remainingMs: diffMs,
      elapsedPercent: 100,
    };
  }

  const remainingMs = deadline - nowMs;
  const elapsedPercent = Math.max(0, Math.round(((nowMs - start) / total) * 100));

  if (remainingMs < 0) {
    return {
      state: 'overdue',
      label: `Overdue ${formatDurationHours(Math.abs(remainingMs) / 3600000)}`,
      remainingMs,
      elapsedPercent: Math.min(250, elapsedPercent),
    };
  }

  if (elapsedPercent >= warningPercent) {
    return {
      state: 'at_risk',
      label: `${formatDurationHours(remainingMs / 3600000)} left`,
      remainingMs,
      elapsedPercent,
    };
  }

  return {
    state: 'on_track',
    label: `${formatDurationHours(remainingMs / 3600000)} left`,
    remainingMs,
    elapsedPercent,
  };
}

export function severityRank(severity: SeverityLevel): number {
  switch (severity) {
    case 'Critical':
      return 4;
    case 'High':
      return 3;
    case 'Medium':
      return 2;
    case 'Low':
      return 1;
  }
}

export function createComplaintId(sequenceNumber: number, date = new Date()): string {
  const year = date.getFullYear();
  return `CP-${year}-${String(sequenceNumber).padStart(4, '0')}`;
}

export function createUid(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now().toString(36)}-${rand}`;
}

export function escapeCsvCell(value: string | number | boolean | undefined): string {
  const raw = String(value ?? '');
  const safe = raw.replace(/"/g, '""');
  return `"${safe}"`;
}

export function downloadTextFile(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportComplaintsToCsv(complaints: Complaint[], filename = 'civicpulse-complaints.csv'): void {
  const headers = [
    'ID',
    'Title',
    'Category',
    'Severity',
    'Priority Score',
    'Status',
    'Department',
    'Ward',
    'Location',
    'Citizen Name',
    'Contact',
    'Escalated',
    'SLA Deadline',
    'Created At',
    'Resolved At',
  ];
  const rows = complaints.map((c) =>
    [
      c.id,
      c.title,
      c.category,
      c.severity,
      c.priorityScore,
      c.status,
      c.departmentName,
      c.ward,
      c.location,
      c.citizenName,
      c.contactNumber,
      c.isEscalated ? `Yes (L${c.escalationLevel})` : 'No',
      c.slaDeadline,
      c.createdAt,
      c.resolvedAt ?? '',
    ]
      .map(escapeCsvCell)
      .join(','),
  );
  downloadTextFile(filename, [headers.join(','), ...rows].join('\n'), 'text/csv;charset=utf-8;');
}

export function classNames(...values: Array<string | false | null | undefined>): string {
  return values.filter(Boolean).join(' ');
}

export function getShortWardLabel(ward: string): string {
  const parts = ward.split(' - ');
  return parts.length > 1 ? `${parts[0]}` : ward;
}

export function getWardAreaName(ward: string): string {
  const parts = ward.split(' - ');
  return parts.length > 1 ? parts[1] : ward;
}
