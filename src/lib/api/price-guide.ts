'use server';

import { createClient } from '@/utils/supabase/server';
import { createAdminClient } from '@/utils/supabase/admin';
import { getOptionalPublicClient } from '@/utils/supabase/public';
import { getAuthenticatedAdminClient } from './admin-auth-guard';
import { revalidatePath, revalidateTag, unstable_cache } from 'next/cache';
import { cache } from 'react';
import {
  computePriceGuideGroupStats,
  type ComputedPriceGuideStats,
  type PriceGuideGroupDefinition,
  type PriceGuideListingRecord,
} from '@/lib/utils/price-guide-stats';

export interface PriceGuideGroupItem extends PriceGuideGroupDefinition {
  resolvedStats?: ComputedPriceGuideStats;
}

const DEFAULT_GROUPS: PriceGuideGroupItem[] = [
  {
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
  },
  {
    id: 'g2',
    displayName: '2 BHK Apartments',
    propertyCategory: 'Apartment',
    configuration: '2 BHK',
    priceSourceMode: 'auto',
    showListingCount: true,
    manualMin: 4500000,
    manualAvg: 5500000,
    manualMax: 7000000,
    manualListingCount: 15,
    sortOrder: 2,
  },
  {
    id: 'g3',
    displayName: '3 BHK Apartments',
    propertyCategory: 'Apartment',
    configuration: '3 BHK',
    priceSourceMode: 'auto',
    showListingCount: true,
    manualMin: 7000000,
    manualAvg: 9000000,
    manualMax: 12000000,
    manualListingCount: 8,
    sortOrder: 3,
  },
  {
    id: 'g4',
    displayName: 'Row Houses',
    propertyCategory: 'Row House',
    configuration: 'Any',
    priceSourceMode: 'auto',
    showListingCount: true,
    manualMin: 8000000,
    manualAvg: 10000000,
    manualMax: 15000000,
    manualListingCount: 5,
    sortOrder: 4,
  },
];

function getPrivilegedClient() {
  try {
    return createAdminClient();
  } catch {
    return createClient();
  }
}

/**
 * Calculates automatic pricing stats from published sale properties table.
 */
export async function calculateAutoPriceStats(
  propertyCategory: string,
  configuration: string,
  localityIds?: string[]
): Promise<ComputedPriceGuideStats | null> {
  try {
    const { supabase: adminClient } = await getAuthenticatedAdminClient();
    if (!adminClient) {
      return null;
    }
    if (localityIds && localityIds.length === 0) {
      return null;
    }

    const supabase = adminClient;
    let query = supabase
      .from('properties')
      .select('price, category, configuration, status, listing_type')
      .eq('status', 'published')
      .eq('listing_type', 'sale')
      .gt('price', 0);

    if (localityIds && localityIds.length > 0) {
      query = query.in('locality_id', localityIds);
    }
    if (propertyCategory && propertyCategory !== 'Any') {
      query = query.eq('category', propertyCategory);
    }
    if (configuration && configuration !== 'Any') {
      query = query.eq('configuration', configuration);
    }

    const { data, error } = await query;
    if (error || !data || data.length === 0) {
      return null;
    }

    const tempGroup: PriceGuideGroupDefinition = {
      id: 'calc',
      displayName: '',
      propertyCategory: propertyCategory || 'Any',
      configuration: configuration || 'Any',
      priceSourceMode: 'auto',
      showListingCount: true,
      manualMin: 0,
      manualAvg: 0,
      manualMax: 0,
      manualListingCount: 0,
      sortOrder: 0,
    };

    return computePriceGuideGroupStats(tempGroup, data as PriceGuideListingRecord[], {
      allowManualFallback: false,
    });
  } catch (err) {
    console.error('Error calculating auto price stats:', err);
    return null;
  }
}

const fetchPriceGuideGroupsCached = cache(
  unstable_cache(
    async (
      localityIdsCsv: string,
      strictLocalityOnly: boolean
    ): Promise<PriceGuideGroupItem[]> => {
      try {
        const supabase = getOptionalPublicClient();
        if (!supabase) {
          return strictLocalityOnly ? [] : DEFAULT_GROUPS;
        }

        const localityIds = localityIdsCsv ? localityIdsCsv.split(',').filter(Boolean) : [];

        const groupsPromise = supabase
          .from('price_guide_groups')
          .select('*')
          .order('sort_order', { ascending: true });

        const shouldSkipListingsQuery = strictLocalityOnly && localityIds.length === 0;

        const listingsPromise = shouldSkipListingsQuery
          ? Promise.resolve({ data: [] as PriceGuideListingRecord[], error: null })
          : (() => {
              let q = supabase
                .from('properties')
                .select('price, category, configuration, status, listing_type')
                .eq('status', 'published')
                .eq('listing_type', 'sale')
                .gt('price', 0);
              if (localityIds.length > 0) {
                q = q.in('locality_id', localityIds);
              }
              return q;
            })();

        const [{ data: groupRows, error: groupErr }, { data: listingRows }] = await Promise.all([
          groupsPromise,
          listingsPromise,
        ]);

        const rawGroups: PriceGuideGroupItem[] =
          !groupErr && groupRows && groupRows.length > 0
            ? groupRows.map((row: any) => ({
                id: row.id,
                displayName: row.display_name,
                propertyCategory: row.property_category,
                configuration: row.configuration,
                priceSourceMode: row.price_source_mode,
                showListingCount: row.show_listing_count ?? true,
                manualMin: row.manual_min ?? 0,
                manualAvg: row.manual_avg ?? 0,
                manualMax: row.manual_max ?? 0,
                manualListingCount: row.manual_listing_count ?? 0,
                sortOrder: row.sort_order ?? 0,
              }))
            : DEFAULT_GROUPS;

        const listings = (listingRows ?? []) as PriceGuideListingRecord[];

        return rawGroups.map((group) => {
          const stats = computePriceGuideGroupStats(group, listings, {
            allowManualFallback: !strictLocalityOnly,
          });
          return {
            ...group,
            resolvedStats: stats ?? undefined,
          };
        });
      } catch (err) {
        console.error('Error in getPriceGuideGroups:', err);
        return strictLocalityOnly ? [] : DEFAULT_GROUPS;
      }
    },
    ['price-guide-groups-v1'],
    { tags: ['price-guide', 'properties', 'localities'], revalidate: 3600 }
  )
);

/**
 * Retrieves all price guide groups from Supabase with computed stats,
 * optionally scoped to a specific set of locality IDs.
 */
export async function getPriceGuideGroups(options?: {
  localityIds?: string[];
  strictLocalityOnly?: boolean;
}): Promise<PriceGuideGroupItem[]> {
  const localityIdsCsv = options?.localityIds
    ? [...options.localityIds].filter(Boolean).sort().join(',')
    : '';
  const strictLocalityOnly = options?.strictLocalityOnly ?? false;
  return fetchPriceGuideGroupsCached(localityIdsCsv, strictLocalityOnly);
}

/**
 * Admin action to save or update price guide groups in Supabase
 */
export async function savePriceGuideGroups(
  groups: PriceGuideGroupItem[]
): Promise<{ success: boolean; error?: string }> {
  try {
    const { supabase: client, error: authErr } = await getAuthenticatedAdminClient();
    if (!client) return { success: false, error: authErr || 'Unauthorized' };

    const UUID_RX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

    const { data: existingRows } = await client.from('price_guide_groups').select('id');
    const keepIds = new Set(groups.map((g) => g.id).filter((id) => UUID_RX.test(id)));
    const removedIds = ((existingRows ?? []) as Array<{ id: string }>)
      .map((r) => r.id)
      .filter((id) => !keepIds.has(id));

    if (removedIds.length > 0) {
      const { error: delErr } = await client
        .from('price_guide_groups')
        .delete()
        .in('id', removedIds);
      if (delErr) {
        console.error('Error deleting removed price_guide_groups:', delErr);
        return { success: false, error: delErr.message };
      }
    }

    const toUpdate = groups
      .map((g, idx) => ({ g, sortOrder: idx + 1 }))
      .filter(({ g }) => UUID_RX.test(g.id))
      .map(({ g, sortOrder }) => ({
        id: g.id,
        display_name: g.displayName.trim() || 'Property Segment',
        property_category: g.propertyCategory,
        configuration: g.configuration,
        price_source_mode: g.priceSourceMode,
        show_listing_count: g.showListingCount,
        manual_min: Number.isFinite(g.manualMin) ? g.manualMin : 0,
        manual_avg: Number.isFinite(g.manualAvg) ? g.manualAvg : 0,
        manual_max: Number.isFinite(g.manualMax) ? g.manualMax : 0,
        manual_listing_count: Number.isFinite(g.manualListingCount) ? g.manualListingCount : 0,
        sort_order: sortOrder,
      }));

    const toInsert = groups
      .map((g, idx) => ({ g, sortOrder: idx + 1 }))
      .filter(({ g }) => !UUID_RX.test(g.id))
      .map(({ g, sortOrder }) => ({
        display_name: g.displayName.trim() || 'Property Segment',
        property_category: g.propertyCategory,
        configuration: g.configuration,
        price_source_mode: g.priceSourceMode,
        show_listing_count: g.showListingCount,
        manual_min: Number.isFinite(g.manualMin) ? g.manualMin : 0,
        manual_avg: Number.isFinite(g.manualAvg) ? g.manualAvg : 0,
        manual_max: Number.isFinite(g.manualMax) ? g.manualMax : 0,
        manual_listing_count: Number.isFinite(g.manualListingCount) ? g.manualListingCount : 0,
        sort_order: sortOrder,
      }));

    if (toUpdate.length > 0) {
      const { error: updErr } = await client.from('price_guide_groups').upsert(toUpdate);
      if (updErr) {
        console.error('Error updating price_guide_groups:', updErr);
        return { success: false, error: updErr.message };
      }
    }

    if (toInsert.length > 0) {
      const { error: insErr } = await client.from('price_guide_groups').insert(toInsert);
      if (insErr) {
        console.error('Error inserting price_guide_groups:', insErr);
        return { success: false, error: insErr.message };
      }
    }

    revalidateTag('price-guide');
    revalidateTag('insights');
    revalidatePath('/');
    revalidatePath('/admin/pages/homepage');
    return { success: true };
  } catch (err: any) {
    console.error('Unexpected error in savePriceGuideGroups:', err);
    return { success: false, error: err.message || 'Failed to save price guide' };
  }
}
