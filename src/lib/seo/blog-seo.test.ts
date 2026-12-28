import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  buildBlogPostJsonLd,
  mergeBlogKeywords,
  parseKeywordsInput,
  resolveBlogSeoFields,
} from './blog-seo.ts';
import { SITE_URL } from './metadata.ts';

describe('blog-seo helpers', () => {
  it('parses and deduplicates keyword lists cleanly', () => {
    assert.deepEqual(
      parseKeywordsInput(' virar flats, 1 BHK Virar , VIRAR FLATS, , maha rera '),
      ['virar flats', '1 BHK Virar', 'maha rera']
    );
    assert.deepEqual(parseKeywordsInput(null), []);
  });

  it('merges focus keyword, secondary keywords, and tags without duplicates', () => {
    assert.deepEqual(
      mergeBlogKeywords(
        'Flats in Virar West',
        ['2 BHK Virar West', 'virar west property'],
        ['flats in virar west', 'Investment', 'Virar']
      ),
      ['Flats in Virar West', '2 BHK Virar West', 'virar west property', 'Investment', 'Virar']
    );
  });

  it('prefers custom seo_title and cover_image_alt and falls back cleanly when omitted', () => {
    const custom = resolveBlogSeoFields({
      title: 'Buying Guide in Virar',
      slug: 'buying-guide-virar',
      seo_title: '2026 Virar Property Buying Checklist | Property Spot Homes',
      meta_description: 'Custom meta summary for search engines.',
      cover_image: 'https://cdn.example.com/virar.jpg',
      cover_image_alt: 'Modern residential apartment exterior in Virar West',
      focus_keyword: 'buying flat in virar',
      secondary_keywords: ['virar west flats', 'maharera checklist'],
      tags: ['Virar'],
    });

    assert.equal(custom.canonicalUrl, `${SITE_URL}/blog/buying-guide-virar`);
    assert.equal(custom.metaTitle, '2026 Virar Property Buying Checklist | Property Spot Homes');
    assert.equal(custom.ogTitle, '2026 Virar Property Buying Checklist | Property Spot Homes');
    assert.equal(custom.metaDescription, 'Custom meta summary for search engines.');
    assert.equal(custom.imageAlt, 'Modern residential apartment exterior in Virar West');
    assert.deepEqual(custom.keywords, [
      'buying flat in virar',
      'virar west flats',
      'maharera checklist',
      'Virar',
    ]);

    const fallback = resolveBlogSeoFields({
      title: 'Buying Guide in Virar',
      slug: '/buying-guide-virar/',
      excerpt: 'Short excerpt fallback.',
    });

    assert.equal(fallback.canonicalUrl, `${SITE_URL}/blog/buying-guide-virar`);
    assert.equal(fallback.metaTitle, 'Buying Guide in Virar | Property Spot Homes Blog');
    assert.equal(fallback.metaDescription, 'Short excerpt fallback.');
    assert.equal(fallback.imageAlt, 'Buying Guide in Virar');
    assert.equal(fallback.imageUrl, `${SITE_URL}/og-default.jpg`);
  });

  it('builds valid Article and BreadcrumbList JSON-LD graph', () => {
    const jsonLd = buildBlogPostJsonLd({
      title: 'Complete Home Loan Guide',
      slug: 'complete-home-loan-guide',
      seo_title: 'Home Loan Guide 2026',
      meta_description: 'Step-by-step home loan guide.',
      category: 'Home Loans',
      author: 'Property Spot Editorial',
      focus_keyword: 'maharashtra home loan',
      secondary_keywords: ['cibil score', 'stamp duty'],
      created_at: '2026-12-18T00:00:00.000Z',
      updated_at: '2026-12-20T00:00:00.000Z',
      resolvedCoverUrl: 'https://cdn.example.com/loan.jpg',
    });

    assert.equal(jsonLd['@context'], 'https://schema.org');
    assert.equal(jsonLd['@graph'].length, 2);

    const article = jsonLd['@graph'][0] as Record<string, unknown>;
    assert.equal(article['@type'], 'Article');
    assert.equal(article.headline, 'Home Loan Guide 2026');
    assert.equal(article.articleSection, 'Home Loans');
    assert.equal(article.keywords, 'maharashtra home loan, cibil score, stamp duty');
    assert.deepEqual(article.image, ['https://cdn.example.com/loan.jpg']);
    assert.equal(article.dateModified, '2026-12-20T00:00:00.000Z');

    const breadcrumb = jsonLd['@graph'][1] as {
      '@type': string;
      itemListElement: Array<{ position: number; name: string; item: string }>;
    };
    assert.equal(breadcrumb['@type'], 'BreadcrumbList');
    assert.equal(breadcrumb.itemListElement.length, 3);
    assert.equal(breadcrumb.itemListElement[1].item, `${SITE_URL}/blog`);
    assert.equal(breadcrumb.itemListElement[2].item, `${SITE_URL}/blog/complete-home-loan-guide`);
  });
});
