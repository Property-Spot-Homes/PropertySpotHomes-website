'use server';

import { unstable_cache } from 'next/cache';
import { cache } from 'react';
import { getOptionalPublicClient } from '@/utils/supabase/public';
import { formatIndianPrice } from '@/lib/validations/property';
import { hasValidMapCoordinates } from '@/lib/utils/google-maps';
import {
  resolveEffectiveMedia,
  type EffectivePropertyMedia,
  type MediaAttachmentInput,
  type PropertyMediaCategory,
} from '@/lib/utils/effective-media';
import type { ListingType } from '@/lib/types';

export interface PublicProjectConfig {
  id: string;
  slug: string;
  title: string;
  configuration: string;
  category: string;
  unit_label: string | null;
  carpet_area_sqft: number;
  price: number;
  price_display: string;
  floor: number;
  furnishing: string | null;
  parking: string | null;
  bathrooms: number | null;
  sale_type: string | null;
  rera_number: string | null;
  use_custom_media: boolean;
  effective_media: EffectivePropertyMedia;
}

export interface PublicProjectDetail {
  id: string;
  name: string;
  slug: string;
  developer_name: string | null;
  developer_logo: string | null;
  locality_id: string | null;
  locality_name: string;
  locality_slug: string;
  region: string;
  category: string;
  listing_type: ListingType;
  status: string;
  rera_no: string | null;
  possession_date: string | null;
  description: string | null;
  amenities: string[];
  total_floors: number | null;
  city: string;
  state: string;
  pincode: string | null;
  full_address: string | null;
  google_maps_link: string | null;
  map_lat: number | null;
  map_lng: number | null;
  locality_lat: number | null;
  locality_lng: number | null;
  price_min: number | null;
  price_max: number | null;
  effective_media: EffectivePropertyMedia;
  configs: PublicProjectConfig[];
}

function toMediaAttachments(rows: any[] | null | undefined): MediaAttachmentInput[] {
  if (!Array.isArray(rows)) return [];
  const items: MediaAttachmentInput[] = [];
  for (const row of rows) {
    const asset = row?.media_assets;
    if (!asset?.public_url) continue;
    items.push({
      assetId: row.asset_id,
      url: asset.public_url,
      thumbnailUrl: asset.thumbnail_url ?? null,
      kind: asset.kind ?? 'image',
      category: row.category as PropertyMediaCategory,
      sortOrder: Number(row.sort_order ?? 0),
      width: asset.width ?? null,
      height: asset.height ?? null,
      sizeBytes: asset.size_bytes ?? null,
    });
  }
  return items;
}

const fetchPublishedProjectBySlugCached = cache(
  unstable_cache(
    async (cleanSlug: string): Promise<PublicProjectDetail | null> => {
      const supabase = getOptionalPublicClient();
      if (!supabase) return null;

      const { data: project, error } = await supabase
    .from('projects')
    .select(`
      *,
      developers ( id, name, logo_url ),
      localities ( id, name, slug, region, center_lat, center_lng )
    `)
    .eq('slug', cleanSlug)
    .eq('is_published', true)
    .maybeSingle();

  if (error || !project) {
    return null;
  }

  const [{ data: projMediaRows }, { data: configRows }] = await Promise.all([
    supabase
      .from('project_media_assets')
      .select('asset_id, category, sort_order, media_assets(*)')
      .eq('project_id', project.id)
      .order('sort_order', { ascending: true }),
    supabase
      .from('properties')
      .select('*')
      .eq('project_id', project.id)
      .eq('status', 'published')
      .order('sort_order', { ascending: true })
      .order('price', { ascending: true }),
  ]);

  const configIds = (configRows ?? []).map((c: any) => c.id);
  const { data: propMediaRows } =
    configIds.length > 0
      ? await supabase
          .from('property_media_assets')
          .select('property_id, asset_id, category, sort_order, media_assets(*)')
          .in('property_id', configIds)
          .order('sort_order', { ascending: true })
      : { data: [] as any[] };

  const propMediaById = new Map<string, any[]>();
  for (const row of propMediaRows ?? []) {
    const arr = propMediaById.get(row.property_id) ?? [];
    arr.push(row);
    propMediaById.set(row.property_id, arr);
  }

  const projectMediaAttachments = toMediaAttachments(projMediaRows);
  const projectEffectiveMedia = resolveEffectiveMedia({
    project: {
      id: project.id,
      videoUrl: project.video_url,
      mediaAssets: projectMediaAttachments,
    },
    property: {
      useCustomMedia: false,
      mediaAssets: [],
    },
  });

  const listingType = (project.listing_type as ListingType) || 'sale';
  const configs: PublicProjectConfig[] = (configRows ?? []).map((cfg: any) => {
    const cfgEffective = resolveEffectiveMedia({
      project: {
        id: project.id,
        videoUrl: project.video_url,
        mediaAssets: projectMediaAttachments,
      },
      property: {
        id: cfg.id,
        useCustomMedia: Boolean(cfg.use_custom_media),
        videoUrl: cfg.video_url,
        mediaAssets: toMediaAttachments(propMediaById.get(cfg.id)),
        legacyCoverImage: cfg.cover_image,
        legacyImages: Array.isArray(cfg.images) ? cfg.images : [],
      },
    });

    const priceNum = Number(cfg.price ?? 0);
    return {
      id: cfg.id,
      slug: cfg.slug,
      title: cfg.title,
      configuration: cfg.configuration || '2 BHK',
      category: cfg.category || project.category || 'Apartment',
      unit_label: cfg.unit_label ?? null,
      carpet_area_sqft: Number(cfg.carpet_area_sqft ?? 0),
      price: priceNum,
      price_display: cfg.price_display || formatIndianPrice(priceNum, listingType),
      floor: Number(cfg.floor ?? 0),
      furnishing: cfg.furnishing ?? null,
      parking: cfg.parking ?? null,
      bathrooms: cfg.bathrooms ?? null,
      sale_type: cfg.sale_type ?? null,
      rera_number: cfg.rera_number || project.rera_no || null,
      use_custom_media: Boolean(cfg.use_custom_media),
      effective_media: cfgEffective,
    };
  });

  const prices = configs.map((c) => c.price).filter((p) => p > 0);
  const computedMin =
    prices.length > 0
      ? Math.min(...prices)
      : project.price_min !== null
      ? Number(project.price_min)
      : null;
  const computedMax =
    prices.length > 0
      ? Math.max(...prices)
      : project.price_max !== null
      ? Number(project.price_max)
      : null;

  const dev = (project as any).developers;
  const loc = (project as any).localities;

  return {
    id: project.id,
    name: project.name,
    slug: project.slug,
    developer_name: dev?.name ?? null,
    developer_logo: dev?.logo_url ?? null,
    locality_id: project.locality_id ?? loc?.id ?? null,
    locality_name: loc?.name || project.locality_slug,
    locality_slug: loc?.slug || project.locality_slug,
    region: loc?.region || 'Mumbai Western Suburbs',
    category: project.category || 'Apartment',
    listing_type: listingType,
    status: project.status || 'under_construction',
    rera_no: project.rera_no ?? null,
    possession_date: project.possession_date ?? null,
    description: project.description ?? null,
    amenities: Array.isArray(project.amenities) ? (project.amenities as string[]) : [],
    total_floors: project.total_floors ?? null,
    city: project.city || 'Mumbai',
    state: project.state || 'Maharashtra',
    pincode: project.pincode ?? null,
    full_address: project.full_address ?? null,
    google_maps_link: project.google_maps_link ?? null,
    map_lat: hasValidMapCoordinates(project.map_lat, project.map_lng) ? Number(project.map_lat) : null,
    map_lng: hasValidMapCoordinates(project.map_lat, project.map_lng) ? Number(project.map_lng) : null,
    locality_lat: hasValidMapCoordinates(loc?.center_lat, loc?.center_lng) ? Number(loc.center_lat) : null,
    locality_lng: hasValidMapCoordinates(loc?.center_lat, loc?.center_lng) ? Number(loc.center_lng) : null,
    price_min: computedMin,
    price_max: computedMax,
    effective_media: projectEffectiveMedia,
    configs,
  };
    },
    ['published-project-by-slug-v1'],
    { tags: ['projects', 'properties', 'localities'], revalidate: 3600 }
  )
);

/**
 * Fetches a single published project with its shared media, developer, locality,
 * and published configurations. Returns `null` for unpublished/draft or missing projects.
 */
export async function getPublishedProjectBySlug(
  slug: string
): Promise<PublicProjectDetail | null> {
  const cleanSlug = slug?.trim();
  if (!cleanSlug) return null;
  return fetchPublishedProjectBySlugCached(cleanSlug);
}

const fetchPublishedProjectsForSitemapCached = cache(
  unstable_cache(
    async (): Promise<
      Array<{ slug: string; updated_at: string | null; created_at: string | null }>
    > => {
      const supabase = getOptionalPublicClient();
      if (!supabase) return [];

      const { data, error } = await supabase
        .from('projects')
        .select('slug, updated_at, created_at')
        .eq('is_published', true)
        .order('updated_at', { ascending: false });

      if (error || !data) return [];
      return data;
    },
    ['published-projects-sitemap-v1'],
    { tags: ['projects'], revalidate: 3600 }
  )
);

export async function getPublishedProjectsForSitemap(): Promise<
  Array<{ slug: string; updated_at: string | null; created_at: string | null }>
> {
  return fetchPublishedProjectsForSitemapCached();
}
