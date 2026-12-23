import { getAuthenticatedAdminClient } from './admin-auth-guard';
import { createAdminClient } from '@/utils/supabase/admin';

export interface DirectoryUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  isAdmin: boolean;
  adminRole: string | null;
  createdAt: string;
  lastSignInAt: string | null;
  emailConfirmed: boolean;
}

/**
 * Server-only helper to list registered Supabase Auth accounts joined with `admin_users`.
 * NEVER import this module into a Client Component.
 */
export async function listRegisteredUsers(): Promise<{
  users: DirectoryUser[];
  error?: string;
}> {
  try {
    const { supabase: authClient, error: authErr } = await getAuthenticatedAdminClient();
    if (!authClient) {
      return { users: [], error: authErr || 'Unauthorized' };
    }

    let serviceClient;
    try {
      serviceClient = createAdminClient();
    } catch (configErr: any) {
      return {
        users: [],
        error:
          configErr?.message ||
          'Supabase service role key is not configured on the server.',
      };
    }

    const [authRes, adminRolesRes] = await Promise.all([
      serviceClient.auth.admin.listUsers({ perPage: 500 }),
      serviceClient.from('admin_users').select('id, role'),
    ]);

    if (authRes.error) {
      console.error('[admin-users] listUsers error:', authRes.error.message);
      return { users: [], error: authRes.error.message };
    }

    const adminRoleMap = new Map<string, string>(
      (adminRolesRes.data ?? []).map((row) => [row.id, row.role])
    );

    const mapped: DirectoryUser[] = (authRes.data?.users ?? []).map((u) => {
      const email = u.email || 'No email';
      const metaName =
        (u.user_metadata?.full_name as string | undefined) ||
        (u.user_metadata?.name as string | undefined) ||
        email.split('@')[0];
      const phone =
        u.phone || (u.user_metadata?.phone as string | undefined) || '—';
      const adminRole = adminRoleMap.get(u.id) ?? null;

      return {
        id: u.id,
        name: metaName,
        email,
        phone,
        isAdmin: adminRole !== null,
        adminRole,
        createdAt: u.created_at,
        lastSignInAt: u.last_sign_in_at ?? null,
        emailConfirmed: Boolean(u.email_confirmed_at),
      };
    });

    // Sort admins first, then newest registered
    mapped.sort((a, b) => {
      if (a.isAdmin !== b.isAdmin) return a.isAdmin ? -1 : 1;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

    return { users: mapped };
  } catch (err: any) {
    console.error('[admin-users] unexpected error:', err);
    return {
      users: [],
      error: err.message || 'Unable to load users directory.',
    };
  }
}

