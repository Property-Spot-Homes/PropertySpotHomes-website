import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedAdminClient } from '@/lib/api/admin-auth-guard';
import { getEnquiries, type EnquiryFilterParams } from '@/lib/api/enquiries';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const { supabase, error } = await getAuthenticatedAdminClient();
  if (!supabase) {
    return NextResponse.json({ error: error || 'Unauthorized' }, { status: 401 });
  }

  const sp = req.nextUrl.searchParams;
  const pageSize = Math.min(300, Math.max(1, Number(sp.get('pageSize') || 150)));
  const page = Math.max(1, Number(sp.get('page') || 1));
  const sortBy = sp.get('sortBy') === 'created_at-asc' ? 'created_at-asc' : 'created_at-desc';
  const status = (sp.get('status') || 'all') as EnquiryFilterParams['status'];
  const search = sp.get('search') || undefined;

  const res = await getEnquiries({ page, pageSize, sortBy, status, search });
  return NextResponse.json(res, {
    headers: { 'Cache-Control': 'no-store, max-age=0' },
  });
}
