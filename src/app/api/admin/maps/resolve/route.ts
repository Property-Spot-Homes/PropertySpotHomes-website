import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedAdminClient } from '@/lib/api/admin-auth-guard';
import { parseGoogleMapsCoordinates, validateGoogleMapsUrl } from '@/lib/utils/google-maps';

const ALLOWED_REDIRECT_HOSTS = new Set([
  'google.com',
  'www.google.com',
  'maps.google.com',
  'maps.app.goo.gl',
  'goo.gl',
]);

/**
 * Admin-only endpoint to resolve shortened Google Maps links (maps.app.goo.gl / goo.gl/maps)
 * and extract exact latitude/longitude coordinates without exposing SSRF to public routes.
 */
export async function POST(request: NextRequest) {
  try {
    const { supabase } = await getAuthenticatedAdminClient();
    if (!supabase) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const body = (await request.json().catch(() => null)) as { url?: string } | null;
    const rawUrl = body?.url?.trim() || '';
    const check = validateGoogleMapsUrl(rawUrl);

    if (!check.valid || !check.normalizedUrl) {
      return NextResponse.json(
        { success: false, error: check.error || 'Invalid Google Maps URL.' },
        { status: 400 }
      );
    }

    if (check.coords) {
      return NextResponse.json({
        success: true,
        resolvedUrl: check.normalizedUrl,
        coords: check.coords,
      });
    }

    const response = await fetch(check.normalizedUrl, {
      method: 'GET',
      redirect: 'follow',
      headers: {
        'user-agent': 'Mozilla/5.0 (compatible; PropertySpotHomes/1.0)',
      },
    });

    const finalUrl = response.url || check.normalizedUrl;
    let finalHost = '';
    try {
      finalHost = new URL(finalUrl).hostname.toLowerCase();
    } catch {
      return NextResponse.json(
        { success: false, error: 'Resolved target was not a valid URL.' },
        { status: 400 }
      );
    }

    if (!ALLOWED_REDIRECT_HOSTS.has(finalHost)) {
      return NextResponse.json(
        { success: false, error: 'Short link redirected outside Google Maps.' },
        { status: 400 }
      );
    }

    const coords = parseGoogleMapsCoordinates(finalUrl);
    if (!coords) {
      return NextResponse.json(
        {
          success: false,
          resolvedUrl: finalUrl,
          coords: null,
          error: 'Could not extract exact pin coordinates from this Google Maps link.',
        },
        { status: 200 }
      );
    }

    return NextResponse.json({
      success: true,
      resolvedUrl: finalUrl,
      coords,
    });
  } catch (err: any) {
    console.error('[api/admin/maps/resolve] error:', err);
    return NextResponse.json(
      { success: false, error: err?.message || 'Failed to resolve Google Maps link.' },
      { status: 500 }
    );
  }
}
