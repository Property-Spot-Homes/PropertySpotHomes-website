import { createClient as createSupabaseClient } from '@supabase/supabase-js';

/**
 * Returns a cookie-less public Supabase client, or `null` when env vars are
 * missing during static build fallback. Using this avoids calling `cookies()`,
 * allowing public routes to use ISR and `unstable_cache` cleanly.
 */
export function getOptionalPublicClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseKey) {
    return null;
  }

  return createSupabaseClient(supabaseUrl, supabaseKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

/**
 * Creates a cookie-less Supabase client for public, non-authenticated reads.
 */
export function createPublicClient() {
  const client = getOptionalPublicClient();
  if (!client) {
    throw new Error(
      'Supabase public credentials (NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) are not configured.'
    );
  }
  return client;
}
