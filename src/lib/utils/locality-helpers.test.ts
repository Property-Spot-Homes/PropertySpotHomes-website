import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildInsightTabsFromLocalities,
  composeLocalityNameWithSide,
  findNearMatchLocalities,
  generateUniqueSlug,
  sortLocalitiesForGrid,
} from './locality-helpers.ts';
import type { Locality } from '../types.ts';

describe('generateUniqueSlug & composeLocalityNameWithSide', () => {
  it('generates clean hyphenated slugs and appends numeric suffixes on collisions', () => {
    assert.equal(generateUniqueSlug('Mira Road', []), 'mira-road');
    assert.equal(generateUniqueSlug('Virar West', ['virar-west']), 'virar-west-2');
    assert.equal(
      generateUniqueSlug('Virar West', ['VIRAR-WEST', 'virar-west-2']),
      'virar-west-3'
    );
  });

  it('appends East/West cleanly without duplicating an existing side', () => {
    assert.equal(composeLocalityNameWithSide('Charkop', 'West'), 'Charkop West');
    assert.equal(composeLocalityNameWithSide('Virar West', 'West'), 'Virar West');
    assert.equal(composeLocalityNameWithSide('Saphale', 'none'), 'Saphale');
  });
});

describe('findNearMatchLocalities', () => {
  const sampleLocalities = [
    { id: '1', name: 'Virar West', slug: 'virar-west', parent_area: 'Virar' },
    { id: '2', name: 'Virar East', slug: 'virar-east', parent_area: 'Virar' },
    { id: '3', name: 'Mira Road', slug: 'mira-road', parent_area: 'Mira Road' },
    { id: '4', name: 'Kandivali West', slug: 'kandivali-west', parent_area: 'Kandivali' },
  ];

  it('detects case-insensitive exact matches and near-match typos/shorthand', () => {
    const exact = findNearMatchLocalities('  virar west ', sampleLocalities);
    assert.equal(exact.exactMatch?.slug, 'virar-west');
    assert.equal(exact.nearMatches.length, 0);

    const shorthand = findNearMatchLocalities('virar w', sampleLocalities);
    assert.equal(shorthand.exactMatch, null);
    assert.equal(shorthand.nearMatches[0]?.slug, 'virar-west');

    const typo = findNearMatchLocalities('Kandivli West', sampleLocalities);
    assert.equal(typo.exactMatch, null);
    assert.equal(typo.nearMatches[0]?.slug, 'kandivali-west');
  });

  it('returns no near matches for genuinely distinct localities', () => {
    const distinct = findNearMatchLocalities('Dahanu Road', sampleLocalities);
    assert.equal(distinct.exactMatch, null);
    assert.equal(distinct.nearMatches.length, 0);
  });
});

describe('buildInsightTabsFromLocalities & sortLocalitiesForGrid', () => {
  it('orders insight tabs strictly from DB show_in_insights and insights_sort_order', () => {
    const tabs = buildInsightTabsFromLocalities([
      { name: 'Andheri East', slug: 'andheri-east', region: 'Western Suburbs', parent_area: 'Andheri', show_in_insights: true, insights_sort_order: 180 },
      { name: 'Hidden Pocket', slug: 'hidden-pocket', region: 'Palghar', parent_area: 'Hidden Pocket', show_in_insights: false, insights_sort_order: 1 },
      { name: 'Boisar', slug: 'boisar', region: 'Palghar', parent_area: 'Boisar', show_in_insights: true, insights_sort_order: 10 },
      { name: 'Virar West', slug: 'virar-west', region: 'Vasai-Virar', parent_area: 'Virar', show_in_insights: true, insights_sort_order: 60 },
      { name: 'Virar East', slug: 'virar-east', region: 'Vasai-Virar', parent_area: 'Virar', show_in_insights: true, insights_sort_order: 65 },
    ]);

    assert.deepEqual(
      tabs.map((t) => t.slug),
      ['boisar', 'virar', 'andheri']
    );
  });

  it('places featured localities first and falls back to most published listings (not alphabetical)', () => {
    const locs: Locality[] = [
      { id: 'a', name: 'Andheri West', slug: 'andheri-west', region: 'Western Suburbs', description: '', avg_price_sqft: 5000, cover_image: '', listing_count: 10, is_featured_homepage: false },
      { id: 'b', name: 'Borivali West', slug: 'borivali-west', region: 'Western Suburbs', description: '', avg_price_sqft: 5000, cover_image: '', listing_count: 20, is_featured_homepage: false },
      { id: 'c', name: 'Virar West', slug: 'virar-west', region: 'Vasai-Virar', description: '', avg_price_sqft: 5000, cover_image: '', listing_count: 5, is_featured_homepage: true },
      { id: 'd', name: 'Vasai East', slug: 'vasai-east', region: 'Vasai-Virar', description: '', avg_price_sqft: 5000, cover_image: '', listing_count: 1, is_featured_homepage: false },
    ];

    const noFeatured = sortLocalitiesForGrid(
      locs.map((l) => ({ ...l, is_featured_homepage: false })),
      { d: 18, c: 9, b: 3, a: 1 },
      3
    );
    assert.deepEqual(noFeatured.map((l) => l.id), ['d', 'c', 'b']);

    const oneFeatured = sortLocalitiesForGrid(locs, { d: 18, a: 5, b: 2, c: 0 }, 3);
    assert.deepEqual(oneFeatured.map((l) => l.id), ['c', 'd', 'a']);
  });
});
