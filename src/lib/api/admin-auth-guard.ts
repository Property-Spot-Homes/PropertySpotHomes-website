import { createClient } from '@/utils/supabase/server';

export async function getAuthenticatedAdminClient() {
  const supabase = createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { supabase: null, error: 'Unauthorized: please sign in as an admin.' } as const;
  }

  const { data: adminRow } = await supabase
    .from('admin_users')
    .select('id, role')
    .eq('id', user.id)
    .maybeSingle();

  if (!adminRow) {
    return { supabase: null, error: 'Forbidden: administrator access is required.' } as const;
  }

  return { supabase, user, error: null } as const;
}
