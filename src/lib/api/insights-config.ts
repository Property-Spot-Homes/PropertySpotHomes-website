import { createClient as createSupabaseClient } from '@supabase/supabase-js';
import { unstable_cache } from 'next/cache';
import type { Database } from '@/types/supabase';
import {
  mergeInsightsConfig,
  type InsightsConfigBundle,
} from '@/lib/utils/insights-config';

async function loadInsightsConfigUncached(): Promise<InsightsConfigBundle> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key) {
    return mergeInsightsConfig(null, null);
  }

  try {
    const supabase = createSupabaseClient<Database>(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const [{ data: settingsRow, error: settingsErr }, { data: cardRows, error: cardsErr }] =
      await Promise.all([
        supabase
          .from('insights_settings')
          .select('*')
          .eq('id', 'default')
          .maybeSingle(),
        supabase
          .from('insights_cards')
          .select('*')
          .order('sort_order', { ascending: true }),
      ]);

    return mergeInsightsConfig(
      settingsErr ? null : settingsRow,
      cardsErr ? null : cardRows
    );
  } catch (err) {
    console.warn('[getInsightsConfig] Falling back to defaults:', err);
    return mergeInsightsConfig(null, null);
  }
}

export const getInsightsConfig = unstable_cache(
  loadInsightsConfigUncached,
  ['insights-config-v1'],
  { tags: ['insights'], revalidate: 86400 }
);
