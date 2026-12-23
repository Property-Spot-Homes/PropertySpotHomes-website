import { createClient as createSupabaseClient } from '@supabase/supabase-js';
import { unstable_cache } from 'next/cache';
import { cache } from 'react';
import type { Database } from '@/types/supabase';
import type {
  AskingPriceHistogramResponse,
  GovtRegistrationsResponse,
  HeatmapResponse,
  InsightLocalityTab,
  LocalityInsightsBundle,
  MicromarketComparisonItem,
  MicromarketComparisonResponse,
  PriceByPropertyTypeResponse,
  PriceTrendPoint,
  PriceTrendResponse,
  RentalSupplyResponse,
  RentalSupplyRow,
  TopDevelopersResponse,
  TopProjectsResponse,
} from '@/types/price-insights';
import { getPriceGuideGroups } from '@/lib/api/price-guide';
import {
  buildPriceGuideInsight,
  buildPriceGuideViewHref,
  type PriceByPropertyTypeRow,
} from '@/lib/utils/price-guide-stats';
import {
  isProductionRuntime,
  shouldIndexInsightsPage,
  type InsightsIndexabilityInput,
} from '@/lib/utils/insights-visibility';
import {
  buildHeatmapData,
  type RawLocalityHeatmapInput,
} from '@/lib/utils/heatmap-stats';
import {
  formatIndianMoney,
  formatIndianPriceRange,
  formatPeriodRange,
  formatPricePsf,
} from '@/lib/utils/format-indian';
import {
  buildAskingPriceHistogram,
  computeAverage,
  computeMedian,
} from '@/lib/utils/price-stats';
import {
  rankDevelopersForArea,
  rankProjectsForArea,
  type ProjectInputForRanking,
  type ProjectStatusType,
  type RankedProject,
} from '@/lib/utils/insights-ranking';
import {
  buildInsightTabsFromLocalities,
  toLocalitySlug,
} from '@/lib/utils/locality-helpers';
import { getInsightsConfig } from '@/lib/api/insights-config';

const RENTAL_CONFIG_ORDER = ['1 RK / Studio', '1 BHK', '2 BHK', '3 BHK', '4 BHK'] as const;

function getPublicClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key) {
    return null;
  }

  return createSupabaseClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function toSlug(value: string): string {
  return toLocalitySlug(value);
}

function normalizeRentalConfig(raw: string | null): (typeof RENTAL_CONFIG_ORDER)[number] | null {
  if (!raw) return null;
  const trimmed = raw.trim().toUpperCase();
  if (trimmed === 'STUDIO' || trimmed === '1 RK' || trimmed === '1RK') return '1 RK / Studio';
  if (trimmed === '1 BHK' || trimmed === '1BHK') return '1 BHK';
  if (trimmed === '2 BHK' || trimmed === '2BHK') return '2 BHK';
  if (trimmed === '3 BHK' || trimmed === '3BHK') return '3 BHK';
  if (trimmed === '4 BHK' || trimmed === '4BHK') return '4 BHK';
  return null;
}

const INSIGHTS_CACHE_TAGS = ['insights', 'localities', 'properties', 'projects', 'price-guide'];

const loadAllLocalitiesSlimCached = cache(
  unstable_cache(
    async () => {
      const supabase = getPublicClient();
      if (!supabase) return [];

      const { data, error } = await supabase
        .from('localities')
        .select(
          'id, name, slug, region, parent_area, show_in_insights, insights_sort_order, center_lat, center_lng'
        )
        .order('insights_sort_order', { ascending: true })
        .order('name', { ascending: true });

      if (error || !data) return [];
      return data;
    },
    ['insights-all-localities-slim-v1'],
    { tags: ['localities', 'insights'], revalidate: 3600 }
  )
);

const loadInsightLocalityTabsCached = cache(
  unstable_cache(
    async (): Promise<InsightLocalityTab[]> => {
      const [rows, config] = await Promise.all([
        loadAllLocalitiesSlimCached(),
        getInsightsConfig(),
      ]);

      const activeRows = rows.filter((r) => Boolean(r.show_in_insights));
      if (activeRows.length === 0) {
        return [];
      }

      return buildInsightTabsFromLocalities(activeRows).map((tab) => ({
        ...tab,
        name: config.settings.tabLabels[tab.slug] || tab.name,
      }));
    },
    ['insights-locality-tabs-v1'],
    { tags: ['localities', 'insights'], revalidate: 3600 }
  )
);

/**
 * Returns ordered locality pill tabs driven solely by database configuration
 * (`show_in_insights = true`, ordered by `insights_sort_order ASC, name ASC`).
 */
export async function getInsightLocalityTabs(): Promise<InsightLocalityTab[]> {
  return loadInsightLocalityTabsCached();
}

export const resolveInsightLocalityMeta = cache(async (rawSlug: string): Promise<{
  slug: string;
  name: string;
  matchedSlugs: string[];
  matchedLocalityIds: string[];
  children: Array<{ id: string; name: string; slug: string }>;
}> => {
  const cleanSlug = toSlug(rawSlug || 'virar');
  const fallbackName = cleanSlug
    .replace(/-/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());

  const rows = await loadAllLocalitiesSlimCached();
  if (rows.length === 0) {
    return {
      slug: cleanSlug,
      name: fallbackName,
      matchedSlugs: [cleanSlug],
      matchedLocalityIds: [],
      children: [],
    };
  }

  const matchingRows = rows.filter((r) => {
    const parentSlug = toSlug(r.parent_area || r.name);
    return r.slug === cleanSlug || parentSlug === cleanSlug;
  });

  if (matchingRows.length === 0) {
    return {
      slug: cleanSlug,
      name: fallbackName,
      matchedSlugs: [cleanSlug],
      matchedLocalityIds: [],
      children: [],
    };
  }

  const exactRow = matchingRows.find((r) => r.slug === cleanSlug);
  const displayName =
    exactRow?.name ||
    matchingRows[0].parent_area ||
    matchingRows[0].name;

  return {
    slug: cleanSlug,
    name: displayName,
    matchedSlugs: Array.from(new Set([cleanSlug, ...matchingRows.map((r) => r.slug)])),
    matchedLocalityIds: matchingRows.map((r) => r.id),
    children: matchingRows.map((r) => ({ id: r.id, name: r.name, slug: r.slug })),
  };
});

export const findInsightLocalityMetaStrict = cache(async (rawSlug: string): Promise<{
  slug: string;
  name: string;
  region: string;
  matchedSlugs: string[];
  matchedLocalityIds: string[];
  children: Array<{ id: string; name: string; slug: string; region: string }>;
} | null> => {
  const cleanSlug = toSlug(rawSlug || '');
  if (!cleanSlug) return null;

  const rows = await loadAllLocalitiesSlimCached();
  const matchingRows = rows.filter((r) => {
    const parentSlug = toSlug(r.parent_area || r.name);
    return r.slug === cleanSlug || parentSlug === cleanSlug;
  });

  if (matchingRows.length === 0) {
    return null;
  }

  const exactRow = matchingRows.find((r) => r.slug === cleanSlug);
  const displayName =
    exactRow?.name ||
    matchingRows[0].parent_area ||
    matchingRows[0].name;

  return {
    slug: cleanSlug,
    name: displayName,
    region: exactRow?.region || matchingRows[0].region,
    matchedSlugs: Array.from(new Set([cleanSlug, ...matchingRows.map((r) => r.slug)])),
    matchedLocalityIds: matchingRows.map((r) => r.id),
    children: matchingRows.map((r) => ({
      id: r.id,
      name: r.name,
      slug: r.slug,
      region: r.region,
    })),
  };
});

const getLocalityInsightsIndexabilityCached = cache(
  unstable_cache(
    async (localitySlug: string) => loadLocalityInsightsIndexability(localitySlug),
    ['insights-indexability-v1'],
    { tags: INSIGHTS_CACHE_TAGS, revalidate: 3600 }
  )
);

/**
 * Checks whether /price-insights/[locality] is indexable:
 * requires >= 5 published listings OR at least 1 non-sample registration / Ready Reckoner row.
 */
export async function getLocalityInsightsIndexability(
  localitySlug: string
): Promise<InsightsIndexabilityInput & { indexable: boolean }> {
  return getLocalityInsightsIndexabilityCached(toSlug(localitySlug || 'virar'));
}

async function loadLocalityInsightsIndexability(
  localitySlug: string
): Promise<InsightsIndexabilityInput & { indexable: boolean }> {
  const [meta, config] = await Promise.all([
    resolveInsightLocalityMeta(localitySlug),
    getInsightsConfig(),
  ]);
  const supabase = getPublicClient();

  if (!supabase) {
    return {
      publishedListingCount: 0,
      realRegistrationCount: 0,
      realReadyReckonerCount: 0,
      indexable: false,
    };
  }

  const listingsPromise =
    meta.matchedLocalityIds.length > 0
      ? supabase
          .from('properties')
          .select('*', { count: 'exact', head: true })
          .in('locality_id', meta.matchedLocalityIds)
          .eq('status', 'published')
      : Promise.resolve({ count: 0 });

  const [listingsRes, regRes, rrRes] = await Promise.all([
    listingsPromise,
    supabase
      .from('registrations')
      .select('*', { count: 'exact', head: true })
      .in('locality_slug', meta.matchedSlugs)
      .eq('is_sample', false),
    supabase
      .from('ready_reckoner_rates')
      .select('*', { count: 'exact', head: true })
      .in('locality_slug', meta.matchedSlugs)
      .eq('is_sample', false),
  ]);

  const input: InsightsIndexabilityInput = {
    publishedListingCount: listingsRes.count ?? 0,
    realRegistrationCount: regRes.count ?? 0,
    realReadyReckonerCount: rrRes.count ?? 0,
  };

  return {
    ...input,
    indexable: shouldIndexInsightsPage(input, {
      minPublishedListings: config.settings.minPublishedListingsForIndex,
    }),
  };
}

const getPriceTrendDataCached = cache(
  unstable_cache(
    async (localitySlug: string) => loadPriceTrendData(localitySlug),
    ['insights-price-trend-v1'],
    { tags: INSIGHTS_CACHE_TAGS, revalidate: 3600 }
  )
);

/**
 * Card 1 (Phase 1): Quarterly Price Trend (`price_snapshots`, carpet area basis).
 */
export async function getPriceTrendData(localitySlug: string): Promise<PriceTrendResponse> {
  return getPriceTrendDataCached(toSlug(localitySlug || 'virar'));
}

async function loadPriceTrendData(localitySlug: string): Promise<PriceTrendResponse> {
  const meta = await resolveInsightLocalityMeta(localitySlug);
  const supabase = getPublicClient();
  const isProd = isProductionRuntime();

  if (!supabase) {
    return {
      localitySlug: meta.slug,
      localityName: meta.name,
      hasEnoughData: false,
      isSample: false,
      points: [],
      latestAvgPsf: null,
      qoqChangePct: null,
      direction: 'insufficient',
      insight: `Not enough quarterly listing history yet for ${meta.name}.`,
      sourceLabel: 'Property Spot listings (carpet area)',
      periodLabel: 'Insufficient data',
    };
  }

  let snapQuery = supabase
    .from('price_snapshots')
    .select('quarter, quarter_label, quarter_start, avg_price_psf, median_price_psf, listing_count, source, is_sample')
    .eq('locality_slug', meta.slug)
    .order('quarter_start', { ascending: false })
    .limit(8);
  if (isProd) snapQuery = snapQuery.eq('is_sample', false);

  let { data: snapshots } = await snapQuery;

  if ((!snapshots || snapshots.length < 2) && meta.matchedSlugs.length > 1) {
    let childSnapQuery = supabase
      .from('price_snapshots')
      .select('quarter, quarter_label, quarter_start, avg_price_psf, median_price_psf, listing_count, source, is_sample')
      .in('locality_slug', meta.matchedSlugs)
      .order('quarter_start', { ascending: false })
      .limit(8);
    if (isProd) childSnapQuery = childSnapQuery.eq('is_sample', false);

    const { data: childSnapshots } = await childSnapQuery;

    if (childSnapshots && childSnapshots.length > (snapshots?.length ?? 0)) {
      snapshots = childSnapshots;
    }
  }

  const orderedPoints: PriceTrendPoint[] = (snapshots ?? [])
    .slice()
    .reverse()
    .map((row) => ({
      quarter: row.quarter,
      quarterLabel: row.quarter_label,
      quarterStart: row.quarter_start,
      avgPricePsf: Number(row.avg_price_psf),
      medianPricePsf: Number(row.median_price_psf),
      listingCount: Number(row.listing_count),
    }));

  const snapshotsHaveSample = (snapshots ?? []).some((s) => Boolean(s.is_sample));

  if (orderedPoints.length < 2) {
    let rrQuery = supabase
      .from('ready_reckoner_rates')
      .select('year, rate_psf, zone_code, source, is_sample')
      .in('locality_slug', meta.matchedSlugs)
      .order('year', { ascending: false })
      .limit(1);
    let regFallbackQuery = supabase
      .from('registrations')
      .select('period_start, period_end, avg_rate_psf, transactions, source, is_sample')
      .in('locality_slug', meta.matchedSlugs)
      .order('period_end', { ascending: false })
      .limit(1);
    if (isProd) {
      rrQuery = rrQuery.eq('is_sample', false);
      regFallbackQuery = regFallbackQuery.eq('is_sample', false);
    }

    const [{ data: rrRows }, { data: regRows }] = await Promise.all([
      rrQuery,
      regFallbackQuery,
    ]);

    const rr = rrRows?.[0]
      ? {
          year: rrRows[0].year,
          ratePsf: Number(rrRows[0].rate_psf),
          zoneCode: rrRows[0].zone_code,
          source: rrRows[0].source,
          isSample: Boolean(rrRows[0].is_sample),
        }
      : null;

    const reg = regRows?.[0]
      ? {
          periodLabel: formatPeriodRange(regRows[0].period_start, regRows[0].period_end),
          avgRatePsf: Number(regRows[0].avg_rate_psf),
          transactions: Number(regRows[0].transactions),
          source: regRows[0].source,
          isSample: Boolean(regRows[0].is_sample),
        }
      : null;

    const fallbackSentence = rr
      ? `Not enough quarterly asking-price data yet; ${rr.year} Ready Reckoner benchmark is ${formatPricePsf(rr.ratePsf, false)}.`
      : reg
      ? `Not enough quarterly asking-price data yet; IGR registered rate is ${formatPricePsf(reg.avgRatePsf, false)} (agreement basis).`
      : `Not enough quarterly listing snapshots in ${meta.name} yet to compute a trend.`;

    return {
      localitySlug: meta.slug,
      localityName: meta.name,
      hasEnoughData: false,
      isSample: Boolean(snapshotsHaveSample || rr?.isSample || reg?.isSample),
      points: orderedPoints,
      latestAvgPsf: null,
      qoqChangePct: null,
      direction: 'insufficient',
      insight: fallbackSentence,
      sourceLabel: rr
        ? `${rr.source} (zone basis)`
        : reg
        ? `${reg.source} (agreement basis)`
        : 'Property Spot listings (carpet area)',
      periodLabel: rr ? `FY ${rr.year}` : reg ? reg.periodLabel : 'Awaiting 2+ quarters',
      fallback: {
        readyReckoner: rr,
        registration: reg,
      },
    };
  }

  const prev = orderedPoints[orderedPoints.length - 2];
  const latest = orderedPoints[orderedPoints.length - 1];
  const rawPct =
    prev.avgPricePsf > 0
      ? ((latest.avgPricePsf - prev.avgPricePsf) / prev.avgPricePsf) * 100
      : 0;
  const qoqChangePct = Math.round(rawPct * 10) / 10;

  let direction: 'up' | 'down' | 'flat' = 'flat';
  if (qoqChangePct >= 0.3) direction = 'up';
  else if (qoqChangePct <= -0.3) direction = 'down';

  const formattedLatest = formatPricePsf(latest.avgPricePsf);
  const absPct = Math.abs(qoqChangePct).toFixed(1);

  let insight: string;
  if (direction === 'up') {
    insight = `Average carpet-area asking rates in ${meta.name} rose ${absPct}% QoQ to ${formattedLatest} in ${latest.quarterLabel}.`;
  } else if (direction === 'down') {
    insight = `Average carpet-area asking rates in ${meta.name} softened ${absPct}% QoQ to ${formattedLatest} in ${latest.quarterLabel}.`;
  } else {
    insight = `Average carpet-area asking rates in ${meta.name} held steady QoQ at ${formattedLatest} in ${latest.quarterLabel}.`;
  }

  const rawSource = snapshots?.[0]?.source || 'Property Spot listings';
  const periodLabel = `${orderedPoints[0].quarterLabel}–${latest.quarterLabel}`;

  return {
    localitySlug: meta.slug,
    localityName: meta.name,
    hasEnoughData: true,
    isSample: snapshotsHaveSample,
    points: orderedPoints,
    latestAvgPsf: latest.avgPricePsf,
    qoqChangePct,
    direction,
    insight,
    sourceLabel: `${rawSource} (carpet area)`,
    periodLabel,
  };
}

const getGovtRegistrationsDataCached = cache(
  unstable_cache(
    async (localitySlug: string) => loadGovtRegistrationsData(localitySlug),
    ['insights-govt-registrations-v1'],
    { tags: INSIGHTS_CACHE_TAGS, revalidate: 3600 }
  )
);

/**
 * Card 2 (Batch A): Govt. Registrations aggregated across child localities of `parent_area`.
 */
export async function getGovtRegistrationsData(
  localitySlug: string
): Promise<GovtRegistrationsResponse> {
  return getGovtRegistrationsDataCached(toSlug(localitySlug || 'virar'));
}

async function loadGovtRegistrationsData(
  localitySlug: string
): Promise<GovtRegistrationsResponse> {
  const meta = await resolveInsightLocalityMeta(localitySlug);
  const supabase = getPublicClient();

  const emptyResult: GovtRegistrationsResponse = {
    localitySlug: meta.slug,
    localityName: meta.name,
    hasEnoughData: false,
    isSample: false,
    transactions: 0,
    grossValue: 0,
    avgRatePsf: 0,
    childLocalitiesCount: 0,
    insight: `No IGR Maharashtra registration records found yet for ${meta.name}.`,
    sourceLabel: 'IGR Maharashtra (registered agreement basis)',
    periodLabel: 'No data yet',
  };

  if (!supabase) return emptyResult;

  const childSlugs = meta.children.map((c) => c.slug);
  const lookupSlugs = childSlugs.length > 0 ? Array.from(new Set([...childSlugs, meta.slug])) : [meta.slug];
  const isProd = isProductionRuntime();

  let regQuery = supabase
    .from('registrations')
    .select('locality_slug, period_start, period_end, transactions, gross_value, avg_rate_psf, source, is_sample')
    .in('locality_slug', lookupSlugs)
    .order('period_end', { ascending: false });
  if (isProd) regQuery = regQuery.eq('is_sample', false);

  const { data: rows, error } = await regQuery;

  if (error || !rows || rows.length === 0) {
    return emptyResult;
  }

  // Prefer child locality rows to prevent double-counting if a parent row also exists;
  // otherwise use parent slug rows.
  const childRows = rows.filter((r) => childSlugs.includes(r.locality_slug));
  const candidateRows = childRows.length > 0 ? childRows : rows;

  // Keep the latest period per locality_slug (most recent period_end)
  const latestBySlug = new Map<string, (typeof candidateRows)[number]>();
  for (const row of candidateRows) {
    if (!latestBySlug.has(row.locality_slug)) {
      latestBySlug.set(row.locality_slug, row);
    }
  }

  const activeRows = Array.from(latestBySlug.values());
  if (activeRows.length === 0) return emptyResult;

  let totalTransactions = 0;
  let totalGrossValue = 0;
  let weightedRateSum = 0;
  let minStart = activeRows[0].period_start;
  let maxEnd = activeRows[0].period_end;

  for (const row of activeRows) {
    const tx = Number(row.transactions);
    const gross = Number(row.gross_value);
    const rate = Number(row.avg_rate_psf);

    totalTransactions += tx;
    totalGrossValue += gross;
    weightedRateSum += rate * (tx > 0 ? tx : 1);

    if (row.period_start < minStart) minStart = row.period_start;
    if (row.period_end > maxEnd) maxEnd = row.period_end;
  }

  const totalWeight = totalTransactions > 0 ? totalTransactions : activeRows.length;
  const weightedAvgRate = Math.round(weightedRateSum / totalWeight);
  const periodLabel = formatPeriodRange(minStart, maxEnd);
  const isSample = activeRows.some((r) => Boolean(r.is_sample));
  const rawSource = activeRows[0].source || 'IGR Maharashtra';

  return {
    localitySlug: meta.slug,
    localityName: meta.name,
    hasEnoughData: totalTransactions > 0,
    isSample,
    transactions: totalTransactions,
    grossValue: totalGrossValue,
    avgRatePsf: weightedAvgRate,
    childLocalitiesCount: activeRows.length,
    insight: `${totalTransactions.toLocaleString('en-IN')} registered sales worth ${formatIndianMoney(
      totalGrossValue
    )} recorded in ${meta.name} at ${formatPricePsf(weightedAvgRate, false)}.`,
    sourceLabel: `${rawSource} (registered agreement basis)`,
    periodLabel,
  };
}

const getMicromarketComparisonDataCached = cache(
  unstable_cache(
    async (localitySlug: string) => loadMicromarketComparisonData(localitySlug),
    ['insights-micromarkets-v1'],
    { tags: INSIGHTS_CACHE_TAGS, revalidate: 3600 }
  )
);

/**
 * Card 3 (Batch A): Micromarket Price Comparison across child localities.
 * Prefers IGR registration rate; falls back to Ready Reckoner ASR rate per row.
 */
export async function getMicromarketComparisonData(
  localitySlug: string
): Promise<MicromarketComparisonResponse> {
  return getMicromarketComparisonDataCached(toSlug(localitySlug || 'virar'));
}

async function loadMicromarketComparisonData(
  localitySlug: string
): Promise<MicromarketComparisonResponse> {
  const meta = await resolveInsightLocalityMeta(localitySlug);
  const supabase = getPublicClient();

  const emptyResult: MicromarketComparisonResponse = {
    localitySlug: meta.slug,
    localityName: meta.name,
    hasEnoughData: false,
    isSample: false,
    items: [],
    maxRatePsf: 0,
    insight: `No sub-locality registration or Ready Reckoner rates available yet for ${meta.name}.`,
    sourceLabel: 'IGR registered / Ready Reckoner ASR (agreement/zone basis)',
    periodLabel: 'No data yet',
  };

  if (!supabase) return emptyResult;

  const targetChildren =
    meta.children.length > 0
      ? meta.children
      : [{ id: '', name: meta.name, slug: meta.slug }];

  const targetSlugs = targetChildren.map((c) => c.slug);
  const isProd = isProductionRuntime();

  let mmRegQuery = supabase
    .from('registrations')
    .select('locality_slug, period_start, period_end, avg_rate_psf, is_sample')
    .in('locality_slug', targetSlugs)
    .order('period_end', { ascending: false });
  let mmRrQuery = supabase
    .from('ready_reckoner_rates')
    .select('locality_slug, year, rate_psf, is_sample')
    .in('locality_slug', targetSlugs)
    .order('year', { ascending: false });
  if (isProd) {
    mmRegQuery = mmRegQuery.eq('is_sample', false);
    mmRrQuery = mmRrQuery.eq('is_sample', false);
  }

  const [{ data: regRows }, { data: rrRows }] = await Promise.all([
    mmRegQuery,
    mmRrQuery,
  ]);

  const latestRegBySlug = new Map<string, NonNullable<typeof regRows>[number]>();
  for (const row of regRows ?? []) {
    if (!latestRegBySlug.has(row.locality_slug) && Number(row.avg_rate_psf) > 0) {
      latestRegBySlug.set(row.locality_slug, row);
    }
  }

  const latestRrBySlug = new Map<string, NonNullable<typeof rrRows>[number]>();
  for (const row of rrRows ?? []) {
    if (!latestRrBySlug.has(row.locality_slug) && Number(row.rate_psf) > 0) {
      latestRrBySlug.set(row.locality_slug, row);
    }
  }

  const rawItems: Array<Omit<MicromarketComparisonItem, 'progressPct'>> = [];

  for (const child of targetChildren) {
    const reg = latestRegBySlug.get(child.slug);
    if (reg) {
      rawItems.push({
        slug: child.slug,
        name: child.name,
        avgRatePsf: Math.round(Number(reg.avg_rate_psf)),
        source: 'IGR Registered',
        periodLabel: formatPeriodRange(reg.period_start, reg.period_end),
        isSample: Boolean(reg.is_sample),
      });
      continue;
    }

    const rr = latestRrBySlug.get(child.slug);
    if (rr) {
      rawItems.push({
        slug: child.slug,
        name: child.name,
        avgRatePsf: Math.round(Number(rr.rate_psf)),
        source: 'Ready Reckoner',
        periodLabel: `ASR ${rr.year}`,
        isSample: Boolean(rr.is_sample),
      });
    }
  }

  if (rawItems.length === 0) return emptyResult;

  rawItems.sort((a, b) => b.avgRatePsf - a.avgRatePsf);
  const maxRatePsf = rawItems[0].avgRatePsf;

  const items: MicromarketComparisonItem[] = rawItems.map((item) => ({
    ...item,
    progressPct: maxRatePsf > 0 ? Math.max(8, Math.round((item.avgRatePsf / maxRatePsf) * 100)) : 0,
  }));

  const isSample = items.some((i) => i.isSample);
  const top = items[0];
  const bottom = items[items.length - 1];

  let insight: string;
  if (items.length >= 2 && bottom.avgRatePsf > 0) {
    const diffPct = Math.round(((top.avgRatePsf - bottom.avgRatePsf) / bottom.avgRatePsf) * 100);
    insight = `${top.name} commands ${formatPricePsf(top.avgRatePsf, false)}, ${diffPct}% higher than ${bottom.name} (${formatPricePsf(bottom.avgRatePsf, false)}).`;
  } else {
    insight = `${top.name} benchmark stands at ${formatPricePsf(top.avgRatePsf, false)} (${top.source}).`;
  }

  return {
    localitySlug: meta.slug,
    localityName: meta.name,
    hasEnoughData: true,
    isSample,
    items,
    maxRatePsf,
    insight,
    sourceLabel: 'IGR registered / Ready Reckoner ASR (agreement/zone basis)',
    periodLabel: items[0].periodLabel,
  };
}

const getAskingPriceHistogramDataCached = cache(
  unstable_cache(
    async (localitySlug: string) => loadAskingPriceHistogramData(localitySlug),
    ['insights-asking-price-v1'],
    { tags: INSIGHTS_CACHE_TAGS, revalidate: 3600 }
  )
);

/**
 * Card 4 (Batch A): Asking Price histogram of published sale listings (carpet area basis).
 */
export async function getAskingPriceHistogramData(
  localitySlug: string
): Promise<AskingPriceHistogramResponse> {
  return getAskingPriceHistogramDataCached(toSlug(localitySlug || 'virar'));
}

async function loadAskingPriceHistogramData(
  localitySlug: string
): Promise<AskingPriceHistogramResponse> {
  const meta = await resolveInsightLocalityMeta(localitySlug);
  const supabase = getPublicClient();

  const emptyBuckets = buildAskingPriceHistogram([]);
  const makeThinResponse = (count: number): AskingPriceHistogramResponse => ({
    localitySlug: meta.slug,
    localityName: meta.name,
    hasEnoughData: false,
    isSample: false,
    totalListings: count,
    medianPricePsf: null,
    avgPricePsf: null,
    buckets: emptyBuckets,
    insight:
      count === 0
        ? `No published sale listings with carpet area found yet in ${meta.name}.`
        : `Only ${count} active sale listing${count === 1 ? '' : 's'} in ${meta.name}; at least 5 needed for distribution.`,
    sourceLabel: 'Property Spot sale listings (carpet area)',
    periodLabel: 'Live inventory',
  });

  if (!supabase || meta.matchedLocalityIds.length === 0) {
    return makeThinResponse(0);
  }

  const { data: rows, error } = await supabase
    .from('properties')
    .select('price, carpet_area_sqft')
    .in('locality_id', meta.matchedLocalityIds)
    .eq('listing_type', 'sale')
    .eq('status', 'published')
    .in('category', ['Apartment', 'Row House', 'Bungalow'])
    .gt('price', 0)
    .gt('carpet_area_sqft', 0);

  if (error || !rows) return makeThinResponse(0);

  const psfValues = rows
    .map((r) => Number(r.price) / Number(r.carpet_area_sqft))
    .filter((v) => Number.isFinite(v) && v > 0);

  if (psfValues.length < 5) {
    return makeThinResponse(psfValues.length);
  }

  const medianPsf = Math.round(computeMedian(psfValues) ?? 0);
  const avgPsf = Math.round(computeAverage(psfValues) ?? 0);
  const buckets = buildAskingPriceHistogram(psfValues);

  return {
    localitySlug: meta.slug,
    localityName: meta.name,
    hasEnoughData: true,
    isSample: false,
    totalListings: psfValues.length,
    medianPricePsf: medianPsf,
    avgPricePsf: avgPsf,
    buckets,
    insight: `Across ${psfValues.length} published sale listings in ${meta.name}, the median asking rate is ${formatPricePsf(
      medianPsf,
      false
    )} (carpet area).`,
    sourceLabel: 'Property Spot sale listings (carpet area)',
    periodLabel: 'Live inventory',
  };
}

const getRentalSupplyDataCached = cache(
  unstable_cache(
    async (localitySlug: string) => loadRentalSupplyData(localitySlug),
    ['insights-rental-supply-v1'],
    { tags: INSIGHTS_CACHE_TAGS, revalidate: 3600 }
  )
);

/**
 * Card 5 (Batch A): Rental Supply median monthly rent by configuration (1 RK/Studio to 4 BHK).
 */
export async function getRentalSupplyData(
  localitySlug: string
): Promise<RentalSupplyResponse> {
  return getRentalSupplyDataCached(toSlug(localitySlug || 'virar'));
}

async function loadRentalSupplyData(
  localitySlug: string
): Promise<RentalSupplyResponse> {
  const meta = await resolveInsightLocalityMeta(localitySlug);
  const supabase = getPublicClient();

  const viewMoreHref =
    meta.children.length === 1
      ? `/rent?locality=${encodeURIComponent(meta.children[0].slug)}`
      : `/rent?q=${encodeURIComponent(meta.name)}`;

  const makeThinResponse = (count: number): RentalSupplyResponse => ({
    localitySlug: meta.slug,
    localityName: meta.name,
    hasEnoughData: false,
    isSample: false,
    totalListings: count,
    rows: [],
    viewMoreHref,
    insight:
      count === 0
        ? `No published rental listings found yet in ${meta.name}.`
        : `Only ${count} published rent listing${count === 1 ? '' : 's'} in ${meta.name}; at least 5 needed for medians.`,
    sourceLabel: 'Property Spot rent listings (carpet area)',
    periodLabel: 'Live inventory',
  });

  if (!supabase || meta.matchedLocalityIds.length === 0) {
    return makeThinResponse(0);
  }

  const { data: listings, error } = await supabase
    .from('properties')
    .select('configuration, price')
    .in('locality_id', meta.matchedLocalityIds)
    .eq('listing_type', 'rent')
    .eq('status', 'published')
    .gt('price', 0);

  if (error || !listings) return makeThinResponse(0);

  const grouped = new Map<string, number[]>();
  let totalMatched = 0;

  for (const item of listings) {
    const configKey = normalizeRentalConfig(item.configuration);
    const rent = Number(item.price);
    if (!configKey || !Number.isFinite(rent) || rent <= 0) continue;

    totalMatched += 1;
    const arr = grouped.get(configKey) ?? [];
    arr.push(rent);
    grouped.set(configKey, arr);
  }

  if (totalMatched < 5) {
    return makeThinResponse(totalMatched);
  }

  const rows: RentalSupplyRow[] = [];
  for (const config of RENTAL_CONFIG_ORDER) {
    const prices = grouped.get(config);
    if (!prices || prices.length === 0) continue;
    const med = Math.round(computeMedian(prices) ?? 0);
    rows.push({
      configuration: config,
      listingCount: prices.length,
      medianMonthlyRent: med,
      minRent: Math.min(...prices),
      maxRent: Math.max(...prices),
    });
  }

  const mostPopular = [...rows].sort((a, b) => b.listingCount - a.listingCount)[0];
  const insight = mostPopular
    ? `${mostPopular.configuration} leads ${meta.name} rentals (${mostPopular.listingCount} active) with a median rent of ₹${mostPopular.medianMonthlyRent.toLocaleString(
        'en-IN'
      )}/mo.`
    : `Rental supply across ${totalMatched} active listings in ${meta.name}.`;

  return {
    localitySlug: meta.slug,
    localityName: meta.name,
    hasEnoughData: rows.length > 0,
    isSample: false,
    totalListings: totalMatched,
    rows,
    viewMoreHref,
    insight,
    sourceLabel: 'Property Spot rent listings (carpet area)',
    periodLabel: 'Live inventory',
  };
}

const loadRankedPublishedProjectsBySlugCached = cache(
  async (cleanSlug: string): Promise<RankedProject[]> => {
    const supabase = getPublicClient();
    if (!supabase) return [];
    const meta = await resolveInsightLocalityMeta(cleanSlug);
    return loadRankedPublishedProjectsForArea(supabase, meta);
  }
);

async function loadRankedPublishedProjectsForArea(
  supabase: NonNullable<ReturnType<typeof getPublicClient>>,
  meta: Awaited<ReturnType<typeof resolveInsightLocalityMeta>>
): Promise<RankedProject[]> {
  const isProd = isProductionRuntime();
  let projQuery = supabase
    .from('projects')
    .select(
      'id, name, slug, developer_id, locality_id, locality_slug, status, rera_no, price_min, price_max, is_featured, sort_order, is_sample'
    )
    .eq('is_published', true)
    .in('locality_slug', meta.matchedSlugs);
  if (isProd) projQuery = projQuery.eq('is_sample', false);

  const { data: projectRows, error } = await projQuery;

  if (error || !projectRows || projectRows.length === 0) {
    return [];
  }

  const projectIds = projectRows.map((p) => p.id);
  const { data: linkedListings } = await supabase
    .from('properties')
    .select('project_id, price')
    .in('project_id', projectIds)
    .eq('status', 'published')
    .eq('listing_type', 'sale')
    .gt('price', 0);

  const pricesByProject = new Map<string, number[]>();
  for (const listing of linkedListings ?? []) {
    if (!listing.project_id) continue;
    const arr = pricesByProject.get(listing.project_id) ?? [];
    arr.push(Number(listing.price));
    pricesByProject.set(listing.project_id, arr);
  }

  const localityNameBySlug = new Map(meta.children.map((c) => [c.slug, c.name]));

  const inputs: ProjectInputForRanking[] = projectRows.map((p) => ({
    id: p.id,
    name: p.name,
    slug: p.slug,
    developerId: p.developer_id,
    localitySlug: p.locality_slug,
    localityName: localityNameBySlug.get(p.locality_slug) || meta.name,
    status: (p.status as ProjectStatusType) || 'under_construction',
    reraNo: p.rera_no,
    isFeatured: Boolean(p.is_featured),
    sortOrder: Number(p.sort_order ?? 100),
    isSample: Boolean(p.is_sample),
    manualPriceMin: p.price_min !== null ? Number(p.price_min) : null,
    manualPriceMax: p.price_max !== null ? Number(p.price_max) : null,
    listingPrices: pricesByProject.get(p.id) ?? [],
  }));

  return rankProjectsForArea(inputs);
}

const getTopDevelopersDataCached = cache(
  unstable_cache(
    async (localitySlug: string) => loadTopDevelopersData(localitySlug),
    ['insights-top-developers-v1'],
    { tags: INSIGHTS_CACHE_TAGS, revalidate: 3600 }
  )
);

/**
 * Card 7 (Batch B): Top Developers ranked by published project count in the parent area.
 */
export async function getTopDevelopersData(
  localitySlug: string
): Promise<TopDevelopersResponse> {
  return getTopDevelopersDataCached(toSlug(localitySlug || 'virar'));
}

async function loadTopDevelopersData(
  localitySlug: string
): Promise<TopDevelopersResponse> {
  const meta = await resolveInsightLocalityMeta(localitySlug);
  const supabase = getPublicClient();
  const viewMoreHref =
    meta.children.length === 1
      ? `/buy?locality=${encodeURIComponent(meta.children[0].slug)}`
      : `/buy?q=${encodeURIComponent(meta.name)}`;

  const emptyResult: TopDevelopersResponse = {
    localitySlug: meta.slug,
    localityName: meta.name,
    hasEnoughData: false,
    isSample: false,
    developers: [],
    viewMoreHref,
    insight: `No published developers with active projects found in ${meta.name} yet.`,
    sourceLabel: 'Property Spot developers & projects (listing/manual price range)',
    periodLabel: 'Active directory',
  };

  if (!supabase) return emptyResult;

  const rankedProjects = await loadRankedPublishedProjectsBySlugCached(meta.slug);
  const developerIds = Array.from(
    new Set(rankedProjects.map((p) => p.developerId).filter((id): id is string => Boolean(id)))
  );

  if (developerIds.length === 0) {
    return emptyResult;
  }

  let devQuery = supabase
    .from('developers')
    .select('id, name, slug, logo_url, established_year, website, is_featured, is_sample')
    .eq('is_published', true)
    .in('id', developerIds);
  if (isProductionRuntime()) devQuery = devQuery.eq('is_sample', false);

  const { data: devRows, error } = await devQuery;

  if (error || !devRows || devRows.length === 0) {
    return emptyResult;
  }

  const rankedDevelopers = rankDevelopersForArea(
    devRows.map((d) => ({
      id: d.id,
      name: d.name,
      slug: d.slug,
      logoUrl: d.logo_url,
      establishedYear: d.established_year,
      website: d.website,
      isFeatured: Boolean(d.is_featured),
      isSample: Boolean(d.is_sample),
    })),
    rankedProjects
  );

  if (rankedDevelopers.length === 0) {
    return emptyResult;
  }

  const leader = rankedDevelopers[0];
  const isSample = rankedDevelopers.some((d) => d.isSample);
  const expSegment =
    leader.yearsExperience !== null ? ` with ${leader.yearsExperience} yrs experience` : '';

  return {
    localitySlug: meta.slug,
    localityName: meta.name,
    hasEnoughData: true,
    isSample,
    developers: rankedDevelopers,
    viewMoreHref,
    insight: `${leader.name} leads ${meta.name} with ${leader.projectCount} published project${
      leader.projectCount === 1 ? '' : 's'
    }${expSegment} (${formatIndianPriceRange(leader.minPrice, leader.maxPrice)}).`,
    sourceLabel: 'Property Spot developers & projects (listing/manual price range)',
    periodLabel: 'Active directory',
  };
}

const getTopProjectsDataCached = cache(
  unstable_cache(
    async (localitySlug: string) => loadTopProjectsData(localitySlug),
    ['insights-top-projects-v1'],
    { tags: INSIGHTS_CACHE_TAGS, revalidate: 3600 }
  )
);

/**
 * Card 8 (Batch B): Top Projects ordered by is_featured, sort_order, and linked listings.
 */
export async function getTopProjectsData(
  localitySlug: string
): Promise<TopProjectsResponse> {
  return getTopProjectsDataCached(toSlug(localitySlug || 'virar'));
}

async function loadTopProjectsData(
  localitySlug: string
): Promise<TopProjectsResponse> {
  const meta = await resolveInsightLocalityMeta(localitySlug);
  const supabase = getPublicClient();
  const viewMoreHref =
    meta.children.length === 1
      ? `/buy?locality=${encodeURIComponent(meta.children[0].slug)}`
      : `/buy?q=${encodeURIComponent(meta.name)}`;

  const emptyResult: TopProjectsResponse = {
    localitySlug: meta.slug,
    localityName: meta.name,
    hasEnoughData: false,
    isSample: false,
    projects: [],
    viewMoreHref,
    insight: `No published residential projects listed in ${meta.name} yet.`,
    sourceLabel: 'Property Spot developers & projects (linked sale listings / project range)',
    periodLabel: 'Active directory',
  };

  if (!supabase) return emptyResult;

  const rankedProjects = await loadRankedPublishedProjectsBySlugCached(meta.slug);
  if (rankedProjects.length === 0) {
    return emptyResult;
  }

  const isSample = rankedProjects.some((p) => p.isSample);
  const top = rankedProjects[0];

  return {
    localitySlug: meta.slug,
    localityName: meta.name,
    hasEnoughData: true,
    isSample,
    projects: rankedProjects,
    viewMoreHref,
    insight: `${rankedProjects.length} published project${
      rankedProjects.length === 1 ? '' : 's'
    } in ${meta.name}, led by ${top.name} (${formatIndianPriceRange(top.minPrice, top.maxPrice)}).`,
    sourceLabel: 'Property Spot developers & projects (linked sale listings / project range)',
    periodLabel: 'Active directory',
  };
}

const getPriceByPropertyTypeDataCached = cache(
  unstable_cache(
    async (localitySlug: string) => loadPriceByPropertyTypeData(localitySlug),
    ['insights-price-by-type-v1'],
    { tags: INSIGHTS_CACHE_TAGS, revalidate: 3600 }
  )
);

/**
 * Price by Property Type: reuses `getPriceGuideGroups` from `price-guide.ts`
 * scoped strictly to published sale listings in the active locality.
 */
export async function getPriceByPropertyTypeData(
  localitySlug: string
): Promise<PriceByPropertyTypeResponse> {
  return getPriceByPropertyTypeDataCached(toSlug(localitySlug || 'virar'));
}

async function loadPriceByPropertyTypeData(
  localitySlug: string
): Promise<PriceByPropertyTypeResponse> {
  const meta = await resolveInsightLocalityMeta(localitySlug);
  const singleLocalitySlug = meta.children.length === 1 ? meta.children[0].slug : null;

  const groups = await getPriceGuideGroups({
    localityIds: meta.matchedLocalityIds,
    strictLocalityOnly: true,
  });

  const rows: PriceByPropertyTypeRow[] = [];

  for (const group of groups) {
    const stats = group.resolvedStats;
    if (!stats || stats.count < 1) continue;

    rows.push({
      id: group.id,
      displayName: group.displayName,
      propertyCategory: group.propertyCategory,
      configuration: group.configuration,
      count: stats.count,
      min: stats.min,
      avg: stats.avg,
      max: stats.max,
      displayMode: stats.displayMode,
      viewPropertiesHref: buildPriceGuideViewHref(group, {
        localityName: meta.name,
        singleLocalitySlug,
      }),
    });
  }

  const totalListings = rows.reduce((acc, r) => acc + r.count, 0);

  return {
    localitySlug: meta.slug,
    localityName: meta.name,
    hasEnoughData: rows.length > 0,
    isSample: false,
    totalListings,
    rows,
    insight: buildPriceGuideInsight(meta.name, rows),
    sourceLabel: 'Property Spot listings',
    periodLabel: 'Live inventory',
  };
}

const getHeatmapDataCached = cache(
  unstable_cache(
    async (localitySlug: string) => loadHeatmapData(localitySlug),
    ['insights-heatmap-v1'],
    { tags: INSIGHTS_CACHE_TAGS, revalidate: 3600 }
  )
);

/**
 * Card 1 (Batch C Part 2): Property Rates Heatmap across corridor localities (no polygons).
 * Priority per locality: IGR Registered > Ready Reckoner > Median Asking (>= 5 listings).
 */
export async function getHeatmapData(
  localitySlug: string
): Promise<HeatmapResponse> {
  return getHeatmapDataCached(toSlug(localitySlug || 'virar'));
}

async function loadHeatmapData(
  localitySlug: string
): Promise<HeatmapResponse> {
  const meta = await resolveInsightLocalityMeta(localitySlug);
  const supabase = getPublicClient();
  const isProd = isProductionRuntime();

  const emptyResult: HeatmapResponse = {
    localitySlug: meta.slug,
    localityName: meta.name,
    hasEnoughData: false,
    isSample: false,
    markers: [],
    legendBuckets: [],
    sourcesUsed: [],
    exploreHref: `/price-insights/${meta.slug}`,
    insight: `Benchmark rates across corridor localities are not available yet.`,
    sourceLabel: 'IGR Registered / Ready Reckoner / Property Spot listings',
    periodLabel: 'Insufficient data',
  };

  if (!supabase) return emptyResult;

  let regQuery = supabase
    .from('registrations')
    .select('locality_slug, period_start, period_end, avg_rate_psf, is_sample')
    .order('period_end', { ascending: false });

  let rrQuery = supabase
    .from('ready_reckoner_rates')
    .select('locality_slug, year, rate_psf, is_sample')
    .order('year', { ascending: false });

  if (isProd) {
    regQuery = regQuery.eq('is_sample', false);
    rrQuery = rrQuery.eq('is_sample', false);
  }

  const [localities, { data: regRows }, { data: rrRows }, { data: saleListings }] =
    await Promise.all([
      loadAllLocalitiesSlimCached().then((rows) =>
        rows.slice().sort((a, b) => a.name.localeCompare(b.name))
      ),
      regQuery,
      rrQuery,
      supabase
        .from('properties')
        .select('locality_id, price, carpet_area_sqft')
        .eq('status', 'published')
        .eq('listing_type', 'sale')
        .in('category', ['Apartment', 'Row House', 'Bungalow'])
        .gt('price', 0)
        .gt('carpet_area_sqft', 0),
    ]);

  if (!localities || localities.length === 0) return emptyResult;

  const latestRegBySlug = new Map<string, NonNullable<typeof regRows>[number]>();
  for (const r of regRows ?? []) {
    if (!latestRegBySlug.has(r.locality_slug) && Number(r.avg_rate_psf) > 0) {
      latestRegBySlug.set(r.locality_slug, r);
    }
  }

  const latestRrBySlug = new Map<string, NonNullable<typeof rrRows>[number]>();
  for (const r of rrRows ?? []) {
    if (!latestRrBySlug.has(r.locality_slug) && Number(r.rate_psf) > 0) {
      latestRrBySlug.set(r.locality_slug, r);
    }
  }

  const psfByLocalityId = new Map<string, number[]>();
  for (const p of saleListings ?? []) {
    if (!p.locality_id) continue;
    const psf = Number(p.price) / Number(p.carpet_area_sqft);
    if (!Number.isFinite(psf) || psf <= 0) continue;
    const arr = psfByLocalityId.get(p.locality_id) ?? [];
    arr.push(psf);
    psfByLocalityId.set(p.locality_id, arr);
  }

  const rawInputs: RawLocalityHeatmapInput[] = localities.map((loc) => {
    const reg = latestRegBySlug.get(loc.slug);
    const rr = latestRrBySlug.get(loc.slug);
    const askingPsfs = psfByLocalityId.get(loc.id) ?? [];
    const tabName = (loc.parent_area || loc.name).trim();

    return {
      id: loc.id,
      slug: loc.slug,
      name: loc.name,
      tabSlug: toSlug(tabName),
      tabName,
      centerLat: loc.center_lat !== null ? Number(loc.center_lat) : null,
      centerLng: loc.center_lng !== null ? Number(loc.center_lng) : null,
      igr: reg
        ? {
            avgRatePsf: Number(reg.avg_rate_psf),
            periodLabel: formatPeriodRange(reg.period_start, reg.period_end),
            isSample: Boolean(reg.is_sample),
          }
        : null,
      readyReckoner: rr
        ? {
            ratePsf: Number(rr.rate_psf),
            year: rr.year,
            isSample: Boolean(rr.is_sample),
          }
        : null,
      asking:
        askingPsfs.length > 0
          ? {
              medianPsf: computeMedian(askingPsfs),
              listingCount: askingPsfs.length,
            }
          : null,
    };
  });

  const insightsConfig = await getInsightsConfig();
  const built = buildHeatmapData(rawInputs, {
    isProduction: isProd,
    activeTabSlug: meta.slug,
    minLocalities: insightsConfig.settings.minLocalitiesForHeatmap,
  });

  if (!built.hasEnoughData) {
    return emptyResult;
  }

  const activeMarkers = built.markers.filter((m) => m.isActive);
  const focusMarker = activeMarkers[0] ?? built.markers[0];
  const minMarker = built.markers[built.markers.length - 1];
  const maxMarker = built.markers[0];

  const insight =
    activeMarkers.length > 0
      ? `${meta.name} rates sit around ${formatPricePsf(focusMarker.ratePsf, false)} (${focusMarker.source}), across ${built.markers.length} corridor localities.`
      : `Corridor rates span ${formatPricePsf(minMarker.ratePsf, false)} (${minMarker.name}) to ${formatPricePsf(maxMarker.ratePsf, false)} (${maxMarker.name}).`;

  return {
    localitySlug: meta.slug,
    localityName: meta.name,
    hasEnoughData: true,
    isSample: built.isSample,
    markers: built.markers,
    legendBuckets: built.legendBuckets,
    sourcesUsed: built.sourcesUsed,
    exploreHref: `/price-insights/${meta.slug}`,
    insight,
    sourceLabel: `Per-marker source: ${built.sourcesUsed.join(' / ')}`,
    periodLabel: `${built.markers.length} localities`,
  };
}

const getLocalityInsightsBundleCached = cache(
  unstable_cache(
    async (localitySlug: string): Promise<LocalityInsightsBundle> => {
      const [
        heatmap,
        priceTrend,
        askingPrice,
        priceGuide,
        registrations,
        micromarkets,
        rentalSupply,
        developers,
        projects,
      ] = await Promise.all([
        loadHeatmapData(localitySlug),
        loadPriceTrendData(localitySlug),
        loadAskingPriceHistogramData(localitySlug),
        loadPriceByPropertyTypeData(localitySlug),
        loadGovtRegistrationsData(localitySlug),
        loadMicromarketComparisonData(localitySlug),
        loadRentalSupplyData(localitySlug),
        loadTopDevelopersData(localitySlug),
        loadTopProjectsData(localitySlug),
      ]);

      return {
        heatmap,
        priceTrend,
        askingPrice,
        priceGuide,
        registrations,
        micromarkets,
        rentalSupply,
        developers,
        projects,
      };
    },
    ['insights-locality-bundle-v1'],
    { tags: INSIGHTS_CACHE_TAGS, revalidate: 3600 }
  )
);

/**
 * Fetches all 9 insights card payloads for a locality in parallel.
 * Reused by both the homepage section and /price-insights/[locality].
 */
export async function getLocalityInsightsBundle(
  localitySlug: string
): Promise<LocalityInsightsBundle> {
  return getLocalityInsightsBundleCached(toSlug(localitySlug || 'virar'));
}
