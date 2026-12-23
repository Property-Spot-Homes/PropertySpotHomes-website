import { z } from 'zod';
import type { ProjectStatusType } from '@/lib/utils/insights-ranking';
import { pgUuidSchema } from './uuid.ts';

const optionalUrlSchema = z
  .string()
  .trim()
  .refine(
    (val) => {
      if (!val) return true;
      try {
        const parsed = new URL(val);
        return parsed.protocol === 'http:' || parsed.protocol === 'https:';
      } catch {
        return false;
      }
    },
    { message: 'Must be a valid http:// or https:// URL' }
  );

export const developerInputSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Developer name must be at least 2 characters')
    .max(120, 'Developer name is too long'),
  slug: z
    .string()
    .trim()
    .max(140, 'Slug is too long')
    .regex(/^[a-z0-9-]*$/, 'Slug may only contain lowercase letters, numbers, and hyphens')
    .optional()
    .default(''),
  logo_url: optionalUrlSchema.optional().nullable().default(null),
  established_year: z
    .union([z.coerce.number().int().min(1900, 'Established year must be 1900 or later').max(new Date().getUTCFullYear(), 'Established year cannot be in the future'), z.literal(''), z.null(), z.undefined()])
    .transform((v) => (v === '' || v === undefined ? null : v)),
  website: optionalUrlSchema.optional().nullable().default(null),
  is_featured: z.boolean().default(false),
  is_published: z.boolean().default(false),
});

export type DeveloperInput = z.infer<typeof developerInputSchema>;

const optionalPriceSchema = z
  .union([z.coerce.number().nonnegative('Price cannot be negative'), z.literal(''), z.null(), z.undefined()])
  .transform((v) => (v === '' || v === undefined || v === 0 ? null : v));

export const projectInputSchema = z
  .object({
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
    locality_id: pgUuidSchema('Please select a valid locality'),
    status: z.enum(['new_launch', 'under_construction', 'ready_to_move']),
    rera_no: z
      .string()
      .trim()
      .max(80, 'RERA number is too long')
      .optional()
      .nullable()
      .transform((v) => (v ? v : null)),
    price_min: optionalPriceSchema,
    price_max: optionalPriceSchema,
    possession_date: z
      .string()
      .trim()
      .max(60, 'Possession date is too long')
      .optional()
      .nullable()
      .transform((v) => (v ? v : null)),
    is_featured: z.boolean().default(false),
    sort_order: z.coerce.number().int().min(0, 'Sort order must be 0 or greater').max(9999).default(100),
    is_published: z.boolean().default(false),
  })
  .refine(
    (data) => {
      if (data.price_min !== null && data.price_max !== null) {
        return data.price_max >= data.price_min;
      }
      return true;
    },
    {
      message: 'Maximum price must be greater than or equal to minimum price',
      path: ['price_max'],
    }
  );

export type ProjectInput = z.infer<typeof projectInputSchema>;

export function getProjectReraWarning(
  status: ProjectStatusType,
  reraNo: string | null | undefined
): string | null {
  if (
    (status === 'new_launch' || status === 'under_construction') &&
    (!reraNo || reraNo.trim().length === 0)
  ) {
    return 'RERA registration number is recommended for New Launch and Under Construction projects.';
  }
  return null;
}
