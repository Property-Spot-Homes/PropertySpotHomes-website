import { formatPricePsfAxisTick } from './format-indian.ts';

export const MIN_LISTINGS_FOR_HEATMAP_ASKING = 5;
export const MIN_LOCALITIES_FOR_HEATMAP = 3;

export type HeatmapRateSource =
  | 'IGR Registered'
  | 'Ready Reckoner'
  | 'Asking Median (Carpet)';

export interface HeatmapSourceInputs {
  igr: { avgRatePsf: number; periodLabel: string; isSample: boolean } | null;
  readyReckoner: { ratePsf: number; year: number; isSample: boolean } | null;
  asking: { medianPsf: number | null; listingCount: number } | null;
}

export interface SelectedHeatmapRate {
  ratePsf: number;
  source: HeatmapRateSource;
  periodLabel: string;
  isSample: boolean;
}

export interface RawLocalityHeatmapInput extends HeatmapSourceInputs {
  id: string;
  slug: string;
  name: string;
  tabSlug: string;
  tabName: string;
  centerLat: number | null;
  centerLng: number | null;
}

export interface HeatmapColorBucket {
  index: number;
  color: string;
  label: string;
  minPsf: number;
  maxPsf: number;
}

export interface HeatmapMarkerItem {
  id: string;
  slug: string;
  name: string;
  tabSlug: string;
  tabName: string;
  lat: number;
  lng: number;
  ratePsf: number;
  source: HeatmapRateSource;
  periodLabel: string;
  isSample: boolean;
  isActive: boolean;
  bucketIndex: number;
  color: string;
}

/**
 * 4-stop sequential scale derived from Property Spot palette (Amber -> Orange -> Rose -> Purple).
 */
export const HEATMAP_SEQUENTIAL_COLORS = [
  '#F59E0B',
  '#E8603F',
  '#C45882',
  '#8F4D96',
] as const;

/**
 * Selects a locality's single ₹/sq.ft value in strict priority order:
 * 1. Real (or dev-sample) IGR registered rate
 * 2. Ready Reckoner rate
 * 3. Median asking price (carpet area) ONLY with >= 5 published sale listings
 */
export function selectLocalityHeatmapRate(
  input: HeatmapSourceInputs,
  options: { isProduction: boolean }
): SelectedHeatmapRate | null {
  const { igr, readyReckoner, asking } = input;

  if (
    igr &&
    Number.isFinite(igr.avgRatePsf) &&
    igr.avgRatePsf > 0 &&
    !(options.isProduction && igr.isSample)
  ) {
    return {
      ratePsf: Math.round(igr.avgRatePsf),
      source: 'IGR Registered',
      periodLabel: igr.periodLabel,
      isSample: igr.isSample,
    };
  }

  if (
    readyReckoner &&
    Number.isFinite(readyReckoner.ratePsf) &&
    readyReckoner.ratePsf > 0 &&
    !(options.isProduction && readyReckoner.isSample)
  ) {
    return {
      ratePsf: Math.round(readyReckoner.ratePsf),
      source: 'Ready Reckoner',
      periodLabel: `ASR ${readyReckoner.year}`,
      isSample: readyReckoner.isSample,
    };
  }

  if (
    asking &&
    asking.listingCount >= MIN_LISTINGS_FOR_HEATMAP_ASKING &&
    asking.medianPsf !== null &&
    Number.isFinite(asking.medianPsf) &&
    asking.medianPsf > 0
  ) {
    return {
      ratePsf: Math.round(asking.medianPsf),
      source: 'Asking Median (Carpet)',
      periodLabel: `${asking.listingCount} listings`,
      isSample: false,
    };
  }

  return null;
}

export function buildHeatmapLegendBuckets(
  minRate: number,
  maxRate: number
): HeatmapColorBucket[] {
  if (!Number.isFinite(minRate) || !Number.isFinite(maxRate) || maxRate <= 0) {
    return [];
  }

  const low = Math.round(minRate);
  const high = Math.round(maxRate);

  if (high <= low) {
    return [
      {
        index: 1,
        color: HEATMAP_SEQUENTIAL_COLORS[1],
        label: `${formatPricePsfAxisTick(low)}/sq.ft`,
        minPsf: low,
        maxPsf: high,
      },
    ];
  }

  const step = (high - low) / HEATMAP_SEQUENTIAL_COLORS.length;
  return HEATMAP_SEQUENTIAL_COLORS.map((color, idx) => {
    const bMin = Math.round(low + step * idx);
    const bMax =
      idx === HEATMAP_SEQUENTIAL_COLORS.length - 1
        ? high
        : Math.round(low + step * (idx + 1));
    return {
      index: idx,
      color,
      label: `${formatPricePsfAxisTick(bMin)}–${formatPricePsfAxisTick(bMax)}`,
      minPsf: bMin,
      maxPsf: bMax,
    };
  });
}

export function assignSequentialColorBucket(
  ratePsf: number,
  minRate: number,
  maxRate: number
): { bucketIndex: number; color: string } {
  if (!Number.isFinite(ratePsf) || ratePsf <= 0 || maxRate <= minRate) {
    return { bucketIndex: 1, color: HEATMAP_SEQUENTIAL_COLORS[1] };
  }

  const ratio = Math.max(0, Math.min(1, (ratePsf - minRate) / (maxRate - minRate)));
  const rawIdx = Math.floor(ratio * HEATMAP_SEQUENTIAL_COLORS.length);
  const bucketIndex = Math.min(HEATMAP_SEQUENTIAL_COLORS.length - 1, Math.max(0, rawIdx));
  return {
    bucketIndex,
    color: HEATMAP_SEQUENTIAL_COLORS[bucketIndex],
  };
}

export function buildHeatmapData(
  rawLocalities: readonly RawLocalityHeatmapInput[],
  options: { isProduction: boolean; activeTabSlug: string; minLocalities?: number }
): {
  markers: HeatmapMarkerItem[];
  legendBuckets: HeatmapColorBucket[];
  sourcesUsed: HeatmapRateSource[];
  isSample: boolean;
  hasEnoughData: boolean;
} {
  const candidates: Array<{
    loc: RawLocalityHeatmapInput;
    selected: SelectedHeatmapRate;
  }> = [];

  for (const loc of rawLocalities) {
    if (
      loc.centerLat === null ||
      loc.centerLng === null ||
      !Number.isFinite(loc.centerLat) ||
      !Number.isFinite(loc.centerLng)
    ) {
      continue;
    }

    const selected = selectLocalityHeatmapRate(loc, {
      isProduction: options.isProduction,
    });
    if (!selected) continue;

    candidates.push({ loc, selected });
  }

  if (candidates.length === 0) {
    return {
      markers: [],
      legendBuckets: [],
      sourcesUsed: [],
      isSample: false,
      hasEnoughData: false,
    };
  }

  const rates = candidates.map((c) => c.selected.ratePsf);
  const minRate = Math.min(...rates);
  const maxRate = Math.max(...rates);
  const legendBuckets = buildHeatmapLegendBuckets(minRate, maxRate);

  const markers: HeatmapMarkerItem[] = candidates
    .map(({ loc, selected }) => {
      const { bucketIndex, color } = assignSequentialColorBucket(
        selected.ratePsf,
        minRate,
        maxRate
      );
      return {
        id: loc.id,
        slug: loc.slug,
        name: loc.name,
        tabSlug: loc.tabSlug,
        tabName: loc.tabName,
        lat: loc.centerLat!,
        lng: loc.centerLng!,
        ratePsf: selected.ratePsf,
        source: selected.source,
        periodLabel: selected.periodLabel,
        isSample: selected.isSample,
        isActive: loc.tabSlug === options.activeTabSlug,
        bucketIndex,
        color,
      };
    })
    .sort((a, b) => b.ratePsf - a.ratePsf);

  const sourcesUsed = Array.from(new Set(markers.map((m) => m.source)));
  const isSample = markers.some((m) => m.isSample);
  const minRequired = options.minLocalities ?? MIN_LOCALITIES_FOR_HEATMAP;
  const hasEnoughData = options.isProduction
    ? markers.length >= minRequired
    : markers.length >= 1;

  return {
    markers,
    legendBuckets,
    sourcesUsed,
    isSample,
    hasEnoughData,
  };
}
