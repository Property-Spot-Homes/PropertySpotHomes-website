'use server';

import { createClient } from '@/utils/supabase/server';
import { createAdminClient } from '@/utils/supabase/admin';
import { getAuthenticatedAdminClient } from './admin-auth-guard';
import { revalidatePath, revalidateTag, unstable_cache } from 'next/cache';
import { cache } from 'react';
import { getOptionalPublicClient } from '@/utils/supabase/public';
import { slugify } from '@/lib/utils/media-naming';

export interface PropertyCategoryItem {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  image_url: string | null;
  sort_order: number;
  is_visible: boolean;
  created_at?: string;
  updated_at?: string;
}

function getPrivilegedClient() {
  try {
    return createAdminClient();
  } catch {
    return createClient();
  }
}

const fetchVisiblePropertyCategoriesCached = cache(
  unstable_cache(
    async (): Promise<PropertyCategoryItem[]> => {
      try {
        const supabase = getOptionalPublicClient();
        if (!supabase) return [];

        const { data, error } = await supabase
          .from('property_categories')
          .select('*')
          .eq('is_visible', true)
          .order('sort_order', { ascending: true })
          .order('created_at', { ascending: true });

        if (error) {
          console.error('[property-categories] getVisible error:', error.message);
          return [];
        }

        return (data ?? []) as PropertyCategoryItem[];
      } catch (err) {
        console.error('[property-categories] unexpected getVisible error:', err);
        return [];
      }
    },
    ['visible-property-categories-v1'],
    { tags: ['property-categories'], revalidate: 3600 }
  )
);

/**
 * Fetch only visible property categories (for public Homepage).
 */
export async function getVisiblePropertyCategories(): Promise<PropertyCategoryItem[]> {
  return fetchVisiblePropertyCategoriesCached();
}

/**
 * Fetch all property categories (for Admin dashboard, including hidden items).
 */
export async function getAllPropertyCategories(): Promise<PropertyCategoryItem[]> {
  try {
    const { supabase: client } = await getAuthenticatedAdminClient();
    if (!client) return [];
    const { data, error } = await (client as any)
      .from('property_categories')
      .select('*')
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: true });

    if (error) {
      console.error('[property-categories] getAll error:', error.message);
      return [];
    }

    return (data ?? []) as PropertyCategoryItem[];
  } catch (err) {
    console.error('[property-categories] unexpected getAll error:', err);
    return [];
  }
}

/**
 * Create or update a property category.
 */
export async function upsertPropertyCategory(cat: {
  id?: string;
  name: string;
  slug?: string;
  description?: string;
  image_url?: string;
  sort_order: number;
  is_visible: boolean;
}): Promise<{ success: boolean; error?: string }> {
  try {
    if (!cat.name.trim()) {
      return { success: false, error: 'Category name is required.' };
    }

    const cleanSlug = (cat.slug?.trim() ? slugify(cat.slug) : slugify(cat.name)) || 'category';
    const { supabase: client, error: authErr } = await getAuthenticatedAdminClient();
    if (!client) return { success: false, error: authErr || 'Unauthorized' };

    const payload: Record<string, unknown> = {
      name: cat.name.trim(),
      slug: cleanSlug,
      description: cat.description?.trim() || null,
      image_url: cat.image_url?.trim() || null,
      sort_order: Number(cat.sort_order) || 0,
      is_visible: Boolean(cat.is_visible),
      updated_at: new Date().toISOString(),
    };

    if (cat.id && !cat.id.startsWith('temp_')) {
      payload.id = cat.id;
    }

    const { error } = await (client as any)
      .from('property_categories')
      .upsert(payload, { onConflict: 'id' });

    if (error) {
      console.error('[property-categories] upsert error:', error.message);
      return { success: false, error: error.message };
    }

    revalidateTag('property-categories');
    revalidatePath('/');
    revalidatePath('/admin/pages/homepage');
    return { success: true };
  } catch (err: any) {
    console.error('[property-categories] unexpected upsert error:', err);
    return { success: false, error: err.message || 'Failed to save property category.' };
  }
}

/**
 * Delete a property category by ID.
 */
export async function deletePropertyCategory(id: string): Promise<{ success: boolean; error?: string }> {
  try {
    const { supabase: client, error: authErr } = await getAuthenticatedAdminClient();
    if (!client) return { success: false, error: authErr || 'Unauthorized' };
    const { error } = await (client as any)
      .from('property_categories')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('[property-categories] delete error:', error.message);
      return { success: false, error: error.message };
    }

    revalidateTag('property-categories');
    revalidatePath('/');
    revalidatePath('/admin/pages/homepage');
    return { success: true };
  } catch (err: any) {
    console.error('[property-categories] unexpected delete error:', err);
    return { success: false, error: err.message || 'Failed to delete property category.' };
  }
}

