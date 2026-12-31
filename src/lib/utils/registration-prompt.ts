export const REGISTRATION_PROMPT_DELAY_MS = 10_000;
export const REGISTRATION_PROMPT_STORAGE_KEY = 'ps_reg_prompt_seen';

export function isAuthOrAdminRoute(pathname?: string | null): boolean {
  if (!pathname) return false;
  return (
    pathname.startsWith('/admin') ||
    pathname.startsWith('/login') ||
    pathname.startsWith('/register') ||
    pathname.startsWith('/auth')
  );
}

export function isPropertyOrProjectRoute(pathname?: string | null): boolean {
  if (!pathname) return false;
  return (
    pathname === '/property' ||
    pathname.startsWith('/property/') ||
    pathname === '/projects' ||
    pathname.startsWith('/projects/')
  );
}

export function hasSeenRegistrationPrompt(): boolean {
  try {
    if (typeof window === 'undefined' || !window.sessionStorage) return false;
    return window.sessionStorage.getItem(REGISTRATION_PROMPT_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function markRegistrationPromptSeen(): void {
  try {
    if (typeof window === 'undefined' || !window.sessionStorage) return;
    window.sessionStorage.setItem(REGISTRATION_PROMPT_STORAGE_KEY, '1');
  } catch {
    // Ignore storage errors
  }
}

export function getNextRegistrationPromptDelayMs(params: {
  isLoggedIn: boolean | null;
  authParam?: string | null;
  pathname?: string | null;
  hasSeenInSession?: boolean;
  hasOtherModalOpen?: boolean;
}): number | null {
  if (params.isLoggedIn !== false) return null;
  if (params.authParam) return null;
  if (params.hasOtherModalOpen) return null;
  if (params.hasSeenInSession) return null;
  if (isAuthOrAdminRoute(params.pathname)) return null;
  if (isPropertyOrProjectRoute(params.pathname)) return null;
  return REGISTRATION_PROMPT_DELAY_MS;
}
