const STOPWORDS = new Set([
  'the',
  'and',
  'for',
  'with',
  'near',
  'from',
  'that',
  'this',
  'have',
  'has',
  'been',
  'were',
  'are',
  'was',
  'our',
  'your',
  'their',
  'into',
  'onto',
  'over',
  'under',
  'very',
  'much',
  'many',
  'some',
  'more',
  'most',
  'also',
  'just',
  'only',
  'here',
  'there',
  'about',
  'after',
  'before',
  'since',
  'until',
  'when',
  'where',
  'which',
  'while',
  'please',
  'kindly',
  'needs',
  'need',
  'issue',
  'problem',
  'area',
  'ward',
  'city',
  'causing',
  'become',
  'getting',
  'since',
  'still',
  'every',
  'again',
  'side',
  'opposite',
  'behind',
  'front',
  'beside',
  'between',
  'across',
  'along',
  'around',
  'last',
  'next',
]);

const IRREGULAR_STEMS: Record<string, string> = {
  potholes: 'pothole',
  leaking: 'leak',
  leakage: 'leak',
  leaks: 'leak',
  leaked: 'leak',
  overflowing: 'overflow',
  overflowed: 'overflow',
  overflows: 'overflow',
  broken: 'break',
  cracks: 'crack',
  cracked: 'crack',
  cracking: 'crack',
  damaged: 'damage',
  damages: 'damage',
  flooding: 'flood',
  flooded: 'flood',
  clogged: 'clog',
  clogging: 'clog',
  blocked: 'block',
  blocking: 'block',
  choked: 'choke',
  choking: 'choke',
  lights: 'light',
  streetlights: 'streetlight',
  lighting: 'light',
  flickering: 'flicker',
  accidents: 'accident',
  injuries: 'injury',
  injured: 'injury',
  bursting: 'burst',
  smelling: 'smell',
  smells: 'smell',
  mosquitoes: 'mosquito',
  piles: 'pile',
  dumped: 'dump',
  dumping: 'dump',
  uncollected: 'uncollect',
  collection: 'collect',
  collected: 'collect',
  collapsed: 'collapse',
  collapsing: 'collapse',
  contaminated: 'contaminate',
  contamination: 'contaminate',
  manholes: 'manhole',
  drains: 'drain',
  drainage: 'drain',
  sewers: 'sewer',
  sewage: 'sewage',
  pipes: 'pipe',
  pipelines: 'pipeline',
  roads: 'road',
  footpaths: 'footpath',
  sidewalks: 'sidewalk',
  toilets: 'toilet',
  urinals: 'urinal',
  restrooms: 'restroom',
  poles: 'pole',
  wires: 'wire',
  wiring: 'wire',
  bins: 'bin',
  dustbins: 'dustbin',
  cables: 'cable',
  valves: 'valve',
  taps: 'tap',
  rashes: 'rash',
  flies: 'fly',
};

export interface TokenizedText {
  normalized: string;
  rawTokens: string[];
  filteredTokens: string[];
  stemmedTokens: string[];
  bigrams: string[];
  uniqueStems: Set<string>;
}

export function normalizeText(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .replace(/-/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function stemToken(token: string): string {
  if (IRREGULAR_STEMS[token]) return IRREGULAR_STEMS[token];
  if (token.length > 5 && token.endsWith('ing')) return token.slice(0, -3);
  if (token.length > 4 && token.endsWith('ies')) return `${token.slice(0, -3)}y`;
  if (token.length > 4 && token.endsWith('ed')) return token.slice(0, -2);
  if (token.length > 3 && token.endsWith('es') && !token.endsWith('ses')) return token.slice(0, -2);
  if (token.length > 3 && token.endsWith('s') && !token.endsWith('ss')) return token.slice(0, -1);
  return token;
}

export function tokenizeText(input: string): TokenizedText {
  const normalized = normalizeText(input);
  if (!normalized) {
    return {
      normalized: '',
      rawTokens: [],
      filteredTokens: [],
      stemmedTokens: [],
      bigrams: [],
      uniqueStems: new Set<string>(),
    };
  }
  const rawTokens = normalized.split(' ').filter((t) => t.length > 1);
  const filteredTokens = rawTokens.filter((t) => !STOPWORDS.has(t));
  const stemmedTokens = filteredTokens.map(stemToken);
  const bigrams: string[] = [];
  for (let i = 0; i < rawTokens.length - 1; i += 1) {
    bigrams.push(`${rawTokens[i]} ${rawTokens[i + 1]}`);
  }
  return {
    normalized,
    rawTokens,
    filteredTokens,
    stemmedTokens,
    bigrams,
    uniqueStems: new Set(stemmedTokens),
  };
}

export function jaccardSimilarity(a: Set<string>, b: Set<string>): {
  score: number;
  shared: string[];
} {
  if (a.size === 0 || b.size === 0) return { score: 0, shared: [] };
  const shared: string[] = [];
  a.forEach((item) => {
    if (b.has(item)) shared.push(item);
  });
  const unionSize = a.size + b.size - shared.length;
  return {
    score: unionSize === 0 ? 0 : shared.length / unionSize,
    shared,
  };
}
