'use server';

import { unstable_cache } from 'next/cache';
import { cache } from 'react';
import { getOptionalPublicClient } from '@/utils/supabase/public';
import { getAuthenticatedAdminClient } from './admin-auth-guard';
import { revalidatePublicAndInsightsPaths } from './revalidate-public';
import { Locality, Region } from '@/lib/types';
import {
  localityBaseSchema,
  localityInputSchema,
  LocalityInput,
  slugify,
} from '@/lib/validations/property';
import {
  generateUniqueSlug,
  normalizeLocalityName,
  toLocalitySlug,
} from '@/lib/utils/locality-helpers';

/**
 * Maps raw Supabase record to clean Locality interface
 */
function mapLocalityRow(
  row: any,
  publishedCount = 0,
  totalCount = 0,
  computedAvgPsf?: number
): Locality {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    parent_area: row.parent_area ?? row.name,
    region: row.region as Region,
    description: row.description || '',
    avg_price_sqft: computedAvgPsf !== undefined ? computedAvgPsf : Number(row.avg_price_sqft || 0),
    cover_image: row.cover_image || '/placeholder-property.jpg',
    listing_count: Number(row.listing_count || 0),
    published_property_count: publishedCount,
    total_property_count: totalCount,
    is_featured_homepage: Boolean(row.is_featured_homepage),
    center_lat:
      row.center_lat !== null && row.center_lat !== undefined
        ? Number(row.center_lat)
        : null,
    center_lng:
      row.center_lng !== null && row.center_lng !== undefined
        ? Number(row.center_lng)
        : null,
    show_in_insights:
      row.show_in_insights !== null && row.show_in_insights !== undefined
        ? Boolean(row.show_in_insights)
        : false,
    insights_sort_order: Number(row.insights_sort_order ?? 100),
    seo_title: row.seo_title || null,
    seo_description: row.seo_description || null,
    created_via: row.created_via || 'admin',
    needs_review: Boolean(row.needs_review),
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

const fetchLocalitiesCached = cache(
  unstable_cache(
    async (includePropertyCounts: boolean): Promise<Locality[]> => {
      const supabase = getOptionalPublicClient();
      if (!supabase) return [];

      if (!includePropertyCounts) {
        const { data, error } = await supabase
          .from('localities')
          .select('*')
          .order('insights_sort_order', { ascending: true })
          .order('name', { ascending: true });

        if (error || !data) {
          console.error('Error fetching localities:', error);
          return [];
        }

        return data.map((row: any) => mapLocalityRow(row));
      }

      const [{ data, error }, { data: propRows }] = await Promise.all([
        supabase
          .from('localities')
          .select('*')
          .order('insights_sort_order', { ascending: true })
          .order('name', { ascending: true }),
        supabase
          .from('properties')
          .select('locality_id, status, listing_type, price, carpet_area_sqft'),
      ]);

      if (error || !data) {
        console.error('Error fetching localities:', error);
        return [];
      }

      const publishedCountById = new Map<string, number>();
      const totalCountById = new Map<string, number>();
      const psfSumById = new Map<string, number>();
      const psfCountById = new Map<string, number>();

      for (const prop of propRows ?? []) {
        if (!prop.locality_id) continue;
        totalCountById.set(
          prop.locality_id,
          (totalCountById.get(prop.locality_id) ?? 0) + 1
        );
        const isPub = prop.status === 'published' || prop.status === 'available';
        if (isPub) {
          publishedCountById.set(
            prop.locality_id,
            (publishedCountById.get(prop.locality_id) ?? 0) + 1
          );
          if (
            prop.listing_type === 'sale' &&
            Number(prop.price) > 0 &&
            Number(prop.carpet_area_sqft) > 0
          ) {
            const psf = Number(prop.price) / Number(prop.carpet_area_sqft);
            psfSumById.set(prop.locality_id, (psfSumById.get(prop.locality_id) ?? 0) + psf);
            psfCountById.set(prop.locality_id, (psfCountById.get(prop.locality_id) ?? 0) + 1);
          }
        }
      }

      return data.map((row: any) => {
        const psfCount = psfCountById.get(row.id) ?? 0;
        const liveAvgPsf =
          psfCount > 0 ? Math.round((psfSumById.get(row.id) ?? 0) / psfCount) : 0;
        return mapLocalityRow(
          row,
          publishedCountById.get(row.id) ?? 0,
          totalCountById.get(row.id) ?? 0,
          liveAvgPsf
        );
      });
    },
    ['localities-list-v1'],
    { tags: ['localities', 'properties'], revalidate: 3600 }
  )
);

/**
 * Fetch localities from Supabase. Live property counts are included by default and can be skipped
 * for pages that only need locality names and slugs.
 */
export async function getLocalities(
  options: { includePropertyCounts?: boolean } = {}
): Promise<Locality[]> {
  return fetchLocalitiesCached(options.includePropertyCounts ?? true);
}

const fetchLocalityBySlugCached = cache(
  unstable_cache(
    async (slug: string): Promise<Locality | null> => {
      const supabase = getOptionalPublicClient();
      if (!supabase) return null;

      const { data, error } = await supabase
        .from('localities')
        .select('*')
        .eq('slug', slug)
        .single();

      if (error || !data) {
        return null;
      }

      const { data: locProps } = await supabase
        .from('properties')
        .select('status, listing_type, price, carpet_area_sqft')
        .eq('locality_id', data.id);

      let publishedCount = 0;
      let totalCount = 0;
      let psfSum = 0;
      let psfCount = 0;

      for (const p of locProps ?? []) {
        totalCount += 1;
        if (p.status === 'published' || p.status === 'available') {
          publishedCount += 1;
          if (p.listing_type === 'sale' && Number(p.price) > 0 && Number(p.carpet_area_sqft) > 0) {
            psfSum += Number(p.price) / Number(p.carpet_area_sqft);
            psfCount += 1;
          }
        }
      }

      const liveAvgPsf = psfCount > 0 ? Math.round(psfSum / psfCount) : 0;
      return mapLocalityRow(data, publishedCount, totalCount, liveAvgPsf);
    },
    ['locality-by-slug-v2'],
    { tags: ['localities', 'properties'], revalidate: 3600 }
  )
);

/**
 * Fetch a single locality by its slug
 */
export async function getLocalityBySlug(slug: string): Promise<Locality | null> {
  return fetchLocalityBySlugCached(slug);
}

/**
 * Fetch a single locality by its ID
 */
export async function getLocalityById(id: string): Promise<Locality | null> {
  const supabase = getOptionalPublicClient();
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('localities')
    .select('*')
    .eq('id', id)
    .single();

  if (error || !data) {
    return null;
  }

  return mapLocalityRow(data);
}

/**
 * Admin: Create a new Locality (auth-guarded, Zod-validated)
 */
export async function createLocality(rawInput: LocalityInput) {
  const { supabase, error: authErr } = await getAuthenticatedAdminClient();
  if (!supabase) return { success: false, error: authErr };

  const parsed = localityInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues.map((e) => e.message).join(', '),
    };
  }

  const input = parsed.data;
  const { data: existingRows } = await supabase
    .from('localities')
    .select('id, name, slug');

  const normNewName = normalizeLocalityName(input.name);
  const duplicateName = (existingRows ?? []).find(
    (r) => normalizeLocalityName(r.name) === normNewName
  );
  if (duplicateName) {
    return {
      success: false,
      error: `A locality named "${duplicateName.name}" already exists.`,
    };
  }

  const requestedSlug = input.slug?.trim() ? slugify(input.slug) : '';
  if (
    requestedSlug &&
    (existingRows ?? []).some((r) => r.slug.toLowerCase() === requestedSlug)
  ) {
    return {
      success: false,
      error: `Slug "${requestedSlug}" is already in use.`,
    };
  }

  const finalSlug =
    requestedSlug ||
    generateUniqueSlug(
      input.name,
      (existingRows ?? []).map((r) => r.slug)
    );

  const parentArea = input.parent_area?.trim() || input.name;

  const { data, error } = await supabase
    .from('localities')
    .insert({
      name: input.name,
      slug: finalSlug,
      parent_area: parentArea,
      region: input.region,
      description: input.description,
      avg_price_sqft: input.avg_price_sqft,
      cover_image: input.cover_image,
      listing_count: input.listing_count || 0,
      is_featured_homepage: input.is_featured_homepage ?? false,
      center_lat: input.center_lat ?? null,
      center_lng: input.center_lng ?? null,
      show_in_insights: input.show_in_insights ?? true,
      insights_sort_order: input.insights_sort_order ?? 100,
      seo_title: input.seo_title || null,
      seo_description: input.seo_description || null,
      created_via: 'admin',
      needs_review: input.needs_review ?? false,
    })
    .select()
    .single();

  if (error) {
    console.error('Error creating locality:', error);
    return { success: false, error: error.message };
  }

  revalidatePublicAndInsightsPaths({
    localitySlugs: [data.slug],
    insightLocalitySlugs: [toLocalitySlug(parentArea), data.slug],
  });

  return { success: true, data: mapLocalityRow(data, 0, 0) };
}

/**
 * Admin: Update an existing Locality (auth-guarded, Zod-validated, enforces slug immutability once published properties exist)
 */
export async function updateLocality(
  id: string,
  rawInput: Partial<LocalityInput>
) {
  const { supabase, error: authErr } = await getAuthenticatedAdminClient();
  if (!supabase) return { success: false, error: authErr };

  const partialSchema = localityBaseSchema.partial();
  const parsed = partialSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues.map((e) => e.message).join(', '),
    };
  }

  const { data: existing, error: fetchErr } = await supabase
    .from('localities')
    .select('*')
    .eq('id', id)
    .single();

  if (fetchErr || !existing) {
    return { success: false, error: 'Locality not found.' };
  }

  const input = parsed.data;

  // Validate coordinate pair completeness
  const nextLat =
    'center_lat' in input ? input.center_lat ?? null : existing.center_lat;
  const nextLng =
    'center_lng' in input ? input.center_lng ?? null : existing.center_lng;
  if ((nextLat === null) !== (nextLng === null)) {
    return {
      success: false,
      error: 'Please provide both Center Latitude and Center Longitude, or leave both blank.',
    };
  }

  // Query counts for this locality
  const [{ count: totalPropCount }, { count: pubPropCount }] = await Promise.all([
    supabase
      .from('properties')
      .select('*', { count: 'exact', head: true })
      .eq('locality_id', id),
    supabase
      .from('properties')
      .select('*', { count: 'exact', head: true })
      .eq('locality_id', id)
      .eq('status', 'published'),
  ]);

  const publishedCount = pubPropCount ?? 0;
  const totalCount = totalPropCount ?? 0;

  // Check duplicate name if name changed
  if (input.name && normalizeLocalityName(input.name) !== normalizeLocalityName(existing.name)) {
    const { data: siblings } = await supabase
      .from('localities')
      .select('id, name')
      .neq('id', id);
    const conflict = (siblings ?? []).find(
      (s) => normalizeLocalityName(s.name) === normalizeLocalityName(input.name!)
    );
    if (conflict) {
      return {
        success: false,
        error: `Another locality named "${conflict.name}" already exists.`,
      };
    }
  }

  // Check slug change rules
  let nextSlug = existing.slug;
  if (typeof input.slug === 'string' && input.slug.trim() !== '') {
    const normalizedRequested = slugify(input.slug);
    if (!normalizedRequested) {
      return { success: false, error: 'Slug cannot be empty.' };
    }
    if (normalizedRequested !== existing.slug) {
      if (publishedCount > 0) {
        return {
          success: false,
          error: `Slug is locked because this locality has ${publishedCount} published listing${
            publishedCount === 1 ? '' : 's'
          }.`,
        };
      }
      const { data: slugConflict } = await supabase
        .from('localities')
        .select('id')
        .eq('slug', normalizedRequested)
        .neq('id', id)
        .maybeSingle();
      if (slugConflict) {
        return {
          success: false,
          error: `Slug "${normalizedRequested}" is already in use by another locality.`,
        };
      }
      nextSlug = normalizedRequested;
    }
  }

  const updatePayload: Record<string, unknown> = {
    updated_at: new Date().toISOString(),
  };

  if (input.name !== undefined) updatePayload.name = input.name;
  updatePayload.slug = nextSlug;
  if ('parent_area' in input) {
    updatePayload.parent_area = input.parent_area || input.name || existing.name;
  }
  if (input.region !== undefined) updatePayload.region = input.region;
  if (input.description !== undefined) updatePayload.description = input.description;
  if (input.avg_price_sqft !== undefined) updatePayload.avg_price_sqft = input.avg_price_sqft;
  if (input.cover_image !== undefined) updatePayload.cover_image = input.cover_image;
  if (input.listing_count !== undefined) updatePayload.listing_count = input.listing_count;
  if (input.is_featured_homepage !== undefined) {
    updatePayload.is_featured_homepage = input.is_featured_homepage;
  }
  if ('center_lat' in input || 'center_lng' in input) {
    updatePayload.center_lat = nextLat;
    updatePayload.center_lng = nextLng;
  }
  if (input.show_in_insights !== undefined) {
    updatePayload.show_in_insights = input.show_in_insights;
  }
  if (input.insights_sort_order !== undefined) {
    updatePayload.insights_sort_order = input.insights_sort_order;
  }
  if ('seo_title' in input) updatePayload.seo_title = input.seo_title || null;
  if ('seo_description' in input) updatePayload.seo_description = input.seo_description || null;
  if (input.needs_review !== undefined) updatePayload.needs_review = input.needs_review;

  const { data, error } = await supabase
    .from('localities')
    .update(updatePayload)
    .eq('id', id)
    .select()
    .single();

  if (error) {
    console.error('Error updating locality:', error);
    return { success: false, error: error.message };
  }

  revalidatePublicAndInsightsPaths({
    localitySlugs: [existing.slug, data.slug],
    insightLocalitySlugs: [
      toLocalitySlug(existing.parent_area || existing.name),
      toLocalitySlug(data.parent_area || data.name),
      existing.slug,
      data.slug,
    ],
  });

  return { success: true, data: mapLocalityRow(data, publishedCount, totalCount) };
}

/**
 * Admin: Mark an auto-created locality as reviewed.
 */
export async function markLocalityReviewed(id: string) {
  return updateLocality(id, { needs_review: false });
}

/**
 * Admin: Delete a Locality (blocked if any properties reference it)
 */
export async function deleteLocality(id: string) {
  const { supabase, error: authErr } = await getAuthenticatedAdminClient();
  if (!supabase) return { success: false, error: authErr };

  const [{ data: loc }, { count: propCount, error: countErr }] = await Promise.all([
    supabase.from('localities').select('slug, name, parent_area').eq('id', id).maybeSingle(),
    supabase
      .from('properties')
      .select('*', { count: 'exact', head: true })
      .eq('locality_id', id),
  ]);

  if (countErr) {
    return { success: false, error: countErr.message };
  }

  if ((propCount ?? 0) > 0) {
    return {
      success: false,
      error: `Cannot delete this locality because ${propCount} propert${
        propCount === 1 ? 'y still references' : 'ies still reference'
      } it. Reassign or delete those properties first.`,
    };
  }

  const { error } = await supabase.from('localities').delete().eq('id', id);

  if (error) {
    console.error('Error deleting locality:', error);
    return { success: false, error: error.message };
  }

  revalidatePublicAndInsightsPaths({
    localitySlugs: [loc?.slug],
    insightLocalitySlugs: [
      loc?.parent_area ? toLocalitySlug(loc.parent_area) : null,
      loc?.slug,
    ],
  });

  return { success: true };
}
