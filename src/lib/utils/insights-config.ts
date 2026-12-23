import { z } from 'zod';
import {
  MIN_INSIGHTS_CARDS_FOR_SECTION,
  MIN_PUBLISHED_LISTINGS_FOR_INDEX,
  type InsightCardKey,
} from './insights-visibility.ts';
import { MIN_LOCALITIES_FOR_HEATMAP } from './heatmap-stats.ts';

export const INSIGHTS_THRESHOLD_BOUNDS = {
  minInsightsCardsForSection: { min: 1, max: 9, default: MIN_INSIGHTS_CARDS_FOR_SECTION },
  minPublishedListingsForIndex: { min: 1, max: 50, default: MIN_PUBLISHED_LISTINGS_FOR_INDEX },
  minLocalitiesForHeatmap: { min: 1, max: 20, default: MIN_LOCALITIES_FOR_HEATMAP },
} as const;

export const INSIGHTS_TINT_PRESETS = {
  violet: { label: 'Soft Violet', swatchHex: '#F5F0FA', className: 'bg-[#F5F0FA]' },
  peach: { label: 'Warm Peach', swatchHex: '#FDF2EE', className: 'bg-[#FDF2EE]' },
  rose: { label: 'Blush Rose', swatchHex: '#FCF0F5', className: 'bg-[#FCF0F5]' },
  mint: { label: 'Fresh Mint', swatchHex: '#F0FAF6', className: 'bg-[#F0FAF6]' },
  emerald: { label: 'Sage Emerald', swatchHex: '#EEF9F2', className: 'bg-[#EEF9F2]' },
  amber: { label: 'Sunlit Amber', swatchHex: '#FEF7E8', className: 'bg-[#FEF7E8]' },
  sky: { label: 'Clear Sky', swatchHex: '#EFF6FF', className: 'bg-[#EFF6FF]' },
  lavender: { label: 'Dusty Lavender', swatchHex: '#F3EFF8', className: 'bg-[#F3EFF8]' },
  coral: { label: 'Coral Tint', swatchHex: '#FDF1F0', className: 'bg-[#FDF1F0]' },
  slate: { label: 'Cool Neutral', swatchHex: '#F4F4F6', className: 'bg-[#F4F4F6]' },
} as const;

export type InsightsTintKey = keyof typeof INSIGHTS_TINT_PRESETS;

export interface InsightsSectionSettings {
  isSectionEnabled: boolean;
  heading: string;
  subtitle: string;
  footerLinkTemplate: string;
  defaultLocalitySlug: string | null;
  browseFallbackText: string;
  minInsightsCardsForSection: number;
  minPublishedListingsForIndex: number;
  minLocalitiesForHeatmap: number;
  tabLabels: Record<string, string>;
}

export interface InsightsCardConfig {
  cardKey: InsightCardKey;
  isEnabled: boolean;
  sortOrder: number;
  title: string;
  subtitleTemplate: string;
  tintKey: InsightsTintKey;
  showInsightCallout: boolean;
  footerNote: string | null;
}

export interface InsightsConfigBundle {
  settings: InsightsSectionSettings;
  cards: InsightsCardConfig[];
}

export const DEFAULT_INSIGHTS_SECTION_SETTINGS: InsightsSectionSettings = {
  isSectionEnabled: false,
  heading: 'Property Price Insights in Mumbai & MMR',
  subtitle:
    'Compare live asking trends, government registration benchmarks, and neighborhood rates across key corridors.',
  footerLinkTemplate: 'Property Price Insights in {locality}',
  defaultLocalitySlug: null,
  browseFallbackText: 'Browse listings',
  minInsightsCardsForSection: INSIGHTS_THRESHOLD_BOUNDS.minInsightsCardsForSection.default,
  minPublishedListingsForIndex: INSIGHTS_THRESHOLD_BOUNDS.minPublishedListingsForIndex.default,
  minLocalitiesForHeatmap: INSIGHTS_THRESHOLD_BOUNDS.minLocalitiesForHeatmap.default,
  tabLabels: {},
};

export const DEFAULT_INSIGHTS_CARDS: InsightsCardConfig[] = [
  {
    cardKey: 'heatmap',
    isEnabled: true,
    sortOrder: 1,
    title: 'Property Rates Heatmap',
    subtitleTemplate: 'in {locality}',
    tintKey: 'violet',
    showInsightCallout: true,
    footerNote: null,
  },
  {
    cardKey: 'priceTrend',
    isEnabled: true,
    sortOrder: 2,
    title: 'Price Trend',
    subtitleTemplate: 'in {locality}',
    tintKey: 'peach',
    showInsightCallout: true,
    footerNote: null,
  },
  {
    cardKey: 'askingPrice',
    isEnabled: true,
    sortOrder: 3,
    title: 'Asking Price',
    subtitleTemplate: 'in {locality}',
    tintKey: 'rose',
    showInsightCallout: true,
    footerNote: null,
  },
  {
    cardKey: 'priceGuide',
    isEnabled: true,
    sortOrder: 4,
    title: 'Price by Property Type',
    subtitleTemplate: 'in {locality}',
    tintKey: 'mint',
    showInsightCallout: true,
    footerNote: null,
  },
  {
    cardKey: 'registrations',
    isEnabled: true,
    sortOrder: 5,
    title: 'Govt. Registrations',
    subtitleTemplate: 'in {locality}',
    tintKey: 'emerald',
    showInsightCallout: true,
    footerNote: null,
  },
  {
    cardKey: 'micromarkets',
    isEnabled: true,
    sortOrder: 6,
    title: 'Micromarket Comparison',
    subtitleTemplate: 'in {locality}',
    tintKey: 'amber',
    showInsightCallout: true,
    footerNote: null,
  },
  {
    cardKey: 'rentalSupply',
    isEnabled: true,
    sortOrder: 7,
    title: 'Rental Supply',
    subtitleTemplate: 'in {locality}',
    tintKey: 'sky',
    showInsightCallout: true,
    footerNote: null,
  },
  {
    cardKey: 'developers',
    isEnabled: true,
    sortOrder: 8,
    title: 'Top Developers',
    subtitleTemplate: 'in {locality}',
    tintKey: 'lavender',
    showInsightCallout: true,
    footerNote: null,
  },
  {
    cardKey: 'projects',
    isEnabled: true,
    sortOrder: 9,
    title: 'Top Projects',
    subtitleTemplate: 'in {locality}',
    tintKey: 'coral',
    showInsightCallout: true,
    footerNote: null,
  },
];

export const INSIGHT_CARD_KEY_VALUES = [
  'heatmap',
  'priceTrend',
  'askingPrice',
  'priceGuide',
  'registrations',
  'micromarkets',
  'rentalSupply',
  'developers',
  'projects',
] as const;

export const INSIGHTS_TINT_KEYS = Object.keys(INSIGHTS_TINT_PRESETS) as [
  InsightsTintKey,
  ...InsightsTintKey[]
];

export const insightsSectionSettingsSchema = z.object({
  isSectionEnabled: z.boolean(),
  heading: z.string().trim().min(3, 'Heading must be at least 3 characters').max(140, 'Heading is too long'),
  subtitle: z.string().trim().min(5, 'Subtitle must be at least 5 characters').max(300, 'Subtitle is too long'),
  footerLinkTemplate: z
    .string()
    .trim()
    .min(3, 'Footer link text must be at least 3 characters')
    .max(120, 'Footer link text is too long'),
  defaultLocalitySlug: z
    .string()
    .trim()
    .max(80)
    .regex(/^[a-z0-9-]*$/, 'Invalid locality slug')
    .nullable()
    .optional()
    .transform((v) => (v && v.trim() !== '' ? v.trim().toLowerCase() : null)),
  browseFallbackText: z
    .string()
    .trim()
    .min(2, 'Fallback link text must be at least 2 characters')
    .max(60, 'Fallback link text is too long'),
  minInsightsCardsForSection: z.coerce
    .number()
    .int()
    .min(
      INSIGHTS_THRESHOLD_BOUNDS.minInsightsCardsForSection.min,
      `Minimum cards for section must be between ${INSIGHTS_THRESHOLD_BOUNDS.minInsightsCardsForSection.min} and ${INSIGHTS_THRESHOLD_BOUNDS.minInsightsCardsForSection.max}`
    )
    .max(
      INSIGHTS_THRESHOLD_BOUNDS.minInsightsCardsForSection.max,
      `Minimum cards for section must be between ${INSIGHTS_THRESHOLD_BOUNDS.minInsightsCardsForSection.min} and ${INSIGHTS_THRESHOLD_BOUNDS.minInsightsCardsForSection.max}`
    ),
  minPublishedListingsForIndex: z.coerce
    .number()
    .int()
    .min(
      INSIGHTS_THRESHOLD_BOUNDS.minPublishedListingsForIndex.min,
      `Minimum published listings for index must be between ${INSIGHTS_THRESHOLD_BOUNDS.minPublishedListingsForIndex.min} and ${INSIGHTS_THRESHOLD_BOUNDS.minPublishedListingsForIndex.max}`
    )
    .max(
      INSIGHTS_THRESHOLD_BOUNDS.minPublishedListingsForIndex.max,
      `Minimum published listings for index must be between ${INSIGHTS_THRESHOLD_BOUNDS.minPublishedListingsForIndex.min} and ${INSIGHTS_THRESHOLD_BOUNDS.minPublishedListingsForIndex.max}`
    ),
  minLocalitiesForHeatmap: z.coerce
    .number()
    .int()
    .min(
      INSIGHTS_THRESHOLD_BOUNDS.minLocalitiesForHeatmap.min,
      `Minimum localities for heatmap must be between ${INSIGHTS_THRESHOLD_BOUNDS.minLocalitiesForHeatmap.min} and ${INSIGHTS_THRESHOLD_BOUNDS.minLocalitiesForHeatmap.max}`
    )
    .max(
      INSIGHTS_THRESHOLD_BOUNDS.minLocalitiesForHeatmap.max,
      `Minimum localities for heatmap must be between ${INSIGHTS_THRESHOLD_BOUNDS.minLocalitiesForHeatmap.min} and ${INSIGHTS_THRESHOLD_BOUNDS.minLocalitiesForHeatmap.max}`
    ),
});

export const insightsCardUpdateSchema = z.object({
  cardKey: z.enum(INSIGHT_CARD_KEY_VALUES),
  isEnabled: z.boolean(),
  sortOrder: z.coerce.number().int().min(1).max(100),
  title: z.string().trim().min(2, 'Card title must be at least 2 characters').max(80, 'Card title is too long'),
  subtitleTemplate: z
    .string()
    .trim()
    .min(1, 'Subtitle template cannot be empty')
    .max(80, 'Subtitle template is too long'),
  tintKey: z.enum(INSIGHTS_TINT_KEYS),
  showInsightCallout: z.boolean(),
  footerNote: z
    .string()
    .trim()
    .max(160, 'Footer note cannot exceed 160 characters')
    .nullable()
    .optional()
    .transform((v) => (v && v.trim() !== '' ? v.trim() : null)),
});

export const insightsCardsListUpdateSchema = z
  .array(insightsCardUpdateSchema)
  .min(1, 'At least one card configuration is required');

export const insightsTabGroupUpdateSchema = z.object({
  groupSlug: z.string().trim().min(1).max(80),
  displayLabel: z.string().trim().min(2, 'Tab label must be at least 2 characters').max(60),
  isVisible: z.boolean(),
  sortOrder: z.coerce.number().int().min(0).max(9999),
});

export const insightsTabsListUpdateSchema = z.array(insightsTabGroupUpdateSchema);

export function resolveTintClass(tintKey: string | null | undefined): string {
  if (tintKey && tintKey in INSIGHTS_TINT_PRESETS) {
    return INSIGHTS_TINT_PRESETS[tintKey as InsightsTintKey].className;
  }
  return INSIGHTS_TINT_PRESETS.peach.className;
}

/**
 * Replaces `{locality}` placeholder safely as plain text.
 */
export function formatInsightsTemplate(
  template: string | null | undefined,
  localityName: string,
  fallbackTemplate = 'in {locality}'
): string {
  const raw = (template && template.trim()) || fallbackTemplate;
  return raw.replace(/\{locality\}/gi, localityName);
}

/**
 * Merges DB rows (if present) with safe code defaults & bounds.
 */
export function mergeInsightsConfig(
  settingsRow?: {
    is_section_enabled?: boolean | null;
    heading?: string | null;
    subtitle?: string | null;
    footer_link_template?: string | null;
    default_locality_slug?: string | null;
    browse_fallback_text?: string | null;
    min_insights_cards_for_section?: number | null;
    min_published_listings_for_index?: number | null;
    min_localities_for_heatmap?: number | null;
    tab_labels?: unknown;
  } | null,
  cardRows?: Array<{
    card_key?: string | null;
    is_enabled?: boolean | null;
    sort_order?: number | null;
    title?: string | null;
    subtitle_template?: string | null;
    tint_key?: string | null;
    show_insight_callout?: boolean | null;
    footer_note?: string | null;
  }> | null
): InsightsConfigBundle {
  const clamp = (val: unknown, bounds: { min: number; max: number; default: number }) => {
    const n = Number(val);
    if (!Number.isFinite(n)) return bounds.default;
    return Math.max(bounds.min, Math.min(bounds.max, Math.round(n)));
  };

  const rawLabels: Record<string, string> = {};
  if (
    settingsRow?.tab_labels &&
    typeof settingsRow.tab_labels === 'object' &&
    !Array.isArray(settingsRow.tab_labels)
  ) {
    for (const [k, v] of Object.entries(settingsRow.tab_labels as Record<string, unknown>)) {
      if (typeof v === 'string' && v.trim()) {
        rawLabels[k] = v.trim();
      }
    }
  }

  const settings: InsightsSectionSettings = {
    isSectionEnabled:
      typeof settingsRow?.is_section_enabled === 'boolean'
        ? settingsRow.is_section_enabled
        : DEFAULT_INSIGHTS_SECTION_SETTINGS.isSectionEnabled,
    heading: settingsRow?.heading?.trim() || DEFAULT_INSIGHTS_SECTION_SETTINGS.heading,
    subtitle: settingsRow?.subtitle?.trim() || DEFAULT_INSIGHTS_SECTION_SETTINGS.subtitle,
    footerLinkTemplate:
      settingsRow?.footer_link_template?.trim() ||
      DEFAULT_INSIGHTS_SECTION_SETTINGS.footerLinkTemplate,
    defaultLocalitySlug: settingsRow?.default_locality_slug?.trim() || null,
    browseFallbackText:
      settingsRow?.browse_fallback_text?.trim() ||
      DEFAULT_INSIGHTS_SECTION_SETTINGS.browseFallbackText,
    minInsightsCardsForSection: clamp(
      settingsRow?.min_insights_cards_for_section,
      INSIGHTS_THRESHOLD_BOUNDS.minInsightsCardsForSection
    ),
    minPublishedListingsForIndex: clamp(
      settingsRow?.min_published_listings_for_index,
      INSIGHTS_THRESHOLD_BOUNDS.minPublishedListingsForIndex
    ),
    minLocalitiesForHeatmap: clamp(
      settingsRow?.min_localities_for_heatmap,
      INSIGHTS_THRESHOLD_BOUNDS.minLocalitiesForHeatmap
    ),
    tabLabels: rawLabels,
  };

  const byKey = new Map(
    (cardRows ?? [])
      .filter((r): r is NonNullable<typeof cardRows>[number] & { card_key: InsightCardKey } =>
        Boolean(r.card_key && INSIGHT_CARD_KEY_VALUES.includes(r.card_key as InsightCardKey))
      )
      .map((r) => [r.card_key, r])
  );

  const cards: InsightsCardConfig[] = DEFAULT_INSIGHTS_CARDS.map((def) => {
    const db = byKey.get(def.cardKey);
    if (!db) return { ...def };
    const tintKey =
      db.tint_key && db.tint_key in INSIGHTS_TINT_PRESETS
        ? (db.tint_key as InsightsTintKey)
        : def.tintKey;
    return {
      cardKey: def.cardKey,
      isEnabled: typeof db.is_enabled === 'boolean' ? db.is_enabled : def.isEnabled,
      sortOrder:
        typeof db.sort_order === 'number' && Number.isFinite(db.sort_order)
          ? db.sort_order
          : def.sortOrder,
      title: db.title?.trim() || def.title,
      subtitleTemplate: db.subtitle_template?.trim() || def.subtitleTemplate,
      tintKey,
      showInsightCallout:
        typeof db.show_insight_callout === 'boolean'
          ? db.show_insight_callout
          : def.showInsightCallout,
      footerNote: db.footer_note?.trim() || null,
    };
  }).sort((a, b) => a.sortOrder - b.sortOrder);

  return { settings, cards };
}

/**
 * Filters visibility output according to DB-enabled card keys and order.
 */
export function filterEnabledInsightCards(
  visibleKeys: InsightCardKey[],
  cardsConfig: InsightsCardConfig[]
): InsightCardKey[] {
  const visibleSet = new Set(visibleKeys);
  return cardsConfig
    .filter((c) => c.isEnabled && visibleSet.has(c.cardKey))
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((c) => c.cardKey);
}
