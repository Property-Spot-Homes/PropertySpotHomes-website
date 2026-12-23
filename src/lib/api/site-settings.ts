'use server';

import { createClient } from '@/utils/supabase/server';
import { createAdminClient } from '@/utils/supabase/admin';
import { getAuthenticatedAdminClient } from './admin-auth-guard';
import { revalidatePath, revalidateTag, unstable_cache } from 'next/cache';
import { cache } from 'react';
import { getOptionalPublicClient } from '@/utils/supabase/public';

export interface FooterCompanyLink {
  id?: string;
  label: string;
  url: string;
  visible: boolean;
  sort_order: number;
}

const DEFAULT_FOOTER_LINKS: FooterCompanyLink[] = [
  { label: 'About Property Spot Homes', url: '/about', visible: true, sort_order: 1 },
  { label: 'Contact Us', url: '/contact', visible: true, sort_order: 2 },
  { label: 'Real Estate Blog', url: '/blog', visible: true, sort_order: 3 },
  { label: 'Careers', url: '/careers', visible: true, sort_order: 4 },
  { label: 'Privacy Policy', url: '/privacy-policy', visible: true, sort_order: 5 },
  { label: 'Cookie Policy', url: '/cookie-policy', visible: true, sort_order: 6 },
  { label: 'Terms of Service', url: '/terms', visible: true, sort_order: 7 },
  { label: 'Legal Disclaimer', url: '/disclaimer', visible: true, sort_order: 8 },
];

function getPrivilegedClient() {
  try {
    return createAdminClient();
  } catch {
    return createClient();
  }
}

const fetchFooterCompanyLinksCached = cache(
  unstable_cache(
    async (): Promise<FooterCompanyLink[]> => {
      try {
        const supabase = getOptionalPublicClient();
        if (!supabase) return DEFAULT_FOOTER_LINKS;

        const { data, error } = await supabase
          .from('site_settings')
          .select('*')
          .order('sort_order', { ascending: true });

        if (error || !data || data.length === 0) {
          return DEFAULT_FOOTER_LINKS;
        }

        return data.map((row: any) => ({
          id: row.id,
          label: row.label,
          url: row.url,
          visible: row.visible,
          sort_order: row.sort_order,
        }));
      } catch (err) {
        console.error('Error in getFooterCompanyLinks:', err);
        return DEFAULT_FOOTER_LINKS;
      }
    },
    ['footer-company-links-v1'],
    { tags: ['site-settings'], revalidate: 3600 }
  )
);

/**
 * Fetches company footer links from Supabase site_settings table.
 */
export async function getFooterCompanyLinks(): Promise<FooterCompanyLink[]> {
  return fetchFooterCompanyLinksCached();
}

/**
 * Admin action to save company footer links to Supabase site_settings table.
 */
export async function saveFooterCompanyLinks(
  links: FooterCompanyLink[]
): Promise<{ success: boolean; error?: string }> {
  try {
    const { supabase: client, error: authErr } = await getAuthenticatedAdminClient();
    if (!client) return { success: false, error: authErr || 'Unauthorized' };

    const rows = links.map((link, idx) => ({
      ...(link.id && !link.id.startsWith('temp_') ? { id: link.id } : {}),
      label: link.label.trim(),
      url: link.url.trim(),
      visible: link.visible,
      sort_order: idx + 1,
    }));

    const { error } = await client.from('site_settings').upsert(rows);

    if (error) {
      console.error('Error updating site_settings:', error);
      return { success: false, error: error.message };
    }

    revalidateTag('site-settings');
    revalidatePath('/', 'layout');
    revalidatePath('/admin/site-settings');
    return { success: true };
  } catch (err: any) {
    console.error('Unexpected error in saveFooterCompanyLinks:', err);
    return { success: false, error: err.message || 'Failed to save footer links' };
  }
}

