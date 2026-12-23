import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildPriceGuideInsight,
  buildPriceGuideViewHref,
  computePriceGuideGroupStats,
  getPriceGuideDisplayMode,
  type PriceGuideGroupDefinition,
  type PriceGuideListingRecord,
} from './price-guide-stats.ts';

const SAMPLE_GROUP: PriceGuideGroupDefinition = {
  id: 'g1',
  displayName: '1 BHK Apartments',
  propertyCategory: 'Apartment',
  configuration: '1 BHK',
  priceSourceMode: 'auto',
  showListingCount: true,
  manualMin: 2500000,
  manualAvg: 3000000,
  manualMax: 3500000,
  manualListingCount: 10,
  sortOrder: 1,
};

function makeSaleListing(price: number, configuration = '1 BHK', category = 'Apartment'): PriceGuideListingRecord {
  return {
    price,
    category,
    configuration,
    status: 'published',
    listing_type: 'sale',
  };
}

describe('getPriceGuideDisplayMode', () => {
  it('selects single for 1, range_only for 2-4, and full for 5+', () => {
    assert.equal(getPriceGuideDisplayMode(1), 'single');
    assert.equal(getPriceGuideDisplayMode(2), 'range_only');
    assert.equal(getPriceGuideDisplayMode(4), 'range_only');
    assert.equal(getPriceGuideDisplayMode(5), 'full');
    assert.equal(getPriceGuideDisplayMode(12), 'full');
  });
});

describe('computePriceGuideGroupStats', () => {
  it('returns null when strict locality mode has zero matching listings', () => {
    const res = computePriceGuideGroupStats(SAMPLE_GROUP, [], { allowManualFallback: false });
    assert.equal(res, null);
  });

  it('returns null in auto mode with zero matching listings even when allowManualFallback is true', () => {
    const res = computePriceGuideGroupStats(SAMPLE_GROUP, [], { allowManualFallback: true });
    assert.equal(res, null);
  });

  it('uses explicit manual bounds only when priceSourceMode is manual', () => {
    const manualGroup: PriceGuideGroupDefinition = {
      ...SAMPLE_GROUP,
      priceSourceMode: 'manual',
      manualMin: 0,
      manualAvg: 0,
      manualMax: 0,
      manualListingCount: 0,
    };
    const res = computePriceGuideGroupStats(manualGroup, [], { allowManualFallback: true });
    assert.deepEqual(res, {
      min: 0,
      avg: 0,
      max: 0,
      count: 0,
      displayMode: 'single',
    });
  });

  it('returns single mode for 1 listing', () => {
    const res = computePriceGuideGroupStats(
      SAMPLE_GROUP,
      [
        makeSaleListing(3_450_000),
        { price: 14_000, category: 'Apartment', configuration: '1 BHK', status: 'published', listing_type: 'rent' },
        makeSaleListing(4_200_000, '2 BHK'),
      ],
      { allowManualFallback: false }
    );
    assert.deepEqual(res, {
      min: 3_450_000,
      avg: 3_450_000,
      max: 3_450_000,
      count: 1,
      displayMode: 'single',
    });
  });

  it('returns range_only mode for 2 to 4 listings', () => {
    const res = computePriceGuideGroupStats(
      SAMPLE_GROUP,
      [makeSaleListing(3_000_000), makeSaleListing(3_600_000), makeSaleListing(4_200_000)],
      { allowManualFallback: false }
    );
    assert.deepEqual(res, {
      min: 3_000_000,
      avg: 3_600_000,
      max: 4_200_000,
      count: 3,
      displayMode: 'range_only',
    });
  });

  it('returns full mode for 5+ listings', () => {
    const res = computePriceGuideGroupStats(
      SAMPLE_GROUP,
      [
        makeSaleListing(3_000_000),
        makeSaleListing(3_200_000),
        makeSaleListing(3_400_000),
        makeSaleListing(3_600_000),
        makeSaleListing(3_800_000),
      ],
      { allowManualFallback: false }
    );
    assert.deepEqual(res, {
      min: 3_000_000,
      avg: 3_400_000,
      max: 3_800_000,
      count: 5,
      displayMode: 'full',
    });
  });
});

describe('buildPriceGuideViewHref & buildPriceGuideInsight', () => {
  it('builds locality-filtered /buy links for single-slug and parent-area corridors', () => {
    assert.equal(
      buildPriceGuideViewHref(SAMPLE_GROUP, { localityName: 'Mira Road', singleLocalitySlug: 'mira-road' }),
      '/buy?propertyType=Apartment&config=1+BHK&locality=mira-road'
    );
    assert.equal(
      buildPriceGuideViewHref(
        { propertyCategory: 'Row House', configuration: 'Any' },
        { localityName: 'Virar', singleLocalitySlug: null }
      ),
      '/buy?propertyType=Row+House&q=Virar'
    );
  });

  it('generates clean insight sentences for populated and empty rows', () => {
    assert.equal(
      buildPriceGuideInsight('Virar', []),
      'No published sale listings by property type in Virar yet.'
    );
    assert.equal(
      buildPriceGuideInsight('Virar', [
        {
          id: 'g1',
          displayName: '1 BHK Apartments',
          propertyCategory: 'Apartment',
          configuration: '1 BHK',
          count: 1,
          min: 3_450_000,
          avg: 3_450_000,
          max: 3_450_000,
          displayMode: 'single',
          viewPropertiesHref: '/buy',
        },
      ]),
      '1 BHK Apartments in Virar has 1 active listing listed at ₹34.5 L.'
    );
  });
});
