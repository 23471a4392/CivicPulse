import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  Area,
  AreaChart,
} from 'recharts';
import {
  CATEGORY_CHART_COLORS,
  ISSUE_CATEGORIES,
  SEVERITY_CHART_COLORS,
  SEVERITY_LEVELS,
} from '@/config/constants';
import { useCivicPulse } from '@/context/StoreContext';
import { buildWeeklyTrendData, computeDepartmentMetrics } from '@/services/insightsEngine';
import { getShortWardLabel } from '@/utils/format';
import type { Complaint } from '@/types';

function useChartTheme() {
  const { data } = useCivicPulse();
  const dark = data.settings.theme === 'charcoal';
  return {
    grid: dark ? '#353C38' : '#E3DDD0',
    axis: dark ? '#98A099' : '#636962',
    tooltipBg: dark ? '#1C1F1D' : '#1C1F1D',
    tooltipText: '#F3EFE6',
    tooltipBorder: '#353C38',
  };
}

function ChartTooltipStyle(t: ReturnType<typeof useChartTheme>) {
  return {
    backgroundColor: t.tooltipBg,
    border: `1px solid ${t.tooltipBorder}`,
    borderRadius: '6px',
    color: t.tooltipText,
    fontSize: '12px',
    padding: '8px 10px',
  };
}

export function CategoryDistributionChart({ complaints }: { complaints: Complaint[] }) {
  const t = useChartTheme();
  const chartData = ISSUE_CATEGORIES.map((category) => ({
    name: category,
    count: complaints.filter((c) => c.category === category).length,
    color: CATEGORY_CHART_COLORS[category],
  })).sort((a, b) => b.count - a.count);

  return (
    <div className="h-[260px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chartData} layout="vertical" margin={{ top: 4, right: 16, left: 10, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={t.grid} horizontal={false} />
          <XAxis type="number" allowDecimals={false} tick={{ fill: t.axis, fontSize: 11 }} />
          <YAxis
            dataKey="name"
            type="category"
            width={116}
            tick={{ fill: t.axis, fontSize: 11 }}
          />
          <Tooltip contentStyle={ChartTooltipStyle(t)} itemStyle={{ color: '#F3EFE6' }} />
          <Bar dataKey="count" name="Complaints" radius={[0, 4, 4, 0]} maxBarSize={22}>
            {chartData.map((entry) => (
              <Cell key={entry.name} fill={entry.color} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function SeverityDistributionChart({ complaints }: { complaints: Complaint[] }) {
  const t = useChartTheme();
  const chartData = SEVERITY_LEVELS.map((severity) => ({
    name: severity,
    value: complaints.filter((c) => c.severity === severity).length,
    color: SEVERITY_CHART_COLORS[severity],
  })).filter((d) => d.value > 0);

  return (
    <div className="h-[260px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={chartData}
            dataKey="value"
            nameKey="name"
            cx="50%"
            cy="46%"
            innerRadius={56}
            outerRadius={86}
            paddingAngle={2}
            stroke="none"
          >
            {chartData.map((entry) => (
              <Cell key={entry.name} fill={entry.color} />
            ))}
          </Pie>
          <Tooltip contentStyle={ChartTooltipStyle(t)} itemStyle={{ color: '#F3EFE6' }} />
          <Legend
            verticalAlign="bottom"
            iconType="circle"
            formatter={(value) => <span style={{ color: t.axis, fontSize: '11px' }}>{value}</span>}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}

export function DepartmentWorkloadChart({ complaints }: { complaints: Complaint[] }) {
  const t = useChartTheme();
  const { data } = useCivicPulse();
  const metrics = computeDepartmentMetrics(complaints, data.aiConfig.slaWarningPercent);
  const chartData = metrics.map((m) => ({
    name: m.department.shortName,
    Pending: m.pending,
    'In Progress': m.inProgress,
    Resolved: m.resolved,
    Overdue: m.overdue,
  }));

  return (
    <div className="h-[260px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chartData} margin={{ top: 8, right: 12, left: -12, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={t.grid} vertical={false} />
          <XAxis dataKey="name" tick={{ fill: t.axis, fontSize: 11 }} />
          <YAxis allowDecimals={false} tick={{ fill: t.axis, fontSize: 11 }} />
          <Tooltip contentStyle={ChartTooltipStyle(t)} />
          <Legend
            iconType="square"
            formatter={(value) => <span style={{ color: t.axis, fontSize: '11px' }}>{value}</span>}
          />
          <Bar dataKey="Pending" stackId="a" fill="#C96A32" maxBarSize={34} />
          <Bar dataKey="In Progress" stackId="a" fill="#B88B3B" maxBarSize={34} />
          <Bar dataKey="Resolved" stackId="a" fill="#1E7A5F" radius={[4, 4, 0, 0]} maxBarSize={34} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function WeeklyTrendsChart({ complaints }: { complaints: Complaint[] }) {
  const t = useChartTheme();
  const chartData = buildWeeklyTrendData(complaints);

  return (
    <div className="h-[260px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={chartData} margin={{ top: 8, right: 14, left: -12, bottom: 4 }}>
          <defs>
            <linearGradient id="cpSubGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#C96A32" stopOpacity={0.28} />
              <stop offset="95%" stopColor="#C96A32" stopOpacity={0.02} />
            </linearGradient>
            <linearGradient id="cpResGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#1E7A5F" stopOpacity={0.28} />
              <stop offset="95%" stopColor="#1E7A5F" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke={t.grid} vertical={false} />
          <XAxis dataKey="week" tick={{ fill: t.axis, fontSize: 11 }} />
          <YAxis allowDecimals={false} tick={{ fill: t.axis, fontSize: 11 }} />
          <Tooltip contentStyle={ChartTooltipStyle(t)} />
          <Legend
            formatter={(value) => <span style={{ color: t.axis, fontSize: '11px' }}>{value}</span>}
          />
          <Area
            type="monotone"
            dataKey="submitted"
            name="Submitted"
            stroke="#C96A32"
            strokeWidth={2}
            fill="url(#cpSubGrad)"
          />
          <Area
            type="monotone"
            dataKey="resolved"
            name="Resolved"
            stroke="#1E7A5F"
            strokeWidth={2}
            fill="url(#cpResGrad)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ResolutionPerformanceChart({ complaints }: { complaints: Complaint[] }) {
  const t = useChartTheme();
  const { data } = useCivicPulse();
  const metrics = computeDepartmentMetrics(complaints, data.aiConfig.slaWarningPercent);
  const chartData = metrics.map((m) => ({
    name: m.department.shortName,
    performance: m.performancePercent,
    slaCompliance: m.slaCompliancePercent,
  }));

  return (
    <div className="h-[260px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chartData} margin={{ top: 8, right: 12, left: -12, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={t.grid} vertical={false} />
          <XAxis dataKey="name" tick={{ fill: t.axis, fontSize: 11 }} />
          <YAxis domain={[0, 100]} tick={{ fill: t.axis, fontSize: 11 }} unit="%" />
          <Tooltip contentStyle={ChartTooltipStyle(t)} />
          <Legend
            formatter={(value) => <span style={{ color: t.axis, fontSize: '11px' }}>{value}</span>}
          />
          <Bar
            dataKey="performance"
            name="Performance %"
            fill="#1E7A5F"
            radius={[4, 4, 0, 0]}
            maxBarSize={26}
          />
          <Bar
            dataKey="slaCompliance"
            name="SLA Compliance %"
            fill="#4F665B"
            radius={[4, 4, 0, 0]}
            maxBarSize={26}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function AreaAnalysisChart({ complaints }: { complaints: Complaint[] }) {
  const t = useChartTheme();
  const counts = new Map<string, { total: number; open: number }>();
  complaints.forEach((c) => {
    const label = getShortWardLabel(c.ward);
    const curr = counts.get(label) ?? { total: 0, open: 0 };
    curr.total += 1;
    if (c.status !== 'Resolved') curr.open += 1;
    counts.set(label, curr);
  });

  const chartData = Array.from(counts.entries())
    .map(([ward, v]) => ({ ward, Total: v.total, Open: v.open }))
    .sort((a, b) => b.Total - a.Total)
    .slice(0, 8);

  return (
    <div className="h-[260px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chartData} margin={{ top: 8, right: 12, left: -12, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={t.grid} vertical={false} />
          <XAxis dataKey="ward" tick={{ fill: t.axis, fontSize: 11 }} />
          <YAxis allowDecimals={false} tick={{ fill: t.axis, fontSize: 11 }} />
          <Tooltip contentStyle={ChartTooltipStyle(t)} />
          <Legend
            formatter={(value) => <span style={{ color: t.axis, fontSize: '11px' }}>{value}</span>}
          />
          <Bar dataKey="Total" fill="#4F665B" radius={[4, 4, 0, 0]} maxBarSize={24} />
          <Bar dataKey="Open" fill="#C96A32" radius={[4, 4, 0, 0]} maxBarSize={24} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
