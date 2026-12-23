import type { Configuration, PropertyCategory } from '../types.ts';

export const PROPERTY_CATEGORY_VALUES = [
  'Apartment',
  'Row House',
  'Bungalow',
  'Plot',
  'Commercial',
  'Shop',
] as const satisfies readonly PropertyCategory[];

export const RESIDENTIAL_INSIGHT_CATEGORIES = [
  'Apartment',
  'Row House',
  'Bungalow',
] as const satisfies readonly PropertyCategory[];

export const CONFIGURATION_VALUES = [
  'Studio',
  '1 RK',
  '1 BHK',
  '2 BHK',
  '3 BHK',
  '4 BHK',
  '4+ BHK',
  'Jodi',
  'Shop',
  'Commercial',
  'Office Space',
  'Plot',
] as const satisfies readonly Configuration[];

export const PROPERTY_CATEGORY_OPTIONS: ReadonlyArray<{ label: string; value: PropertyCategory }> = [
  { label: 'Apartment / Flat', value: 'Apartment' },
  { label: 'Row House', value: 'Row House' },
  { label: 'Bungalow / Villa', value: 'Bungalow' },
  { label: 'Commercial (Offices & Shops)', value: 'Commercial' },
  { label: 'Shop / Ground-Floor Retail', value: 'Shop' },
  { label: 'Plot / NA Land', value: 'Plot' },
];

export const CONFIGURATION_FILTER_OPTIONS: ReadonlyArray<{ label: string; value: Configuration }> = [
  { label: '1 RK', value: '1 RK' },
  { label: '1 BHK', value: '1 BHK' },
  { label: '2 BHK', value: '2 BHK' },
  { label: '3 BHK', value: '3 BHK' },
  { label: '4 BHK', value: '4 BHK' },
  { label: '4+ BHK', value: '4+ BHK' },
  { label: 'Jodi', value: 'Jodi' },
  { label: 'Studio', value: 'Studio' },
  { label: 'Shop (Ground Floor)', value: 'Shop' },
  { label: 'Commercial', value: 'Commercial' },
  { label: 'Office Space', value: 'Office Space' },
  { label: 'Plot', value: 'Plot' },
];

/**
 * Normalizes query-string / alias property type values to a canonical PropertyCategory.
 */
export function normalizePropertyCategory(raw?: string | null): PropertyCategory | '' {
  if (!raw) return '';
  const cleaned = raw.trim();
  if (!cleaned || cleaned.toLowerCase() === 'all' || cleaned.toLowerCase() === 'any') {
    return '';
  }

  const lower = cleaned.toLowerCase();
  if (lower === 'apartment' || lower === 'flat' || lower === 'flats') return 'Apartment';
  if (lower === 'rowhouse' || lower === 'row house' || lower === 'row_house') return 'Row House';
  if (lower === 'bungalow' || lower === 'villa' || lower === 'villas') return 'Bungalow';
  if (lower === 'plot' || lower === 'na plot' || lower === 'plots' || lower === 'open plot') {
    return 'Plot';
  }
  if (
    lower === 'commercial' ||
    lower === 'commercial space' ||
    lower === 'commercial spaces' ||
    lower === 'office' ||
    lower === 'office space'
  ) {
    return 'Commercial';
  }
  if (
    lower === 'shop' ||
    lower === 'shops' ||
    lower === 'retail shop' ||
    lower === 'commercial shop' ||
    lower === 'ground floor shop'
  ) {
    return 'Shop';
  }

  return '';
}

/**
 * Selecting `Commercial` in search filters matches both standalone commercial spaces
 * and ground-floor retail `Shop` units in mixed-use buildings. Selecting `Shop` stays specific.
 */
export function expandCategoryFilterValues(category?: string | null): PropertyCategory[] {
  const normalized = normalizePropertyCategory(category);
  if (!normalized) return [];
  if (normalized === 'Commercial') return ['Commercial', 'Shop'];
  return [normalized];
}

/**
 * Infers unit category when selecting a non-residential unit configuration inside a mixed-use building.
 */
export function inferCategoryForConfiguration(
  configuration: string,
  fallbackCategory: PropertyCategory
): PropertyCategory {
  if (configuration === 'Shop') return 'Shop';
  if (configuration === 'Commercial' || configuration === 'Office Space') return 'Commercial';
  if (configuration === 'Plot') return 'Plot';
  return fallbackCategory;
}
