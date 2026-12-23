import { NextResponse } from 'next/server';
import { getAuthenticatedAdminClient } from '@/lib/api/admin-auth-guard';
import { getAdminNotifications } from '@/lib/api/admin-notifications';

export const dynamic = 'force-dynamic';

export async function GET() {
  const { supabase, error } = await getAuthenticatedAdminClient();
  if (!supabase) {
    return NextResponse.json({ error: error || 'Unauthorized' }, { status: 401 });
  }

  const data = await getAdminNotifications();
  return NextResponse.json(data, {
    headers: { 'Cache-Control': 'no-store, max-age=0' },
  });
}
