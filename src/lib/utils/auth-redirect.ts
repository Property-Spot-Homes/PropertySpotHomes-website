const ALLOWED_INTERNAL_PREFIXES = [
  '/',
  '/buy',
  '/rent',
  '/localities',
  '/profile',
  '/projects',
  '/property',
  '/properties-in-',
  '/price-insights',
  '/blog',
  '/about',
  '/contact',
  '/help',
  '/support',
  '/careers',
  '/admin',
  '/thank-you',
] as const;

/**
 * Validates and normalizes an internal redirect destination using an explicit allow-list.
 * Rejects protocol-relative URLs, backslashes, external origins, encoded slashes, and control characters.
 */
export function getSafeInternalRedirect(
  value: string | null | undefined,
  origin = 'https://propertyspothomes.com'
): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed || !trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.includes('\\')) {
    return null;
  }

  // Reject control characters or encoded protocol-relative attempts
  if (/[\u0000-\u001F\u007F]/.test(trimmed) || /^\/%2f/i.test(trimmed)) {
    return null;
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed, origin);
  } catch {
    return null;
  }

  if (parsed.origin !== new URL(origin).origin) {
    return null;
  }

  const pathname = parsed.pathname;
  const isAllowed =
    pathname === '/' ||
    ALLOWED_INTERNAL_PREFIXES.some((prefix) => {
      if (prefix === '/') return false;
      if (prefix.endsWith('-')) return pathname.startsWith(prefix);
      return pathname === prefix || pathname.startsWith(`${prefix}/`);
    });

  if (!isAllowed) {
    return null;
  }

  return `${parsed.pathname}${parsed.search}${parsed.hash}`;
}
