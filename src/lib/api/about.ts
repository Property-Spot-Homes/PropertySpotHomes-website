'use server';

import { createClient } from '@/utils/supabase/server';
import { createAdminClient } from '@/utils/supabase/admin';
import { getAuthenticatedAdminClient } from './admin-auth-guard';
import { revalidatePath, revalidateTag, unstable_cache } from 'next/cache';
import { cache } from 'react';
import { getOptionalPublicClient } from '@/utils/supabase/public';
import { DEFAULT_ABOUT_DATA, type AboutPageData } from '@/lib/types/about';

function getPrivilegedClient() {
  try {
    return createAdminClient();
  } catch {
    return createClient();
  }
}

const fetchAboutPageDataCached = cache(
  unstable_cache(
    async (): Promise<AboutPageData> => {
      try {
        const supabase = getOptionalPublicClient();
        if (!supabase) return DEFAULT_ABOUT_DATA;

        const { data, error } = await supabase
          .from('global_settings')
          .select('key, value')
          .like('key', 'about_%');

        if (error || !data) {
          console.warn('[about-api] could not fetch about settings, using defaults:', error?.message);
          return DEFAULT_ABOUT_DATA;
        }

        const map = new Map<string, string>();
        data.forEach((row: { key: string | null; value: string | null }) => {
          if (row.key && row.value) map.set(row.key, row.value);
        });

        const parseSection = <T>(key: string, fallback: T): T => {
          const raw = map.get(key);
          if (!raw) return fallback;
          try {
            const parsed = JSON.parse(raw);
            return { ...fallback, ...parsed };
          } catch {
            return fallback;
          }
        };

        return {
          hero: parseSection('about_hero', DEFAULT_ABOUT_DATA.hero),
          intro: parseSection('about_intro', DEFAULT_ABOUT_DATA.intro),
          whatWeDo: parseSection('about_what_we_do', DEFAULT_ABOUT_DATA.whatWeDo),
          approach: parseSection('about_approach', DEFAULT_ABOUT_DATA.approach),
          whyChoose: parseSection('about_why_choose', DEFAULT_ABOUT_DATA.whyChoose),
          audiences: parseSection('about_audiences', DEFAULT_ABOUT_DATA.audiences),
          journey: parseSection('about_journey', DEFAULT_ABOUT_DATA.journey),
          salesPerformance: parseSection('about_sales_performance', DEFAULT_ABOUT_DATA.salesPerformance),
          visionMission: parseSection('about_vision_mission', DEFAULT_ABOUT_DATA.visionMission),
          leadership: parseSection('about_leadership', DEFAULT_ABOUT_DATA.leadership),
          gallery: parseSection('about_gallery', DEFAULT_ABOUT_DATA.gallery),
          footerCta: parseSection('about_footer_cta', DEFAULT_ABOUT_DATA.footerCta),
        };
      } catch (err) {
        console.error('[about-api] unexpected fetch error:', err);
        return DEFAULT_ABOUT_DATA;
      }
    },
    ['about-page-data-v2'],
    { tags: ['about', 'global-settings'], revalidate: 3600 }
  )
);

/**
 * Fetch the complete About page content, merging stored settings with safe defaults.
 */
export async function getAboutPageData(): Promise<AboutPageData> {
  return fetchAboutPageDataCached();
}

/**
 * Update one or more sections of the About Us page.
 */
export async function updateAboutPageData(
  updates: Partial<Record<keyof AboutPageData, any>>
): Promise<{ success: boolean; error?: string }> {
  try {
    const { supabase: client, error: authErr } = await getAuthenticatedAdminClient();
    if (!client) return { success: false, error: authErr || 'Unauthorized' };
    const rows = Object.entries(updates).map(([sectionKey, val]) => {
      const dbKey = `about_${sectionKey.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`)}`;
      return {
        key: dbKey,
        value: typeof val === 'string' ? val : JSON.stringify(val),
        updated_at: new Date().toISOString(),
      };
    });

    if (rows.length === 0) return { success: true };

    const { error } = await (client as any)
      .from('global_settings')
      .upsert(rows, { onConflict: 'key' });

    if (error) {
      console.error('[about-api] save error:', error.message);
      return { success: false, error: error.message };
    }

    revalidateTag('about');
    revalidateTag('global-settings');
    revalidatePath('/about');
    revalidatePath('/admin/pages/about');
    return { success: true };
  } catch (err: any) {
    console.error('[about-api] unexpected save error:', err);
    return { success: false, error: err.message || 'Failed to save About page content' };
  }
}
