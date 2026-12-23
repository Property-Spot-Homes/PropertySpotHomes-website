'use server';

import { revalidatePath } from 'next/cache';
import { getAuthenticatedAdminClient } from './admin-auth-guard';
import { revalidatePublicAndInsightsPaths } from './revalidate-public';
import {
  getProjectReraWarning,
  projectInputSchema,
  type ProjectInput,
} from '@/lib/validations/insights-admin';
import {
  buildSaveProjectRpcPayload,
  projectWizardInputSchema,
  type ProjectWizardInput,
} from '@/lib/validations/project-wizard';
import { formatIndianPrice, slugify } from '@/lib/validations/property';
import { pgUuidSchema } from '@/lib/validations/uuid';
import { composeLocalityNameWithSide } from '@/lib/utils/locality-helpers';
import { validateGoogleMapsUrl } from '@/lib/utils/google-maps';
import { validateVideoLinkInput } from '@/lib/utils/video-link';
import { deleteUnreferencedMediaAssets, type MediaAssetRecord } from './media-assets';
import type { ProjectStatusType } from '@/lib/utils/insights-ranking';
import type { PropertyMediaCategory } from '@/lib/utils/effective-media';

export interface AdminProjectItem {
  id: string;
  name: string;
  slug: string;
  developer_id: string | null;
  developer_name: string;
  locality_id: string | null;
  locality_slug: string;
  locality_name: string;
  status: ProjectStatusType;
  rera_no: string | null;
  price_min: number | null;
  price_max: number | null;
  possession_date: string | null;
  is_featured: boolean;
  sort_order: number;
  is_published: boolean;
  is_sample: boolean;
  wizard_step: number;
  linked_listing_count: number;
  archived_config_count: number;
  created_at: string;
  updated_at: string;
}

export interface ProjectSelectOption {
  id: string;
  name: string;
  locality_slug: string;
}

export async function getAdminProjects(): Promise<AdminProjectItem[]> {
  const { supabase } = await getAuthenticatedAdminClient();
  if (!supabase) return [];

  const [{ data: projects, error }, { data: developers }, { data: localities }, { data: properties }] =
    await Promise.all([
      supabase
        .from('projects')
        .select('*')
        .order('is_featured', { ascending: false })
        .order('sort_order', { ascending: true })
        .order('name', { ascending: true }),
      supabase.from('developers').select('id, name'),
      supabase.from('localities').select('id, name, slug'),
      supabase.from('properties').select('project_id, status').not('project_id', 'is', null),
    ]);

  if (error || !projects) {
    console.error('Error fetching admin projects:', error);
    return [];
  }

  const devNameById = new Map((developers ?? []).map((d) => [d.id, d.name]));
  const locById = new Map((localities ?? []).map((l) => [l.id, l]));
  const locBySlug = new Map((localities ?? []).map((l) => [l.slug, l]));
  const listingCountByProject = new Map<string, number>();
  const archivedCountByProject = new Map<string, number>();

  for (const prop of properties ?? []) {
    if (!prop.project_id) continue;
    listingCountByProject.set(
      prop.project_id,
      (listingCountByProject.get(prop.project_id) ?? 0) + 1
    );
    if (prop.status !== 'published') {
      archivedCountByProject.set(
        prop.project_id,
        (archivedCountByProject.get(prop.project_id) ?? 0) + 1
      );
    }
  }

  return projects.map((p) => {
    const loc = (p.locality_id && locById.get(p.locality_id)) || locBySlug.get(p.locality_slug);
    return {
      id: p.id,
      name: p.name,
      slug: p.slug,
      developer_id: p.developer_id,
      developer_name: (p.developer_id && devNameById.get(p.developer_id)) || 'Unassigned',
      locality_id: p.locality_id || loc?.id || null,
      locality_slug: p.locality_slug,
      locality_name: loc?.name || p.locality_slug,
      status: p.status as ProjectStatusType,
      rera_no: p.rera_no,
      price_min: p.price_min !== null ? Number(p.price_min) : null,
      price_max: p.price_max !== null ? Number(p.price_max) : null,
      possession_date: p.possession_date,
      is_featured: Boolean(p.is_featured),
      sort_order: Number(p.sort_order ?? 100),
      is_published: Boolean(p.is_published),
      is_sample: Boolean(p.is_sample),
      wizard_step: Number(p.wizard_step ?? 1),
      linked_listing_count: listingCountByProject.get(p.id) ?? 0,
      archived_config_count: archivedCountByProject.get(p.id) ?? 0,
      created_at: p.created_at,
      updated_at: p.updated_at,
    };
  });
}

export async function getProjectsForSelect(): Promise<ProjectSelectOption[]> {
  const { supabase } = await getAuthenticatedAdminClient();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from('projects')
    .select('id, name, locality_slug')
    .order('name', { ascending: true });

  if (error || !data) return [];
  return data;
}

export async function createProject(
  rawInput: ProjectInput
): Promise<{
  success: boolean;
  data?: AdminProjectItem;
  warning?: string | null;
  error?: string;
}> {
  const { supabase, error: authErr } = await getAuthenticatedAdminClient();
  if (!supabase) return { success: false, error: authErr };

  const parsed = projectInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues.map((i) => i.message).join(', '),
    };
  }

  const input = parsed.data;
  const finalSlug = input.slug?.trim() || slugify(input.name);
  if (!finalSlug) {
    return { success: false, error: 'Could not derive a valid URL slug from name.' };
  }

  // Resolve locality slug & developer name server-side
  const [{ data: localityRow }, { data: developerRow }] = await Promise.all([
    supabase.from('localities').select('id, name, slug').eq('id', input.locality_id).maybeSingle(),
    supabase.from('developers').select('id, name').eq('id', input.developer_id).maybeSingle(),
  ]);

  if (!localityRow) {
    return { success: false, error: 'Selected locality does not exist.' };
  }
  if (!developerRow) {
    return { success: false, error: 'Selected developer does not exist.' };
  }

  const { data, error } = await supabase
    .from('projects')
    .insert({
      name: input.name,
      slug: finalSlug,
      developer_id: input.developer_id,
      locality_id: localityRow.id,
      locality_slug: localityRow.slug,
      status: input.status,
      rera_no: input.rera_no,
      price_min: input.price_min,
      price_max: input.price_max,
      possession_date: input.possession_date,
      is_featured: input.is_featured,
      sort_order: input.sort_order,
      is_published: input.is_published,
      is_sample: false,
    })
    .select('*')
    .single();

  if (error) {
    if (error.code === '23505') {
      return { success: false, error: `A project with slug "${finalSlug}" already exists.` };
    }
    return { success: false, error: error.message };
  }

  revalidatePath('/admin/projects');
  revalidatePath('/admin/developers');
  revalidatePath('/admin/properties');
  revalidatePublicAndInsightsPaths({
    localitySlugs: [localityRow.slug],
    insightLocalitySlugs: [localityRow.slug],
  });

  return {
    success: true,
    warning: getProjectReraWarning(input.status, input.rera_no),
    data: {
      id: data.id,
      name: data.name,
      slug: data.slug,
      developer_id: data.developer_id,
      developer_name: developerRow.name,
      locality_id: localityRow.id,
      locality_slug: localityRow.slug,
      locality_name: localityRow.name,
      status: data.status as ProjectStatusType,
      rera_no: data.rera_no,
      price_min: data.price_min !== null ? Number(data.price_min) : null,
      price_max: data.price_max !== null ? Number(data.price_max) : null,
      possession_date: data.possession_date,
      is_featured: Boolean(data.is_featured),
      sort_order: Number(data.sort_order ?? 100),
      is_published: Boolean(data.is_published),
      is_sample: Boolean(data.is_sample),
      wizard_step: Number(data.wizard_step ?? 1),
      linked_listing_count: 0,
      archived_config_count: 0,
      created_at: data.created_at,
      updated_at: data.updated_at,
    },
  };
}

export async function updateProject(
  id: string,
  rawInput: ProjectInput
): Promise<{
  success: boolean;
  data?: AdminProjectItem;
  warning?: string | null;
  error?: string;
}> {
  const { supabase, error: authErr } = await getAuthenticatedAdminClient();
  if (!supabase) return { success: false, error: authErr };

  const parsed = projectInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues.map((i) => i.message).join(', '),
    };
  }

  const input = parsed.data;
  const finalSlug = input.slug?.trim() || slugify(input.name);
  if (!finalSlug) {
    return { success: false, error: 'Could not derive a valid URL slug from name.' };
  }

  const [{ data: localityRow }, { data: developerRow }] = await Promise.all([
    supabase.from('localities').select('id, name, slug').eq('id', input.locality_id).maybeSingle(),
    supabase.from('developers').select('id, name').eq('id', input.developer_id).maybeSingle(),
  ]);

  if (!localityRow) {
    return { success: false, error: 'Selected locality does not exist.' };
  }
  if (!developerRow) {
    return { success: false, error: 'Selected developer does not exist.' };
  }

  const { count } = await supabase
    .from('properties')
    .select('*', { count: 'exact', head: true })
    .eq('project_id', id);

  // Requirement d: When a project has configurations, compute price_min/price_max from them
  let finalPriceMin = input.price_min;
  let finalPriceMax = input.price_max;
  if ((count ?? 0) > 0) {
    const { data: cfgPrices } = await supabase
      .from('properties')
      .select('price, status')
      .eq('project_id', id)
      .gt('price', 0);

    const publishedPrices = (cfgPrices ?? [])
      .filter((r) => r.status === 'published')
      .map((r) => Number(r.price));
    const pool =
      publishedPrices.length > 0
        ? publishedPrices
        : (cfgPrices ?? []).map((r) => Number(r.price));

    if (pool.length > 0) {
      finalPriceMin = Math.min(...pool);
      finalPriceMax = Math.max(...pool);
    }
  }

  const { data, error } = await supabase
    .from('projects')
    .update({
      name: input.name,
      slug: finalSlug,
      developer_id: input.developer_id,
      locality_id: localityRow.id,
      locality_slug: localityRow.slug,
      status: input.status,
      rera_no: input.rera_no,
      price_min: finalPriceMin,
      price_max: finalPriceMax,
      possession_date: input.possession_date,
      is_featured: input.is_featured,
      sort_order: input.sort_order,
      is_published: input.is_published,
      is_sample: false,
      updated_at: new Date().toISOString(),
    })
    .eq('id', id)
    .select('*')
    .single();

  if (error) {
    if (error.code === '23505') {
      return { success: false, error: `A project with slug "${finalSlug}" already exists.` };
    }
    return { success: false, error: error.message };
  }

  const { data: childProps } = await supabase
    .from('properties')
    .select('slug')
    .eq('project_id', id);

  revalidatePath('/admin/projects');
  revalidatePath('/admin/developers');
  revalidatePath('/admin/properties');
  revalidatePublicAndInsightsPaths({
    localitySlugs: [localityRow.slug],
    insightLocalitySlugs: [localityRow.slug],
    projectSlugs: [data.slug],
    propertySlugs: (childProps ?? []).map((p) => p.slug),
  });

  return {
    success: true,
    warning: getProjectReraWarning(input.status, input.rera_no),
    data: {
      id: data.id,
      name: data.name,
      slug: data.slug,
      developer_id: data.developer_id,
      developer_name: developerRow.name,
      locality_id: localityRow.id,
      locality_slug: localityRow.slug,
      locality_name: localityRow.name,
      status: data.status as ProjectStatusType,
      rera_no: data.rera_no,
      price_min: data.price_min !== null ? Number(data.price_min) : null,
      price_max: data.price_max !== null ? Number(data.price_max) : null,
      possession_date: data.possession_date,
      is_featured: Boolean(data.is_featured),
      sort_order: Number(data.sort_order ?? 100),
      is_published: Boolean(data.is_published),
      is_sample: Boolean(data.is_sample),
      wizard_step: Number(data.wizard_step ?? 1),
      linked_listing_count: count ?? 0,
      archived_config_count: 0,
      created_at: data.created_at,
      updated_at: data.updated_at,
    },
  };
}

export async function deleteProject(
  id: string
): Promise<{ success: boolean; error?: string }> {
  const { supabase, error: authErr } = await getAuthenticatedAdminClient();
  if (!supabase) return { success: false, error: authErr };

  if (!pgUuidSchema().safeParse(id).success) {
    return { success: false, error: 'Invalid project ID.' };
  }

  const [{ data: projMeta }, { count: linkedCount }, { data: attachedAssets }] =
    await Promise.all([
      supabase.from('projects').select('name, slug, locality_slug').eq('id', id).maybeSingle(),
      supabase
        .from('properties')
        .select('*', { count: 'exact', head: true })
        .eq('project_id', id),
      supabase.from('project_media_assets').select('asset_id').eq('project_id', id),
    ]);

  if (!projMeta) {
    return { success: false, error: 'Project not found.' };
  }

  // Requirement b: Block project deletion while configurations/listings are linked (ON DELETE RESTRICT)
  if ((linkedCount ?? 0) > 0) {
    return {
      success: false,
      error: `Cannot delete "${projMeta.name}" while ${linkedCount} configuration${
        linkedCount === 1 ? ' is' : 's are'
      } linked to it. Delete or unlink those configurations first.`,
    };
  }

  const candidateAssetIds = (attachedAssets ?? []).map((a) => a.asset_id);

  const { error } = await supabase.from('projects').delete().eq('id', id);
  if (error) {
    return { success: false, error: error.message };
  }

  // Reference-counted R2 cleanup: only removes files referenced nowhere else
  if (candidateAssetIds.length > 0) {
    await deleteUnreferencedMediaAssets(candidateAssetIds);
  }

  revalidatePath('/admin/projects');
  revalidatePath('/admin/developers');
  revalidatePath('/admin/properties');
  revalidatePublicAndInsightsPaths({
    localitySlugs: [projMeta.locality_slug],
    insightLocalitySlugs: [projMeta.locality_slug],
    projectSlugs: [projMeta.slug],
  });

  return { success: true };
}

export interface AdminProjectMediaAttachment {
  asset_id: string;
  category: PropertyMediaCategory;
  sort_order: number;
  asset: MediaAssetRecord;
}

export interface AdminProjectConfigDetail {
  id: string;
  slug: string;
  title: string;
  configuration: string;
  category?: string | null;
  unit_label: string | null;
  carpet_area_sqft: number;
  price: number;
  price_display: string;
  floor: number;
  furnishing: string | null;
  parking: string | null;
  bathrooms: number | null;
  status: string;
  sale_type: string | null;
  rera_number: string | null;
  use_custom_media: boolean;
  sort_order: number;
  media: AdminProjectMediaAttachment[];
}

export interface AdminProjectDetail {
  id: string;
  name: string;
  slug: string;
  developer_id: string | null;
  locality_id: string | null;
  locality_slug: string;
  category: 'Apartment' | 'Row House' | 'Bungalow' | 'Plot' | 'Commercial' | 'Shop';
  listing_type: 'sale' | 'rent';
  status: ProjectStatusType;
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
  video_url: string | null;
  price_min: number | null;
  price_max: number | null;
  is_featured: boolean;
  sort_order: number;
  is_published: boolean;
  wizard_step: number;
  project_media: AdminProjectMediaAttachment[];
  configs: AdminProjectConfigDetail[];
}

export async function getAdminProjectDetail(id: string): Promise<AdminProjectDetail | null> {
  const { supabase } = await getAuthenticatedAdminClient();
  if (!supabase) return null;
  if (!pgUuidSchema().safeParse(id).success) return null;

  const [{ data: proj, error: projErr }, { data: projMediaRows }, { data: configRows }] =
    await Promise.all([
      supabase.from('projects').select('*').eq('id', id).maybeSingle(),
      supabase
        .from('project_media_assets')
        .select('asset_id, category, sort_order, media_assets(*)')
        .eq('project_id', id)
        .order('sort_order', { ascending: true }),
      supabase
        .from('properties')
        .select('*')
        .eq('project_id', id)
        .order('sort_order', { ascending: true })
        .order('price', { ascending: true }),
    ]);

  if (projErr || !proj) return null;

  const configIds = (configRows ?? []).map((c) => c.id);
  const { data: propMediaRows } =
    configIds.length > 0
      ? await supabase
          .from('property_media_assets')
          .select('property_id, asset_id, category, sort_order, media_assets(*)')
          .in('property_id', configIds)
          .order('sort_order', { ascending: true })
      : { data: [] as any[] };

  const mediaByConfigId = new Map<string, AdminProjectMediaAttachment[]>();
  for (const row of propMediaRows ?? []) {
    const asset = (row as any).media_assets as MediaAssetRecord | null;
    if (!asset) continue;
    const list = mediaByConfigId.get(row.property_id) ?? [];
    list.push({
      asset_id: row.asset_id,
      category: row.category as PropertyMediaCategory,
      sort_order: Number(row.sort_order ?? 0),
      asset,
    });
    mediaByConfigId.set(row.property_id, list);
  }

  const projectMedia: AdminProjectMediaAttachment[] = [];
  for (const row of projMediaRows ?? []) {
    const asset = (row as any).media_assets as MediaAssetRecord | null;
    if (!asset) continue;
    projectMedia.push({
      asset_id: row.asset_id,
      category: row.category as PropertyMediaCategory,
      sort_order: Number(row.sort_order ?? 0),
      asset,
    });
  }

  return {
    id: proj.id,
    name: proj.name,
    slug: proj.slug,
    developer_id: proj.developer_id,
    locality_id: proj.locality_id,
    locality_slug: proj.locality_slug,
    category: (proj.category as any) || 'Apartment',
    listing_type: (proj.listing_type as any) || 'sale',
    status: (proj.status as ProjectStatusType) || 'under_construction',
    rera_no: proj.rera_no,
    possession_date: proj.possession_date,
    description: proj.description,
    amenities: Array.isArray(proj.amenities) ? (proj.amenities as string[]) : [],
    total_floors: proj.total_floors,
    city: proj.city || 'Mumbai',
    state: proj.state || 'Maharashtra',
    pincode: proj.pincode,
    full_address: proj.full_address,
    google_maps_link: proj.google_maps_link,
    map_lat: proj.map_lat !== null && proj.map_lat !== undefined ? Number(proj.map_lat) : null,
    map_lng: proj.map_lng !== null && proj.map_lng !== undefined ? Number(proj.map_lng) : null,
    video_url: proj.video_url,
    price_min: proj.price_min !== null && proj.price_min !== undefined ? Number(proj.price_min) : null,
    price_max: proj.price_max !== null && proj.price_max !== undefined ? Number(proj.price_max) : null,
    is_featured: Boolean(proj.is_featured),
    sort_order: Number(proj.sort_order ?? 100),
    is_published: Boolean(proj.is_published),
    wizard_step: Number(proj.wizard_step ?? 1),
    project_media: projectMedia,
    configs: (configRows ?? []).map((c: any) => ({
      id: c.id,
      slug: c.slug,
      title: c.title,
      configuration: c.configuration || '2 BHK',
      category: c.category ?? null,
      unit_label: c.unit_label ?? null,
      carpet_area_sqft: Number(c.carpet_area_sqft),
      price: Number(c.price),
      price_display: c.price_display || formatIndianPrice(Number(c.price), (proj.listing_type as any) || 'sale'),
      floor: Number(c.floor ?? 0),
      furnishing: c.furnishing ?? null,
      parking: c.parking ?? null,
      bathrooms: c.bathrooms ?? null,
      status: c.status,
      sale_type: c.sale_type ?? null,
      rera_number: c.rera_number ?? null,
      use_custom_media: Boolean(c.use_custom_media),
      sort_order: Number(c.sort_order ?? 100),
      media: mediaByConfigId.get(c.id) ?? [],
    })),
  };
}

/**
 * Atomic Stage 1 transactional save for a multi-step Project + shared media + BHK configurations.
 * Delegates DB mutation to `save_project_with_configs` RPC and safely cleans up unreferenced R2 files.
 */
export async function saveProjectWithConfigsAction(
  rawInput: ProjectWizardInput
): Promise<{
  success: boolean;
  projectId?: string;
  projectSlug?: string;
  archivedConfigIds?: string[];
  deletedConfigIds?: string[];
  warning?: string | null;
  error?: string;
}> {
  const { supabase, error: authErr } = await getAuthenticatedAdminClient();
  if (!supabase) return { success: false, error: authErr };

  const parsed = projectWizardInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues.map((i) => i.message).join(', '),
    };
  }

  const input = parsed.data;
  const mapsValidation = validateGoogleMapsUrl(input.google_maps_link);
  const videoValidation = validateVideoLinkInput(input.video_url);

  const inlineLocalityPayload = input.new_locality
    ? {
        name: composeLocalityNameWithSide(
          input.new_locality.name,
          input.new_locality.side
        ),
        parent_area:
          input.new_locality.parent_area.trim() ||
          composeLocalityNameWithSide(
            input.new_locality.name,
            input.new_locality.side
          ),
        region: input.new_locality.region,
      }
    : null;

  const rpcArgs = buildSaveProjectRpcPayload(
    input,
    rawInput as Record<string, unknown>,
    {
      resolvedSlug: input.slug?.trim() || slugify(input.name) || undefined,
      inlineLocalityPayload,
      googleMapsLink: mapsValidation.normalizedUrl,
      videoUrl: videoValidation.normalizedUrl,
    }
  );

  const { data: rpcResult, error: rpcError } = await supabase.rpc(
    'save_project_with_configs',
    rpcArgs as any
  );

  if (rpcError || !rpcResult) {
    return {
      success: false,
      error: rpcError?.message || 'Failed to save project and configurations.',
    };
  }

  const resObj = rpcResult as {
    project_id?: string;
    project_slug?: string;
    locality_slug?: string;
    archived_config_ids?: string[];
    deleted_config_ids?: string[];
    property_slugs?: string[];
    candidate_gc_asset_ids?: string[];
  };

  if (Array.isArray(resObj.candidate_gc_asset_ids) && resObj.candidate_gc_asset_ids.length > 0) {
    await deleteUnreferencedMediaAssets(resObj.candidate_gc_asset_ids);
  }

  revalidatePath('/admin/projects');
  revalidatePath('/admin/developers');
  revalidatePath('/admin/properties');
  revalidatePath('/admin/localities');
  revalidatePublicAndInsightsPaths({
    localitySlugs: [resObj.locality_slug],
    insightLocalitySlugs: [resObj.locality_slug],
    projectSlugs: [resObj.project_slug],
    propertySlugs: resObj.property_slugs ?? [],
  });

  return {
    success: true,
    projectId: resObj.project_id,
    projectSlug: resObj.project_slug,
    archivedConfigIds: resObj.archived_config_ids ?? [],
    deletedConfigIds: resObj.deleted_config_ids ?? [],
    warning: getProjectReraWarning(input.status, input.rera_no),
  };
}

export async function toggleProjectPublishedAction(
  id: string,
  isPublished: boolean
): Promise<{ success: boolean; is_published?: boolean; error?: string }> {
  const { supabase, error: authErr } = await getAuthenticatedAdminClient();
  if (!supabase) return { success: false, error: authErr };

  if (!pgUuidSchema().safeParse(id).success) {
    return { success: false, error: 'Invalid project ID.' };
  }

  const { data: updated, error } = await supabase
    .from('projects')
    .update({
      is_published: isPublished,
      updated_at: new Date().toISOString(),
    })
    .eq('id', id)
    .select('id, slug, locality_slug, is_published')
    .maybeSingle();

  if (error || !updated) {
    return { success: false, error: error?.message || 'Project not found.' };
  }

  const { data: childProps } = await supabase
    .from('properties')
    .select('slug')
    .eq('project_id', id);

  revalidatePath('/admin/projects');
  revalidatePath(`/admin/projects/${id}`);
  revalidatePath('/admin/developers');
  revalidatePath('/admin/properties');
  revalidatePublicAndInsightsPaths({
    localitySlugs: [updated.locality_slug],
    insightLocalitySlugs: [updated.locality_slug],
    projectSlugs: [updated.slug],
    propertySlugs: (childProps ?? []).map((p) => p.slug),
  });

  return { success: true, is_published: Boolean(updated.is_published) };
}
