import type { Locality } from '@/lib/types';
import type { InsightLocalityTab } from '@/types/price-insights';

export interface MinimalLocalityMatchCandidate {
  id: string;
  name: string;
  slug: string;
  parent_area?: string | null;
  region?: string;
}

export interface InsightLocalityRowInput {
  name: string;
  slug: string;
  region: string;
  parent_area?: string | null;
  show_in_insights?: boolean | null;
  insights_sort_order?: number | null;
}

/**
 * Generates a URL-safe lowercase hyphenated slug from an arbitrary string.
 */
export function toLocalitySlug(text: string): string {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/&/g, ' and ')
    .replace(/\s+/g, '-')
    .replace(/[^\w-]+/g, '')
    .replace(/--+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * Generates a unique slug given a set of existing slugs (case-insensitive).
 */
export function generateUniqueSlug(
  baseName: string,
  existingSlugs: readonly string[]
): string {
  const taken = new Set<string>();
  for (let i = 0; i < existingSlugs.length; i += 1) {
    taken.add(existingSlugs[i].trim().toLowerCase());
  }

  const base = toLocalitySlug(baseName) || 'locality';
  if (!taken.has(base)) {
    return base;
  }

  let suffix = 2;
  while (taken.has(`${base}-${suffix}`)) {
    suffix += 1;
  }
  return `${base}-${suffix}`;
}

/**
 * Normalizes a locality name for case-insensitive comparison.
 */
export function normalizeLocalityName(value: string): string {
  return value.trim().replace(/\s+/g, ' ').toLowerCase();
}

/**
 * Appends 'East' or 'West' cleanly when a side is specified and not already present.
 */
export function composeLocalityNameWithSide(
  baseName: string,
  side: 'East' | 'West' | 'none'
): string {
  const clean = baseName.trim().replace(/\s+/g, ' ');
  if (!clean || side === 'none') return clean;
  const lower = clean.toLowerCase();
  if (lower.endsWith(' east') || lower.endsWith(' west')) {
    return clean;
  }
  return `${clean} ${side}`;
}

function expandSideAbbreviations(normalized: string): string {
  return normalized
    .replace(/\be$/i, 'east')
    .replace(/\bw$/i, 'west')
    .replace(/\bn$/i, 'north')
    .replace(/\bs$/i, 'south');
}

function compactKey(value: string): string {
  return expandSideAbbreviations(normalizeLocalityName(value)).replace(/[^a-z0-9]/g, '');
}

function levenshteinDistance(a: string, b: string): number {
  if (a === b) return 0;
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;

  const prev = new Array<number>(b.length + 1);
  const curr = new Array<number>(b.length + 1);

  for (let j = 0; j <= b.length; j += 1) {
    prev[j] = j;
  }

  for (let i = 1; i <= a.length; i += 1) {
    curr[0] = i;
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(
        prev[j] + 1,
        curr[j - 1] + 1,
        prev[j - 1] + cost
      );
    }
    for (let j = 0; j <= b.length; j += 1) {
      prev[j] = curr[j];
    }
  }

  return prev[b.length];
}

/**
 * Detects exact (case-insensitive) matches and likely typo / shorthand near matches
 * ("Did you mean Virar West?") before creating a new locality inline.
 */
export function findNearMatchLocalities<T extends MinimalLocalityMatchCandidate>(
  rawQuery: string,
  localities: T[],
  maxResults = 3
): { exactMatch: T | null; nearMatches: T[] } {
  const queryNorm = normalizeLocalityName(rawQuery);
  if (!queryNorm) {
    return { exactMatch: null, nearMatches: [] };
  }

  const querySlug = toLocalitySlug(rawQuery);
  const exactMatch =
    localities.find(
      (loc) =>
        normalizeLocalityName(loc.name) === queryNorm ||
        loc.slug.toLowerCase() === querySlug
    ) ?? null;

  if (exactMatch) {
    return { exactMatch, nearMatches: [] };
  }

  const qCompact = compactKey(rawQuery);
  if (qCompact.length < 3) {
    return { exactMatch: null, nearMatches: [] };
  }

  const scored: Array<{ loc: T; score: number }> = [];

  for (const loc of localities) {
    const locNorm = normalizeLocalityName(loc.name);
    const locCompact = compactKey(loc.name);
    const parentCompact = loc.parent_area ? compactKey(loc.parent_area) : '';

    if (locCompact === qCompact) {
      scored.push({ loc, score: 0 });
      continue;
    }

    if (locNorm.includes(queryNorm) || (queryNorm.length >= 4 && queryNorm.includes(locNorm))) {
      scored.push({ loc, score: 0.5 });
      continue;
    }

    if (parentCompact && parentCompact === qCompact) {
      scored.push({ loc, score: 1 });
      continue;
    }

    const dist = levenshteinDistance(qCompact, locCompact);
    const maxLen = Math.max(qCompact.length, locCompact.length);
    const maxAllowed = maxLen <= 6 ? 1 : Math.min(3, Math.floor(maxLen * 0.34));

    if (dist <= maxAllowed) {
      scored.push({ loc, score: 1 + dist });
    }
  }

  scored.sort((a, b) => {
    if (a.score !== b.score) return a.score - b.score;
    return a.loc.name.localeCompare(b.loc.name);
  });

  return {
    exactMatch: null,
    nearMatches: scored.slice(0, maxResults).map((s) => s.loc),
  };
}

/**
 * Derives ordered Insights corridor tabs directly from DB locality rows
 * (`show_in_insights === true`, grouped by `parent_area || name`, ordered by
 * minimum `insights_sort_order` ascending then name).
 */
export function buildInsightTabsFromLocalities(
  rows: InsightLocalityRowInput[]
): InsightLocalityTab[] {
  const groups = new Map<
    string,
    { tab: InsightLocalityTab; sortOrder: number }
  >();

  for (const row of rows) {
    if (row.show_in_insights !== true) continue;

    const areaName = (row.parent_area || row.name).trim();
    const areaSlug = toLocalitySlug(areaName);
    if (!areaSlug) continue;

    const order =
      typeof row.insights_sort_order === 'number' && Number.isFinite(row.insights_sort_order)
        ? row.insights_sort_order
        : 100;

    const existing = groups.get(areaSlug);
    if (!existing) {
      groups.set(areaSlug, {
        tab: {
          slug: areaSlug,
          name: areaName,
          region: row.region,
        },
        sortOrder: order,
      });
    } else if (order < existing.sortOrder) {
      existing.sortOrder = order;
    }
  }

  return Array.from(groups.values())
    .sort((a, b) => {
      if (a.sortOrder !== b.sortOrder) return a.sortOrder - b.sortOrder;
      return a.tab.name.localeCompare(b.tab.name);
    })
    .map((entry) => entry.tab);
}

/**
 * Orders homepage LocalityGrid localities:
 * 1. Featured homepage localities first (ordered by published count desc, sort order asc, name asc)
 * 2. Fallback / remaining localities strictly by highest published listing count desc
 *    (never alphabetical-only fallback when no localities are featured).
 */
export function sortLocalitiesForGrid(
  localities: Locality[],
  publishedCountById: Record<string, number> = {},
  limit = 8
): Locality[] {
  const getPublishedCount = (loc: Locality) => {
    const mapped = publishedCountById[loc.id];
    if (typeof mapped === 'number' && Number.isFinite(mapped)) return mapped;
    if (typeof loc.published_property_count === 'number') return loc.published_property_count;
    return 0;
  };

  const compare = (a: Locality, b: Locality) => {
    const pubDiff = getPublishedCount(b) - getPublishedCount(a);
    if (pubDiff !== 0) return pubDiff;

    const benchDiff = Number(b.listing_count || 0) - Number(a.listing_count || 0);
    if (benchDiff !== 0) return benchDiff;

    const orderA = a.insights_sort_order ?? 100;
    const orderB = b.insights_sort_order ?? 100;
    if (orderA !== orderB) return orderA - orderB;

    return a.name.localeCompare(b.name);
  };

  const featured = localities.filter((loc) => Boolean(loc.is_featured_homepage)).sort(compare);
  const nonFeatured = localities.filter((loc) => !loc.is_featured_homepage).sort(compare);

  return [...featured, ...nonFeatured].slice(0, limit);
}
