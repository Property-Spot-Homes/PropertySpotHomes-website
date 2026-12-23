'use server';

import { createClient } from '@/utils/supabase/server';
import { createAdminClient } from '@/utils/supabase/admin';
import { getAuthenticatedAdminClient } from './admin-auth-guard';
import { revalidatePath, revalidateTag, unstable_cache } from 'next/cache';
import { cache } from 'react';
import { getOptionalPublicClient } from '@/utils/supabase/public';

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
  category?: string | null;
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

/**
 * Fetch all FAQs (for Admin dashboard, including hidden items).
 */
export async function getFaqs(): Promise<FaqItem[]> {
  try {
    const { supabase: client } = await getAuthenticatedAdminClient();
    if (!client) return [];
    const { data, error } = await (client as any)
      .from('faqs')
      .select('*')
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: true });

    if (error) {
      console.error('[faqs] getFaqs error:', error.message);
      return [];
    }

    return (data ?? []) as FaqItem[];
  } catch (err) {
    console.error('[faqs] unexpected getFaqs error:', err);
    return [];
  }
}

const fetchVisibleFaqsCached = cache(
  unstable_cache(
    async (): Promise<FaqItem[]> => {
      try {
        const supabase = getOptionalPublicClient();
        if (!supabase) return [];

        const { data, error } = await supabase
          .from('faqs')
          .select('*')
          .eq('is_visible', true)
          .order('sort_order', { ascending: true })
          .order('created_at', { ascending: true });

        if (error) {
          console.error('[faqs] getVisibleFaqs error:', error.message);
          return [];
        }

        return (data ?? []) as FaqItem[];
      } catch (err) {
        console.error('[faqs] unexpected getVisibleFaqs error:', err);
        return [];
      }
    },
    ['visible-faqs-v1'],
    { tags: ['faqs'], revalidate: 3600 }
  )
);

/**
 * Fetch only visible FAQs (for public Homepage).
 */
export async function getVisibleFaqs(): Promise<FaqItem[]> {
  return fetchVisibleFaqsCached();
}

/**
 * Create or update an FAQ entry.
 */
export async function upsertFaq(faq: {
  id?: string;
  question: string;
  answer: string;
  category?: string | null;
  sort_order: number;
  is_visible: boolean;
}): Promise<{ success: boolean; error?: string }> {
  try {
    if (!faq.question.trim() || !faq.answer.trim()) {
      return { success: false, error: 'Question and answer are both required.' };
    }

    const { supabase: client, error: authErr } = await getAuthenticatedAdminClient();
    if (!client) return { success: false, error: authErr || 'Unauthorized' };
    const payload: Record<string, unknown> = {
      question: faq.question.trim(),
      answer: faq.answer.trim(),
      sort_order: Number(faq.sort_order) || 0,
      is_visible: Boolean(faq.is_visible),
      updated_at: new Date().toISOString(),
    };
    if (faq.category && faq.category.trim()) {
      payload.category = faq.category.trim();
    }

    if (faq.id && !faq.id.startsWith('temp_')) {
      payload.id = faq.id;
    }

    let { error } = await (client as any).from('faqs').upsert(payload);
    if (error && /category/i.test(error.message || '') && 'category' in payload) {
      delete payload.category;
      const retry = await (client as any).from('faqs').upsert(payload);
      error = retry.error;
    }

    if (error) {
      console.error('[faqs] upsertFaq error:', error.message);
      return { success: false, error: error.message };
    }

    revalidateTag('faqs');
    revalidatePath('/');
    revalidatePath('/help');
    revalidatePath('/admin/site-settings');
    return { success: true };
  } catch (err: any) {
    console.error('[faqs] unexpected upsertFaq error:', err);
    return { success: false, error: err.message || 'Failed to save FAQ.' };
  }
}

/**
 * Delete an FAQ entry by ID.
 */
export async function deleteFaq(id: string): Promise<{ success: boolean; error?: string }> {
  try {
    const { supabase: client, error: authErr } = await getAuthenticatedAdminClient();
    if (!client) return { success: false, error: authErr || 'Unauthorized' };
    const { error } = await (client as any).from('faqs').delete().eq('id', id);

    if (error) {
      console.error('[faqs] deleteFaq error:', error.message);
      return { success: false, error: error.message };
    }

    revalidateTag('faqs');
    revalidatePath('/');
    revalidatePath('/help');
    revalidatePath('/admin/site-settings');
    return { success: true };
  } catch (err: any) {
    console.error('[faqs] unexpected deleteFaq error:', err);
    return { success: false, error: err.message || 'Failed to delete FAQ.' };
  }
}

