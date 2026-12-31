import { NextRequest, NextResponse } from 'next/server';
import { getProperties, PropertyFilterParams } from '@/lib/api/properties';
import { getAuthenticatedAdminClient } from '@/lib/api/admin-auth-guard';
import { createClient } from '@/utils/supabase/server';
import { redactPropertyForPublicApi } from '@/lib/utils/member-gate';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);

    const rawPageSize = searchParams.get('pageSize') ? parseInt(searchParams.get('pageSize')!, 10) : 6;
    const pageSize = Math.min(Math.max(1, isNaN(rawPageSize) ? 6 : rawPageSize), 50);

    const rawPage = searchParams.get('page') ? parseInt(searchParams.get('page')!, 10) : 1;
    const page = Math.max(1, isNaN(rawPage) ? 1 : rawPage);

    const requestedStatus = searchParams.get('status');
    let resolvedStatus: PropertyFilterParams['status'] = 'published';
    if (requestedStatus && requestedStatus !== 'published') {
      const adminAuth = await getAuthenticatedAdminClient();
      if (adminAuth.supabase) {
        resolvedStatus = requestedStatus as PropertyFilterParams['status'];
      }
    }

    const params: PropertyFilterParams = {
      status: resolvedStatus,
      pageSize,
      page,
    };

    if (searchParams.get('configuration')) {
      params.configuration = searchParams.get('configuration')!;
    }
    const reqPropertyType = searchParams.get('propertyType') || searchParams.get('category');
    if (reqPropertyType) {
      params.propertyType = reqPropertyType;
    }
    if (searchParams.get('locality')) {
      params.locality = searchParams.get('locality')!;
    }
    if (searchParams.get('localitySlug')) {
      params.localitySlug = searchParams.get('localitySlug')!;
    }
    if (searchParams.get('listingType')) {
      params.listingType = searchParams.get('listingType') as any;
    }
    if (searchParams.get('query')) {
      params.query = searchParams.get('query')!;
    }
    if (searchParams.get('minPrice')) {
      params.minPrice = parseFloat(searchParams.get('minPrice')!);
    }
    if (searchParams.get('maxPrice')) {
      params.maxPrice = parseFloat(searchParams.get('maxPrice')!);
    }

    const result = await getProperties(params);

    const sessionClient = createClient();
    const {
      data: { user },
    } = await sessionClient.auth.getUser();

    if (!user) {
      return NextResponse.json({
        ...result,
        properties: result.properties.map((p) => redactPropertyForPublicApi(p)),
      });
    }

    return NextResponse.json(result);
  } catch (error: unknown) {
    console.error('[/api/properties GET error]:', error);
    return NextResponse.json({ error: 'Failed to fetch properties' }, { status: 500 });
  }
}
