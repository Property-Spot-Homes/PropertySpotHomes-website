'use server';

import { revalidatePath } from 'next/cache';
import { getAuthenticatedAdminClient } from './admin-auth-guard';
import { revalidatePublicAndInsightsPaths } from './revalidate-public';
import { developerInputSchema, type DeveloperInput } from '@/lib/validations/insights-admin';
import { slugify } from '@/lib/validations/property';
import { computeYearsExperience } from '@/lib/utils/insights-ranking';

export interface AdminDeveloperItem {
  id: string;
  name: string;
  slug: string;
  logo_url: string | null;
  established_year: number | null;
  years_experience: number | null;
  website: string | null;
  is_featured: boolean;
  is_published: boolean;
  is_sample: boolean;
  project_count: number;
  created_at: string;
  updated_at: string;
}

export async function getAdminDevelopers(): Promise<AdminDeveloperItem[]> {
  const { supabase } = await getAuthenticatedAdminClient();
  if (!supabase) return [];

  const [{ data: developers, error }, { data: projects }] = await Promise.all([
    supabase
      .from('developers')
      .select('id, name, slug, logo_url, established_year, website, is_featured, is_published, is_sample, created_at, updated_at')
      .order('name', { ascending: true }),
    supabase.from('projects').select('developer_id'),
  ]);

  if (error || !developers) {
    console.error('Error fetching admin developers:', error);
    return [];
  }

  const countByDev = new Map<string, number>();
  for (const proj of projects ?? []) {
    if (!proj.developer_id) continue;
    countByDev.set(proj.developer_id, (countByDev.get(proj.developer_id) ?? 0) + 1);
  }

  return developers.map((d) => ({
    id: d.id,
    name: d.name,
    slug: d.slug,
    logo_url: d.logo_url,
    established_year: d.established_year,
    years_experience: computeYearsExperience(d.established_year),
    website: d.website,
    is_featured: Boolean(d.is_featured),
    is_published: Boolean(d.is_published),
    is_sample: Boolean(d.is_sample),
    project_count: countByDev.get(d.id) ?? 0,
    created_at: d.created_at,
    updated_at: d.updated_at,
  }));
}

export async function createDeveloper(
  rawInput: DeveloperInput
): Promise<{ success: boolean; data?: AdminDeveloperItem; error?: string }> {
  const { supabase, error: authErr } = await getAuthenticatedAdminClient();
  if (!supabase) return { success: false, error: authErr };

  const parsed = developerInputSchema.safeParse(rawInput);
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

  const { data, error } = await supabase
    .from('developers')
    .insert({
      name: input.name,
      slug: finalSlug,
      logo_url: input.logo_url || null,
      established_year: input.established_year,
      website: input.website || null,
      is_featured: input.is_featured,
      is_published: input.is_published,
      is_sample: false,
    })
    .select('id, name, slug, logo_url, established_year, website, is_featured, is_published, is_sample, created_at, updated_at')
    .single();

  if (error) {
    if (error.code === '23505') {
      return { success: false, error: `A developer with slug "${finalSlug}" already exists.` };
    }
    return { success: false, error: error.message };
  }

  revalidatePath('/admin/developers');
  revalidatePath('/admin/projects');
  revalidatePublicAndInsightsPaths();

  return {
    success: true,
    data: {
      ...data,
      years_experience: computeYearsExperience(data.established_year),
      project_count: 0,
    },
  };
}

export async function updateDeveloper(
  id: string,
  rawInput: DeveloperInput
): Promise<{ success: boolean; data?: AdminDeveloperItem; error?: string }> {
  const { supabase, error: authErr } = await getAuthenticatedAdminClient();
  if (!supabase) return { success: false, error: authErr };

  const parsed = developerInputSchema.safeParse(rawInput);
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

  const { data, error } = await supabase
    .from('developers')
    .update({
      name: input.name,
      slug: finalSlug,
      logo_url: input.logo_url || null,
      established_year: input.established_year,
      website: input.website || null,
      is_featured: input.is_featured,
      is_published: input.is_published,
      is_sample: false,
      updated_at: new Date().toISOString(),
    })
    .eq('id', id)
    .select('id, name, slug, logo_url, established_year, website, is_featured, is_published, is_sample, created_at, updated_at')
    .single();

  if (error) {
    if (error.code === '23505') {
      return { success: false, error: `A developer with slug "${finalSlug}" already exists.` };
    }
    return { success: false, error: error.message };
  }

  const { count } = await supabase
    .from('projects')
    .select('*', { count: 'exact', head: true })
    .eq('developer_id', id);

  revalidatePath('/admin/developers');
  revalidatePath('/admin/projects');
  revalidatePublicAndInsightsPaths();

  return {
    success: true,
    data: {
      ...data,
      years_experience: computeYearsExperience(data.established_year),
      project_count: count ?? 0,
    },
  };
}

export async function deleteDeveloper(
  id: string
): Promise<{ success: boolean; error?: string }> {
  const { supabase, error: authErr } = await getAuthenticatedAdminClient();
  if (!supabase) return { success: false, error: authErr };

  // Block deleting a developer that has linked projects
  const { count, error: countError } = await supabase
    .from('projects')
    .select('*', { count: 'exact', head: true })
    .eq('developer_id', id);

  if (countError) {
    return { success: false, error: countError.message };
  }

  if ((count ?? 0) > 0) {
    return {
      success: false,
      error: `Cannot delete this developer because ${count} linked project${
        count === 1 ? ' still references' : 's still reference'
      } it. Reassign or delete those projects first.`,
    };
  }

  const { error } = await supabase.from('developers').delete().eq('id', id);
  if (error) {
    return { success: false, error: error.message };
  }

  revalidatePath('/admin/developers');
  revalidatePath('/admin/projects');
  revalidatePublicAndInsightsPaths();

  return { success: true };
}
