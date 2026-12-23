import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  MIN_INSIGHTS_CARDS_FOR_SECTION,
  MIN_PUBLISHED_LISTINGS_FOR_INDEX,
  evaluateLocalityCardsVisibility,
  isInsightCardVisible,
  isProductionRuntime,
  shouldIndexInsightsPage,
  type InsightCardKey,
  type InsightCardSummary,
} from './insights-visibility.ts';

function makeAllCards(
  overrides: Partial<Record<InsightCardKey, InsightCardSummary>> = {}
): Record<InsightCardKey, InsightCardSummary> {
  return {
    heatmap: { hasEnoughData: false, isSample: false },
    priceTrend: { hasEnoughData: false, isSample: false },
    askingPrice: { hasEnoughData: false, isSample: false },
    priceGuide: { hasEnoughData: false, isSample: false },
    registrations: { hasEnoughData: false, isSample: false },
    micromarkets: { hasEnoughData: false, isSample: false },
    rentalSupply: { hasEnoughData: false, isSample: false },
    developers: { hasEnoughData: false, isSample: false },
    projects: { hasEnoughData: false, isSample: false },
    ...overrides,
  };
}

describe('isProductionRuntime', () => {
  it('treats APP_ENV=production, VERCEL_ENV=production, or NODE_ENV=production as production', () => {
    assert.equal(isProductionRuntime({ APP_ENV: 'production', NODE_ENV: 'development' }), true);
    assert.equal(isProductionRuntime({ APP_ENV: 'preview', VERCEL_ENV: 'production', NODE_ENV: 'development' }), false);
    assert.equal(isProductionRuntime({ VERCEL_ENV: 'production', NODE_ENV: 'development' }), true);
    assert.equal(isProductionRuntime({ VERCEL_ENV: 'preview', NODE_ENV: 'production' }), true);
    assert.equal(isProductionRuntime({ VERCEL_ENV: 'preview', NODE_ENV: 'development' }), false);
    assert.equal(isProductionRuntime({ NODE_ENV: 'test' }), false);
  });
});

describe('isInsightCardVisible & evaluateLocalityCardsVisibility', () => {
  it('triggers empty locality fallback and hides section when zero cards have data', () => {
    const res = evaluateLocalityCardsVisibility(makeAllCards(), { isProduction: true });
    assert.equal(res.visibleCount, 0);
    assert.equal(res.showSection, false);
    assert.equal(res.showEmptyLocalityFallback, true);
  });

  it('excludes sample-only heatmap and other sample cards in production, triggering empty fallback when all data is sample', () => {
    const sampleOnly = makeAllCards({
      heatmap: { hasEnoughData: true, isSample: true },
      priceTrend: { hasEnoughData: true, isSample: true },
      registrations: { hasEnoughData: true, isSample: true },
    });

    const devRes = evaluateLocalityCardsVisibility(sampleOnly, { isProduction: false });
    assert.equal(devRes.visibleCount, 3);
    assert.equal(devRes.showSection, true);
    assert.equal(devRes.showEmptyLocalityFallback, false);

    const prodRes = evaluateLocalityCardsVisibility(sampleOnly, { isProduction: true });
    assert.equal(prodRes.visibleCount, 0);
    assert.equal(prodRes.showSection, false);
    assert.equal(prodRes.showEmptyLocalityFallback, true);
  });

  it('handles borderline counts around MIN_INSIGHTS_CARDS_FOR_SECTION (2 vs 3)', () => {
    assert.equal(MIN_INSIGHTS_CARDS_FOR_SECTION, 3);

    const twoCards = makeAllCards({
      priceTrend: { hasEnoughData: true, isSample: false },
      askingPrice: { hasEnoughData: true, isSample: false },
    });
    const twoRes = evaluateLocalityCardsVisibility(twoCards, { isProduction: true });
    assert.equal(twoRes.showSection, false);
    assert.equal(twoRes.showEmptyLocalityFallback, false);

    const threeCards = makeAllCards({
      heatmap: { hasEnoughData: true, isSample: false },
      priceTrend: { hasEnoughData: true, isSample: false },
      askingPrice: { hasEnoughData: true, isSample: false },
    });
    const threeRes = evaluateLocalityCardsVisibility(threeCards, { isProduction: true });
    assert.equal(threeRes.visibleCount, 3);
    assert.equal(threeRes.showSection, true);
    assert.equal(
      isInsightCardVisible({ hasEnoughData: true, isSample: false }, { isProduction: true }),
      true
    );
  });
});

describe('shouldIndexInsightsPage', () => {
  it('returns false (noindex) for zero data or < 5 listings with no real gov rows', () => {
    assert.equal(MIN_PUBLISHED_LISTINGS_FOR_INDEX, 5);
    assert.equal(
      shouldIndexInsightsPage({
        publishedListingCount: 0,
        realRegistrationCount: 0,
        realReadyReckonerCount: 0,
      }),
      false
    );
    assert.equal(
      shouldIndexInsightsPage({
        publishedListingCount: 4,
        realRegistrationCount: 0,
        realReadyReckonerCount: 0,
      }),
      false
    );
  });

  it('returns true (index) at borderline 5 published listings or with real gov/RR data', () => {
    assert.equal(
      shouldIndexInsightsPage({
        publishedListingCount: 5,
        realRegistrationCount: 0,
        realReadyReckonerCount: 0,
      }),
      true
    );
    assert.equal(
      shouldIndexInsightsPage({
        publishedListingCount: 0,
        realRegistrationCount: 1,
        realReadyReckonerCount: 0,
      }),
      true
    );
    assert.equal(
      shouldIndexInsightsPage({
        publishedListingCount: 2,
        realRegistrationCount: 0,
        realReadyReckonerCount: 1,
      }),
      true
    );
  });
});
