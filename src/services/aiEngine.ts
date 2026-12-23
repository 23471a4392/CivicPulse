import {
  CRITICAL_SIGNALS,
  DEFAULT_AI_CONFIG,
  HIGH_SIGNALS,
  IMPACT_CUES,
  LOW_SIGNALS,
} from '@/config/aiDefaults';
import { DEPARTMENT_NAME_BY_ID, ISSUE_CATEGORIES } from '@/config/constants';
import { normalizeText, stemToken, tokenizeText } from '@/services/nlpTokenizer';
import type {
  AIAnalysisResult,
  AIConfig,
  CategoryScore,
  IssueCategory,
  PriorityFactorBreakdown,
  SeverityLevel,
} from '@/types';

export const ENGINE_VERSION = 'CivicNLP v2.4 (Rule-Based)';

export interface AnalysisInput {
  title: string;
  description: string;
  location?: string;
  ward?: string;
  citizenSelectedCategory?: IssueCategory | '';
  ageHours?: number;
  isEscalated?: boolean;
  escalationLevel?: number;
}

const RECOMMENDED_ACTIONS: Record<IssueCategory, Record<SeverityLevel, string>> = {
  'Road Damage': {
    Critical:
      'Dispatch emergency barricade crew within 1 hour, alert traffic police, and schedule cold-mix/hot-mix patch repair immediately.',
    High:
      'Assign rapid road repair van with warning cones and complete structural pothole patching within the SLA window.',
    Medium:
      'Add location to the ward resurfacing schedule and issue temporary gravel leveling if surface depth exceeds 3 inches.',
    Low: 'Log for routine quarterly arterial maintenance and inspect surrounding curb integrity.',
  },
  Garbage: {
    Critical:
      'Deploy urgent compactor truck and bio-hygiene crew to clear hazardous waste pile and sanitize the surrounding perimeter.',
    High:
      'Schedule priority pickup before peak market hours and inspect bin capacity for additional container allocation.',
    Medium:
      'Dispatch standard collection vehicle on next morning shift and verify route adherence log.',
    Low: 'Schedule routine sweeping and remind ward collection supervisor during weekly review.',
  },
  'Water Leakage': {
    Critical:
      'Isolate affected valve immediately, dispatch emergency pipeline engineers, issue water-boil advisory if contamination is suspected.',
    High:
      'Send leak-detection and clamp repair crew today to arrest active wastage and restore normal line pressure.',
    Medium:
      'Inspect joint seals and meter housing during scheduled maintenance window and log water-loss estimate.',
    Low: 'Queue for routine plumbing maintenance and monitor pressure gauges remotely.',
  },
  Streetlights: {
    Critical:
      'Cut feeder power to hazardous circuit immediately, barricade pole perimeter, and dispatch licensed electrical safety team.',
    High:
      'Send aerial bucket truck to restore dark corridor lighting before nightfall to preserve pedestrian and traffic safety.',
    Medium:
      'Replace faulty LED driver or photocell timer during upcoming night-audit shift.',
    Low: 'Bundle into weekly feeder pillar preventive inspection route.',
  },
  Drainage: {
    Critical:
      'Place rigid safety barricades around open/flooded hazard immediately, deploy jetting suction unit, and initiate emergency dewatering.',
    High:
      'Mobilize desilting crew with sludge pump to clear blockage and apply larvicide to stagnant water.',
    Medium:
      'Inspect catch pit grating and schedule mechanized drain cleaning before the next rainfall window.',
    Low: 'Add drain segment to routine monthly silt-depth monitoring log.',
  },
  'Public Sanitation': {
    Critical:
      'Dispatch specialized sanitation & disinfection squad immediately with PPE to neutralize biohazard and cordon off area.',
    High:
      'Perform deep pressure-wash cleaning, restore water/flush fixtures, and apply vector-control spray today.',
    Medium:
      'Assign attendant inspection checklist, replenish consumables, and schedule thorough daily sanitization.',
    Low: 'Log for standard facility audit during the next ward hygiene inspection.',
  },
};

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function severityBaseScore(severity: SeverityLevel): number {
  switch (severity) {
    case 'Critical':
      return 100;
    case 'High':
      return 78;
    case 'Medium':
      return 50;
    case 'Low':
      return 25;
  }
}

export function normalizeWeights(weights: AIConfig['weights']): AIConfig['weights'] {
  const sum = weights.severity + weights.safetyRisk + weights.publicImpact + weights.complaintAge;
  if (sum <= 0) {
    return { ...DEFAULT_AI_CONFIG.weights };
  }
  return {
    severity: (weights.severity / sum) * 100,
    safetyRisk: (weights.safetyRisk / sum) * 100,
    publicImpact: (weights.publicImpact / sum) * 100,
    complaintAge: (weights.complaintAge / sum) * 100,
  };
}

function matchesTerm(normalizedText: string, stemSet: Set<string>, term: string): boolean {
  const normalizedTerm = normalizeText(term);
  if (!normalizedTerm) return false;
  if (normalizedTerm.includes(' ')) {
    return normalizedText.includes(normalizedTerm);
  }
  return stemSet.has(stemToken(normalizedTerm)) || normalizedText.includes(normalizedTerm);
}

export function analyzeComplaint(
  input: AnalysisInput,
  config: AIConfig = DEFAULT_AI_CONFIG,
  nowIso: string = new Date().toISOString(),
): AIAnalysisResult {
  const titleTokens = tokenizeText(input.title);
  const descTokens = tokenizeText(`${input.description} ${input.location ?? ''}`);
  const combinedNormalized = `${titleTokens.normalized} ${descTokens.normalized}`.trim();
  const combinedStems = new Set<string>([...titleTokens.uniqueStems, ...descTokens.uniqueStems]);

  // 1. Score every category with weighted primary, secondary, and phrase rules
  const rawCategoryScores: CategoryScore[] = ISSUE_CATEGORIES.map((category) => {
    const rule = config.categoryKeywords[category] ?? DEFAULT_AI_CONFIG.categoryKeywords[category];
    let raw = 0;
    const matchedTerms: string[] = [];

    for (const phrase of rule.phrases) {
      const normPhrase = normalizeText(phrase);
      if (normPhrase && titleTokens.normalized.includes(normPhrase)) {
        raw += 5.5;
        matchedTerms.push(phrase);
      } else if (normPhrase && descTokens.normalized.includes(normPhrase)) {
        raw += 4.0;
        matchedTerms.push(phrase);
      }
    }

    for (const kw of rule.primary) {
      const stemmed = stemToken(normalizeText(kw));
      if (titleTokens.uniqueStems.has(stemmed)) {
        raw += 4.2;
        if (!matchedTerms.includes(kw)) matchedTerms.push(kw);
      } else if (descTokens.uniqueStems.has(stemmed)) {
        raw += 3.0;
        if (!matchedTerms.includes(kw)) matchedTerms.push(kw);
      }
    }

    for (const kw of rule.secondary) {
      const stemmed = stemToken(normalizeText(kw));
      if (titleTokens.uniqueStems.has(stemmed)) {
        raw += 2.1;
        if (!matchedTerms.includes(kw)) matchedTerms.push(kw);
      } else if (descTokens.uniqueStems.has(stemmed)) {
        raw += 1.5;
        if (!matchedTerms.includes(kw)) matchedTerms.push(kw);
      }
    }

    return {
      category,
      rawScore: Number(raw.toFixed(2)),
      probability: 0,
      matchedTerms,
    };
  });

  rawCategoryScores.sort((a, b) => b.rawScore - a.rawScore);

  const totalRaw = rawCategoryScores.reduce((acc, item) => acc + item.rawScore, 0);
  const categoryScores: CategoryScore[] = rawCategoryScores.map((item) => ({
    ...item,
    probability:
      totalRaw > 0
        ? Math.round((item.rawScore / totalRaw) * 100)
        : Math.round(100 / ISSUE_CATEGORIES.length),
  }));

  const top = categoryScores[0];
  const second = categoryScores[1];
  const margin = top.rawScore - (second?.rawScore ?? 0);

  let detectedCategory: IssueCategory = top.category;
  let confidence = 45;
  let categoryOverriddenByAI = false;
  const citizenSelected = input.citizenSelectedCategory || undefined;

  if (totalRaw === 0) {
    detectedCategory = citizenSelected ?? 'Road Damage';
    confidence = 42;
  } else {
    const share = top.rawScore / totalRaw;
    const strengthBonus = Math.min(24, top.rawScore * 2.2);
    const marginBonus = Math.min(18, margin * 3.2);
    confidence = clamp(Math.round(42 + share * 28 + strengthBonus + marginBonus), 46, 98);

    if (citizenSelected && citizenSelected !== detectedCategory) {
      if (confidence >= 60) {
        categoryOverriddenByAI = true;
      } else {
        detectedCategory = citizenSelected;
        confidence = Math.max(confidence, 55);
      }
    }
  }

  // 2. Severity & safety risk detection
  const severitySignals: string[] = [];
  const baseSafety =
    config.categoryKeywords[detectedCategory]?.baseSafetyRisk ??
    DEFAULT_AI_CONFIG.categoryKeywords[detectedCategory].baseSafetyRisk;
  let severityScore = 30;
  let safetyDelta = 0;

  for (const sig of CRITICAL_SIGNALS) {
    if (matchesTerm(combinedNormalized, combinedStems, sig.term)) {
      severityScore += sig.weight;
      safetyDelta += Math.round(sig.weight * 0.72);
      if (!severitySignals.includes(sig.reason)) severitySignals.push(sig.reason);
    }
  }
  for (const sig of HIGH_SIGNALS) {
    if (matchesTerm(combinedNormalized, combinedStems, sig.term)) {
      severityScore += sig.weight;
      safetyDelta += Math.round(sig.weight * 0.45);
      if (!severitySignals.includes(sig.reason)) severitySignals.push(sig.reason);
    }
  }
  for (const sig of LOW_SIGNALS) {
    if (matchesTerm(combinedNormalized, combinedStems, sig.term)) {
      severityScore += sig.weight;
      safetyDelta += Math.round(sig.weight * 0.4);
      if (!severitySignals.includes(sig.reason)) severitySignals.push(sig.reason);
    }
  }

  const safetyRiskScore = clamp(Math.round(baseSafety * 0.65 + safetyDelta + 10), 15, 100);

  let severity: SeverityLevel = 'Medium';
  if (severityScore >= 72 || safetyRiskScore >= 86) {
    severity = 'Critical';
  } else if (severityScore >= 50 || safetyRiskScore >= 68) {
    severity = 'High';
  } else if (severityScore >= 26) {
    severity = 'Medium';
  } else {
    severity = 'Low';
  }

  if (severitySignals.length === 0) {
    severitySignals.push(`Standard ${detectedCategory.toLowerCase()} baseline risk profile applied`);
  }

  // 3. Public impact estimator
  let publicImpactScore = 44;
  let estimatedAffectedPeople = '40–120 residents';
  const matchedImpactLabels: string[] = [];

  for (const cue of IMPACT_CUES) {
    if (matchesTerm(combinedNormalized, combinedStems, cue.term)) {
      if (cue.score > publicImpactScore) {
        publicImpactScore = cue.score;
        estimatedAffectedPeople = cue.estimate;
      }
      matchedImpactLabels.push(cue.term);
    }
  }

  if (input.ward && /Market|Station|Civic|University|Tech Park/i.test(input.ward)) {
    publicImpactScore = Math.max(publicImpactScore, 68);
    if (matchedImpactLabels.length === 0) {
      estimatedAffectedPeople = '200–500 commuters & residents';
    }
  }

  // 4. Priority score with transparent weighted formula
  const normWeights = normalizeWeights(config.weights);
  const slaHours = config.slaHoursBySeverity[severity] ?? DEFAULT_AI_CONFIG.slaHoursBySeverity[severity];
  const ageHours = Math.max(0, input.ageHours ?? 0);
  const ageRaw = clamp(Math.round((ageHours / Math.max(1, slaHours)) * 100), 5, 100);
  const sevRaw = severityBaseScore(severity);

  const sevContrib = (sevRaw * normWeights.severity) / 100;
  const safetyContrib = (safetyRiskScore * normWeights.safetyRisk) / 100;
  const impactContrib = (publicImpactScore * normWeights.publicImpact) / 100;
  const ageContrib = (ageRaw * normWeights.complaintAge) / 100;

  const basePriority = sevContrib + safetyContrib + impactContrib + ageContrib;
  const escalationBonus = input.isEscalated
    ? Math.min(25, config.escalationPriorityBoost + Math.max(0, (input.escalationLevel ?? 1) - 1) * 4)
    : 0;

  const priorityScore = clamp(Math.round(basePriority + escalationBonus), 1, 100);

  const priorityBreakdown: PriorityFactorBreakdown[] = [
    {
      key: 'severity',
      label: 'Severity Level',
      rawScore: sevRaw,
      weight: Math.round(normWeights.severity),
      contribution: Number(sevContrib.toFixed(1)),
      explanation: `${severity} classification maps to base severity score ${sevRaw}/100.`,
    },
    {
      key: 'safetyRisk',
      label: 'Safety Risk',
      rawScore: safetyRiskScore,
      weight: Math.round(normWeights.safetyRisk),
      contribution: Number(safetyContrib.toFixed(1)),
      explanation: `Evaluates category base risk (${baseSafety}) plus detected hazard cues.`,
    },
    {
      key: 'publicImpact',
      label: 'Public Impact',
      rawScore: publicImpactScore,
      weight: Math.round(normWeights.publicImpact),
      contribution: Number(impactContrib.toFixed(1)),
      explanation:
        matchedImpactLabels.length > 0
          ? `Proximity/scale cues matched: ${matchedImpactLabels.slice(0, 3).join(', ')}.`
          : `Estimated from ward density (${estimatedAffectedPeople}).`,
    },
    {
      key: 'complaintAge',
      label: 'SLA Age Factor',
      rawScore: ageRaw,
      weight: Math.round(normWeights.complaintAge),
      contribution: Number(ageContrib.toFixed(1)),
      explanation:
        ageHours > 0
          ? `${ageHours.toFixed(1)}h elapsed against ${slaHours}h SLA target.`
          : `New report; rises dynamically as SLA time elapses.`,
    },
  ];

  if (escalationBonus > 0) {
    priorityBreakdown.push({
      key: 'escalationBonus',
      label: 'Escalation Boost',
      rawScore: escalationBonus,
      weight: 100,
      contribution: escalationBonus,
      explanation: `Auto-escalation penalty added for overdue SLA breach (Level ${input.escalationLevel ?? 1}).`,
    });
  }

  let priorityLabel: SeverityLevel = 'Medium';
  if (priorityScore >= 82) priorityLabel = 'Critical';
  else if (priorityScore >= 64) priorityLabel = 'High';
  else if (priorityScore >= 42) priorityLabel = 'Medium';
  else priorityLabel = 'Low';

  // 5. Department routing
  const departmentId =
    config.categoryRouting[detectedCategory] ?? DEFAULT_AI_CONFIG.categoryRouting[detectedCategory];
  const departmentName = DEPARTMENT_NAME_BY_ID[departmentId];

  // 6. Reasoning bullets
  const matchedKeywords = Array.from(new Set(top.matchedTerms)).slice(0, 8);
  const reasoning: string[] = [];

  if (matchedKeywords.length > 0) {
    reasoning.push(
      `Classified as "${detectedCategory}" (${confidence}% confidence) from matched terms: ${matchedKeywords.join(', ')}.`,
    );
  } else {
    reasoning.push(
      `No dominant keyword cluster matched; defaulted to "${detectedCategory}" (${confidence}% confidence) for administrator review.`,
    );
  }

  if (categoryOverriddenByAI && citizenSelected) {
    reasoning.push(
      `Citizen suggested "${citizenSelected}", overridden to "${detectedCategory}" based on stronger text evidence.`,
    );
  }

  reasoning.push(`Severity set to ${severity}: ${severitySignals[0]}.`);
  reasoning.push(
    `Routed automatically to ${departmentName} with a ${slaHours}-hour resolution SLA target.`,
  );
  if (matchedImpactLabels.length > 0) {
    reasoning.push(`Public reach elevated due to location/scale cues (${estimatedAffectedPeople}).`);
  }

  return {
    detectedCategory,
    citizenSelectedCategory: citizenSelected,
    categoryOverriddenByAI,
    confidence,
    categoryScores,
    severity,
    severitySignals,
    safetyRiskScore,
    publicImpactScore,
    estimatedAffectedPeople,
    priorityScore,
    priorityLabel,
    priorityBreakdown,
    departmentId,
    departmentName,
    recommendedAction: RECOMMENDED_ACTIONS[detectedCategory][severity],
    estimatedResolutionHours: slaHours,
    reasoning,
    matchedKeywords,
    analyzedAt: nowIso,
    engineVersion: ENGINE_VERSION,
  };
}
