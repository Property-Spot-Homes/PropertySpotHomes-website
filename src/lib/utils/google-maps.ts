export const MAX_GOOGLE_MAPS_URL_LENGTH = 2000;

export interface GoogleMapsValidationResult {
  valid: boolean;
  normalizedUrl: string | null;
  isShortLink: boolean;
  coords: { lat: number; lng: number } | null;
  error?: string;
}

function isValidCoordinatePair(lat: number, lng: number): boolean {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  );
}

function roundCoord(value: number): number {
  return Math.round(value * 1_000_000) / 1_000_000;
}

/**
 * Checks if lat/lng form a real non-zero geographic coordinate pair.
 * Rejects null/undefined/NaN, out-of-range coordinates, and "Null Island" (0, 0) placeholders.
 */
export function hasValidMapCoordinates(
  lat: number | string | null | undefined,
  lng: number | string | null | undefined
): boolean {
  if (lat === null || lat === undefined || lng === null || lng === undefined) return false;
  if (typeof lat === 'string' && lat.trim() === '') return false;
  if (typeof lng === 'string' && lng.trim() === '') return false;
  const numLat = Number(lat);
  const numLng = Number(lng);
  if (!isValidCoordinatePair(numLat, numLng)) return false;
  if (Math.abs(numLat) < 0.0001 && Math.abs(numLng) < 0.0001) return false;
  return true;
}

/**
 * Checks if a parsed URL targets an allowed Google Maps short-link domain.
 */
export function isShortGoogleMapsUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    const path = parsed.pathname.toLowerCase();
    if (host === 'maps.app.goo.gl') return true;
    if (host === 'goo.gl' && (path === '/maps' || path.startsWith('/maps/'))) return true;
    return false;
  } catch {
    return false;
  }
}

/**
 * Strictly validates a Google Maps URL:
 * - Empty/blank returns valid=true, normalizedUrl=null
 * - HTTPS only
 * - Max 2000 characters
 * - No embedded credentials
 * - Strict host + path allowlist (google.com/maps, www.google.com/maps,
 *   maps.google.com, maps.app.goo.gl, goo.gl/maps)
 */
export function validateGoogleMapsUrl(
  rawUrl: string | null | undefined
): GoogleMapsValidationResult {
  if (!rawUrl || rawUrl.trim() === '') {
    return {
      valid: true,
      normalizedUrl: null,
      isShortLink: false,
      coords: null,
    };
  }

  const trimmed = rawUrl.trim();
  if (trimmed.length > MAX_GOOGLE_MAPS_URL_LENGTH) {
    return {
      valid: false,
      normalizedUrl: null,
      isShortLink: false,
      coords: null,
      error: `Google Maps link cannot exceed ${MAX_GOOGLE_MAPS_URL_LENGTH} characters.`,
    };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return {
      valid: false,
      normalizedUrl: null,
      isShortLink: false,
      coords: null,
      error: 'Please enter a valid HTTPS Google Maps URL.',
    };
  }

  if (parsed.protocol !== 'https:') {
    return {
      valid: false,
      normalizedUrl: null,
      isShortLink: false,
      coords: null,
      error: 'Google Maps link must use https:// only.',
    };
  }

  if (parsed.username || parsed.password) {
    return {
      valid: false,
      normalizedUrl: null,
      isShortLink: false,
      coords: null,
      error: 'Google Maps link must not contain credentials.',
    };
  }

  const host = parsed.hostname.toLowerCase();
  const path = parsed.pathname.toLowerCase();

  const isMainGoogleMaps =
    (host === 'google.com' || host === 'www.google.com') &&
    (path === '/maps' || path.startsWith('/maps/'));
  const isSubdomainMaps = host === 'maps.google.com';
  const isAppShortLink = host === 'maps.app.goo.gl';
  const isGooGlMaps = host === 'goo.gl' && (path === '/maps' || path.startsWith('/maps/'));

  if (!isMainGoogleMaps && !isSubdomainMaps && !isAppShortLink && !isGooGlMaps) {
    return {
      valid: false,
      normalizedUrl: null,
      isShortLink: false,
      coords: null,
      error:
        'Only official Google Maps links (google.com/maps, maps.google.com, maps.app.goo.gl, goo.gl/maps) are allowed.',
    };
  }

  const shortLink = isAppShortLink || isGooGlMaps;
  const coords = shortLink ? null : parseGoogleMapsCoordinates(trimmed);

  return {
    valid: true,
    normalizedUrl: parsed.toString(),
    isShortLink: shortLink,
    coords,
  };
}

/**
 * Pure string-based coordinate extraction from full Google Maps URLs.
 * Never performs network requests or follows short-link redirects.
 * Supports: !3dLAT!4dLNG, @LAT,LNG, and ?q=LAT,LNG / ?ll=LAT,LNG.
 */
export function parseGoogleMapsCoordinates(
  rawUrl: string | null | undefined
): { lat: number; lng: number } | null {
  if (!rawUrl || rawUrl.trim() === '') return null;
  const trimmed = rawUrl.trim();
  if (trimmed.length > MAX_GOOGLE_MAPS_URL_LENGTH) return null;

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  if (parsed.protocol !== 'https:') return null;

  const host = parsed.hostname.toLowerCase();
  const path = parsed.pathname.toLowerCase();
  const isAllowedFull =
    ((host === 'google.com' || host === 'www.google.com') &&
      (path === '/maps' || path.startsWith('/maps/'))) ||
    host === 'maps.google.com';

  if (!isAllowedFull) {
    // Rejects non-allowlisted URLs and never parses short links
    return null;
  }

  const fullString = parsed.toString();

  // 1. Prefer exact place marker pattern: !3dLAT!4dLNG
  const pinMatch = fullString.match(/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/);
  if (pinMatch) {
    const lat = Number(pinMatch[1]);
    const lng = Number(pinMatch[2]);
    if (isValidCoordinatePair(lat, lng)) {
      return { lat: roundCoord(lat), lng: roundCoord(lng) };
    }
  }

  // 2. Directions destination marker pattern: !1dLNG!2dLAT
  const dirDestMatch = fullString.match(/!1d(-?\d+(?:\.\d+)?)!2d(-?\d+(?:\.\d+)?)/);
  if (dirDestMatch) {
    const lng = Number(dirDestMatch[1]);
    const lat = Number(dirDestMatch[2]);
    if (isValidCoordinatePair(lat, lng)) {
      return { lat: roundCoord(lat), lng: roundCoord(lng) };
    }
  }

  // 3. Viewport pattern: @LAT,LNG
  const atMatch = fullString.match(/@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/);
  if (atMatch) {
    const lat = Number(atMatch[1]);
    const lng = Number(atMatch[2]);
    if (isValidCoordinatePair(lat, lng)) {
      return { lat: roundCoord(lat), lng: roundCoord(lng) };
    }
  }

  // 3. Query params: ?q=LAT,LNG, ?query=LAT,LNG, ?ll=LAT,LNG
  for (const paramKey of ['q', 'query', 'll', 'destination']) {
    const rawParam = parsed.searchParams.get(paramKey);
    if (!rawParam) continue;
    const coordMatch = rawParam
      .trim()
      .match(/^(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)(?:\s.*)?$/);
    if (coordMatch) {
      const lat = Number(coordMatch[1]);
      const lng = Number(coordMatch[2]);
      if (isValidCoordinatePair(lat, lng)) {
        return { lat: roundCoord(lat), lng: roundCoord(lng) };
      }
    }
  }

  return null;
}

/**
 * Builds an official HTTPS Google Maps Directions URL for valid coordinates.
 */
export function buildGoogleMapsDirectionsUrl(
  lat: number | null | undefined,
  lng: number | null | undefined
): string | null {
  if (!hasValidMapCoordinates(lat, lng)) return null;
  const numLat = Number(lat);
  const numLng = Number(lng);
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
    `${numLat},${numLng}`
  )}`;
}

/**
 * Builds a keyless Google Maps pin embed URL for valid coordinates.
 */
export function buildGoogleMapsEmbedUrl(
  lat: number | null | undefined,
  lng: number | null | undefined,
  zoom = 16
): string | null {
  if (!hasValidMapCoordinates(lat, lng)) return null;
  const numLat = Number(lat);
  const numLng = Number(lng);
  const safeZoom = Math.min(20, Math.max(10, Math.round(zoom)));
  return `https://maps.google.com/maps?q=${encodeURIComponent(
    `${numLat},${numLng}`
  )}&z=${safeZoom}&output=embed`;
}
