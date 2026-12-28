import { createServerClient } from "@supabase/ssr";
import { type NextRequest, NextResponse } from "next/server";

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

  const pathname = request.nextUrl.pathname;
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  // Serve literal HTTP 301 redirects for renamed blog slugs (published posts only)
  if (
    (request.method === 'GET' || request.method === 'HEAD') &&
    pathname.startsWith('/blog/') &&
    supabaseUrl &&
    supabaseKey
  ) {
    const rawSegment = pathname.slice('/blog/'.length).replace(/\/+$/, '');
    let decodedSlug = rawSegment;
    try {
      decodedSlug = decodeURIComponent(rawSegment);
    } catch {
      decodedSlug = rawSegment;
    }

    if (decodedSlug && !decodedSlug.includes('/')) {
      try {
        const lookupUrl = `${supabaseUrl}/rest/v1/blog_slug_redirects?select=new_slug,blog_posts!inner(published)&old_slug=eq.${encodeURIComponent(decodedSlug)}&blog_posts.published=eq.true&limit=1`;
        const redirectRes = await fetch(lookupUrl, {
          headers: {
            apikey: supabaseKey,
            Authorization: `Bearer ${supabaseKey}`,
          },
          signal: AbortSignal.timeout(1500),
          cache: 'no-store',
        });

        if (redirectRes.ok) {
          const rows = (await redirectRes.json()) as Array<{ new_slug?: string }>;
          const targetSlug = rows?.[0]?.new_slug?.trim();
          if (targetSlug && targetSlug !== decodedSlug) {
            const targetUrl = request.nextUrl.clone();
            targetUrl.pathname = `/blog/${targetSlug}`;
            return NextResponse.redirect(targetUrl, 301);
          }
        }
      } catch {
        // Non-blocking fallback: continue to RSC /blog/[slug] handler
      }
    }
  }

  const isAccessingAdmin = pathname.startsWith('/admin');
  const isAccessingAdminApi = pathname.startsWith('/api/admin');
  const hasSupabaseAuthCookie = request.cookies
    .getAll()
    .some((cookie) => cookie.name.startsWith('sb-') && cookie.name.includes('-auth-token'));

  // Fast-path: anonymous visitors on public pages/APIs should not pay a
  // Supabase Auth network round-trip on every HTML/API request.
  if (!isAccessingAdmin && !isAccessingAdminApi && !hasSupabaseAuthCookie) {
    return supabaseResponse;
  }

  if (!supabaseUrl || !supabaseKey) {
    return supabaseResponse;
  }

  const supabase = createServerClient(
    supabaseUrl,
    supabaseKey,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => request.cookies.set(name, value));
          supabaseResponse = NextResponse.next({
            request,
          });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  // SECURE CHECK: Get the real user from Supabase
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Hardened Role Gating for Admin routes & Admin API endpoints
  if (isAccessingAdminApi) {
    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized: Authentication required' },
        { status: 401 }
      );
    }

    const { data: adminRecord } = await supabase
      .from('admin_users')
      .select('id, role')
      .eq('id', user.id)
      .maybeSingle();

    if (!adminRecord) {
      return NextResponse.json(
        { success: false, error: 'Forbidden: Administrator privileges required' },
        { status: 403 }
      );
    }
  } else if (isAccessingAdmin) {
    if (!user) {
      const url = request.nextUrl.clone();
      url.pathname = '/';
      url.searchParams.set('auth', 'login');
      url.searchParams.set('redirect', pathname);
      return NextResponse.redirect(url);
    }

    const { data: adminRecord } = await supabase
      .from('admin_users')
      .select('id, role')
      .eq('id', user.id)
      .maybeSingle();

    if (!adminRecord) {
      const url = request.nextUrl.clone();
      url.pathname = '/';
      url.searchParams.delete('auth');
      url.searchParams.set('error', 'unauthorized_admin');
      return NextResponse.redirect(url);
    }
  }

  // If they are logged in and authorized, or accessing public pages, let them through
  return supabaseResponse;
}
