import { z } from 'zod';
import { validateGoogleMapsUrl } from '@/lib/utils/google-maps';
import { validateVideoLinkInput } from '@/lib/utils/video-link';
import { toLocalitySlug } from '@/lib/utils/locality-helpers';
import { pgUuidSchema } from '@/lib/validations/uuid';
import { PROPERTY_CATEGORY_VALUES, CONFIGURATION_VALUES } from '@/lib/utils/property-types';

const optionalFiniteNumber = (min: number, max: number, label: string) =>
  z
    .union([
      z.coerce
        .number()
        .refine((v) => Number.isFinite(v), { message: `${label} must be a valid number` })
        .min(min, `${label} must be at least ${min}`)
        .max(max, `${label} must be at most ${max}`),
      z.literal(''),
      z.null(),
      z.undefined(),
    ])
    .optional()
    .transform((v) => (v === '' || v === undefined || v === null ? null : Number(v)));

export const newInlineLocalitySchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'New locality name must be at least 2 characters')
    .max(120, 'Locality name is too long'),
  parent_area: z
    .string()
    .trim()
    .min(2, 'Parent area must be at least 2 characters')
    .max(120, 'Parent area is too long'),
  side: z.enum(['East', 'West', 'none']).default('none'),
  region: z.enum(['Palghar', 'Vasai-Virar', 'Western Suburbs']),
});

export type NewInlineLocalityInput = z.infer<typeof newInlineLocalitySchema>;

export const propertyInputSchema = z
  .object({
    title: z.string().min(3, 'Title must be at least 3 characters').max(200, 'Title is too long'),
    slug: z.string().optional(),
    category: z.enum(PROPERTY_CATEGORY_VALUES),
    listing_type: z.enum(['sale', 'rent']),
    status: z.enum(['published', 'available', 'sold', 'rented', 'draft', 'unpublished']).default('published'),
    locality_id: z.string().optional().default(''),
    new_locality: newInlineLocalitySchema.optional().nullable().default(null),
    project_id: pgUuidSchema('Invalid project ID').optional().nullable().or(z.literal('')),
    configuration: z.enum(CONFIGURATION_VALUES),
    price: z.coerce.number().positive('Price must be greater than 0'),
    price_display: z.string().optional(),
    carpet_area_sqft: z.coerce.number().positive('Carpet area must be greater than 0'),
    floor: z.coerce.number().int().min(0).default(0),
    total_floors: z.coerce.number().int().min(0).default(1),
    possession_status: z.enum(['ready_to_move', 'under_construction', 'new_launch']).default('ready_to_move'),
    possession_date: z.string().optional().nullable(),
    rera_number: z.string().optional().default(''),
    description: z.string().min(10, 'Description must be at least 10 characters'),
    cover_image: z.string().min(1, 'Cover image URL is required'),
    images: z.array(z.string()).default([]),
    amenities: z.array(z.string()).default([]),
    is_featured: z.boolean().default(false),
    city: z.string().default('Mumbai'),
    state: z.string().default('Maharashtra'),
    pincode: z.string().min(6, 'Pincode must be 6 digits').max(6),
    full_address: z.string().min(5, 'Full address is required'),
    google_maps_link: z
      .string()
      .optional()
      .nullable()
      .transform((v) => (v && v.trim() !== '' ? v.trim() : null)),
    map_lat: optionalFiniteNumber(-90, 90, 'Latitude'),
    map_lng: optionalFiniteNumber(-180, 180, 'Longitude'),
    furnishing: z.enum(['Unfurnished', 'Semi-Furnished', 'Fully Furnished']).optional(),
    parking: z.enum(['No Parking', '2 Wheeler', '4 Wheeler', '2 Wheeler + 4 Wheeler']).optional(),
    bathrooms: z.coerce.number().int().min(0).optional(),
    sale_type: z.enum(['New Sale', 'Resale']).default('New Sale'),
    video_url: z
      .string()
      .optional()
      .nullable()
      .transform((v) => (v && v.trim() !== '' ? v.trim() : null)),
    use_custom_media: z.boolean().optional().default(false),
    unit_label: z.string().max(120).optional().nullable(),
    sort_order: z.coerce.number().int().min(0).max(9999).optional().default(100),
    uploaded_video_url: z
      .string()
      .url('Uploaded video URL must be valid')
      .refine((v) => v.startsWith('https://') || v.startsWith('http://'), {
        message: 'Uploaded video URL must use http or https',
      })
      .optional()
      .or(z.literal(''))
      .nullable(),
    brochure_url: z.string().optional().or(z.literal('')).nullable(),
  })
  .superRefine((data, ctx) => {
    const hasLocalityId = Boolean(data.locality_id && data.locality_id.trim().length > 0);
    const hasNewLocality = Boolean(data.new_locality && data.new_locality.name.trim().length >= 2);
    if (!hasLocalityId && !hasNewLocality) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Please select an existing locality or create a new one.',
        path: ['locality_id'],
      });
    }

    const mapsCheck = validateGoogleMapsUrl(data.google_maps_link);
    if (!mapsCheck.valid) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: mapsCheck.error || 'Invalid Google Maps URL.',
        path: ['google_maps_link'],
      });
    }

    const videoCheck = validateVideoLinkInput(data.video_url);
    if (!videoCheck.valid) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: videoCheck.error || 'Invalid video URL.',
        path: ['video_url'],
      });
    }

    const hasLat = data.map_lat !== null && data.map_lat !== undefined;
    const hasLng = data.map_lng !== null && data.map_lng !== undefined;
    if (hasLat !== hasLng) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Please provide both Latitude and Longitude, or leave both blank.',
        path: [hasLat ? 'map_lng' : 'map_lat'],
      });
    }
  });

export type PropertyInput = z.infer<typeof propertyInputSchema>;

export const localityBaseSchema = z.object({
  name: z.string().trim().min(2, 'Locality name must be at least 2 characters').max(120, 'Name is too long'),
  slug: z
    .string()
    .trim()
    .max(140, 'Slug is too long')
    .regex(/^[a-z0-9-]*$/, 'Slug may only contain lowercase letters, numbers, and hyphens')
    .optional()
    .default(''),
  parent_area: z
    .string()
    .trim()
    .max(120, 'Parent area is too long')
    .optional()
    .nullable()
    .transform((v) => (v && v.trim() !== '' ? v.trim() : null)),
  region: z.enum(['Palghar', 'Vasai-Virar', 'Western Suburbs']),
  description: z.string().trim().min(10, 'Description must be at least 10 characters'),
  avg_price_sqft: z.coerce.number().positive('Average price per sq.ft must be greater than 0'),
  cover_image: z.string().trim().min(1, 'Cover image URL is required'),
  listing_count: z.coerce.number().int().min(0).default(0),
  is_featured_homepage: z.boolean().optional().default(false),
  center_lat: optionalFiniteNumber(-90, 90, 'Center latitude'),
  center_lng: optionalFiniteNumber(-180, 180, 'Center longitude'),
  show_in_insights: z.boolean().optional().default(true),
  insights_sort_order: z.coerce
    .number()
    .int()
    .min(0, 'Sort order must be 0 or greater')
    .max(9999, 'Sort order cannot exceed 9999')
    .default(100),
  seo_title: z
    .string()
    .trim()
    .max(160, 'SEO title cannot exceed 160 characters')
    .optional()
    .nullable()
    .transform((v) => (v && v.trim() !== '' ? v.trim() : null)),
  seo_description: z
    .string()
    .trim()
    .max(320, 'SEO description cannot exceed 320 characters')
    .optional()
    .nullable()
    .transform((v) => (v && v.trim() !== '' ? v.trim() : null)),
  needs_review: z.boolean().optional().default(false),
});

export const localityInputSchema = localityBaseSchema.superRefine((data, ctx) => {
  const hasLat = data.center_lat !== null && data.center_lat !== undefined;
  const hasLng = data.center_lng !== null && data.center_lng !== undefined;
  if (hasLat !== hasLng) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'Please provide both Center Latitude and Center Longitude, or leave both blank.',
      path: [hasLat ? 'center_lng' : 'center_lat'],
    });
  }
});

export type LocalityInput = z.infer<typeof localityInputSchema>;

/**
 * Utility function to generate URL-safe slugs
 */
export function slugify(text: string): string {
  return toLocalitySlug(text);
}

/**
 * Format Indian Currency for Price Display
 */
export function formatIndianPrice(price: number, listingType: 'sale' | 'rent'): string {
  if (listingType === 'rent') {
    return `₹ ${price.toLocaleString('en-IN')} / mo`;
  }
  if (price >= 10000000) {
    const cr = price / 10000000;
    return `₹ ${cr % 1 === 0 ? cr : cr.toFixed(2)} Cr`;
  }
  if (price >= 100000) {
    const lakhs = price / 100000;
    return `₹ ${lakhs % 1 === 0 ? lakhs : lakhs.toFixed(1)} Lakhs`;
  }
  return `₹ ${price.toLocaleString('en-IN')}`;
}
