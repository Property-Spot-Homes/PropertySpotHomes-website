import { createClient as createSupabaseClient } from '@supabase/supabase-js';
import { Database } from '@/types/supabase';

/**
 * Creates a server-side Supabase client using the service role / secret key.
 * Used exclusively within Server Actions / Server Components for trusted operations
 * like public lead ingestion and Admin CRM management.
 * NEVER expose this to the browser or client-side bundles.
 */
export const createAdminClient = () => {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseSecretKey =
    process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !supabaseSecretKey) {
    throw new Error('Supabase admin credentials (SUPABASE_SECRET_KEY or SUPABASE_SERVICE_ROLE_KEY) are not configured.');
  }

  return createSupabaseClient<Database>(
    supabaseUrl,
    supabaseSecretKey,
    {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    }
  );
};
