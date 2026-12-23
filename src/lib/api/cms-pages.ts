'use server';

import { revalidatePath, revalidateTag } from 'next/cache';
import { getAuthenticatedAdminClient } from './admin-auth-guard';
import { getGlobalSettings } from './global-settings';
import {
  DEFAULT_CONTACT_PAGE_DATA,
  DEFAULT_LEGAL_PAGES,
  DEFAULT_LOCALITY_SEO_TEMPLATES,
  type ContactPageData,
  type LegalPageData,
  type LegalPageSlug,
  type LocalitySeoTemplatesData,
} from '@/lib/types/cms-pages';

const KEY_CONTACT = 'page_contact';
const KEY_LOCALITY_SEO = 'page_locality_seo';

const LEGAL_KEY_MAP: Record<LegalPageSlug, string> = {
  'privacy-policy': 'page_legal_privacy',
  terms: 'page_legal_terms',
  disclaimer: 'page_legal_disclaimer',
  'cookie-policy': 'page_legal_cookie',
};

function safeJsonParse<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      return { ...fallback, ...parsed };
    }
    return fallback;
  } catch {
    return fallback;
  }
}

async function readSettingValue(key: string): Promise<string | null> {
  const settings = await getGlobalSettings();
  const value = settings[key];
  return value ? value : null;
}

async function upsertSettingValue(
  key: string,
  value: string,
  description: string
): Promise<{ success: boolean; error?: string }> {
  const { supabase: client, error: authErr } = await getAuthenticatedAdminClient();
  if (!client) {
    return { success: false, error: authErr || 'Unauthorized' };
  }

  const { error } = await client
    .from('global_settings')
    .upsert(
      {
        key,
        value,
        description,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'key' }
    );

  if (error) {
    return { success: false, error: error.message };
  }

  return { success: true };
}

export async function getContactPageData(): Promise<ContactPageData> {
  const raw = await readSettingValue(KEY_CONTACT);
  return safeJsonParse(raw, DEFAULT_CONTACT_PAGE_DATA);
}

export async function saveContactPageData(
  input: ContactPageData
): Promise<{ success: boolean; error?: string }> {
  const res = await upsertSettingValue(
    KEY_CONTACT,
    JSON.stringify(input),
    'CMS configuration for Contact Us page (/contact)'
  );
  if (!res.success) return res;

  revalidateTag('global-settings');
  revalidateTag('cms-pages');
  revalidatePath('/contact');
  revalidatePath('/admin/pages/contact');
  return { success: true };
}

export async function getLocalitySeoTemplates(): Promise<LocalitySeoTemplatesData> {
  const raw = await readSettingValue(KEY_LOCALITY_SEO);
  return safeJsonParse(raw, DEFAULT_LOCALITY_SEO_TEMPLATES);
}

export async function saveLocalitySeoTemplates(
  input: LocalitySeoTemplatesData
): Promise<{ success: boolean; error?: string }> {
  const res = await upsertSettingValue(
    KEY_LOCALITY_SEO,
    JSON.stringify(input),
    'SEO & editorial templates for locality landing pages'
  );
  if (!res.success) return res;

  revalidateTag('global-settings');
  revalidateTag('cms-pages');
  revalidatePath('/localities');
  revalidatePath('/properties-in-[slug]', 'page');
  revalidatePath('/[slug]', 'page');
  revalidatePath('/admin/pages/locality-seo');
  return { success: true };
}

export async function getLegalPageData(slug: LegalPageSlug): Promise<LegalPageData> {
  const fallback = DEFAULT_LEGAL_PAGES[slug];
  const raw = await readSettingValue(LEGAL_KEY_MAP[slug]);
  return safeJsonParse(raw, fallback);
}

export async function saveLegalPageData(
  slug: LegalPageSlug,
  input: LegalPageData
): Promise<{ success: boolean; error?: string }> {
  const res = await upsertSettingValue(
    LEGAL_KEY_MAP[slug],
    JSON.stringify({ ...input, slug }),
    `CMS content for legal page /${slug}`
  );
  if (!res.success) return res;

  revalidateTag('global-settings');
  revalidateTag('cms-pages');
  revalidatePath(`/${slug}`);
  revalidatePath('/admin/pages/legal');
  return { success: true };
}
