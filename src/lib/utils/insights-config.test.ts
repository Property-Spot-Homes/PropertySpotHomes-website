import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_INSIGHTS_CARDS,
  DEFAULT_INSIGHTS_SECTION_SETTINGS,
  filterEnabledInsightCards,
  formatInsightsTemplate,
  insightsCardUpdateSchema,
  insightsSectionSettingsSchema,
  mergeInsightsConfig,
  resolveTintClass,
} from './insights-config.ts';

describe('mergeInsightsConfig defaults & bounds', () => {
  it('falls back cleanly to code defaults when DB rows are missing', () => {
    const merged = mergeInsightsConfig(null, null);
    assert.deepEqual(merged.settings, DEFAULT_INSIGHTS_SECTION_SETTINGS);
    assert.equal(merged.cards.length, 9);
    assert.deepEqual(
      merged.cards.map((c) => c.cardKey),
      DEFAULT_INSIGHTS_CARDS.map((c) => c.cardKey)
    );
  });

  it('clamps out-of-range DB thresholds back within safe bounds', () => {
    const merged = mergeInsightsConfig(
      {
        heading: 'Custom Heading',
        min_insights_cards_for_section: 99,
        min_published_listings_for_index: 0,
        min_localities_for_heatmap: -5,
        tab_labels: { virar: 'Virar Belt', bad: 123 },
      },
      [
        { card_key: 'priceTrend', sort_order: 1, is_enabled: false, tint_key: 'invalid_hex' },
        { card_key: 'heatmap', sort_order: 2, title: 'Corridor Heatmap', tint_key: 'mint' },
      ]
    );

    assert.equal(merged.settings.heading, 'Custom Heading');
    assert.equal(merged.settings.minInsightsCardsForSection, 9);
    assert.equal(merged.settings.minPublishedListingsForIndex, 1);
    assert.equal(merged.settings.minLocalitiesForHeatmap, 1);
    assert.deepEqual(merged.settings.tabLabels, { virar: 'Virar Belt' });

    assert.equal(merged.cards[0].cardKey, 'priceTrend');
    assert.equal(merged.cards[0].isEnabled, false);
    assert.equal(merged.cards[0].tintKey, 'peach');
    assert.equal(merged.cards[1].cardKey, 'heatmap');
    assert.equal(merged.cards[1].title, 'Corridor Heatmap');
    assert.equal(merged.cards[1].tintKey, 'mint');
  });
});

describe('Zod threshold & palette validation', () => {
  it('rejects out-of-bounds thresholds and non-preset tint keys', () => {
    const badSection = insightsSectionSettingsSchema.safeParse({
      isSectionEnabled: true,
      heading: 'Valid Heading',
      subtitle: 'Valid subtitle here',
      footerLinkTemplate: 'Insights in {locality}',
      browseFallbackText: 'Browse',
      minInsightsCardsForSection: 12,
      minPublishedListingsForIndex: 5,
      minLocalitiesForHeatmap: 3,
    });
    assert.equal(badSection.success, false);

    const badCard = insightsCardUpdateSchema.safeParse({
      cardKey: 'heatmap',
      isEnabled: true,
      sortOrder: 1,
      title: 'Heatmap',
      subtitleTemplate: 'in {locality}',
      tintKey: '#ff0000',
      showInsightCallout: true,
      footerNote: null,
    });
    assert.equal(badCard.success, false);
  });
});

describe('formatInsightsTemplate, resolveTintClass & filterEnabledInsightCards', () => {
  it('formats {locality} placeholders, resolves tint classes, and excludes disabled cards in configured order', () => {
    assert.equal(
      formatInsightsTemplate('Property Price Insights in {locality}', 'Borivali'),
      'Property Price Insights in Borivali'
    );
    assert.equal(resolveTintClass('mint'), 'bg-[#F0FAF6]');
    assert.equal(resolveTintClass('unknown'), 'bg-[#FDF2EE]');

    const customCards = DEFAULT_INSIGHTS_CARDS.map((c) => {
      if (c.cardKey === 'heatmap') return { ...c, isEnabled: false };
      if (c.cardKey === 'projects') return { ...c, sortOrder: 1 };
      return c;
    });

    const filtered = filterEnabledInsightCards(
      ['heatmap', 'priceTrend', 'projects'],
      customCards
    );
    assert.deepEqual(filtered, ['projects', 'priceTrend']);
  });
});
