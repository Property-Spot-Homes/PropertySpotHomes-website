import { registerMediaAsset } from '@/lib/api/media-assets';
import {
  arrayBufferToHex,
  computeTargetDimensions,
  MAX_IMAGE_DIMENSION,
  THUMBNAIL_MAX_DIMENSION,
} from './client-upload-helpers';

export {
  arrayBufferToHex,
  computeTargetDimensions,
  MAX_IMAGE_DIMENSION,
  THUMBNAIL_MAX_DIMENSION,
};

export interface UploadResult {
  publicUrl: string;
  fileKey: string;
  filename: string;
  size: number;
  type: string;
  assetId?: string;
  thumbnailUrl?: string | null;
  thumbnailKey?: string | null;
  width?: number | null;
  height?: number | null;
  deduplicated?: boolean;
  sha256?: string | null;
}

export interface UploadOptions {
  folder?:
    | 'properties'
    | 'projects'
    | 'localities'
    | 'developers'
    | 'brochures'
    | 'homepage'
    | 'blog'
    | 'social-media'
    | 'about-us'
    | 'general';
  propertyId?: string;
  projectId?: string;
  slug?: string;
  entityType?:
    | 'property'
    | 'project'
    | 'locality'
    | 'developer'
    | 'homepage'
    | 'blog'
    | 'social-media'
    | 'about-us'
    | 'general';
  mediaCategory?:
    | 'image'
    | 'gallery'
    | 'floor-plan'
    | 'floor_plan'
    | 'brochure'
    | 'video'
    | 'thumbnail'
    | 'cover'
    | 'hero'
    | 'logo'
    | 'exterior'
    | 'interior'
    | 'amenities'
    | 'locality';
  sequence?: number;
  includeThumbnail?: boolean;
  onProgress?: (percent: number) => void;
}

export async function computeSha256Hex(file: Blob): Promise<string | null> {
  try {
    if (typeof crypto === 'undefined' || !crypto.subtle) return null;
    const buf = await file.arrayBuffer();
    const digest = await crypto.subtle.digest('SHA-256', buf);
    return arrayBufferToHex(digest);
  } catch {
    return null;
  }
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality: number
): Promise<Blob | null> {
  return new Promise((resolve) => {
    try {
      canvas.toBlob((blob) => resolve(blob), mimeType, quality);
    } catch {
      resolve(null);
    }
  });
}

function replaceFileExtension(filename: string, ext: string): string {
  const base = filename.replace(/\.[^.]+$/, '') || 'upload';
  return `${base}.${ext}`;
}

async function loadBrowserImage(file: File): Promise<{
  img: HTMLImageElement;
  cleanup: () => void;
}> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => resolve({ img, cleanup: () => URL.revokeObjectURL(objectUrl) });
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Failed to decode image'));
    };
    img.src = objectUrl;
  });
}

async function encodeCanvasWithWebPFallback(
  img: HTMLImageElement,
  targetWidth: number,
  targetHeight: number,
  baseFilename: string,
  quality = 0.85
): Promise<File | null> {
  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

  // Try WebP first
  const webpBlob = await canvasToBlob(canvas, 'image/webp', quality);
  if (webpBlob && webpBlob.type === 'image/webp' && webpBlob.size > 0) {
    return new File([webpBlob], replaceFileExtension(baseFilename, 'webp'), {
      type: 'image/webp',
    });
  }

  // Fallback to JPEG if WebP encoding is unavailable
  const jpegBlob = await canvasToBlob(canvas, 'image/jpeg', quality);
  if (jpegBlob && jpegBlob.size > 0) {
    return new File([jpegBlob], replaceFileExtension(baseFilename, 'jpg'), {
      type: 'image/jpeg',
    });
  }

  return null;
}

/**
 * Compresses an image file client-side before uploading:
 * - Resizes to max ~1920px on the longest side
 * - Converts to WebP (quality 0.85) with JPEG fallback
 * - Preserves non-images and already-compact files when re-encoding is larger
 */
export async function compressImage(file: File): Promise<File> {
  if (!file.type.startsWith('image/')) return file;

  try {
    const { img, cleanup } = await loadBrowserImage(file);
    try {
      const target = computeTargetDimensions(img.width, img.height, MAX_IMAGE_DIMENSION);
      const needsResize = target.width !== img.width || target.height !== img.height;

      // Skip re-encoding if already WebP/AVIF, within dimensions, and < 500 KB
      if (
        !needsResize &&
        (file.type === 'image/webp' || file.type === 'image/avif') &&
        file.size < 500 * 1024
      ) {
        return file;
      }

      const encoded = await encodeCanvasWithWebPFallback(
        img,
        target.width,
        target.height,
        file.name,
        0.85
      );

      if (!encoded) return file;
      if (!needsResize && encoded.size >= file.size && file.type === 'image/webp') {
        return file;
      }
      return encoded.size < file.size || needsResize || file.type !== 'image/webp'
        ? encoded
        : file;
    } finally {
      cleanup();
    }
  } catch {
    return file;
  }
}

async function prepareImageUploadAssets(
  file: File,
  includeThumbnail: boolean
): Promise<{
  fileToUpload: File;
  thumbnailFile: File | null;
  width: number | null;
  height: number | null;
}> {
  if (!file.type.startsWith('image/')) {
    return { fileToUpload: file, thumbnailFile: null, width: null, height: null };
  }

  try {
    const { img, cleanup } = await loadBrowserImage(file);
    try {
      const mainTarget = computeTargetDimensions(img.width, img.height, MAX_IMAGE_DIMENSION);
      const needsResize = mainTarget.width !== img.width || mainTarget.height !== img.height;

      let fileToUpload = file;
      if (
        needsResize ||
        file.type !== 'image/webp' ||
        file.size >= 500 * 1024
      ) {
        const encoded = await encodeCanvasWithWebPFallback(
          img,
          mainTarget.width,
          mainTarget.height,
          file.name,
          0.85
        );
        if (encoded && (needsResize || encoded.size < file.size || file.type !== 'image/webp')) {
          fileToUpload = encoded;
        }
      }

      let thumbnailFile: File | null = null;
      if (includeThumbnail) {
        const thumbTarget = computeTargetDimensions(
          mainTarget.width,
          mainTarget.height,
          THUMBNAIL_MAX_DIMENSION
        );
        thumbnailFile = await encodeCanvasWithWebPFallback(
          img,
          thumbTarget.width,
          thumbTarget.height,
          `thumb-${file.name}`,
          0.8
        );
      }

      return {
        fileToUpload,
        thumbnailFile,
        width: mainTarget.width,
        height: mainTarget.height,
      };
    } finally {
      cleanup();
    }
  } catch {
    return { fileToUpload: file, thumbnailFile: null, width: null, height: null };
  }
}

function putFileWithProgress(
  uploadUrl: string,
  file: Blob,
  contentType: string,
  onProgress?: (percent: number) => void
): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('PUT', uploadUrl);
    xhr.setRequestHeader('Content-Type', contentType);

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };

    xhr.onload = () => {
      if (xhr.status === 200) {
        resolve();
      } else {
        reject(new Error(`Upload failed with status ${xhr.status}`));
      }
    };

    xhr.onerror = () => reject(new Error('Network error during upload'));
    xhr.send(file);
  });
}

/**
 * Uploads a file directly to Cloudflare R2 via a presigned URL with:
 * - Client-side WebP conversion (~1920px max) + JPEG fallback & ~480px thumbnail
 * - Client-side SHA-256 hash dedupe against `media_assets`
 * - Automatic `media_assets` registration for reference-counted storage GC
 */
export async function uploadFileToR2(
  file: File,
  options: UploadOptions
): Promise<UploadResult> {
  const { folder, propertyId, projectId, onProgress } = options;
  const shouldGenerateThumb = options.includeThumbnail ?? file.type.startsWith('image/');

  // Step 1: Compress / resize image & build ~480px thumbnail
  const { fileToUpload, thumbnailFile, width, height } = await prepareImageUploadAssets(
    file,
    shouldGenerateThumb
  );

  // Step 2: Compute SHA-256 hash of final payload for deduplication
  const sha256 = await computeSha256Hex(fileToUpload);

  // Step 3: Request presigned URL (or deduplicated existing asset)
  const signedRes = await fetch('/api/admin/upload/signed-url', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      filename: fileToUpload.name,
      contentType: fileToUpload.type,
      size: fileToUpload.size,
      folder: folder || 'properties',
      propertyId,
      projectId,
      slug: options.slug,
      entityType: options.entityType,
      mediaCategory: options.mediaCategory,
      sequence: options.sequence,
      sha256: sha256 ?? undefined,
      includeThumbnail: Boolean(thumbnailFile),
    }),
  });

  if (!signedRes.ok) {
    const err = await signedRes.json().catch(() => ({}));
    throw new Error(err.error || `Failed to get upload URL (${signedRes.status})`);
  }

  const signedData = await signedRes.json();

  if (signedData.deduplicated && signedData.asset) {
    onProgress?.(100);
    return {
      publicUrl: signedData.publicUrl,
      fileKey: signedData.fileKey,
      filename: fileToUpload.name,
      size: signedData.asset.size_bytes ?? fileToUpload.size,
      type: signedData.asset.mime_type ?? fileToUpload.type,
      assetId: signedData.asset.id,
      thumbnailUrl: signedData.thumbnailPublicUrl ?? signedData.asset.thumbnail_url ?? null,
      thumbnailKey: signedData.thumbnailKey ?? signedData.asset.thumbnail_r2_key ?? null,
      width: signedData.asset.width ?? width,
      height: signedData.asset.height ?? height,
      deduplicated: true,
      sha256,
    };
  }

  const {
    uploadUrl,
    fileKey,
    publicUrl,
    thumbnailUploadUrl,
    thumbnailKey,
    thumbnailPublicUrl,
  } = signedData;

  // Step 4: PUT primary binary (and optional thumbnail) directly to R2
  await putFileWithProgress(uploadUrl, fileToUpload, fileToUpload.type, onProgress);

  let finalThumbUrl: string | null = null;
  let finalThumbKey: string | null = null;
  if (thumbnailUploadUrl && thumbnailFile && thumbnailPublicUrl && thumbnailKey) {
    try {
      await putFileWithProgress(thumbnailUploadUrl, thumbnailFile, thumbnailFile.type);
      finalThumbUrl = thumbnailPublicUrl;
      finalThumbKey = thumbnailKey;
    } catch {
      // Non-fatal: main asset uploaded cleanly even if thumbnail upload fails
      finalThumbUrl = null;
      finalThumbKey = null;
    }
  }

  // Step 5: Register uploaded asset in `media_assets`
  let assetId: string | undefined;
  let deduplicated = false;
  let finalPublicUrl = publicUrl as string;
  let finalFileKey = fileKey as string;
  try {
    const reg = await registerMediaAsset({
      r2Key: fileKey,
      publicUrl,
      thumbnailR2Key: finalThumbKey,
      thumbnailUrl: finalThumbUrl,
      mimeType: fileToUpload.type,
      width,
      height,
      sizeBytes: fileToUpload.size,
      sha256,
    });
    if (reg.success && reg.asset) {
      assetId = reg.asset.id;
      deduplicated = Boolean(reg.deduplicated);
      finalPublicUrl = reg.asset.public_url;
      finalFileKey = reg.asset.r2_key;
      finalThumbUrl = reg.asset.thumbnail_url ?? finalThumbUrl;
      finalThumbKey = reg.asset.thumbnail_r2_key ?? finalThumbKey;
    }
  } catch {
    // Keep upload successful for legacy callers even if media_assets registration fails
  }

  return {
    publicUrl: finalPublicUrl,
    fileKey: finalFileKey,
    filename: fileToUpload.name,
    size: fileToUpload.size,
    type: fileToUpload.type,
    assetId,
    thumbnailUrl: finalThumbUrl,
    thumbnailKey: finalThumbKey,
    width,
    height,
    deduplicated,
    sha256,
  };
}

/**
 * Deletes an uploaded media asset / R2 file via the admin delete API.
 * Only deletes from `media_assets` (and its SHA-256 hash) + R2 when refCount === 0.
 */
export async function deleteFileFromR2(
  target: string | { fileKey?: string; assetId?: string }
): Promise<void> {
  const payload = typeof target === 'string' ? { fileKey: target } : target;
  if (!payload.fileKey && !payload.assetId) return;

  const res = await fetch('/api/admin/upload/delete', {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || `Delete failed (${res.status})`);
  }
}

/**
 * Derives the R2 fileKey from a full public URL.
 */
export function extractFileKey(publicUrl: string, r2PublicUrl: string): string {
  const base = r2PublicUrl.endsWith('/') ? r2PublicUrl : `${r2PublicUrl}/`;
  return publicUrl.startsWith(base) ? publicUrl.slice(base.length) : publicUrl;
}
