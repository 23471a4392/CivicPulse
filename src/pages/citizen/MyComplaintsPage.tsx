import { useMemo, useState } from 'react';
import { ArrowRight, FilePlus2, Search } from 'lucide-react';
import { PriorityBadge, SLAIndicator, SeverityBadge, StatusBadge } from '@/components/ui/Badges';
import { Button, Card, Input, Select } from '@/components/ui/Primitives';
import { EmptyState, PageHeader } from '@/components/ui/States';
import { COMPLAINT_STATUSES, ISSUE_CATEGORIES } from '@/config/constants';
import { useCivicPulse } from '@/context/StoreContext';
import { navigateTo } from '@/lib/router';
import { classNames, formatShortDate } from '@/utils/format';

export function MyComplaintsPage() {
  const { data, session } = useCivicPulse();
  const [scope, setScope] = useState<'mine' | 'city'>('mine');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const activeCitizenId = session?.role === 'citizen' ? session.id : 'cit-ananya';
  const activeCitizenName = session?.role === 'citizen' ? session.name : 'Ananya Reddy';

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.complaints
      .filter((c) => {
        if (
          scope === 'mine' &&
          c.citizenId !== activeCitizenId &&
          c.citizenName.toLowerCase() !== activeCitizenName.toLowerCase()
        ) {
          return false;
        }
        if (categoryFilter && c.category !== categoryFilter) return false;
        if (statusFilter && c.status !== statusFilter) return false;
        if (
          q &&
          !`${c.id} ${c.title} ${c.location} ${c.ward} ${c.departmentName}`
            .toLowerCase()
            .includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [data.complaints, scope, activeCitizenId, activeCitizenName, search, categoryFilter, statusFilter]);

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Complaint History"
        title="My Complaints"
        description="Browse submitted tickets, check department ownership, and jump straight to live lifecycle tracking."
        actions={
          <Button
            size="sm"
            leftIcon={<FilePlus2 className="h-3.5 w-3.5" />}
            onClick={() => navigateTo('/citizen/report')}
          >
            Report New Issue
          </Button>
        }
      />

      <Card padded={false}>
        <div className="flex flex-wrap items-center gap-2.5 border-b cp-divider p-3.5">
          <div className="inline-flex rounded-md border cp-divider bg-ivory-100 p-0.5 dark:bg-charcoal-900">
            <button
              type="button"
              onClick={() => setScope('mine')}
              className={classNames(
                'rounded px-2.5 py-1 text-xs font-semibold',
                scope === 'mine'
                  ? 'bg-charcoal-900 text-ivory-50 dark:bg-ivory-100 dark:text-charcoal-950'
                  : 'cp-text-muted',
              )}
            >
              Mine
            </button>
            <button
              type="button"
              onClick={() => setScope('city')}
              className={classNames(
                'rounded px-2.5 py-1 text-xs font-semibold',
                scope === 'city'
                  ? 'bg-charcoal-900 text-ivory-50 dark:bg-ivory-100 dark:text-charcoal-950'
                  : 'cp-text-muted',
              )}
            >
              All City
            </button>
          </div>

          <div className="relative flex-1 min-w-[200px]">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 cp-text-muted" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search ID, title, ward, or location..."
              className="pl-8"
            />
          </div>

          <Select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="w-auto min-w-[150px]"
          >
            <option value="">All Categories</option>
            {ISSUE_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </Select>

          <Select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-auto min-w-[140px]"
          >
            <option value="">All Statuses</option>
            {COMPLAINT_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </Select>
        </div>

        {filtered.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={<Search className="h-5 w-5" />}
              title="No matching complaints"
              description="Try clearing filters, switching to All City, or submitting a new civic issue."
              action={
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setSearch('');
                      setCategoryFilter('');
                      setStatusFilter('');
                      setScope('city');
                    }}
                  >
                    Show All City
                  </Button>
                  <Button size="sm" onClick={() => navigateTo('/citizen/report')}>
                    Report Issue
                  </Button>
                </div>
              }
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-left text-xs">
              <thead className="border-b cp-divider bg-ivory-200/50 text-[10.5px] uppercase tracking-wide cp-text-muted dark:bg-charcoal-850">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">Ticket</th>
                  <th className="px-4 py-2.5 font-semibold">Issue</th>
                  <th className="px-4 py-2.5 font-semibold">Department</th>
                  <th className="px-4 py-2.5 font-semibold">Severity</th>
                  <th className="px-4 py-2.5 font-semibold">Priority</th>
                  <th className="px-4 py-2.5 font-semibold">Status</th>
                  <th className="px-4 py-2.5 font-semibold">SLA</th>
                  <th className="px-4 py-2.5 font-semibold text-right">Track</th>
                </tr>
              </thead>
              <tbody className="divide-y cp-divider">
                {filtered.map((c) => (
                  <tr
                    key={c.id}
                    onClick={() => navigateTo(`/citizen/track/${c.id}`)}
                    className="cursor-pointer transition-colors hover:bg-ivory-200/40 dark:hover:bg-charcoal-850/70"
                  >
                    <td className="px-4 py-3 font-mono font-semibold cp-text-primary whitespace-nowrap">
                      {c.id}
                      <div className="text-[10px] font-normal cp-text-muted">
                        {formatShortDate(c.createdAt)}
                      </div>
                    </td>
                    <td className="px-4 py-3 max-w-[260px]">
                      <p className="truncate font-semibold cp-text-primary">{c.title}</p>
                      <p className="truncate text-[11px] cp-text-muted">
                        {c.category} · {c.ward}
                      </p>
                    </td>
                    <td className="px-4 py-3 cp-text-secondary whitespace-nowrap">
                      {c.departmentName}
                    </td>
                    <td className="px-4 py-3">
                      <SeverityBadge severity={c.severity} />
                    </td>
                    <td className="px-4 py-3">
                      <PriorityBadge score={c.priorityScore} />
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={c.status} />
                    </td>
                    <td className="px-4 py-3">
                      <SLAIndicator complaint={c} warningPercent={data.aiConfig.slaWarningPercent} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-400">
                        Details <ArrowRight className="h-3 w-3" />
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
