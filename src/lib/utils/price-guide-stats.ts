import { computeAverage } from './price-stats.ts';
import { formatIndianMoney } from './format-indian.ts';

export type PriceGuideDisplayMode = 'single' | 'range_only' | 'full';

export interface PriceGuideGroupDefinition {
  id: string;
  displayName: string;
  propertyCategory: string;
  configuration: string;
  priceSourceMode: 'auto' | 'manual';
  showListingCount: boolean;
  manualMin: number;
  manualAvg: number;
  manualMax: number;
  manualListingCount: number;
  sortOrder: number;
}

export interface PriceGuideListingRecord {
  price: number;
  category: string;
  configuration: string | null;
  status: string;
  listing_type: string;
}

export interface ComputedPriceGuideStats {
  min: number;
  avg: number;
  max: number;
  count: number;
  displayMode: PriceGuideDisplayMode;
}

export interface PriceByPropertyTypeRow {
  id: string;
  displayName: string;
  propertyCategory: string;
  configuration: string;
  count: number;
  min: number;
  avg: number;
  max: number;
  displayMode: PriceGuideDisplayMode;
  viewPropertiesHref: string;
}

export function getPriceGuideDisplayMode(count: number): PriceGuideDisplayMode {
  if (count <= 1) return 'single';
  if (count <= 4) return 'range_only';
  return 'full';
}

export function computePriceGuideGroupStats(
  group: PriceGuideGroupDefinition,
  listings: readonly PriceGuideListingRecord[],
  options: { allowManualFallback?: boolean } = {}
): ComputedPriceGuideStats | null {
  const { allowManualFallback = true } = options;

  const matchingPrices = listings
    .filter((p) => {
      const isAvailable = p.status === 'published' || p.status === 'available';
      if (!isAvailable || p.listing_type !== 'sale' || !Number.isFinite(p.price) || p.price <= 0) {
        return false;
      }
      if (group.propertyCategory !== 'Any' && p.category !== group.propertyCategory) {
        return false;
      }
      if (group.configuration !== 'Any' && p.configuration !== group.configuration) {
        return false;
      }
      return true;
    })
    .map((p) => p.price);

  const autoCount = matchingPrices.length;

  if (allowManualFallback && group.priceSourceMode === 'manual') {
    const fallbackCount = group.manualListingCount || autoCount;
    return {
      min: group.manualMin || 0,
      avg: group.manualAvg || 0,
      max: group.manualMax || 0,
      count: fallbackCount,
      displayMode: getPriceGuideDisplayMode(fallbackCount),
    };
  }

  if (autoCount === 0) {
    return null;
  }

  const min = Math.min(...matchingPrices);
  const max = Math.max(...matchingPrices);
  const avg = Math.round(computeAverage(matchingPrices) ?? min);

  return {
    min,
    avg,
    max,
    count: autoCount,
    displayMode: getPriceGuideDisplayMode(autoCount),
  };
}

export function buildPriceGuideViewHref(
  group: Pick<PriceGuideGroupDefinition, 'propertyCategory' | 'configuration'>,
  localityContext: { localityName: string; singleLocalitySlug?: string | null }
): string {
  const params = new URLSearchParams();
  if (group.propertyCategory !== 'Any') {
    params.set('propertyType', group.propertyCategory);
  }
  if (group.configuration !== 'Any') {
    params.set('config', group.configuration);
  }
  if (localityContext.singleLocalitySlug) {
    params.set('locality', localityContext.singleLocalitySlug);
  } else if (localityContext.localityName) {
    params.set('q', localityContext.localityName);
  }
  const qs = params.toString();
  return qs ? `/buy?${qs}` : '/buy';
}

export function buildPriceGuideInsight(
  localityName: string,
  rows: readonly PriceByPropertyTypeRow[]
): string {
  if (rows.length === 0) {
    return `No published sale listings by property type in ${localityName} yet.`;
  }

  const top = [...rows].sort((a, b) => b.count - a.count)[0];
  if (top.count === 1) {
    return `${top.displayName} in ${localityName} has 1 active listing listed at ${formatIndianMoney(top.min)}.`;
  }
  return `${top.displayName} lead ${localityName} inventory (${top.count} listings) starting from ${formatIndianMoney(top.min)}.`;
}
