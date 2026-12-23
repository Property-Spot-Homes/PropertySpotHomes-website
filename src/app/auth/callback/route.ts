import { NextRequest, NextResponse } from 'next/server';
import type { EmailOtpType } from '@supabase/supabase-js';
import { createClient } from '@/utils/supabase/server';
import { getSafeInternalRedirect } from '@/lib/utils/auth-redirect';

const VALID_EMAIL_OTP_TYPES = new Set<EmailOtpType>([
  'signup',
  'invite',
  'magiclink',
  'recovery',
  'email_change',
  'email',
]);

/**
 * Handles Supabase Auth email verification, magic link, PKCE code exchange,
 * and recovery links cleanly when an email template delivers a URL instead of an OTP code.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get('code');
  const tokenHash = searchParams.get('token_hash');
  const typeParam = searchParams.get('type');
  const rawNext = searchParams.get('next') || searchParams.get('redirect');
  const authError = searchParams.get('error') || searchParams.get('error_description');

  if (authError) {
    const errorUrl = new URL('/?auth=login&error=verification_failed', origin);
    return NextResponse.redirect(errorUrl);
  }

  const supabase = createClient();

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      const safeNext = getSafeInternalRedirect(rawNext, origin);
      const destination = typeParam === 'recovery' ? '/auth/reset-password' : (safeNext || '/profile');
      return NextResponse.redirect(new URL(destination, origin));
    }
  }

  if (tokenHash && typeParam && VALID_EMAIL_OTP_TYPES.has(typeParam as EmailOtpType)) {
    const { error } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type: typeParam as EmailOtpType,
    });
    if (!error) {
      const safeNext = getSafeInternalRedirect(rawNext, origin);
      const destination = typeParam === 'recovery' ? '/auth/reset-password' : (safeNext || '/profile');
      return NextResponse.redirect(new URL(destination, origin));
    }
  }

  return NextResponse.redirect(new URL('/?auth=login&error=verification_failed', origin));
}
