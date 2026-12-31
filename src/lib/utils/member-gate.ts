export type GatedFeatureType = 'floor_plan' | 'brochure' | 'map' | 'general';

/**
 * Builds an in-page URL that opens the login/register modal (`?auth=...`)
 * while preserving existing route path and query filters (e.g. `?config=2 BHK`).
 */
export function buildAuthQueryHref(
  mode: 'register' | 'login',
  currentPathname?: string | null,
  currentSearch?: string | null
): string {
  const path = currentPathname?.trim() || '';
  const cleanSearch = currentSearch ? currentSearch.replace(/^\?/, '') : '';
  const params = new URLSearchParams(cleanSearch);
  params.set('auth', mode);
  const query = params.toString();
  return `${path}?${query}`;
}

/**
 * Keeps all public property information (media, pricing, amenities, full address,
 * coordinates, and brochure link) intact on `/api/properties`, redacting only
 * login-gated floor plans for unauthenticated callers.
 */
export function redactPropertyForPublicApi<T extends Record<string, any>>(property: T): T {
  if (!property.effective_media || typeof property.effective_media !== 'object') {
    return property;
  }

  return {
    ...property,
    effective_media: {
      ...property.effective_media,
      floorPlans: [],
    },
  };
}
