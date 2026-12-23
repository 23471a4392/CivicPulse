import { jaccardSimilarity, tokenizeText } from '@/services/nlpTokenizer';
import type { Complaint, DuplicateMatch, IssueCategory } from '@/types';

export interface DuplicateCandidateInput {
  id?: string;
  title: string;
  description: string;
  category: IssueCategory;
  ward: string;
  location: string;
}

const FOURTEEN_DAYS_MS = 14 * 24 * 60 * 60 * 1000;

export function findDuplicateComplaints(
  candidate: DuplicateCandidateInput,
  existing: Complaint[],
  threshold = 0.42,
  nowMs: number = Date.now(),
): DuplicateMatch[] {
  const candTextTokens = tokenizeText(`${candidate.title} ${candidate.description}`);
  const candLocTokens = tokenizeText(candidate.location);

  const matches: DuplicateMatch[] = [];

  for (const item of existing) {
    if (candidate.id && item.id === candidate.id) continue;
    // Skip very old resolved complaints
    if (item.status === 'Resolved' && item.resolvedAt) {
      const resolvedMs = new Date(item.resolvedAt).getTime();
      if (nowMs - resolvedMs > FOURTEEN_DAYS_MS) continue;
    }

    const itemTextTokens = tokenizeText(`${item.title} ${item.description}`);
    const itemLocTokens = tokenizeText(item.location);

    const textSim = jaccardSimilarity(candTextTokens.uniqueStems, itemTextTokens.uniqueStems);
    const locSim = jaccardSimilarity(candLocTokens.uniqueStems, itemLocTokens.uniqueStems);
    const sameCategory = item.category === candidate.category;
    const sameWard = item.ward === candidate.ward;

    // Weighted similarity score combining NLP overlap, category match, ward proximity & location text
    const score =
      textSim.score * 0.5 +
      (sameCategory ? 0.25 : 0) +
      (sameWard ? 0.15 : 0) +
      locSim.score * 0.1;

    // Extra boost when strong keyword overlap exists in the exact same ward
    const adjusted = sameWard && textSim.shared.length >= 2 ? Math.min(1, score + 0.08) : score;

    if (adjusted >= threshold) {
      const sharedKeywords = Array.from(new Set([...textSim.shared, ...locSim.shared])).slice(0, 6);
      matches.push({
        complaintId: item.id,
        title: item.title,
        ward: item.ward,
        location: item.location,
        category: item.category,
        status: item.status,
        similarity: Math.round(adjusted * 100),
        sharedKeywords,
        sameWard,
        sameCategory,
      });
    }
  }

  return matches.sort((a, b) => b.similarity - a.similarity).slice(0, 5);
}
