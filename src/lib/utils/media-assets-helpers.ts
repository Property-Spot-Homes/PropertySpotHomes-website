import type { MediaAssetKind } from './effective-media.ts';

export const ALLOWED_UPLOAD_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/avif',
  'application/pdf',
  'video/mp4',
  'video/webm',
  'video/quicktime',
] as const;

export type AllowedUploadMimeType = (typeof ALLOWED_UPLOAD_MIME_TYPES)[number];

export const MIME_TO_KIND: Record<AllowedUploadMimeType, MediaAssetKind> = {
  'image/jpeg': 'image',
  'image/png': 'image',
  'image/webp': 'image',
  'image/avif': 'image',
  'application/pdf': 'document',
  'video/mp4': 'video',
  'video/webm': 'video',
  'video/quicktime': 'video',
};

export const MIME_TO_EXTENSION: Record<AllowedUploadMimeType, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/avif': 'avif',
  'application/pdf': 'pdf',
  'video/mp4': 'mp4',
  'video/webm': 'webm',
  'video/quicktime': 'mov',
};

export const MAX_IMAGE_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB
export const MAX_DOCUMENT_UPLOAD_BYTES = 25 * 1024 * 1024; // 25 MB
export const MAX_VIDEO_UPLOAD_BYTES = 100 * 1024 * 1024; // 100 MB (server-enforced cap)

const SHA256_REGEX = /^[0-9a-f]{64}$/;

export function sanitizeSha256Hint(raw?: string | null): string | null {
  if (!raw) return null;
  const normalized = raw.trim().toLowerCase();
  return SHA256_REGEX.test(normalized) ? normalized : null;
}

export interface SignedUploadValidation {
  ok: boolean;
  kind?: MediaAssetKind;
  extension?: string;
  maxBytes?: number;
  error?: string;
}

export function validateUploadMimeAndSize(
  contentType: string,
  sizeBytes: number
): SignedUploadValidation {
  if (!(contentType in MIME_TO_KIND)) {
    return {
      ok: false,
      error: `Unsupported content type "${contentType}". Allowed: JPEG, PNG, WebP, AVIF, PDF, MP4, WebM, MOV.`,
    };
  }

  const typedMime = contentType as AllowedUploadMimeType;
  const kind = MIME_TO_KIND[typedMime];
  const extension = MIME_TO_EXTENSION[typedMime];
  const maxBytes =
    kind === 'video'
      ? MAX_VIDEO_UPLOAD_BYTES
      : kind === 'document'
      ? MAX_DOCUMENT_UPLOAD_BYTES
      : MAX_IMAGE_UPLOAD_BYTES;

  if (!Number.isFinite(sizeBytes) || sizeBytes <= 0) {
    return { ok: false, error: 'File size must be greater than 0 bytes.' };
  }

  if (sizeBytes > maxBytes) {
    const maxMB = Math.round(maxBytes / (1024 * 1024));
    return {
      ok: false,
      kind,
      maxBytes,
      error: `File too large for ${kind} upload. Maximum allowed size is ${maxMB} MB.`,
    };
  }

  return { ok: true, kind, extension, maxBytes };
}

/**
 * Pure gate deciding whether an R2 object may be deleted based on reference count.
 */
export function shouldDeleteR2Object(refCount: number): boolean {
  return Number.isFinite(refCount) && refCount <= 0;
}
