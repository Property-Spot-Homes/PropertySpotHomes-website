'use server';

import { createClient } from '@/utils/supabase/server';
import { createAdminClient } from '@/utils/supabase/admin';
import { getAuthenticatedAdminClient } from './admin-auth-guard';
import { revalidatePath, revalidateTag, unstable_cache } from 'next/cache';
import { cache } from 'react';
import { getOptionalPublicClient } from '@/utils/supabase/public';

export type GlobalSettings = Record<string, string>;

function getPrivilegedClient() {
  try {
    return createAdminClient();
  } catch {
    return createClient();
  }
}

const fetchGlobalSettingsCached = cache(
  unstable_cache(
    async (): Promise<GlobalSettings> => {
      try {
        const supabase = getOptionalPublicClient();
        if (!supabase) return {};

        const { data, error } = await supabase
          .from('global_settings')
          .select('key, value');

        if (error) {
          console.error('[global-settings] fetch error:', error.message);
          return {};
        }

        return Object.fromEntries(
          (data ?? []).map((row: { key: string; value: string | null }) => [
            row.key,
            row.value ?? '',
          ])
        );
      } catch (err: any) {
        console.error('[global-settings] unexpected fetch error:', err);
        return {};
      }
    },
    ['global-settings-v1'],
    { tags: ['global-settings', 'cms-pages'], revalidate: 3600 }
  )
);

/**
 * Fetch all global settings as a key-value dictionary.
 * Returns empty object on error to ensure graceful degradation.
 */
export async function getGlobalSettings(): Promise<GlobalSettings> {
  return fetchGlobalSettingsCached();
}

/**
 * Fetch a single setting value by key.
 * Returns defaultValue if key is missing or not yet configured.
 */
export async function getSetting(key: string, defaultValue = ''): Promise<string> {
  const settings = await getGlobalSettings();
  return settings[key] ?? defaultValue;
}

/**
 * Upsert one or more key-value settings.
 * Revalidates all layout and public pages that consume global settings.
 */
export async function updateSettings(updates: Partial<GlobalSettings>): Promise<{ error?: string }> {
  try {
    const { supabase: client, error: authErr } = await getAuthenticatedAdminClient();
    if (!client) return { error: authErr || 'Unauthorized' };

    const rows = Object.entries(updates).map(([key, value]) => ({
      key,
      value: value ?? '',
      updated_at: new Date().toISOString(),
    }));

    if (rows.length === 0) return {};

    const { error } = await (client as any)
      .from('global_settings')
      .upsert(rows, { onConflict: 'key' });

    if (error) {
      console.error('[global-settings] update error:', error.message);
      return { error: error.message };
    }

    revalidateTag('global-settings');
    revalidateTag('cms-pages');
    revalidatePath('/', 'layout');
    revalidatePath('/contact');
    revalidatePath('/careers');
    revalidatePath('/about');
    revalidatePath('/help');
    revalidatePath('/support');
    revalidatePath('/property/[slug]', 'page');
    revalidatePath('/admin/site-settings');
    revalidatePath('/admin/pages');
    revalidatePath('/admin/pages/homepage');

    return {};
  } catch (err: any) {
    console.error('[global-settings] unexpected update error:', err);
    return { error: err.message || 'Failed to update settings' };
  }
}

