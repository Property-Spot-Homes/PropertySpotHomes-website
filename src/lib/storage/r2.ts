import { S3Client } from '@aws-sdk/client-s3';

let cachedClient: S3Client | null = null;
let cachedCredentialKey = '';

/**
 * Lazily creates and caches the Cloudflare R2 S3Client at request time.
 * Avoids throwing during Next.js build-time route collection when runtime
 * R2 secrets are only injected in the deployed Cloudflare Worker environment.
 */
export function getR2Client(): S3Client {
  const accountId = process.env.R2_ACCOUNT_ID?.trim();
  const accessKeyId = process.env.R2_ACCESS_KEY_ID?.trim();
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY?.trim();

  if (!accountId) throw new Error('R2_ACCOUNT_ID is not set');
  if (!accessKeyId) throw new Error('R2_ACCESS_KEY_ID is not set');
  if (!secretAccessKey) throw new Error('R2_SECRET_ACCESS_KEY is not set');

  const credentialKey = `${accountId}:${accessKeyId}:${secretAccessKey}`;
  if (!cachedClient || cachedCredentialKey !== credentialKey) {
    cachedClient = new S3Client({
      region: 'auto',
      endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
      credentials: {
        accessKeyId,
        secretAccessKey,
      },
    });
    cachedCredentialKey = credentialKey;
  }

  return cachedClient;
}

export function getR2Bucket(): string {
  return process.env.R2_BUCKET_NAME?.trim() || 'propertyspothomes-media';
}

export function getR2PublicUrl(): string {
  return process.env.NEXT_PUBLIC_R2_PUBLIC_URL?.trim() || '';
}
