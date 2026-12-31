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
 * Redacts strictly gated fields (brochures, floor plans, exact street address,
 * and Google Maps coordinates/links) for unauthenticated `/api/properties` reads
 * while keeping public media, pricing, amenities, and unit specs visible.
 */
export function redactPropertyForPublicApi<T extends Record<string, any>>(property: T): T {
  const redacted: Record<string, any> = {
    ...property,
    full_address: '',
    google_maps_link: '',
    map_lat: null,
    map_lng: null,
    locality_lat: null,
    locality_lng: null,
    brochure_url: null,
  };

  if (property.effective_media && typeof property.effective_media === 'object') {
    redacted.effective_media = {
      ...property.effective_media,
      brochureUrl: null,
      floorPlans: [],
    };
  }

  return redacted as T;
}
