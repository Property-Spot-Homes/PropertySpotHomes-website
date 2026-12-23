import { timingSafeEqual } from 'node:crypto';

/**
 * Constant-time Bearer token check for cron endpoints.
 * Fails closed when `cronSecret` is missing or empty.
 */
export function isAuthorizedCronRequest(
  cronSecret: string | undefined | null,
  authHeader: string | undefined | null
): boolean {
  const secret = typeof cronSecret === 'string' ? cronSecret.trim() : '';
  if (!secret || typeof authHeader !== 'string') {
    return false;
  }
  const expected = `Bearer ${secret}`;
  const actualBuf = Buffer.from(authHeader, 'utf8');
  const expectedBuf = Buffer.from(expected, 'utf8');
  if (actualBuf.length !== expectedBuf.length) {
    return false;
  }
  return timingSafeEqual(actualBuf, expectedBuf);
}
