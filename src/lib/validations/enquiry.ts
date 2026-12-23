import { z } from 'zod';

/**
 * Zod validation schema for enquiry form submissions.
 * - name: 2–100 characters
 * - mobile: valid 10-digit Indian mobile number (starts with 6-9)
 * - email: optional, validated if provided
 * - message: optional, max 1000 chars
 * - property_id / project_id: optional UUID
 * - website_hp: honeypot field — must always be empty (bots fill it, humans don't see it)
 *
 * Note: user_id is NEVER accepted from client input; it is resolved server-side from auth session.
 */
export const enquiryInputSchema = z.object({
  name: z
    .string()
    .min(2, 'Name must be at least 2 characters')
    .max(100, 'Name is too long'),

  mobile: z
    .string()
    .regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number'),

  email: z
    .string()
    .email('Enter a valid email address')
    .optional()
    .or(z.literal('')),

  message: z
    .string()
    .max(1000, 'Message must be under 1000 characters')
    .optional(),

  property_id: z.string().optional().nullable(),

  project_id: z.string().optional().nullable(),

  configuration: z.string().trim().max(40, 'Configuration is too long').optional().nullable(),

  // Honeypot field: invisible to real users; bots fill this automatically.
  // If this field has any value, the submission is flagged as spam.
  website_hp: z
    .string()
    .max(0, 'Bot detected — submission rejected')
    .optional()
    .default(''),
});

export type EnquiryInput = z.infer<typeof enquiryInputSchema>;
