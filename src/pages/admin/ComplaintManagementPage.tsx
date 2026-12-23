import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpDown,
  Copy,
  Download,
  RotateCcw,
  Search,
} from 'lucide-react';
import { ComplaintDetailDrawer } from '@/components/admin/ComplaintDetailDrawer';
import { PriorityBadge, SLAIndicator, SeverityBadge, StatusBadge } from '@/components/ui/Badges';
import { Button, Card, Input, Select } from '@/components/ui/Primitives';
import { EmptyState, PageHeader } from '@/components/ui/States';
import {
  COMPLAINT_STATUSES,
  DEPARTMENTS,
  ISSUE_CATEGORIES,
  SEVERITY_LEVELS,
} from '@/config/constants';
import { useCivicPulse } from '@/context/StoreContext';
import {
  classNames,
  exportComplaintsToCsv,
  formatShortDate,
  getSLAInfo,
  severityRank,
} from '@/utils/format';

type SortKey = 'priority_desc' | 'created_desc' | 'sla_asc' | 'severity_desc';

export function ComplaintManagementPage({
  query,
}: {
  query: Record<string, string>;
}) {
  const { data, pushToast } = useCivicPulse();
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState(query.category ?? '');
  const [deptFilter, setDeptFilter] = useState(query.dept ?? '');
  const [severityFilter, setSeverityFilter] = useState(query.severity ?? '');
  const [statusFilter, setStatusFilter] = useState(query.status ?? '');
  const [specialFilter, setSpecialFilter] = useState(query.filter ?? '');
  const [sortBy, setSortBy] = useState<SortKey>('priority_desc');
  const [selectedId, setSelectedId] = useState<string | null>(query.open ?? null);

  useEffect(() => {
    if (query.open) setSelectedId(query.open);
    if (query.category !== undefined) setCategoryFilter(query.category);
    if (query.dept !== undefined) setDeptFilter(query.dept);
    if (query.severity !== undefined) setSeverityFilter(query.severity);
    if (query.status !== undefined) setStatusFilter(query.status);
    if (query.filter !== undefined) setSpecialFilter(query.filter);
  }, [query.open, query.category, query.dept, query.severity, query.status, query.filter]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = data.complaints.filter((c) => {
      if (categoryFilter && c.category !== categoryFilter) return false;
      if (deptFilter && c.departmentId !== deptFilter) return false;
      if (severityFilter && c.severity !== severityFilter) return false;
      if (statusFilter && c.status !== statusFilter) return false;
      if (specialFilter === 'overdue') {
        if (
          c.status === 'Resolved' ||
          getSLAInfo(c, data.aiConfig.slaWarningPercent).state !== 'overdue'
        ) {
          return false;
        }
      }
      if (specialFilter === 'duplicates') {
        if (!c.duplicateMatches.some((m) => !m.dismissed)) return false;
      }
      if (specialFilter === 'new') {
        if (c.status !== 'Submitted' && c.status !== 'AI Analyzed') return false;
      }
      if (
        q &&
        !`${c.id} ${c.title} ${c.citizenName} ${c.location} ${c.ward} ${c.departmentName} ${c.category}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      return true;
    });

    list.sort((a, b) => {
      switch (sortBy) {
        case 'priority_desc':
          return b.priorityScore - a.priorityScore;
        case 'created_desc':
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        case 'sla_asc':
          return new Date(a.slaDeadline).getTime() - new Date(b.slaDeadline).getTime();
        case 'severity_desc':
          return severityRank(b.severity) - severityRank(a.severity) || b.priorityScore - a.priorityScore;
      }
    });
    return list;
  }, [
    data.complaints,
    data.aiConfig.slaWarningPercent,
    search,
    categoryFilter,
    deptFilter,
    severityFilter,
    statusFilter,
    specialFilter,
    sortBy,
  ]);

  const hasFilters = Boolean(
    search || categoryFilter || deptFilter || severityFilter || statusFilter || specialFilter,
  );

  const clearAll = () => {
    setSearch('');
    setCategoryFilter('');
    setDeptFilter('');
    setSeverityFilter('');
    setStatusFilter('');
    setSpecialFilter('');
  };

  const selectedComplaint = selectedId
    ? data.complaints.find((c) => c.id === selectedId) ?? null
    : null;

  const cellPad = data.settings.compactTables ? 'px-3 py-2' : 'px-4 py-3';

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Operational Queue"
        title="Complaint Management"
        description="Search, filter, prioritize, assign departments, override AI classifications, add remarks, and track full audit timelines."
        actions={
          <Button
            size="sm"
            variant="outline"
            leftIcon={<Download className="h-3.5 w-3.5" />}
            onClick={() => {
              exportComplaintsToCsv(filtered);
              pushToast({
                tone: 'success',
                title: `Exported ${filtered.length} complaint(s) to CSV`,
              });
            }}
          >
            Export CSV ({filtered.length})
          </Button>
        }
      />

      <Card padded={false}>
        {/* Filter Toolbar */}
        <div className="border-b cp-divider p-3.5 space-y-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 cp-text-muted" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search ID, title, citizen, ward, department..."
                className="pl-8"
              />
            </div>

            <Select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="w-auto min-w-[140px]"
              aria-label="Filter by category"
            >
              <option value="">All Categories</option>
              {ISSUE_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </Select>

            <Select
              value={deptFilter}
              onChange={(e) => setDeptFilter(e.target.value)}
              className="w-auto min-w-[155px]"
              aria-label="Filter by department"
            >
              <option value="">All Departments</option>
              {DEPARTMENTS.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.shortName}
                </option>
              ))}
            </Select>

            <Select
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value)}
              className="w-auto min-w-[125px]"
              aria-label="Filter by severity"
            >
              <option value="">All Severities</option>
              {SEVERITY_LEVELS.map((sev) => (
                <option key={sev} value={sev}>
                  {sev}
                </option>
              ))}
            </Select>

            <Select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-auto min-w-[130px]"
              aria-label="Filter by status"
            >
              <option value="">All Statuses</option>
              {COMPLAINT_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </Select>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                ['', 'All'],
                ['overdue', 'Overdue / Escalated'],
                ['duplicates', 'Duplicate Flagged'],
                ['new', 'New Intake'],
              ].map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setSpecialFilter(val)}
                  className={classNames(
                    'rounded border px-2.5 py-1 text-[11px] font-semibold transition-colors',
                    specialFilter === val
                      ? 'border-charcoal-900 bg-charcoal-900 text-ivory-50 dark:border-ivory-100 dark:bg-ivory-100 dark:text-charcoal-950'
                      : 'cp-divider bg-ivory-100 cp-text-secondary hover:cp-text-primary dark:bg-charcoal-850',
                  )}
                >
                  {label}
                </button>
              ))}
              {hasFilters && (
                <button
                  type="button"
                  onClick={clearAll}
                  className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-ember-700 hover:underline dark:text-ember-400"
                >
                  <RotateCcw className="h-3 w-3" /> Reset filters
                </button>
              )}
            </div>

            <div className="flex items-center gap-2 text-xs cp-text-muted">
              <ArrowUpDown className="h-3.5 w-3.5" />
              <Select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortKey)}
                className="h-8 w-auto text-xs"
                aria-label="Sort complaints"
              >
                <option value="priority_desc">Sort: Priority Score (High → Low)</option>
                <option value="severity_desc">Sort: Severity (Critical → Low)</option>
                <option value="sla_asc">Sort: SLA Deadline (Soonest)</option>
                <option value="created_desc">Sort: Newest Submitted</option>
              </Select>
            </div>
          </div>
        </div>

        {/* Table */}
        {filtered.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={<Search className="h-5 w-5" />}
              title="No complaints match current filters"
              description="Reset one or more filters to view active municipal complaints."
              action={
                <Button size="sm" variant="outline" onClick={clearAll}>
                  Clear Filters
                </Button>
              }
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[960px] text-left text-xs">
              <thead className="border-b cp-divider bg-ivory-200/50 text-[10.5px] uppercase tracking-wide cp-text-muted dark:bg-charcoal-850">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">Ticket</th>
                  <th className="px-4 py-2.5 font-semibold">Issue &amp; Location</th>
                  <th className="px-4 py-2.5 font-semibold">Category</th>
                  <th className="px-4 py-2.5 font-semibold">Department</th>
                  <th className="px-4 py-2.5 font-semibold">Severity</th>
                  <th className="px-4 py-2.5 font-semibold">Priority</th>
                  <th className="px-4 py-2.5 font-semibold">Status</th>
                  <th className="px-4 py-2.5 font-semibold">SLA State</th>
                  <th className="px-4 py-2.5 font-semibold text-right">Flags</th>
                </tr>
              </thead>
              <tbody className="divide-y cp-divider">
                {filtered.map((c) => {
                  const dupCount = c.duplicateMatches.filter((m) => !m.dismissed).length;
                  return (
                    <tr
                      key={c.id}
                      onClick={() => setSelectedId(c.id)}
                      className="cursor-pointer transition-colors hover:bg-ivory-200/45 dark:hover:bg-charcoal-850"
                    >
                      <td className={classNames(cellPad, 'font-mono font-semibold cp-text-primary whitespace-nowrap')}>
                        {c.id}
                        <div className="text-[10px] font-normal cp-text-muted">
                          {formatShortDate(c.createdAt)}
                        </div>
                      </td>
                      <td className={classNames(cellPad, 'max-w-[270px]')}>
                        <p className="truncate font-semibold cp-text-primary">{c.title}</p>
                        <p className="truncate text-[10.5px] cp-text-muted">
                          {c.citizenName} · {c.ward}
                        </p>
                      </td>
                      <td className={classNames(cellPad, 'cp-text-secondary whitespace-nowrap')}>
                        {c.category}
                      </td>
                      <td className={classNames(cellPad, 'cp-text-secondary whitespace-nowrap')}>
                        {c.departmentName}
                      </td>
                      <td className={cellPad}>
                        <SeverityBadge severity={c.severity} />
                      </td>
                      <td className={cellPad}>
                        <PriorityBadge score={c.priorityScore} />
                      </td>
                      <td className={cellPad}>
                        <StatusBadge status={c.status} />
                      </td>
                      <td className={cellPad}>
                        <SLAIndicator
                          complaint={c}
                          warningPercent={data.aiConfig.slaWarningPercent}
                        />
                      </td>
                      <td className={classNames(cellPad, 'text-right whitespace-nowrap')}>
                        <div className="inline-flex items-center justify-end gap-1">
                          {c.isEscalated && c.status !== 'Resolved' && (
                            <span
                              title={`Escalated Level ${c.escalationLevel}`}
                              className="inline-flex items-center gap-0.5 rounded bg-brick-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-brick-700"
                            >
                              <AlertTriangle className="h-2.5 w-2.5" />L{c.escalationLevel}
                            </span>
                          )}
                          {dupCount > 0 && (
                            <span
                              title={`${dupCount} potential duplicate match(es)`}
                              className="inline-flex items-center gap-0.5 rounded bg-ember-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-ember-900"
                            >
                              <Copy className="h-2.5 w-2.5" />
                              {dupCount}
                            </span>
                          )}
                          {c.aiOverridden && (
                            <span className="rounded bg-emerald-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-emerald-800">
                              OVR
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex items-center justify-between border-t cp-divider px-4 py-2.5 text-[11px] cp-text-muted">
          <span>
            Showing <strong className="cp-text-primary">{filtered.length}</strong> of{' '}
            {data.complaints.length} complaints
          </span>
          <span>Click any row to open full operational drawer</span>
        </div>
      </Card>

      <ComplaintDetailDrawer
        complaint={selectedComplaint}
        onClose={() => setSelectedId(null)}
        onOpenComplaint={(id) => setSelectedId(id)}
      />
    </div>
  );
}
