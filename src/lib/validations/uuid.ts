import { z } from 'zod';

/**
 * Matches standard 8-4-4-4-12 hexadecimal Postgres UUIDs (including seeded
 * deterministic IDs like a1111111-0000-0000-0000-000000000001 that do not
 * encode RFC 4122 version/variant bits, unlike Zod's strict z.string().uuid()).
 */
export const PG_UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function pgUuidSchema(message = 'Invalid ID') {
  return z.string().regex(PG_UUID_REGEX, message);
}
