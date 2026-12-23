import { describe, expect, it } from 'vitest';
import { DEFAULT_AI_CONFIG } from '@/config/aiDefaults';
import { createSeedStore } from '@/data/seedData';
import { analyzeComplaint } from '@/services/aiEngine';
import { getSmartRecommendations, runAutomationSweep } from '@/services/automationEngine';
import { findDuplicateComplaints } from '@/services/duplicateDetector';
import {
  buildWeeklyTrendData,
  computeDepartmentMetrics,
  generateCivicInsights,
  generateInsightsMarkdownReport,
} from '@/services/insightsEngine';
import { jaccardSimilarity, tokenizeText } from '@/services/nlpTokenizer';
import { parseBackupJson } from '@/services/storageService';

describe('NLP Tokenizer', () => {
  it('normalizes, filters stopwords, stems irregular terms, and builds bigrams', () => {
    const res = tokenizeText('Large potholes are leaking sewage near the main road!');
    expect(res.uniqueStems.has('pothole')).toBe(true);
    expect(res.uniqueStems.has('leak')).toBe(true);
    expect(res.uniqueStems.has('sewage')).toBe(true);
    expect(res.uniqueStems.has('the')).toBe(false);
    expect(res.bigrams).toContain('main road');
  });

  it('computes Jaccard similarity accurately', () => {
    const sim = jaccardSimilarity(new Set(['pothole', 'road', 'junction']), new Set(['pothole', 'road', 'bus']));
    expect(sim.shared.sort()).toEqual(['pothole', 'road']);
    expect(sim.score).toBeCloseTo(0.5, 2);
  });
});

describe('CivicNLP AI Intelligence Engine', () => {
  it('classifies prompt example accurately as Road Damage / Roads & Infrastructure / High+', () => {
    const out = analyzeComplaint(
      {
        title: 'Large pothole near the main road causing accidents.',
        description: 'Deep pothole causing two-wheelers to skid dangerously near bus stop.',
        ward: 'Ward 2 - Station Road',
      },
      DEFAULT_AI_CONFIG,
    );
    expect(out.detectedCategory).toBe('Road Damage');
    expect(out.departmentName).toBe('Roads & Infrastructure');
    expect(['Critical', 'High']).toContain(out.severity);
    expect(out.priorityScore).toBeGreaterThanOrEqual(65);
    expect(out.confidence).toBeGreaterThanOrEqual(65);
    expect(out.priorityBreakdown.length).toBe(4);
    expect(out.reasoning.length).toBeGreaterThanOrEqual(3);
  });

  it('routes every canonical category to its expected department', () => {
    const cases = [
      {
        text: 'Garbage bins overflowing with rotting waste and trash heap',
        category: 'Garbage',
        dept: 'Sanitation Department',
      },
      {
        text: 'Burst drinking water pipeline gushing valve leak',
        category: 'Water Leakage',
        dept: 'Water Supply Department',
      },
      {
        text: 'Streetlight LED pole outage dark stretch exposed wire',
        category: 'Streetlights',
        dept: 'Electrical Department',
      },
      {
        text: 'Open manhole missing lid blocked storm drain sewage overflow',
        category: 'Drainage',
        dept: 'Public Health & Drainage',
      },
      {
        text: 'Public toilet filthy broken flush unhygienic washroom',
        category: 'Public Sanitation',
        dept: 'Sanitation Department',
      },
    ];
    for (const c of cases) {
      const out = analyzeComplaint({ title: c.text, description: c.text }, DEFAULT_AI_CONFIG);
      expect(out.detectedCategory).toBe(c.category);
      expect(out.departmentName).toBe(c.dept);
    }
  });

  it('assigns Critical severity to exposed live wire near school', () => {
    const out = analyzeComplaint(
      {
        title: 'Exposed live wire hanging from broken pole near school',
        description: 'Electrocution hazard with sparking wire during rush hour.',
      },
      DEFAULT_AI_CONFIG,
    );
    expect(out.severity).toBe('Critical');
    expect(out.estimatedResolutionHours).toBe(DEFAULT_AI_CONFIG.slaHoursBySeverity.Critical);
  });

  it('assigns Low severity to minor cosmetic localized requests', () => {
    const out = analyzeComplaint(
      {
        title: 'Minor small dripping tap request',
        description: 'Routine slow drip at single park corner tap, cosmetic puddle only.',
      },
      DEFAULT_AI_CONFIG,
    );
    expect(out.severity).toBe('Low');
    expect(out.priorityScore).toBeLessThan(60);
  });

  it('overrides weak citizen category suggestion when NLP evidence is strong', () => {
    const out = analyzeComplaint(
      {
        title: 'Burst water pipe flooding street',
        description: 'Drinking water pipeline rupture gushing continuously on main road.',
        citizenSelectedCategory: 'Streetlights',
      },
      DEFAULT_AI_CONFIG,
    );
    expect(out.detectedCategory).toBe('Water Leakage');
    expect(out.categoryOverriddenByAI).toBe(true);
  });
});

describe('Duplicate Detection & Automation Engine', () => {
  it('generates at least 25 realistic complaints with valid fields and duplicate links', () => {
    const fixedNow = Date.parse('2026-12-23T12:00:00Z');
    const seed = createSeedStore(fixedNow);
    expect(seed.complaints.length).toBeGreaterThanOrEqual(25);
    expect(seed.complaints.length).toBe(30);
    const hasEscalated = seed.complaints.some((c) => c.isEscalated);
    const hasResolved = seed.complaints.some((c) => c.status === 'Resolved');
    const hasDuplicates = seed.complaints.some((c) => c.duplicateMatches.length > 0);
    expect(hasEscalated).toBe(true);
    expect(hasResolved).toBe(true);
    expect(hasDuplicates).toBe(true);
  });

  it('detects duplicate complaints using keywords, category, and ward', () => {
    const fixedNow = Date.parse('2026-12-23T12:00:00Z');
    const seed = createSeedStore(fixedNow);
    const matches = findDuplicateComplaints(
      {
        title: 'Huge pothole near Station Road bus stop causing accidents',
        description: 'Large pothole right at Station Road East Gate bus stop damaging vehicles.',
        category: 'Road Damage',
        ward: 'Ward 2 - Station Road',
        location: 'Station Road East Gate',
      },
      seed.complaints,
      DEFAULT_AI_CONFIG.duplicateThreshold,
      fixedNow,
    );
    expect(matches.length).toBeGreaterThan(0);
    expect(matches[0].ward).toBe('Ward 2 - Station Road');
    expect(matches[0].similarity).toBeGreaterThanOrEqual(42);
  });

  it('escalates newly overdue complaints and remains idempotent on repeat sweep', () => {
    const baseTime = Date.parse('2026-12-23T00:00:00Z');
    const seed = createSeedStore(baseTime);
    const futureTime = new Date(baseTime + 48 * 3600000).toISOString();

    const first = runAutomationSweep(
      seed.complaints,
      seed.automationRules,
      seed.aiConfig,
      seed.notifications,
      futureTime,
    );
    expect(first.escalatedCount).toBeGreaterThan(0);

    const second = runAutomationSweep(
      first.complaints,
      first.updatedRules,
      seed.aiConfig,
      [...first.newNotifications, ...seed.notifications],
      futureTime,
    );
    expect(second.escalatedCount).toBe(0);
  });

  it('returns actionable smart recommendations for open urgent cases', () => {
    const seed = createSeedStore(Date.parse('2026-12-23T12:00:00Z'));
    const critical = seed.complaints.find(
      (c) => c.status !== 'Resolved' && c.severity === 'Critical',
    );
    expect(critical).toBeDefined();
    const recs = getSmartRecommendations(critical!);
    expect(recs.length).toBeGreaterThan(0);
  });
});

describe('Insights Engine & Backup Validation', () => {
  it('computes department metrics, weekly trends, dynamic insights, and markdown export', () => {
    const fixedNow = Date.parse('2026-12-23T12:00:00Z');
    const seed = createSeedStore(fixedNow);
    const deptMetrics = computeDepartmentMetrics(seed.complaints, 75, fixedNow);
    expect(deptMetrics.length).toBe(5);
    expect(deptMetrics.reduce((s, d) => s + d.assigned, 0)).toBe(seed.complaints.length);

    const insights = generateCivicInsights(seed.complaints, 75, fixedNow);
    expect(insights.length).toBe(6);

    const trends = buildWeeklyTrendData(seed.complaints, fixedNow);
    expect(trends.length).toBe(8);

    const report = generateInsightsMarkdownReport(seed.complaints, insights, deptMetrics);
    expect(report).toContain('CivicPulse — Civic Intelligence Executive Briefing');
    expect(report).toContain('Roads & Infrastructure');
  });

  it('validates JSON backups and rejects malformed payloads', () => {
    const seed = createSeedStore();
    const valid = parseBackupJson(JSON.stringify(seed));
    expect(valid.ok).toBe(true);

    const bad = parseBackupJson('{"foo":"bar"}');
    expect(bad.ok).toBe(false);

    const invalidJson = parseBackupJson('{not-json');
    expect(invalidJson.ok).toBe(false);
  });
});
