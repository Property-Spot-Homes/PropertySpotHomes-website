import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  buildGroupedCardHref,
  buildGroupedPriceDisplay,
  formatBhkSummary,
  sortConfigurationsBhk,
} from './grouped-listing-helpers.ts';

describe('grouped-listing-helpers', () => {
  it('sorts BHK configurations in natural order and deduplicates', () => {
    assert.deepEqual(sortConfigurationsBhk(['3 BHK', '1 BHK', '2 BHK', '2 BHK']), [
      '1 BHK',
      '2 BHK',
      '3 BHK',
    ]);
  });

  it('formats BHK summaries cleanly', () => {
    assert.equal(formatBhkSummary(['2 BHK']), '2 BHK');
    assert.equal(formatBhkSummary(['3 BHK', '2 BHK']), '2 & 3 BHK');
    assert.equal(formatBhkSummary(['1 BHK', '2 BHK', '3 BHK']), '1, 2 & 3 BHK');
    assert.equal(formatBhkSummary(['Studio', '1 BHK']), 'Studio & 1 BHK');
    assert.equal(formatBhkSummary(['1 BHK', '2 BHK', 'Shop']), '1 BHK, 2 BHK & Shop');
    assert.equal(formatBhkSummary(['Shop']), 'Shop');
  });

  it('builds /projects/[slug] hrefs with optional ?config= filter and /property/[slug] for standalone', () => {
    assert.equal(
      buildGroupedCardHref({ isProject: true, slug: 'sunteck-west-world' }),
      '/projects/sunteck-west-world'
    );
    assert.equal(
      buildGroupedCardHref({
        isProject: true,
        slug: 'sunteck-west-world',
        filterConfig: '2 BHK',
      }),
      '/projects/sunteck-west-world?config=2%20BHK'
    );
    assert.equal(
      buildGroupedCardHref({
        isProject: false,
        slug: 'resale-2bhk-virar',
        filterConfig: '2 BHK',
      }),
      '/property/resale-2bhk-virar'
    );
  });

  it('formats grouped project price display with From prefix', () => {
    assert.equal(
      buildGroupedPriceDisplay({
        isProject: true,
        minPrice: 3500000,
        maxPrice: 6500000,
        listingType: 'sale',
      }),
      'From ₹35 L'
    );
    assert.equal(
      buildGroupedPriceDisplay({
        isProject: false,
        minPrice: 4800000,
        maxPrice: 4800000,
        listingType: 'sale',
      }),
      '₹48 L'
    );
  });
});
