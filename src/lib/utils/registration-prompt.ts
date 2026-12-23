export const REGISTRATION_PROMPT_DELAY_MS = 10_000;
export const REGISTRATION_PROMPT_RETRY_DELAY_MS = 25_000;

export function isAuthOrAdminRoute(pathname?: string | null): boolean {
  if (!pathname) return false;
  return (
    pathname.startsWith('/admin') ||
    pathname.startsWith('/login') ||
    pathname.startsWith('/register') ||
    pathname.startsWith('/auth')
  );
}

export function getNextRegistrationPromptDelayMs(params: {
  isLoggedIn: boolean | null;
  authParam?: string | null;
  pathname?: string | null;
  dismissCount?: number;
}): number | null {
  if (params.isLoggedIn !== false) return null;
  if (params.authParam) return null;
  if (isAuthOrAdminRoute(params.pathname)) return null;
  return (params.dismissCount ?? 0) > 0
    ? REGISTRATION_PROMPT_RETRY_DELAY_MS
    : REGISTRATION_PROMPT_DELAY_MS;
}
