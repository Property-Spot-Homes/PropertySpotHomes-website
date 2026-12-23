export const MIN_INSIGHTS_CARDS_FOR_SECTION = 3;
export const MIN_PUBLISHED_LISTINGS_FOR_INDEX = 5;

export type InsightCardKey =
  | 'heatmap'
  | 'priceTrend'
  | 'askingPrice'
  | 'priceGuide'
  | 'registrations'
  | 'micromarkets'
  | 'rentalSupply'
  | 'developers'
  | 'projects';

export interface InsightCardSummary {
  hasEnoughData: boolean;
  isSample: boolean;
}

export interface InsightsIndexabilityInput {
  publishedListingCount: number;
  realRegistrationCount: number;
  realReadyReckonerCount: number;
}

export function isProductionRuntime(
  env: { APP_ENV?: string; VERCEL_ENV?: string; NODE_ENV?: string } = process.env
): boolean {
  return (env.APP_ENV ?? env.VERCEL_ENV) === 'production' || env.NODE_ENV === 'production';
}

/**
 * Pure decision: should an individual insights card be shown?
 * - Never show a card with no data (hide instead of "Not enough data yet").
 * - In production, never show sample-only cards.
 */
export function isInsightCardVisible(
  card: InsightCardSummary,
  options: { isProduction: boolean }
): boolean {
  if (!card.hasEnoughData) return false;
  if (options.isProduction && card.isSample) return false;
  return true;
}

/**
 * Pure decision: returns which of the 9 real-data cards are visible and whether
 * the locality meets the minimum card threshold to render the carousel section.
 */
export function evaluateLocalityCardsVisibility(
  cards: Record<InsightCardKey, InsightCardSummary>,
  options: {
    isProduction: boolean;
    minCards?: number;
    enabledKeys?: InsightCardKey[];
  }
): {
  visibleKeys: InsightCardKey[];
  visibleCount: number;
  showSection: boolean;
  showEmptyLocalityFallback: boolean;
} {
  const minCards = options.minCards ?? MIN_INSIGHTS_CARDS_FOR_SECTION;
  const enabledSet = options.enabledKeys ? new Set(options.enabledKeys) : null;
  const orderedKeys = options.enabledKeys
    ? options.enabledKeys
    : (Object.keys(cards) as InsightCardKey[]);

  const visibleKeys = orderedKeys.filter((key) => {
    if (enabledSet && !enabledSet.has(key)) return false;
    return isInsightCardVisible(cards[key], { isProduction: options.isProduction });
  });

  return {
    visibleKeys,
    visibleCount: visibleKeys.length,
    showSection: visibleKeys.length >= minCards,
    showEmptyLocalityFallback: visibleKeys.length === 0,
  };
}

/**
 * Pure decision: should /price-insights/[locality] be indexed and included in sitemap.xml?
 * Robots is noindex,follow when the locality has fewer than MIN_PUBLISHED_LISTINGS_FOR_INDEX
 * published listings AND no real (non-sample) registration or Ready Reckoner rows; otherwise index.
 */
export function shouldIndexInsightsPage(
  input: InsightsIndexabilityInput,
  options?: { minPublishedListings?: number }
): boolean {
  const minListings =
    options?.minPublishedListings ?? MIN_PUBLISHED_LISTINGS_FOR_INDEX;
  const hasEnoughListings = input.publishedListingCount >= minListings;
  const hasRealGovBenchmarks =
    input.realRegistrationCount > 0 || input.realReadyReckonerCount > 0;
  return hasEnoughListings || hasRealGovBenchmarks;
}
