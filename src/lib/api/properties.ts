'use server';

import { createClient } from '@/utils/supabase/server';
import { getOptionalPublicClient } from '@/utils/supabase/public';
import { getAuthenticatedAdminClient } from './admin-auth-guard';
import { revalidatePublicAndInsightsPaths } from './revalidate-public';
import { Property, ListingType, Configuration, PropertyCategory, PropertyStatus } from '@/lib/types';
import { propertyInputSchema, PropertyInput, slugify, formatIndianPrice } from '@/lib/validations/property';
import { composeLocalityNameWithSide, toLocalitySlug } from '@/lib/utils/locality-helpers';
import { mapPropertyRow } from '@/lib/utils/property-mapper';
import { hasValidMapCoordinates } from '@/lib/utils/google-maps';
import { buildPropertyGalleryImages } from '@/lib/utils/property-gallery';
import {
  resolveEffectiveMedia,
  type MediaAttachmentInput,
  type PropertyMediaCategory,
} from '@/lib/utils/effective-media';
import { validateVideoLinkInput } from '@/lib/utils/video-link';
import {
  buildGroupedCardHref,
  buildGroupedPriceDisplay,
  formatBhkSummary,
  sortConfigurationsBhk,
} from '@/lib/utils/grouped-listing-helpers';
import { expandCategoryFilterValues, normalizePropertyCategory } from '@/lib/utils/property-types';
import { deleteUnreferencedMediaAssets, safeDeleteR2ByKeyOrUrl } from './media-assets';
import { revalidatePath, unstable_cache } from 'next/cache';
import { cache } from 'react';
import { getR2PublicUrl } from '@/lib/storage/r2';
import { extractFileKey } from '@/lib/upload/client-upload';

export interface PropertyFilterParams {
  listingType?: ListingType;
  query?: string;
  locality?: string; // slug or ID
  localitySlug?: string;
  configuration?: string;
  propertyType?: string;
  category?: PropertyCategory;
  possession?: string;
  status?: PropertyStatus | 'all';
  minPrice?: number | null;
  maxPrice?: number | null;
  minArea?: number | null;
  maxArea?: number | null;
  furnishing?: string;
  parking?: string;
  bathrooms?: number | string;
  saleType?: string;
  isFeatured?: boolean;
  sortBy?: 'default' | 'price-asc' | 'price-desc' | 'date-desc';
  page?: number;
  pageSize?: number;
}

export interface PaginatedPropertiesResult {
  properties: Property[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}


type SupabaseReadClient =
  | ReturnType<typeof createClient>
  | NonNullable<ReturnType<typeof getOptionalPublicClient>>;

function serializePropertyFilterParams(params: PropertyFilterParams): string {
  const entries = Object.entries(params)
    .filter(([, value]) => value !== undefined && value !== null && value !== '')
    .sort(([a], [b]) => a.localeCompare(b));
  return JSON.stringify(entries);
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function resolveLocalityFilterId(
  supabase: SupabaseReadClient,
  params: Pick<PropertyFilterParams, 'localitySlug' | 'locality'>
): Promise<{ localityId: string | null; slugNotFound: boolean }> {
  if (params.localitySlug) {
    const { data: localityRow } = await supabase
      .from('localities')
      .select('id')
      .eq('slug', params.localitySlug)
      .maybeSingle();
    if (!localityRow?.id) {
      return { localityId: null, slugNotFound: true };
    }
    return { localityId: localityRow.id, slugNotFound: false };
  }

  if (params.locality) {
    if (UUID_REGEX.test(params.locality)) {
      return { localityId: params.locality, slugNotFound: false };
    }
    const { data: localityRow } = await supabase
      .from('localities')
      .select('id')
      .eq('slug', params.locality)
      .maybeSingle();
    return { localityId: localityRow?.id ?? null, slugNotFound: false };
  }

  return { localityId: null, slugNotFound: false };
}

const fetchPublicPropertiesCached = cache(
  unstable_cache(
    async (paramsKey: string): Promise<PaginatedPropertiesResult> => {
      const supabase = getOptionalPublicClient();
      if (!supabase) {
        return { properties: [], total: 0, page: 1, pageSize: 12, totalPages: 0 };
      }
      const entries = JSON.parse(paramsKey) as Array<[keyof PropertyFilterParams, unknown]>;
      const params = Object.fromEntries(entries) as PropertyFilterParams;
      return runGetPropertiesQuery(supabase, params);
    },
    ['public-properties-list-v1'],
    { tags: ['properties', 'projects', 'localities'], revalidate: 1800 }
  )
);

const fetchLivePublishedPropertyCountCached = cache(
  unstable_cache(
    async (): Promise<number | null> => {
      try {
        const supabase = getOptionalPublicClient();
        if (!supabase) return null;

        const { data, error } = await supabase
          .from('properties')
          .select('id, project_id')
          .eq('status', 'published');

        if (error) {
          console.error('[properties] getLivePublishedPropertyCount error:', error.message);
          return null;
        }

        const visibleRows = await filterOutUnpublishedProjectRows(supabase, data ?? []);
        return visibleRows.length;
      } catch (err) {
        console.error('[properties] unexpected getLivePublishedPropertyCount error:', err);
        return null;
      }
    },
    ['live-published-property-count-v1'],
    { tags: ['properties', 'projects'], revalidate: 300 }
  )
);

/**
 * Returns the live count of publicly visible published properties
 * (automatically excluding units whose parent project is unpublished).
 */
export async function getLivePublishedPropertyCount(): Promise<number | null> {
  return fetchLivePublishedPropertyCountCached();
}

/**
 * Fetch properties from Supabase with SQL filtering and pagination
 */
export async function getProperties(params: PropertyFilterParams = {}): Promise<PaginatedPropertiesResult> {
  const isPublicPublishedQuery = !params.status || params.status === 'published';
  if (isPublicPublishedQuery) {
    return fetchPublicPropertiesCached(serializePropertyFilterParams(params));
  }
  const supabase = createClient();
  return runGetPropertiesQuery(supabase, params);
}

async function runGetPropertiesQuery(
  supabase: SupabaseReadClient,
  params: PropertyFilterParams = {}
): Promise<PaginatedPropertiesResult> {
  const page = Math.max(1, Number(params.page || 1));
  const pageSize = Math.max(1, Number(params.pageSize || 12));
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  let query = supabase
    .from('properties')
    .select(`
      *,
      localities (
        id,
        name,
        slug,
        region
      )
    `, { count: 'exact' });

  // 1. Listing Type filter (sale / rent)
  if (params.listingType) {
    query = query.eq('listing_type', params.listingType);
  }

  // 2. Status filter (default to 'published' for public, or filter by requested)
  if (params.status && params.status !== 'all') {
    query = query.eq('status', params.status);
  } else if (!params.status) {
    // Public default
    query = query.eq('status', 'published');
  }

  // 3. Locality filter by slug or ID
  // NOTE: PostgREST does not support filtering main table rows via joined table columns.
  // We resolve slugs to locality_id UUIDs first, then filter by locality_id directly.
  const { localityId: resolvedLocalityId, slugNotFound } = await resolveLocalityFilterId(
    supabase,
    params
  );
  if (slugNotFound) {
    return { properties: [], total: 0, page, pageSize, totalPages: 0 };
  }
  if (resolvedLocalityId) {
    query = query.eq('locality_id', resolvedLocalityId);
  }

  // 4. Configuration filter
  if (params.configuration && params.configuration !== 'all') {
    query = query.eq('configuration', params.configuration);
  }

  // 5. Property Category / Type filter
  const expandedCategories = expandCategoryFilterValues(params.propertyType || params.category);
  if (expandedCategories.length === 1) {
    query = query.eq('category', expandedCategories[0]);
  } else if (expandedCategories.length > 1) {
    query = query.in('category', expandedCategories);
  }

  // 6. Possession Status filter
  if (params.possession && params.possession !== 'all') {
    query = query.eq('possession_status', params.possession);
  }

  // 7. Price filters
  if (params.minPrice != null && !isNaN(params.minPrice)) {
    query = query.gte('price', params.minPrice);
  }
  if (params.maxPrice != null && !isNaN(params.maxPrice)) {
    query = query.lte('price', params.maxPrice);
  }

  // 8. Area filters
  if (params.minArea != null && !isNaN(params.minArea)) {
    query = query.gte('carpet_area_sqft', params.minArea);
  }
  if (params.maxArea != null && !isNaN(params.maxArea)) {
    query = query.lte('carpet_area_sqft', params.maxArea);
  }

  // 8.1 Additional specifications filters
  if (params.furnishing && params.furnishing !== 'all') {
    query = query.eq('furnishing', params.furnishing);
  }
  if (params.parking && params.parking !== 'all') {
    query = query.eq('parking', params.parking);
  }
  if (params.bathrooms && params.bathrooms !== 'all') {
    const bathNum = Number(params.bathrooms);
    if (!isNaN(bathNum)) {
      query = query.gte('bathrooms', bathNum);
    }
  }
  if (params.saleType && params.saleType !== 'all') {
    query = query.eq('sale_type', params.saleType);
  }

  // 9. Featured filter
  if (params.isFeatured != null) {
    query = query.eq('is_featured', params.isFeatured);
  }

  // 10. Free-text search
  if (params.query && params.query.trim()) {
    const term = params.query.trim();
    query = query.or(`title.ilike.%${term}%,description.ilike.%${term}%,full_address.ilike.%${term}%`);
  }

  // 11. Sorting
  if (params.sortBy === 'price-asc') {
    query = query.order('price', { ascending: true });
  } else if (params.sortBy === 'price-desc') {
    query = query.order('price', { ascending: false });
  } else {
    // Default: Featured first, then newest
    query = query.order('is_featured', { ascending: false }).order('created_at', { ascending: false });
  }

  // 12. Pagination
  query = query.range(from, to);

  const { data, count, error } = await query;

  if (error) {
    console.error('Error fetching properties from Supabase:', error);
    return {
      properties: [],
      total: 0,
      page,
      pageSize,
      totalPages: 0,
    };
  }

  // Filter out any rows where joined locality slug didn't match (inner join simulation)
  let rows = data || [];
  if (params.localitySlug) {
    rows = rows.filter((r: any) => r.localities?.slug === params.localitySlug);
  }

  // Ensure child configurations of draft/unpublished projects are excluded from public listings
  if (params.status !== 'all') {
    rows = await filterOutUnpublishedProjectRows(supabase, rows);
  }

  const properties = rows.map(mapPropertyRow);
  const total = params.status !== 'all' && rows.length < (data?.length ?? 0)
    ? properties.length
    : (count || properties.length);
  const totalPages = Math.ceil(total / pageSize);

  return {
    properties,
    total,
    page,
    pageSize,
    totalPages,
  };
}

async function filterOutUnpublishedProjectRows(
  supabase: SupabaseReadClient,
  rows: any[]
): Promise<any[]> {
  const projectIds = Array.from(
    new Set(rows.map((r) => r?.project_id).filter((id): id is string => Boolean(id)))
  );
  if (projectIds.length === 0) return rows;

  const { data: projectRows } = await supabase
    .from('projects')
    .select('id, is_published')
    .in('id', projectIds);

  const publishedById = new Map<string, boolean>(
    (projectRows ?? []).map((p) => [p.id, Boolean(p.is_published)])
  );

  return rows.filter((r) => {
    if (!r?.project_id) return true;
    return publishedById.get(r.project_id) === true;
  });
}

/**
 * Fetch a single property by its URL slug
 */
function attachDerivedMediaUrls(property: Property, mediaRows?: any[] | null): Property {
  property.images = buildPropertyGalleryImages(property.cover_image, property.images, mediaRows);
  if (!mediaRows || mediaRows.length === 0) return property;
  const brochureRow = mediaRows.find((m) => m.type === 'document');
  if (brochureRow?.url) {
    property.brochure_url = brochureRow.url;
  }
  const videoRow = mediaRows.find((m) => m.type === 'video');
  if (videoRow?.url) {
    property.uploaded_video_url = videoRow.url;
  }
  return property;
}

function toMediaAttachmentInputs(rows: any[] | null | undefined): MediaAttachmentInput[] {
  const out: MediaAttachmentInput[] = [];
  for (const r of rows ?? []) {
    const asset = r?.media_assets;
    if (!asset?.id || !asset?.public_url) continue;
    out.push({
      assetId: asset.id,
      url: asset.public_url,
      thumbnailUrl: asset.thumbnail_url ?? null,
      kind: asset.kind,
      category: r.category as PropertyMediaCategory,
      sortOrder: Number(r.sort_order ?? 0),
      width: asset.width ?? null,
      height: asset.height ?? null,
      sizeBytes: asset.size_bytes !== undefined && asset.size_bytes !== null ? Number(asset.size_bytes) : null,
    });
  }
  return out;
}

/**
 * Hydrates `effective_media` (inherited project media vs custom per-config media + legacy fallback)
 * across one or more property rows.
 */
async function enrichPropertyWithEffectiveMedia(
  supabase: SupabaseReadClient,
  row: any,
  requirePublishedProject: boolean
): Promise<Property | null> {
  const property = attachDerivedMediaUrls(mapPropertyRow(row), row.property_media as any[]);
  const projectId: string | null = row.project_id ?? null;

  const [propAssetsRes, projRes, projAssetsRes] = await Promise.all([
    supabase
      .from('property_media_assets')
      .select('asset_id, category, sort_order, media_assets(*)')
      .eq('property_id', property.id)
      .order('sort_order', { ascending: true }),
    projectId
      ? supabase
          .from('projects')
          .select('id, name, slug, video_url, is_published, google_maps_link, map_lat, map_lng')
          .eq('id', projectId)
          .maybeSingle()
      : Promise.resolve({ data: null as any }),
    projectId
      ? supabase
          .from('project_media_assets')
          .select('asset_id, category, sort_order, media_assets(*)')
          .eq('project_id', projectId)
          .order('sort_order', { ascending: true })
      : Promise.resolve({ data: [] as any[] }),
  ]);

  const projectRow = projRes?.data;
  if (requirePublishedProject && projectId && (!projectRow || !projectRow.is_published)) {
    return null;
  }

  const effective = resolveEffectiveMedia({
    project: projectRow
      ? {
          id: projectRow.id,
          videoUrl: projectRow.video_url,
          mediaAssets: toMediaAttachmentInputs(projAssetsRes?.data),
        }
      : null,
    property: {
      id: property.id,
      useCustomMedia: Boolean(row.use_custom_media),
      videoUrl: row.video_url,
      mediaAssets: toMediaAttachmentInputs(propAssetsRes?.data),
      legacyCoverImage: row.cover_image,
      legacyImages: Array.isArray(row.images) ? row.images : [],
      legacyBrochureUrl: property.brochure_url,
      legacyUploadedVideoUrl: property.uploaded_video_url,
      legacyMediaRows: Array.isArray(row.property_media) ? row.property_media : [],
    },
  });

  property.effective_media = effective;
  if (effective.coverImage) {
    property.cover_image = effective.coverImage;
  }
  if (effective.galleryImages.length > 0) {
    property.images = effective.galleryImages.map((g) => g.url);
  }
  property.brochure_url = effective.brochureUrl;
  property.uploaded_video_url = effective.uploadedVideoUrl;
  property.video_url = effective.videoLink?.canonicalUrl ?? null;

  if (projectRow) {
    property.project_name = projectRow.name ?? null;
    property.project_slug = projectRow.slug ?? null;
    if (!property.google_maps_link && projectRow.google_maps_link) {
      property.google_maps_link = projectRow.google_maps_link;
    }
    if (
      !hasValidMapCoordinates(property.map_lat, property.map_lng) &&
      hasValidMapCoordinates(projectRow.map_lat, projectRow.map_lng)
    ) {
      property.map_lat = Number(projectRow.map_lat);
      property.map_lng = Number(projectRow.map_lng);
    }

    const { data: siblings } = await supabase
      .from('properties')
      .select('id, slug, configuration, price, price_display, carpet_area_sqft, listing_type')
      .eq('project_id', projectRow.id)
      .eq('status', 'published')
      .order('sort_order', { ascending: true })
      .order('price', { ascending: true });

    property.sibling_configs = (siblings ?? []).map((sib: any) => ({
      id: sib.id,
      slug: sib.slug,
      configuration: sib.configuration || '2 BHK',
      price_display:
        sib.price_display ||
        formatIndianPrice(Number(sib.price ?? 0), (sib.listing_type as ListingType) || 'sale'),
      carpet_area_sqft: Number(sib.carpet_area_sqft ?? 0),
    }));
  }

  return property;
}

const fetchPropertyBySlugCached = cache(
  unstable_cache(
    async (cleanSlug: string): Promise<Property | null> => {
      const supabase = getOptionalPublicClient();
      if (!supabase || !cleanSlug) return null;

      const { data, error } = await supabase
        .from('properties')
        .select(`
          *,
          localities (
            id,
            name,
            slug,
            region,
            description,
            avg_price_sqft,
            center_lat,
            center_lng
          ),
          property_media (
            url,
            type,
            sort_order
          )
        `)
        .eq('slug', cleanSlug)
        .single();

      if (error || !data) {
        return null;
      }

      return enrichPropertyWithEffectiveMedia(supabase, data, true);
    },
    ['property-by-slug-v1'],
    { tags: ['properties', 'projects', 'localities'], revalidate: 3600 }
  )
);

export async function getPropertyBySlug(slug: string): Promise<Property | null> {
  return fetchPropertyBySlugCached(slug?.trim() || '');
}

/**
 * Fetch a single property by its ID (useful for Admin Edit)
 */
export async function getPropertyById(id: string): Promise<Property | null> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from('properties')
    .select(`
      *,
      localities (
        id,
        name,
        slug,
        region
      ),
      property_media (
        url,
        type,
        sort_order
      )
    `)
    .eq('id', id)
    .single();

  if (error || !data) {
    return null;
  }

  return enrichPropertyWithEffectiveMedia(supabase, data, false);
}

export interface GroupedPublicListingItem {
  group_key: string;
  is_project: boolean;
  project_id: string | null;
  property_id: string;
  slug: string;
  title: string;
  configurations: string[];
  matching_config_count: number;
  min_price: number;
  max_price: number;
  min_carpet_area: number;
  max_carpet_area: number;
  floor: number;
  total_floors: number;
  cover_image: string;
  locality_id: string | null;
  locality_name: string;
  locality_slug: string;
  region: string;
  listing_type: string;
  category: string;
  possession_status: string;
  rera_number: string;
  status: string;
  is_featured: boolean;
  created_at: string;
}

export interface PaginatedGroupedListingsResult {
  items: GroupedPublicListingItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

const fetchGroupedPublicListingsCached = cache(
  unstable_cache(
    async (paramsKey: string): Promise<PaginatedGroupedListingsResult> => {
      const supabase = getOptionalPublicClient();
      if (!supabase) {
        return { items: [], total: 0, page: 1, pageSize: 12, totalPages: 0 };
      }

      const entries = JSON.parse(paramsKey) as Array<[keyof PropertyFilterParams, unknown]>;
      const params = Object.fromEntries(entries) as PropertyFilterParams;
      const page = Math.max(1, Number(params.page || 1));
      const pageSize = Math.max(1, Number(params.pageSize || 12));

      const { localityId: resolvedLocalityId, slugNotFound } = await resolveLocalityFilterId(
        supabase,
        params
      );
      if (slugNotFound) {
        return { items: [], total: 0, page, pageSize, totalPages: 0 };
      }

      const normalizedCategory =
        normalizePropertyCategory(params.propertyType || params.category) || null;

      const minBathrooms =
        params.bathrooms && params.bathrooms !== 'all' && !isNaN(Number(params.bathrooms))
          ? Number(params.bathrooms)
          : null;

      const { data, error } = await supabase.rpc('get_grouped_public_listings', {
        p_listing_type: params.listingType ?? null,
        p_locality_id: resolvedLocalityId,
        p_configuration: params.configuration ?? null,
        p_category: normalizedCategory,
        p_possession: params.possession ?? null,
        p_min_price: params.minPrice ?? null,
        p_max_price: params.maxPrice ?? null,
        p_min_area: params.minArea ?? null,
        p_max_area: params.maxArea ?? null,
        p_furnishing: params.furnishing ?? null,
        p_parking: params.parking ?? null,
        p_min_bathrooms: minBathrooms,
        p_sale_type: params.saleType ?? null,
        p_is_featured: params.isFeatured ?? null,
        p_query: params.query ?? null,
        p_sort_by: params.sortBy ?? 'default',
        p_page: page,
        p_page_size: pageSize,
      });

      if (error || !data) {
        console.error('Error fetching grouped public listings:', error);
        return { items: [], total: 0, page, pageSize, totalPages: 0 };
      }

      const rows = data as any[];
      const total = rows.length > 0 ? Number(rows[0].total_count ?? rows.length) : 0;
      const totalPages = Math.ceil(total / pageSize);

      return {
        items: rows.map((r) => ({
          group_key: r.group_key,
          is_project: Boolean(r.is_project),
          project_id: r.project_id ?? null,
          property_id: r.property_id,
          slug: r.slug,
          title: r.title,
          configurations: Array.isArray(r.configurations) ? r.configurations : [],
          matching_config_count: Number(r.matching_config_count ?? 1),
          min_price: Number(r.min_price ?? 0),
          max_price: Number(r.max_price ?? 0),
          min_carpet_area: Number(r.min_carpet_area ?? 0),
          max_carpet_area: Number(r.max_carpet_area ?? 0),
          floor: Number(r.floor ?? 0),
          total_floors: Number(r.total_floors ?? 1),
          cover_image: r.cover_image || '/placeholder-property.jpg',
          locality_id: r.locality_id ?? null,
          locality_name: r.locality_name || 'Mumbai',
          locality_slug: r.locality_slug || 'mumbai',
          region: r.region || 'Vasai-Virar',
          listing_type: r.listing_type,
          category: r.category,
          possession_status: r.possession_status,
          rera_number: r.rera_number || '',
          status: r.status,
          is_featured: Boolean(r.is_featured),
          created_at: r.created_at,
        })),
        total,
        page,
        pageSize,
        totalPages,
      };
    },
    ['grouped-public-listings-v1'],
    { tags: ['properties', 'projects', 'localities'], revalidate: 1800 }
  )
);

/**
 * Queries grouped public listings natively in PostgreSQL (`get_grouped_public_listings` RPC)
 * so project grouping, BHK filtering, total counts (including SEO thin-content `total > 1`),
 * and pagination are computed entirely in the database.
 */
export async function getGroupedPublicListings(
  params: PropertyFilterParams = {}
): Promise<PaginatedGroupedListingsResult> {
  return fetchGroupedPublicListingsCached(serializePropertyFilterParams(params));
}

/**
 * Maps `getGroupedPublicListings` RPC rows into `Property[]` cards for public list pages
 * and homepage carousels.
 */
export async function getGroupedPublicPropertyCards(
  params: PropertyFilterParams = {}
): Promise<PaginatedPropertiesResult> {
  const res = await getGroupedPublicListings(params);
  const filterConfig =
    params.configuration && params.configuration !== 'all' ? params.configuration : null;

  const properties: Property[] = res.items.map((row) => {
    const isProject = row.is_project;
    const listingType = (row.listing_type as ListingType) || 'sale';
    const configs = sortConfigurationsBhk(row.configurations);
    const primaryConfig = (configs[0] as Configuration) || '2 BHK';
    const coverImg = row.cover_image?.trim() || '/placeholder-property.jpg';

    return {
      id: row.property_id || row.project_id || row.group_key,
      title: row.title,
      slug: row.slug,
      category: (row.category as PropertyCategory) || 'Apartment',
      listing_type: listingType,
      status: (row.status as PropertyStatus) || 'published',
      locality_id: row.locality_id || '',
      locality_name: row.locality_name || 'Virar',
      locality_slug: row.locality_slug || '',
      project_id: row.project_id || null,
      project_slug: isProject ? row.slug : null,
      city: 'Mumbai',
      state: 'Maharashtra',
      pincode: '',
      full_address: row.locality_name || '',
      configuration: primaryConfig,
      configuration_label: isProject ? formatBhkSummary(configs) : primaryConfig,
      configurations: configs,
      matching_config_count: row.matching_config_count,
      price: row.min_price,
      min_price: row.min_price,
      max_price: row.max_price,
      price_display: buildGroupedPriceDisplay({
        isProject,
        minPrice: row.min_price,
        maxPrice: row.max_price,
        listingType,
      }),
      carpet_area_sqft: row.min_carpet_area,
      min_carpet_area: row.min_carpet_area,
      max_carpet_area: row.max_carpet_area,
      floor: row.floor,
      total_floors: row.total_floors,
      possession_status: (row.possession_status as any) || 'under_construction',
      amenities: [],
      rera_number: row.rera_number || 'N/A',
      description: '',
      cover_image: coverImg,
      images: [coverImg],
      is_featured: row.is_featured,
      is_project_group: isProject,
      card_href: buildGroupedCardHref({
        isProject,
        slug: row.slug,
        filterConfig,
      }),
      created_at: row.created_at || new Date().toISOString(),
    };
  });

  return {
    properties,
    total: res.total,
    page: res.page,
    pageSize: res.pageSize,
    totalPages: res.totalPages,
  };
}

const fetchFeaturedPropertiesCached = cache(
  unstable_cache(
    async (limit: number): Promise<Property[]> => {
      const featuredRes = await getGroupedPublicPropertyCards({
        isFeatured: true,
        page: 1,
        pageSize: limit,
      });

      if (featuredRes.properties.length >= 3) {
        return featuredRes.properties;
      }

      const recent = await getRecentProperties(limit);
      const featuredKeys = new Set(featuredRes.properties.map((p) => p.card_href || p.id));
      const combined = [
        ...featuredRes.properties,
        ...recent.filter((p) => !featuredKeys.has(p.card_href || p.id)),
      ];
      return combined.slice(0, limit);
    },
    ['featured-properties-v1'],
    { tags: ['properties', 'projects', 'localities'], revalidate: 1800 }
  )
);

/**
 * Fetch featured properties/projects for the homepage (grouped)
 */
export async function getFeaturedProperties(limit = 6): Promise<Property[]> {
  return fetchFeaturedPropertiesCached(limit);
}

const fetchRecentPropertiesCached = cache(
  unstable_cache(
    async (limit: number): Promise<Property[]> => {
      const res = await getGroupedPublicPropertyCards({
        sortBy: 'date-desc',
        page: 1,
        pageSize: limit,
      });
      return res.properties;
    },
    ['recent-properties-v1'],
    { tags: ['properties', 'projects', 'localities'], revalidate: 1800 }
  )
);

/**
 * Fetch recently added properties/projects for the homepage (grouped)
 */
export async function getRecentProperties(limit = 6): Promise<Property[]> {
  return fetchRecentPropertiesCached(limit);
}

const fetchRelatedPropertiesCached = cache(
  unstable_cache(
    async (
      propertyId: string,
      localityId: string,
      listingType: string,
      limit: number
    ): Promise<Property[]> => {
      const supabase = getOptionalPublicClient();
      if (!supabase) return [];

      let query = supabase
        .from('properties')
        .select(`
          *,
          localities (
            id,
            name,
            slug,
            region
          )
        `)
        .eq('status', 'published')
        .neq('id', propertyId)
        .limit(limit);

      if (localityId) {
        query = query.eq('locality_id', localityId);
      } else if (listingType) {
        query = query.eq('listing_type', listingType);
      }

      const { data, error } = await query;
      if (error || !data) {
        return [];
      }

      const visibleRows = await filterOutUnpublishedProjectRows(supabase, data);
      return visibleRows.map(mapPropertyRow);
    },
    ['related-properties-v1'],
    { tags: ['properties', 'projects', 'localities'], revalidate: 3600 }
  )
);

/**
 * Fetch related properties in the same locality or listing type
 */
export async function getRelatedProperties(
  propertyId: string,
  localityId?: string,
  listingType?: ListingType,
  limit = 3
): Promise<Property[]> {
  return fetchRelatedPropertiesCached(propertyId, localityId || '', listingType || '', limit);
}

/**
 * Helper to fetch locality slug & parent_area slug for comprehensive ISR revalidation
 */
async function revalidatePropertyAndLocalityPaths(
  supabase: ReturnType<typeof createClient>,
  localityId: string | null | undefined,
  propertySlugs: Array<string | null | undefined>
) {
  let locSlug: string | null = null;
  let parentSlug: string | null = null;

  if (localityId) {
    const { data: locRow } = await supabase
      .from('localities')
      .select('slug, name, parent_area')
      .eq('id', localityId)
      .maybeSingle();
    if (locRow) {
      locSlug = locRow.slug;
      parentSlug = toLocalitySlug(locRow.parent_area || locRow.name);
    }
  }

  revalidatePath('/admin/properties');
  revalidatePath('/admin/localities');
  revalidatePublicAndInsightsPaths({
    localitySlugs: [locSlug],
    insightLocalitySlugs: [parentSlug, locSlug],
    propertySlugs,
  });
}

function buildPropertyMediaRows(
  coverImage: string,
  images: string[],
  brochureUrl?: string | null,
  uploadedVideoUrl?: string | null
) {
  const rows: { url: string; type: 'image' | 'video' | 'document'; sort_order: number }[] = [];
  if (coverImage) {
    rows.push({ url: coverImage, type: 'image', sort_order: 0 });
  }
  images.slice(1).forEach((url, idx) => {
    rows.push({ url, type: 'image', sort_order: idx + 1 });
  });
  if (uploadedVideoUrl) {
    rows.push({ url: uploadedVideoUrl, type: 'video', sort_order: 98 });
  }
  if (brochureUrl) {
    rows.push({ url: brochureUrl, type: 'document', sort_order: 99 });
  }
  return rows;
}

/**
 * Admin: Create a new Property with Zod validation, optional atomic locality creation, and cache revalidation
 */
export async function createProperty(rawInput: PropertyInput) {
  const { supabase, error: authErr } = await getAuthenticatedAdminClient();
  if (!supabase) return { success: false, error: authErr };

  const parsed = propertyInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues.map((e) => e.message).join(', '),
    };
  }

  const input = parsed.data;
  const normalizedVideoUrl = validateVideoLinkInput(input.video_url).normalizedUrl;
  const propSlug =
    input.slug?.trim() ||
    `${slugify(input.title)}-${Math.random().toString(36).substring(2, 7)}`;
  const mediaRows = buildPropertyMediaRows(
    input.cover_image,
    input.images || [input.cover_image],
    input.brochure_url,
    input.uploaded_video_url
  );

  // Atomic path when creating a new locality inline from the property form
  if (input.new_locality) {
    const finalLocalityName = composeLocalityNameWithSide(
      input.new_locality.name,
      input.new_locality.side
    );
    const parentArea =
      input.new_locality.parent_area.trim() || finalLocalityName;

    const { data: rpcResult, error: rpcError } = await supabase.rpc(
      'save_property_with_locality',
      {
        p_locality: {
          name: finalLocalityName,
          parent_area: parentArea,
          region: input.new_locality.region,
        },
        p_property: {
          title: input.title,
          slug: propSlug,
          category: input.category,
          listing_type: input.listing_type,
          status: input.status,
          project_id: input.project_id || null,
          configuration: input.configuration,
          price: input.price,
          carpet_area_sqft: input.carpet_area_sqft,
          floor: input.floor,
          total_floors: input.total_floors,
          possession_status: input.possession_status,
          possession_date: input.possession_date || null,
          rera_number: input.rera_number || '',
          description: input.description,
          cover_image: input.cover_image,
          images: input.images || [input.cover_image],
          amenities: input.amenities || [],
          is_featured: input.is_featured,
          city: input.city,
          state: input.state,
          pincode: input.pincode,
          full_address: input.full_address,
          google_maps_link: input.google_maps_link || null,
          map_lat: input.map_lat ?? null,
          map_lng: input.map_lng ?? null,
          furnishing: input.furnishing || null,
          parking: input.parking || null,
          bathrooms: input.bathrooms ?? null,
          sale_type: input.sale_type,
          video_url: normalizedVideoUrl,
        },
        p_media: mediaRows,
      }
    );

    if (rpcError || !rpcResult) {
      console.error('Error creating property with locality atomically:', rpcError);
      return {
        success: false,
        error: rpcError?.message || 'Failed to save property and new locality atomically.',
      };
    }

    const payload = rpcResult as { locality: any; property: any };
    const createdProp = payload.property;
    const createdLoc = payload.locality;

    revalidatePath('/admin/properties');
    revalidatePath('/admin/localities');
    revalidatePublicAndInsightsPaths({
      localitySlugs: [createdLoc?.slug],
      insightLocalitySlugs: [
        createdLoc?.parent_area ? toLocalitySlug(createdLoc.parent_area) : null,
        createdLoc?.slug,
      ],
      propertySlugs: [createdProp?.slug],
    });

    return {
      success: true,
      data: mapPropertyRow({ ...createdProp, localities: createdLoc }),
      createdLocality: createdLoc,
    };
  }

  const dbStatus = input.status === 'available' ? 'published' : input.status;

  const { data, error } = await supabase
    .from('properties')
    .insert({
      title: input.title,
      slug: propSlug,
      category: input.category,
      listing_type: input.listing_type,
      status: dbStatus as any,
      locality_id: input.locality_id,
      project_id: input.project_id || null,
      configuration: input.configuration,
      price: input.price,
      carpet_area_sqft: input.carpet_area_sqft,
      floor: input.floor,
      total_floors: input.total_floors,
      possession_status: input.possession_status,
      possession_date: input.possession_date || null,
      rera_number: input.rera_number || '',
      description: input.description,
      cover_image: input.cover_image,
      images: input.images || [input.cover_image],
      amenities: input.amenities || [],
      is_featured: input.is_featured,
      city: input.city,
      state: input.state,
      pincode: input.pincode,
      full_address: input.full_address,
      google_maps_link: input.google_maps_link || null,
      map_lat: input.map_lat ?? null,
      map_lng: input.map_lng ?? null,
      furnishing: input.furnishing || null,
      parking: input.parking || null,
      bathrooms: input.bathrooms || null,
      sale_type: input.sale_type,
      video_url: normalizedVideoUrl,
      use_custom_media: input.use_custom_media ?? false,
      unit_label: input.unit_label ?? null,
      sort_order: input.sort_order ?? 100,
    } as any)
    .select()
    .single();

  if (error) {
    console.error('Error creating property:', error);
    return { success: false, error: error.message };
  }

  if (mediaRows.length > 0) {
    await supabase
      .from('property_media')
      .insert(mediaRows.map((m) => ({ ...m, property_id: data.id })));
  }

  await revalidatePropertyAndLocalityPaths(supabase, data.locality_id, [data.slug]);

  return { success: true, data: mapPropertyRow(data) };
}

export async function updateProperty(id: string, rawInput: Partial<PropertyInput>) {
  const { supabase, error: authErr } = await getAuthenticatedAdminClient();
  if (!supabase) return { success: false, error: authErr };

  const parsed = propertyInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues.map((e) => e.message).join(', '),
    };
  }

  const input = parsed.data;
  const mediaRows = buildPropertyMediaRows(
    input.cover_image,
    input.images || [input.cover_image],
    input.brochure_url,
    input.uploaded_video_url
  );

  // Snapshot existing media URLs before updating so removed assets/hashes can be GC'd
  const [{ data: existingProp }, { data: existingLegacyMedia }] = await Promise.all([
    supabase.from('properties').select('cover_image, images').eq('id', id).maybeSingle(),
    supabase.from('property_media').select('url').eq('property_id', id),
  ]);
  const prevMediaUrls = new Set<string>();
  if (existingProp?.cover_image) prevMediaUrls.add(existingProp.cover_image);
  if (Array.isArray(existingProp?.images)) {
    for (const u of existingProp.images) if (u) prevMediaUrls.add(u);
  }
  for (const row of existingLegacyMedia || []) {
    if (row.url) prevMediaUrls.add(row.url);
  }

  // Atomic path if switching to a brand-new inline locality while editing
  if (input.new_locality) {
    const finalLocalityName = composeLocalityNameWithSide(
      input.new_locality.name,
      input.new_locality.side
    );
    const parentArea =
      input.new_locality.parent_area.trim() || finalLocalityName;

    const { data: rpcResult, error: rpcError } = await supabase.rpc(
      'save_property_with_locality',
      {
        p_locality: {
          name: finalLocalityName,
          parent_area: parentArea,
          region: input.new_locality.region,
        },
        p_property: {
          id,
          title: input.title,
          slug: input.slug?.trim() || undefined,
          category: input.category,
          listing_type: input.listing_type,
          status: input.status,
          project_id: input.project_id || null,
          configuration: input.configuration,
          price: input.price,
          carpet_area_sqft: input.carpet_area_sqft,
          floor: input.floor,
          total_floors: input.total_floors,
          possession_status: input.possession_status,
          possession_date: input.possession_date || null,
          rera_number: input.rera_number || '',
          description: input.description,
          cover_image: input.cover_image,
          images: input.images || [input.cover_image],
          amenities: input.amenities || [],
          is_featured: input.is_featured,
          city: input.city,
          state: input.state,
          pincode: input.pincode,
          full_address: input.full_address,
          google_maps_link: input.google_maps_link || null,
          map_lat: input.map_lat ?? null,
          map_lng: input.map_lng ?? null,
          furnishing: input.furnishing || null,
          parking: input.parking || null,
          bathrooms: input.bathrooms ?? null,
          sale_type: input.sale_type,
          video_url: validateVideoLinkInput(input.video_url).normalizedUrl,
        },
        p_media: mediaRows,
      }
    );

    if (rpcError || !rpcResult) {
      console.error('Error updating property with new locality atomically:', rpcError);
      return {
        success: false,
        error: rpcError?.message || 'Failed to update property and create locality atomically.',
      };
    }

    const payload = rpcResult as { locality: any; property: any };
    const updatedProp = payload.property;
    const createdLoc = payload.locality;

    revalidatePath('/admin/properties');
    revalidatePath('/admin/localities');
    revalidatePublicAndInsightsPaths({
      localitySlugs: [createdLoc?.slug],
      insightLocalitySlugs: [
        createdLoc?.parent_area ? toLocalitySlug(createdLoc.parent_area) : null,
        createdLoc?.slug,
      ],
      propertySlugs: [updatedProp?.slug],
    });

    return {
      success: true,
      data: mapPropertyRow({ ...updatedProp, localities: createdLoc }),
      createdLocality: createdLoc,
    };
  }

  const dbStatus = input.status === 'available' ? 'published' : input.status;

  const updatePayload: Record<string, any> = {
    title: input.title,
    category: input.category,
    listing_type: input.listing_type,
    status: dbStatus,
    locality_id: input.locality_id,
    project_id: input.project_id || null,
    configuration: input.configuration,
    price: input.price,
    carpet_area_sqft: input.carpet_area_sqft,
    floor: input.floor,
    total_floors: input.total_floors,
    possession_status: input.possession_status,
    possession_date: input.possession_date || null,
    rera_number: input.rera_number || '',
    description: input.description,
    cover_image: input.cover_image,
    images: input.images || [input.cover_image],
    amenities: input.amenities || [],
    is_featured: input.is_featured,
    city: input.city,
    state: input.state,
    pincode: input.pincode,
    full_address: input.full_address,
    google_maps_link: input.google_maps_link || null,
    map_lat: input.map_lat ?? null,
    map_lng: input.map_lng ?? null,
    furnishing: input.furnishing || null,
    parking: input.parking || null,
    bathrooms: input.bathrooms ?? null,
    sale_type: input.sale_type,
    video_url: validateVideoLinkInput(input.video_url).normalizedUrl,
    use_custom_media: input.use_custom_media,
    unit_label: input.unit_label,
    sort_order: input.sort_order,
    updated_at: new Date().toISOString(),
  };

  if (input.slug && input.slug.trim()) {
    updatePayload.slug = input.slug.trim();
  }

  const { data, error } = await supabase
    .from('properties')
    .update(updatePayload)
    .eq('id', id)
    .select()
    .single();

  if (error) {
    console.error('Error updating property:', error);
    return { success: false, error: error.message };
  }

  await supabase.from('property_media').delete().eq('property_id', id);
  if (mediaRows.length > 0) {
    await supabase
      .from('property_media')
      .insert(mediaRows.map((m) => ({ ...m, property_id: id })));
  }

  // Garbage-collect any removed media URLs (deletes media_assets + sha256 hash + R2 when refCount === 0)
  const nextMediaUrls = new Set<string>([
    input.cover_image,
    ...(input.images || []),
    ...mediaRows.map((m) => m.url),
  ].filter(Boolean));
  const removedMediaUrls = Array.from(prevMediaUrls).filter((u) => !nextMediaUrls.has(u));
  for (const removedUrl of removedMediaUrls) {
    await safeDeleteR2ByKeyOrUrl({ fileKey: removedUrl }).catch(() => {});
  }

  await revalidatePropertyAndLocalityPaths(supabase, data.locality_id, [data.slug]);

  return { success: true, data: mapPropertyRow(data) };
}

/**
 * Admin: Delete a Property with reference-counted R2 cleanup
 */
export async function deleteProperty(id: string) {
  const { supabase, error: authErr } = await getAuthenticatedAdminClient();
  if (!supabase) return { success: false, error: authErr };

  // Fetch slug, locality_id, project_id, tracked media_assets, and legacy property_media URLs
  const [{ data: prop }, { data: trackedRows }, { data: legacyRows }] = await Promise.all([
    supabase.from('properties').select('slug, locality_id, project_id').eq('id', id).maybeSingle(),
    supabase.from('property_media_assets').select('asset_id').eq('property_id', id),
    supabase.from('property_media').select('url').eq('property_id', id),
  ]);

  const candidateAssetIds = (trackedRows ?? []).map((r) => r.asset_id);

  // Delete associated legacy media records
  await supabase.from('property_media').delete().eq('property_id', id);

  // Delete property (cascades property_media_assets rows)
  const { error } = await supabase.from('properties').delete().eq('id', id);

  if (error) {
    console.error('Error deleting property:', error);
    return { success: false, error: error.message };
  }

  // Reference-counted cleanup for tracked media_assets
  if (candidateAssetIds.length > 0) {
    await deleteUnreferencedMediaAssets(candidateAssetIds);
  }

  // Reference-counted cleanup for legacy property_media R2 URLs
  const r2PublicUrl = getR2PublicUrl();
  if (legacyRows && legacyRows.length > 0 && r2PublicUrl) {
    for (const row of legacyRows) {
      const fileKey = extractFileKey(row.url, r2PublicUrl);
      if (!row.url.includes('unsplash.com') && fileKey !== row.url) {
        try {
          await safeDeleteR2ByKeyOrUrl({ fileKey });
        } catch (err) {
          console.warn('[deleteProperty] Safe R2 delete warning:', fileKey, err);
        }
      }
    }
  }

  // Recompute parent project's price bounds if this property belonged to a project
  if (prop?.project_id) {
    const { data: siblingPrices } = await supabase
      .from('properties')
      .select('price, status')
      .eq('project_id', prop.project_id)
      .gt('price', 0);

    if (siblingPrices && siblingPrices.length > 0) {
      const pub = siblingPrices.filter((s) => s.status === 'published').map((s) => Number(s.price));
      const pool = pub.length > 0 ? pub : siblingPrices.map((s) => Number(s.price));
      await supabase
        .from('projects')
        .update({
          price_min: Math.min(...pool),
          price_max: Math.max(...pool),
          updated_at: new Date().toISOString(),
        })
        .eq('id', prop.project_id);
    }
  }

  await revalidatePropertyAndLocalityPaths(supabase, prop?.locality_id, [prop?.slug]);

  return { success: true };
}
