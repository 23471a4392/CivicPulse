import { DEPARTMENTS, ISSUE_CATEGORIES } from '@/config/constants';
import { getSLAInfo } from '@/utils/format';
import type {
  CivicInsight,
  Complaint,
  DepartmentMetrics,
  IssueCategory,
} from '@/types';

export function computeDepartmentMetrics(
  complaints: Complaint[],
  warningPercent = 75,
  nowMs: number = Date.now(),
): DepartmentMetrics[] {
  return DEPARTMENTS.map((department) => {
    const scoped = complaints.filter((c) => c.departmentId === department.id);
    const assigned = scoped.length;
    const resolvedItems = scoped.filter((c) => c.status === 'Resolved');
    const resolved = resolvedItems.length;
    const inProgress = scoped.filter((c) => c.status === 'In Progress').length;
    const pending = scoped.filter(
      (c) => c.status === 'Submitted' || c.status === 'AI Analyzed' || c.status === 'Assigned',
    ).length;
    const overdue = scoped.filter(
      (c) => c.status !== 'Resolved' && getSLAInfo(c, warningPercent, nowMs).state === 'overdue',
    ).length;
    const criticalOpen = scoped.filter(
      (c) => c.status !== 'Resolved' && c.severity === 'Critical',
    ).length;

    const avgResolutionHours =
      resolvedItems.length > 0
        ? Number(
            (
              resolvedItems.reduce((sum, item) => {
                const start = new Date(item.createdAt).getTime();
                const end = item.resolvedAt ? new Date(item.resolvedAt).getTime() : nowMs;
                return sum + Math.max(0.5, (end - start) / 3600000);
              }, 0) / resolvedItems.length
            ).toFixed(1),
          )
        : 0;

    const slaMetCount = resolvedItems.filter(
      (c) => getSLAInfo(c, warningPercent, nowMs).state === 'met',
    ).length;

    const slaDenominator = resolved + overdue;
    const slaCompliancePercent =
      slaDenominator > 0 ? Math.round((slaMetCount / slaDenominator) * 100) : 100;

    const resolutionRate = assigned > 0 ? (resolved / assigned) * 100 : 100;
    const overduePenalty = assigned > 0 ? (overdue / assigned) * 45 : 0;
    const performancePercent = Math.max(
      18,
      Math.min(100, Math.round(resolutionRate * 0.45 + slaCompliancePercent * 0.55 - overduePenalty)),
    );

    const openCount = pending + inProgress;
    const utilizationPercent = Math.min(140, Math.round((openCount / department.capacityTarget) * 100));

    return {
      department,
      assigned,
      pending,
      inProgress,
      resolved,
      overdue,
      criticalOpen,
      avgResolutionHours,
      slaCompliancePercent,
      performancePercent,
      utilizationPercent,
    };
  });
}

export function generateCivicInsights(
  complaints: Complaint[],
  warningPercent = 75,
  nowMs: number = Date.now(),
): CivicInsight[] {
  if (complaints.length === 0) {
    return [
      {
        id: 'empty-insight',
        type: 'issue',
        severity: 'info',
        title: 'Awaiting complaint records',
        metricValue: '0 reports',
        summary: 'Submit civic issues or reset demo data to unlock dynamic pattern analysis.',
        evidenceIds: [],
        recommendation: 'Use the Citizen Portal or Settings → Reset Demo Data to populate records.',
      },
    ];
  }

  const insights: CivicInsight[] = [];
  const deptMetrics = computeDepartmentMetrics(complaints, warningPercent, nowMs);

  // 1. Most frequently reported category
  const byCategory = new Map<IssueCategory, Complaint[]>();
  ISSUE_CATEGORIES.forEach((cat) => byCategory.set(cat, []));
  complaints.forEach((c) => {
    const arr = byCategory.get(c.category) ?? [];
    arr.push(c);
    byCategory.set(c.category, arr);
  });
  const sortedCategories = Array.from(byCategory.entries()).sort((a, b) => b[1].length - a[1].length);
  const [topCategory, topCatItems] = sortedCategories[0];
  const topCatShare = Math.round((topCatItems.length / complaints.length) * 100);
  const topCatOpen = topCatItems.filter((c) => c.status !== 'Resolved').length;

  insights.push({
    id: 'insight-top-category',
    type: 'issue',
    severity: topCatShare >= 28 ? 'warning' : 'info',
    title: `Highest Volume Category: ${topCategory}`,
    metricValue: `${topCatItems.length} reports (${topCatShare}%)`,
    summary: `${topCategory} accounts for ${topCatShare}% of all tracked issues, with ${topCatOpen} currently open across municipal queues.`,
    evidenceIds: topCatItems.slice(0, 5).map((c) => c.id),
    recommendation: `Allocate targeted preventive inspection shifts to ${topCategory.toLowerCase()} hotspots to lower incoming repeat volume.`,
  });

  // 2. Hotspot ward with repeated complaints
  const byWard = new Map<string, Complaint[]>();
  complaints.forEach((c) => {
    const arr = byWard.get(c.ward) ?? [];
    arr.push(c);
    byWard.set(c.ward, arr);
  });
  const sortedWards = Array.from(byWard.entries()).sort((a, b) => b[1].length - a[1].length);
  const [hotspotWard, hotspotItems] = sortedWards[0];
  const wardCatCounts = new Map<IssueCategory, number>();
  hotspotItems.forEach((c) => wardCatCounts.set(c.category, (wardCatCounts.get(c.category) ?? 0) + 1));
  const dominantWardCat = Array.from(wardCatCounts.entries()).sort((a, b) => b[1] - a[1])[0];
  const hotspotOverdue = hotspotItems.filter(
    (c) => c.status !== 'Resolved' && getSLAInfo(c, warningPercent, nowMs).state === 'overdue',
  ).length;

  insights.push({
    id: 'insight-hotspot-ward',
    type: 'hotspot',
    severity: hotspotItems.length >= 4 || hotspotOverdue > 0 ? 'critical' : 'warning',
    title: `Repeated Complaint Hotspot: ${hotspotWard}`,
    metricValue: `${hotspotItems.length} incidents`,
    summary: `${hotspotWard} leads citywide reports (${hotspotItems.length} total, ${hotspotOverdue} overdue). Dominant problem: ${dominantWardCat[0]} (${dominantWardCat[1]} cases).`,
    evidenceIds: hotspotItems.slice(0, 5).map((c) => c.id),
    recommendation: `Conduct a joint ward walk-through focused on ${dominantWardCat[0].toLowerCase()} root causes before closing isolated tickets.`,
  });

  // 3. Department with highest pending workload
  const stressedDept = [...deptMetrics].sort(
    (a, b) => b.pending + b.inProgress - (a.pending + a.inProgress),
  )[0];
  const stressedOpen = stressedDept.pending + stressedDept.inProgress;
  const stressedIds = complaints
    .filter((c) => c.departmentId === stressedDept.department.id && c.status !== 'Resolved')
    .sort((a, b) => b.priorityScore - a.priorityScore)
    .slice(0, 5)
    .map((c) => c.id);

  insights.push({
    id: 'insight-dept-workload',
    type: 'workload',
    severity: stressedDept.overdue > 0 || stressedDept.utilizationPercent >= 70 ? 'warning' : 'info',
    title: `Highest Active Workload: ${stressedDept.department.name}`,
    metricValue: `${stressedOpen} active (${stressedDept.overdue} overdue)`,
    summary: `${stressedDept.department.name} holds ${stressedDept.pending} pending and ${stressedDept.inProgress} in-progress complaints (${stressedDept.utilizationPercent}% capacity utilization, ${stressedDept.slaCompliancePercent}% SLA compliance).`,
    evidenceIds: stressedIds,
    recommendation: `Rebalance lower-severity tickets or surge-deploy contractor crews to ${stressedDept.department.shortName} until overdue count hits zero.`,
  });

  // 4. Issues requiring immediate attention (Critical + Overdue)
  const urgentItems = complaints
    .filter((c) => {
      if (c.status === 'Resolved') return false;
      const sla = getSLAInfo(c, warningPercent, nowMs);
      return c.severity === 'Critical' || sla.state === 'overdue' || c.isEscalated;
    })
    .sort((a, b) => b.priorityScore - a.priorityScore);

  insights.push({
    id: 'insight-immediate-attention',
    type: 'attention',
    severity: urgentItems.length > 0 ? 'critical' : 'positive',
    title:
      urgentItems.length > 0
        ? 'Immediate Intervention Queue'
        : 'All Critical SLAs Under Control',
    metricValue: `${urgentItems.length} urgent`,
    summary:
      urgentItems.length > 0
        ? `${urgentItems.filter((c) => c.severity === 'Critical').length} critical-severity and ${urgentItems.filter((c) => c.isEscalated).length} escalated tickets require immediate command review.`
        : 'Zero open complaints are currently critical or past their SLA target.',
    evidenceIds: urgentItems.slice(0, 6).map((c) => c.id),
    recommendation:
      urgentItems.length > 0
        ? `Prioritize ${urgentItems[0].id} (Score ${urgentItems[0].priorityScore}/100) and ${urgentItems.slice(1, 3).map((i) => i.id).join(', ') || 'adjacent active escalations'}.`
        : 'Maintain proactive SLA threshold monitoring across incoming reports.',
  });

  // 5. Resolution Trend (last 7 days vs prior 7 days)
  const sevenDaysMs = 7 * 24 * 3600000;
  const recentSub = complaints.filter((c) => nowMs - new Date(c.createdAt).getTime() <= sevenDaysMs).length;
  const priorSub = complaints.filter((c) => {
    const age = nowMs - new Date(c.createdAt).getTime();
    return age > sevenDaysMs && age <= sevenDaysMs * 2;
  }).length;
  const resolvedCount = complaints.filter((c) => c.status === 'Resolved').length;
  const resolutionPct = Math.round((resolvedCount / complaints.length) * 100);
  const delta = recentSub - priorSub;
  const avgHrs = (() => {
    const res = complaints.filter((c) => c.status === 'Resolved' && c.resolvedAt);
    if (res.length === 0) return 0;
    return Number(
      (
        res.reduce(
          (acc, c) =>
            acc +
            Math.max(
              0.5,
              (new Date(c.resolvedAt!).getTime() - new Date(c.createdAt).getTime()) / 3600000,
            ),
          0,
        ) / res.length
      ).toFixed(1),
    );
  })();

  insights.push({
    id: 'insight-resolution-trend',
    type: 'trend',
    severity: delta > 3 ? 'warning' : resolutionPct >= 40 ? 'positive' : 'info',
    title: 'Weekly Intake & Resolution Velocity',
    metricValue: `${resolutionPct}% resolved · ${avgHrs}h avg`,
    summary: `${recentSub} complaints were logged in the past 7 days (${delta >= 0 ? '+' : ''}${delta} vs prior 7 days). Overall closure stands at ${resolvedCount}/${complaints.length} with ${avgHrs}h average turnaround.`,
    evidenceIds: complaints
      .filter((c) => c.status === 'Resolved')
      .slice(0, 4)
      .map((c) => c.id),
    recommendation:
      delta > 2
        ? 'Intake acceleration exceeds prior week; enable daily SLA sweep reviews to prevent backlog spillover.'
        : 'Steady velocity observed; sustain preventive checks in repeat-complaint wards.',
  });

  // 6. Dynamic Preventive Action generated from Ward + Category clusters
  const clusterMap = new Map<string, Complaint[]>();
  complaints.forEach((c) => {
    const key = `${c.ward}::${c.category}`;
    const arr = clusterMap.get(key) ?? [];
    arr.push(c);
    clusterMap.set(key, arr);
  });
  const topClusters = Array.from(clusterMap.entries())
    .filter(([, arr]) => arr.length >= 2)
    .sort((a, b) => b[1].length - a[1].length);

  if (topClusters.length > 0) {
    const [key, items] = topClusters[0];
    const [ward, category] = key.split('::');
    const preventiveMap: Record<string, string> = {
      'Road Damage': `Schedule full-corridor asphalt milling and drainage-edge sealing in ${ward} instead of reactive single pothole patches.`,
      Garbage: `Add a second daily compactor cycle and smart fill-sensor bin placement across ${ward} collection points.`,
      'Water Leakage': `Run acoustic pipe-leak testing and replace aging valve gaskets on ${ward} distribution lines.`,
      Streetlights: `Audit feeder timer panel and upgrade failing fixtures to surge-protected LED units along ${ward}.`,
      Drainage: `Execute mechanized desilting and manhole cover locking audit across ${ward} ahead of rainfall.`,
      'Public Sanitation': `Increase twice-daily sanitization shifts and install durable flush fittings at ${ward} public facilities.`,
    };
    insights.push({
      id: 'insight-preventive-cluster',
      type: 'preventive',
      severity: 'info',
      title: `Preventive Action: ${category} Cluster in ${ward.split(' - ')[0]}`,
      metricValue: `${items.length} clustered cases`,
      summary: `Recurring ${category.toLowerCase()} reports detected within ${ward} (${items.map((i) => i.id).join(', ')}). Treating individually risks repeat calls.`,
      evidenceIds: items.map((i) => i.id),
      recommendation: preventiveMap[category] ?? `Schedule preventive ward inspection for ${category}.`,
    });
  } else {
    insights.push({
      id: 'insight-preventive-default',
      type: 'preventive',
      severity: 'positive',
      title: 'Low Repeat-Cluster Density',
      metricValue: 'Distributed',
      summary: 'No ward currently shows two or more identical-category complaints in active logs.',
      evidenceIds: [],
      recommendation: 'Continue scheduled preventive maintenance sweeps to avoid localized clustering.',
    });
  }

  return insights;
}

export function buildWeeklyTrendData(complaints: Complaint[], nowMs: number = Date.now()) {
  const weeks: Array<{
    week: string;
    submitted: number;
    resolved: number;
    escalated: number;
  }> = [];

  for (let i = 7; i >= 0; i -= 1) {
    const startMs = nowMs - (i + 1) * 7 * 24 * 3600000;
    const endMs = nowMs - i * 7 * 24 * 3600000;
    const label = `W${8 - i}`;
    const submitted = complaints.filter((c) => {
      const t = new Date(c.createdAt).getTime();
      return t >= startMs && t < endMs;
    }).length;
    const resolved = complaints.filter((c) => {
      if (!c.resolvedAt) return false;
      const t = new Date(c.resolvedAt).getTime();
      return t >= startMs && t < endMs;
    }).length;
    const escalated = complaints.filter((c) => {
      if (!c.escalatedAt) return false;
      const t = new Date(c.escalatedAt).getTime();
      return t >= startMs && t < endMs;
    }).length;
    weeks.push({ week: label, submitted, resolved, escalated });
  }
  return weeks;
}

export function generateInsightsMarkdownReport(
  complaints: Complaint[],
  insights: CivicInsight[],
  deptMetrics: DepartmentMetrics[],
): string {
  const resolved = complaints.filter((c) => c.status === 'Resolved').length;
  const escalated = complaints.filter((c) => c.isEscalated && c.status !== 'Resolved').length;
  const critical = complaints.filter((c) => c.severity === 'Critical' && c.status !== 'Resolved').length;

  const lines: string[] = [
    '# CivicPulse — Civic Intelligence Executive Briefing',
    '',
    `Generated: ${new Date().toISOString()}`,
    `Total Complaints: ${complaints.length} | Resolved: ${resolved} | Open Critical: ${critical} | Active Escalations: ${escalated}`,
    '',
    '## Dynamically Generated Insights',
    '',
  ];

  insights.forEach((ins, idx) => {
    lines.push(`### ${idx + 1}. ${ins.title} (${ins.metricValue})`);
    lines.push(ins.summary);
    lines.push(`- **Recommended Action:** ${ins.recommendation}`);
    if (ins.evidenceIds.length > 0) {
      lines.push(`- **Referenced Cases:** ${ins.evidenceIds.join(', ')}`);
    }
    lines.push('');
  });

  lines.push('## Department Performance Summary', '');
  lines.push('| Department | Assigned | Pending | In Progress | Resolved | Overdue | Avg Hours | Performance |');
  lines.push('| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |');
  deptMetrics.forEach((d) => {
    lines.push(
      `| ${d.department.name} | ${d.assigned} | ${d.pending} | ${d.inProgress} | ${d.resolved} | ${d.overdue} | ${d.avgResolutionHours}h | ${d.performancePercent}% |`,
    );
  });

  lines.push('', '---', '*Note: Generated locally from CivicPulse rule-based intelligence engine.*');
  return lines.join('\n');
}
