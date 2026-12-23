import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_CONTACT_PAGE_DATA,
  DEFAULT_LEGAL_PAGES,
  DEFAULT_LOCALITY_SEO_TEMPLATES,
  interpolateLocalityTokens,
} from './cms-pages.ts';

describe('cms-pages defaults & token interpolation', () => {
  it('interpolates {locality}, {region}, {avgPrice}, and {config} tokens across templates', () => {
    const out = interpolateLocalityTokens(
      '{config} Flats in {locality} ({region}) — Avg ₹ {avgPrice}/sq.ft in {locality}',
      {
        locality: 'Virar West',
        region: 'Vasai-Virar',
        avgPrice: '6,850',
        config: '2 BHK',
      }
    );

    assert.equal(
      out,
      '2 BHK Flats in Virar West (Vasai-Virar) — Avg ₹ 6,850/sq.ft in Virar West'
    );
  });

  it('replaces missing optional tokens cleanly with empty strings', () => {
    const out = interpolateLocalityTokens('Properties in {locality} {region}', {
      locality: 'Naigaon East',
    });

    assert.equal(out, 'Properties in Naigaon East ');
  });

  it('provides complete default payloads for Contact, Locality SEO, and all 4 Legal pages', () => {
    assert.ok(DEFAULT_CONTACT_PAGE_DATA.officeAddress.length > 0);
    assert.ok(DEFAULT_CONTACT_PAGE_DATA.roleOptions.length >= 3);
    assert.ok(DEFAULT_LOCALITY_SEO_TEMPLATES.faqs.length >= 1);

    for (const slug of ['privacy-policy', 'terms', 'disclaimer', 'cookie-policy'] as const) {
      const page = DEFAULT_LEGAL_PAGES[slug];
      assert.equal(page.slug, slug);
      assert.ok(page.title.length > 0);
      assert.ok(page.sections.length >= 2);
    }
  });
});
