import { z } from 'zod';
import { pgUuidSchema } from './uuid.ts';
import { validateGoogleMapsUrl } from '../utils/google-maps.ts';
import { validateVideoLinkInput } from '../utils/video-link.ts';
import { CONFIGURATION_VALUES, PROPERTY_CATEGORY_VALUES } from '../utils/property-types.ts';

export const PROJECT_STATUS_VALUES = [
  'new_launch',
  'under_construction',
  'ready_to_move',
] as const;

export type ProjectStatusValue = (typeof PROJECT_STATUS_VALUES)[number];

/**
 * Explicit deterministic mapping between `projects.status` and `properties.possession_status`.
 */
export const PROJECT_STATUS_TO_POSSESSION_STATUS: Record<
  ProjectStatusValue,
  'new_launch' | 'under_construction' | 'ready_to_move'
> = {
  new_launch: 'new_launch',
  under_construction: 'under_construction',
  ready_to_move: 'ready_to_move',
};

export function mapProjectStatusToPossessionStatus(
  status: ProjectStatusValue
): 'new_launch' | 'under_construction' | 'ready_to_move' {
  return PROJECT_STATUS_TO_POSSESSION_STATUS[status];
}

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

export const projectMediaCategorySchema = z.enum([
  'cover',
  'exterior',
  'interior',
  'amenities',
  'locality',
  'brochure',
  'video',
]);

export const propertyMediaCategorySchema = z.enum([
  'cover',
  'exterior',
  'interior',
  'amenities',
  'locality',
  'gallery',
  'brochure',
  'video',
  'floor_plan',
]);

export const projectMediaAttachmentSchema = z.object({
  asset_id: pgUuidSchema('Invalid media asset ID'),
  category: projectMediaCategorySchema,
  sort_order: z.coerce.number().int().min(0).default(0),
});

export const propertyMediaAttachmentSchema = z.object({
  asset_id: pgUuidSchema('Invalid media asset ID'),
  category: propertyMediaCategorySchema,
  sort_order: z.coerce.number().int().min(0).default(0),
});

export const projectWizardInlineLocalitySchema = z.object({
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

export const projectConfigInputSchema = z
  .object({
    id: pgUuidSchema('Invalid configuration ID').optional().nullable(),
    slug: z.string().trim().max(180).optional().nullable(),
    title: z.string().trim().max(200).optional().nullable(),
    configuration: z
      .enum(CONFIGURATION_VALUES)
      .optional(),
    category: z.enum(PROPERTY_CATEGORY_VALUES).optional().nullable(),
    unit_label: z.string().trim().max(120).optional().nullable(),
    carpet_area_sqft: z.coerce
      .number()
      .positive('Carpet area must be greater than 0')
      .max(100000, 'Carpet area is unrealistically large')
      .optional(),
    price: z.coerce.number().positive('Price must be greater than 0').optional(),
    price_display: z.string().trim().max(80).optional(),
    floor: z.coerce.number().int().min(0).max(200).optional(),
    furnishing: z
      .enum(['Unfurnished', 'Semi-Furnished', 'Fully Furnished'])
      .optional(),
    parking: z
      .enum(['No Parking', '2 Wheeler', '4 Wheeler', '2 Wheeler + 4 Wheeler'])
      .optional(),
    bathrooms: z.coerce.number().int().min(0).max(20).optional(),
    status: z
      .enum(['published', 'available', 'sold', 'rented', 'draft', 'unpublished'])
      .optional(),
    sale_type: z.enum(['New Sale', 'Resale']).optional(),
    rera_number: z.string().trim().max(80).optional().nullable(),
    use_custom_media: z.boolean().optional(),
    sort_order: z.coerce.number().int().min(0).max(9999).optional(),
    media: z.array(propertyMediaAttachmentSchema).optional().nullable(),
  })
  .superRefine((data, ctx) => {
    if (!data.id) {
      if (!data.configuration) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Configuration is required for a new row.',
          path: ['configuration'],
        });
      }
      if (data.carpet_area_sqft === undefined) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Carpet area must be greater than 0',
          path: ['carpet_area_sqft'],
        });
      }
      if (data.price === undefined) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Price must be greater than 0',
          path: ['price'],
        });
      }
    }
  });

export const projectWizardInputSchema = z
  .object({
    id: pgUuidSchema('Invalid project ID').optional().nullable(),
    name: z
      .string()
      .trim()
      .min(2, 'Project name must be at least 2 characters')
      .max(150, 'Project name is too long'),
    slug: z
      .string()
      .trim()
      .max(160, 'Slug is too long')
      .regex(/^[a-z0-9-]*$/, 'Slug may only contain lowercase letters, numbers, and hyphens')
      .optional()
      .default(''),
    developer_id: pgUuidSchema('Please select a valid developer'),
    locality_id: z.string().optional().default(''),
    new_locality: projectWizardInlineLocalitySchema.optional().nullable().default(null),
    category: z.enum(PROPERTY_CATEGORY_VALUES).default('Apartment'),
    listing_type: z.enum(['sale', 'rent']).default('sale'),
    status: z.enum(PROJECT_STATUS_VALUES).default('under_construction'),
    rera_no: z
      .string()
      .trim()
      .max(80, 'RERA number is too long')
      .optional()
      .nullable()
      .transform((v) => (v ? v : null)),
    possession_date: z
      .string()
      .trim()
      .max(60)
      .optional()
      .nullable()
      .transform((v) => (v ? v : null)),
    description: z.string().trim().max(8000).optional().nullable(),
    amenities: z.array(z.string().trim().min(1).max(80)).default([]),
    total_floors: z
      .union([z.coerce.number().int().min(0).max(200), z.literal(''), z.null(), z.undefined()])
      .optional()
      .transform((v) => (v === '' || v === undefined || v === null ? null : Number(v))),
    city: z.string().trim().max(80).default('Mumbai'),
    state: z.string().trim().max(80).default('Maharashtra'),
    pincode: z
      .string()
      .trim()
      .max(10)
      .optional()
      .nullable()
      .transform((v) => (v ? v : null)),
    full_address: z.string().trim().max(400).optional().nullable(),
    google_maps_link: z
      .string()
      .optional()
      .nullable()
      .transform((v) => (v && v.trim() !== '' ? v.trim() : null)),
    map_lat: optionalFiniteNumber(-90, 90, 'Latitude'),
    map_lng: optionalFiniteNumber(-180, 180, 'Longitude'),
    video_url: z
      .string()
      .optional()
      .nullable()
      .transform((v) => (v && v.trim() !== '' ? v.trim() : null)),
    price_min: optionalFiniteNumber(0, 1e12, 'Minimum price'),
    price_max: optionalFiniteNumber(0, 1e12, 'Maximum price'),
    is_featured: z.boolean().default(false),
    sort_order: z.coerce.number().int().min(0).max(9999).default(100),
    is_published: z.boolean().default(false),
    wizard_step: z.coerce.number().int().min(1).max(4).default(1),
    project_media: z.array(projectMediaAttachmentSchema).optional().nullable(),
    configs: z.array(projectConfigInputSchema).optional().nullable(),
    sync_removed_configs: z.boolean().default(false),
  })
  .superRefine((data, ctx) => {
    const hasExistingLocality = pgUuidSchema().safeParse(data.locality_id).success;
    const hasNewLocality = Boolean(
      data.new_locality && data.new_locality.name.trim().length >= 2
    );
    if (!hasExistingLocality && !hasNewLocality) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Please select an existing locality or add a new one.',
        path: ['locality_id'],
      });
    }

    const mapsCheck = validateGoogleMapsUrl(data.google_maps_link);
    if (!mapsCheck.valid) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: mapsCheck.error || 'Invalid Google Maps link.',
        path: ['google_maps_link'],
      });
    }

    const hasLat = data.map_lat !== null && data.map_lat !== undefined;
    const hasLng = data.map_lng !== null && data.map_lng !== undefined;
    if (hasLat !== hasLng) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Provide both Latitude and Longitude, or leave both blank.',
        path: [hasLat ? 'map_lng' : 'map_lat'],
      });
    }

    const videoCheck = validateVideoLinkInput(data.video_url);
    if (!videoCheck.valid) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: videoCheck.error || 'Invalid video link.',
        path: ['video_url'],
      });
    }

    if (
      data.price_min !== null &&
      data.price_max !== null &&
      data.price_max < data.price_min
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Maximum price must be greater than or equal to minimum price.',
        path: ['price_max'],
      });
    }

    // Whenever sync_removed_configs is enabled, require a non-empty configs array
    // so an empty or absent payload cannot accidentally wipe all child listings.
    if (data.sync_removed_configs && (!data.configs || data.configs.length === 0)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Add at least one BHK configuration before syncing or publishing a project.',
        path: ['configs'],
      });
    }
  });

export type ProjectConfigInput = z.input<typeof projectConfigInputSchema>;
export type ProjectWizardInput = z.input<typeof projectWizardInputSchema>;
export type ProjectWizardParsedInput = z.infer<typeof projectWizardInputSchema>;

function hasProvidedKey(obj: unknown, key: string): boolean {
  return (
    obj !== null &&
    obj !== undefined &&
    typeof obj === 'object' &&
    Object.prototype.hasOwnProperty.call(obj, key) &&
    (obj as Record<string, unknown>)[key] !== undefined
  );
}

/**
 * Pure RPC payload builder used by `saveProjectWithConfigsAction` and tests.
 * - Omitted scalar keys on `rawInput` or `rawInput.configs[i]` are omitted from JSON
 *   so SQL `save_project_with_configs` keeps existing database values unchanged on UPDATE.
 * - Absent/null `project_media` or `configs` become `null` so SQL leaves them untouched.
 */
export function buildSaveProjectRpcPayload(
  input: ProjectWizardParsedInput,
  rawInput: Record<string, unknown>,
  options: {
    resolvedSlug?: string;
    inlineLocalityPayload: Record<string, unknown> | null;
    googleMapsLink: string | null;
    videoUrl: string | null;
  }
) {
  const projectPayload: Record<string, unknown> = {
    name: input.name,
    developer_id: input.developer_id,
    locality_id: options.inlineLocalityPayload ? null : input.locality_id,
  };

  if (hasProvidedKey(rawInput, 'id')) {
    projectPayload.id = input.id ?? null;
  }

  // Only send slug when explicitly provided or generating one for a brand-new project
  if (hasProvidedKey(rawInput, 'slug') && options.resolvedSlug) {
    projectPayload.slug = options.resolvedSlug;
  } else if (!input.id && options.resolvedSlug) {
    projectPayload.slug = options.resolvedSlug;
  }

  const projectOptionalMap: Array<[keyof ProjectWizardParsedInput & string, unknown]> = [
    ['category', input.category],
    ['listing_type', input.listing_type],
    ['status', input.status],
    ['rera_no', input.rera_no],
    ['possession_date', input.possession_date],
    ['description', input.description ?? null],
    ['amenities', input.amenities],
    ['total_floors', input.total_floors],
    ['city', input.city],
    ['state', input.state],
    ['pincode', input.pincode],
    ['full_address', input.full_address ?? null],
    ['google_maps_link', options.googleMapsLink],
    ['map_lat', input.map_lat],
    ['map_lng', input.map_lng],
    ['video_url', options.videoUrl],
    ['price_min', input.price_min],
    ['price_max', input.price_max],
    ['is_featured', input.is_featured],
    ['sort_order', input.sort_order],
    ['is_published', input.is_published],
    ['wizard_step', input.wizard_step],
  ];

  for (const [key, val] of projectOptionalMap) {
    if (hasProvidedKey(rawInput, key)) {
      projectPayload[key] = val;
    }
  }

  // Absent (undefined) or explicit null keeps DB project_media_assets intact;
  // only an explicit array (including []) replaces project media.
  const projectMediaPayload =
    !hasProvidedKey(rawInput, 'project_media') || input.project_media === undefined || input.project_media === null
      ? null
      : input.project_media;

  const rawConfigs = Array.isArray(rawInput.configs) ? rawInput.configs : [];

  // Absent (undefined) or explicit null keeps existing config rows untouched.
  const configsPayload =
    !hasProvidedKey(rawInput, 'configs') || input.configs === undefined || input.configs === null
      ? null
      : input.configs.map((cfg, idx) => {
          const rawCfg = (rawConfigs[idx] ?? {}) as Record<string, unknown>;
          const item: Record<string, unknown> = {};

          if (hasProvidedKey(rawCfg, 'id')) {
            item.id = cfg.id ?? null;
          }
          if (hasProvidedKey(rawCfg, 'slug')) {
            item.slug = cfg.slug ?? null;
          }
          if (hasProvidedKey(rawCfg, 'title')) {
            item.title = cfg.title?.trim() || (cfg.configuration ? `${input.name} - ${cfg.configuration}` : null);
          } else if (!cfg.id && cfg.configuration) {
            item.title = `${input.name} - ${cfg.configuration}`;
          }

          const configOptionalMap: Array<[string, unknown]> = [
            ['configuration', cfg.configuration],
            ['category', cfg.category ?? null],
            ['unit_label', cfg.unit_label ?? null],
            ['carpet_area_sqft', cfg.carpet_area_sqft],
            ['price', cfg.price],
            ['floor', cfg.floor],
            ['furnishing', cfg.furnishing],
            ['parking', cfg.parking],
            ['bathrooms', cfg.bathrooms],
            ['sale_type', cfg.sale_type],
            ['rera_number', cfg.rera_number ?? null],
            ['use_custom_media', cfg.use_custom_media],
            ['sort_order', cfg.sort_order],
            ['media', cfg.media],
          ];

          for (const [key, val] of configOptionalMap) {
            if (hasProvidedKey(rawCfg, key)) {
              item[key] = val;
            }
          }

          if (hasProvidedKey(rawCfg, 'status') && cfg.status !== undefined) {
            item.status = cfg.status === 'available' ? 'published' : cfg.status;
          }

          return item;
        });

  return {
    p_project: projectPayload,
    p_locality: options.inlineLocalityPayload,
    p_project_media: projectMediaPayload,
    p_configs: configsPayload,
    p_sync_removed_configs: input.sync_removed_configs,
  };
}
