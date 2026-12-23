'use server';

import { revalidatePath } from 'next/cache';
import { getAuthenticatedAdminClient } from './admin-auth-guard';
import { revalidatePublicAndInsightsPaths } from './revalidate-public';
import {
  DEFAULT_INSIGHTS_CARDS,
  DEFAULT_INSIGHTS_SECTION_SETTINGS,
  insightsCardsListUpdateSchema,
  insightsSectionSettingsSchema,
  insightsTabsListUpdateSchema,
  mergeInsightsConfig,
  type InsightsCardConfig,
  type InsightsConfigBundle,
} from '@/lib/utils/insights-config';
import { toLocalitySlug } from '@/lib/utils/locality-helpers';
import {
  getInsightsProviderSettings,
  type InsightsProviderSettings,
} from './insights-provider';

export interface AdminInsightTabGroup {
  groupSlug: string;
  defaultLabel: string;
  displayLabel: string;
  region: string;
  isVisible: boolean;
  sortOrder: number;
  childCount: number;
  childNames: string[];
}

export interface AdminInsightsWorkspaceData {
  config: InsightsConfigBundle;
  tabGroups: AdminInsightTabGroup[];
  providerSettings: InsightsProviderSettings;
}

export async function getAdminInsightsWorkspaceData(): Promise<AdminInsightsWorkspaceData> {
  const { supabase } = await getAuthenticatedAdminClient();
  const providerSettings = await getInsightsProviderSettings();
  if (!supabase) {
    return {
      config: mergeInsightsConfig(null, null),
      tabGroups: [],
      providerSettings,
    };
  }

  const [{ data: settingsRow }, { data: cardRows }, { data: localityRows }] =
    await Promise.all([
      supabase
        .from('insights_settings')
        .select('*')
        .eq('id', 'default')
        .maybeSingle(),
      supabase
        .from('insights_cards')
        .select('*')
        .order('sort_order', { ascending: true }),
      supabase
        .from('localities')
        .select('id, name, slug, region, parent_area, show_in_insights, insights_sort_order')
        .order('insights_sort_order', { ascending: true })
        .order('name', { ascending: true }),
    ]);

  const config = mergeInsightsConfig(settingsRow, cardRows);

  const grouped = new Map<string, AdminInsightTabGroup>();
  for (const loc of localityRows ?? []) {
    const defaultLabel = (loc.parent_area || loc.name).trim();
    const groupSlug = toLocalitySlug(defaultLabel);
    if (!groupSlug) continue;

    const order =
      typeof loc.insights_sort_order === 'number' && Number.isFinite(loc.insights_sort_order)
        ? loc.insights_sort_order
        : 100;

    const existing = grouped.get(groupSlug);
    if (!existing) {
      grouped.set(groupSlug, {
        groupSlug,
        defaultLabel,
        displayLabel: config.settings.tabLabels[groupSlug] || defaultLabel,
        region: loc.region,
        isVisible: Boolean(loc.show_in_insights),
        sortOrder: order,
        childCount: 1,
        childNames: [loc.name],
      });
    } else {
      existing.childCount += 1;
      existing.childNames.push(loc.name);
      if (Boolean(loc.show_in_insights)) existing.isVisible = true;
      if (order < existing.sortOrder) existing.sortOrder = order;
    }
  }

  const tabGroups = Array.from(grouped.values()).sort((a, b) => {
    if (a.sortOrder !== b.sortOrder) return a.sortOrder - b.sortOrder;
    return a.displayLabel.localeCompare(b.displayLabel);
  });

  return { config, tabGroups, providerSettings };
}

export async function updateInsightsSectionSettings(
  rawInput: unknown
): Promise<{ success: boolean; error?: string }> {
  const { supabase, error: authErr } = await getAuthenticatedAdminClient();
  if (!supabase) return { success: false, error: authErr };

  const parsed = insightsSectionSettingsSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues.map((i) => i.message).join(', '),
    };
  }

  const input = parsed.data;
  const { error } = await supabase.from('insights_settings').upsert(
    {
      id: 'default',
      is_section_enabled: input.isSectionEnabled,
      heading: input.heading,
      subtitle: input.subtitle,
      footer_link_template: input.footerLinkTemplate,
      default_locality_slug: input.defaultLocalitySlug,
      browse_fallback_text: input.browseFallbackText,
      min_insights_cards_for_section: input.minInsightsCardsForSection,
      min_published_listings_for_index: input.minPublishedListingsForIndex,
      min_localities_for_heatmap: input.minLocalitiesForHeatmap,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'id' }
  );

  if (error) {
    return { success: false, error: error.message };
  }

  revalidatePath('/admin/pages/insights');
  revalidatePublicAndInsightsPaths();
  return { success: true };
}

export async function updateInsightsTabsConfig(
  rawGroups: unknown
): Promise<{ success: boolean; error?: string }> {
  const { supabase, error: authErr } = await getAuthenticatedAdminClient();
  if (!supabase) return { success: false, error: authErr };

  const parsed = insightsTabsListUpdateSchema.safeParse(rawGroups);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues.map((i) => i.message).join(', '),
    };
  }

  const { data: allLocalities, error: locErr } = await supabase
    .from('localities')
    .select('id, name, slug, parent_area');

  if (locErr) {
    return { success: false, error: locErr.message };
  }

  const idsByGroupSlug = new Map<string, { ids: string[]; defaultLabel: string; slugs: string[] }>();
  for (const loc of allLocalities ?? []) {
    const defaultLabel = (loc.parent_area || loc.name).trim();
    const groupSlug = toLocalitySlug(defaultLabel);
    if (!groupSlug) continue;
    const entry: { ids: string[]; defaultLabel: string; slugs: string[] } =
      idsByGroupSlug.get(groupSlug) ?? {
        ids: [],
        defaultLabel,
        slugs: [],
      };
    entry.ids.push(loc.id);
    entry.slugs.push(loc.slug);
    idsByGroupSlug.set(groupSlug, entry);
  }

  const tabLabels: Record<string, string> = {};
  const affectedSlugs: string[] = [];

  for (const group of parsed.data) {
    const match = idsByGroupSlug.get(group.groupSlug);
    if (!match || match.ids.length === 0) continue;

    if (group.displayLabel.trim() !== match.defaultLabel) {
      tabLabels[group.groupSlug] = group.displayLabel.trim();
    }

    const { error: updErr } = await supabase
      .from('localities')
      .update({
        show_in_insights: group.isVisible,
        insights_sort_order: group.sortOrder,
        updated_at: new Date().toISOString(),
      })
      .in('id', match.ids);

    if (updErr) {
      return { success: false, error: updErr.message };
    }

    affectedSlugs.push(group.groupSlug, ...match.slugs);
  }

  // Persist custom display labels safely in insights_settings.tab_labels
  const { error: settingsErr } = await supabase.from('insights_settings').upsert(
    {
      id: 'default',
      tab_labels: tabLabels,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'id' }
  );

  if (settingsErr) {
    return { success: false, error: settingsErr.message };
  }

  revalidatePath('/admin/pages/insights');
  revalidatePath('/admin/localities');
  revalidatePublicAndInsightsPaths({
    localitySlugs: affectedSlugs,
    insightLocalitySlugs: affectedSlugs,
  });
  return { success: true };
}

export async function updateInsightsCardsConfig(
  rawCards: InsightsCardConfig[]
): Promise<{ success: boolean; error?: string }> {
  const { supabase, error: authErr } = await getAuthenticatedAdminClient();
  if (!supabase) return { success: false, error: authErr };

  const parsed = insightsCardsListUpdateSchema.safeParse(rawCards);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues.map((i) => i.message).join(', '),
    };
  }

  const now = new Date().toISOString();
  const rows = parsed.data.map((c) => ({
    card_key: c.cardKey,
    is_enabled: c.isEnabled,
    sort_order: c.sortOrder,
    title: c.title,
    subtitle_template: c.subtitleTemplate,
    tint_key: c.tintKey,
    show_insight_callout: c.showInsightCallout,
    footer_note: c.footerNote || null,
    updated_at: now,
  }));

  const { error } = await supabase
    .from('insights_cards')
    .upsert(rows, { onConflict: 'card_key' });

  if (error) {
    return { success: false, error: error.message };
  }

  revalidatePath('/admin/pages/insights');
  revalidatePublicAndInsightsPaths();
  return { success: true };
}

export async function resetInsightsConfigToDefaults(): Promise<{
  success: boolean;
  error?: string;
}> {
  const { supabase, error: authErr } = await getAuthenticatedAdminClient();
  if (!supabase) return { success: false, error: authErr };

  const now = new Date().toISOString();

  const { error: settingsErr } = await supabase.from('insights_settings').upsert(
    {
      id: 'default',
      is_section_enabled: DEFAULT_INSIGHTS_SECTION_SETTINGS.isSectionEnabled,
      heading: DEFAULT_INSIGHTS_SECTION_SETTINGS.heading,
      subtitle: DEFAULT_INSIGHTS_SECTION_SETTINGS.subtitle,
      footer_link_template: DEFAULT_INSIGHTS_SECTION_SETTINGS.footerLinkTemplate,
      default_locality_slug: DEFAULT_INSIGHTS_SECTION_SETTINGS.defaultLocalitySlug,
      browse_fallback_text: DEFAULT_INSIGHTS_SECTION_SETTINGS.browseFallbackText,
      min_insights_cards_for_section:
        DEFAULT_INSIGHTS_SECTION_SETTINGS.minInsightsCardsForSection,
      min_published_listings_for_index:
        DEFAULT_INSIGHTS_SECTION_SETTINGS.minPublishedListingsForIndex,
      min_localities_for_heatmap:
        DEFAULT_INSIGHTS_SECTION_SETTINGS.minLocalitiesForHeatmap,
      tab_labels: {},
      updated_at: now,
    },
    { onConflict: 'id' }
  );

  if (settingsErr) {
    return { success: false, error: settingsErr.message };
  }

  const cardRows = DEFAULT_INSIGHTS_CARDS.map((c) => ({
    card_key: c.cardKey,
    is_enabled: c.isEnabled,
    sort_order: c.sortOrder,
    title: c.title,
    subtitle_template: c.subtitleTemplate,
    tint_key: c.tintKey,
    show_insight_callout: c.showInsightCallout,
    footer_note: c.footerNote,
    updated_at: now,
  }));

  const { error: cardsErr } = await supabase
    .from('insights_cards')
    .upsert(cardRows, { onConflict: 'card_key' });

  if (cardsErr) {
    return { success: false, error: cardsErr.message };
  }

  revalidatePath('/admin/pages/insights');
  revalidatePublicAndInsightsPaths();
  return { success: true };
}
