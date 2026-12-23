/**
 * Global media naming utility for Cloudflare R2 uploads.
 * Produces meaningful, consistently formatted filenames.
 *
 * Convention: {entity-slug}-{media-category}-{sequence}-{random4}.{ext}
 *
 * Examples:
 *   sea-breeze-image-01-ab3x.webp
 *   sea-breeze-floor-plan-01-cd8z.pdf
 *   andheri-west-cover-01-ef2w.webp
 */

export type MediaCategory =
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

export type EntityType =
  | 'property'
  | 'project'
  | 'locality'
  | 'developer'
  | 'homepage'
  | 'blog'
  | 'social-media'
  | 'about-us'
  | 'general';

/**
 * Generate a random alphanumeric string (default 4 chars) without external packages.
 */
function generateRandomSuffix(length = 4): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID().replace(/-/g, '').slice(0, length);
  }
  return Math.random().toString(36).substring(2, 2 + length);
}

/**
 * Slugify a string: lowercase, replace spaces and special chars with hyphens.
 */
export function slugify(str: string): string {
  return str
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * Zero-pad a sequence number: 1 -> '01', 12 -> '12'
 */
export function padSequence(n: number): string {
  return String(n).padStart(2, '0');
}

/**
 * Generate a full R2 object key (path + filename).
 */
export function generateMediaKey(
  entityType: EntityType,
  entitySlug: string,
  mediaCategory: MediaCategory,
  sequence: number,
  extension: string
): string {
  const id = generateRandomSuffix(4);
  const slug = slugify(entitySlug) || 'asset';
  const seq = padSequence(sequence);
  const cleanExt = extension.replace(/^\./, '').toLowerCase();
  const filename = `${slug}-${mediaCategory}-${seq}-${id}.${cleanExt}`;

  const prefixMap: Record<EntityType, string> = {
    property: `properties/${slug}/images`,
    project: `projects/${slug}/media`,
    locality: `localities/${slug}/cover`,
    developer: `developers/${slug}/logo`,
    homepage: `homepage/hero`,
    blog: `blog/${slug}/cover`,
    'social-media': `social-media/${slug}`,
    'about-us': `about-us/gallery`,
    general: `general/${slug}`,
  };

  const prefix = prefixMap[entityType] ?? `general/${slug}`;
  return `${prefix}/${filename}`;
}

/**
 * Generate a full R2 object key specifically for property assets.
 * Maps category to appropriate subfolder (images, floor-plans, documents, videos).
 */
export function generatePropertyMediaKey(
  propertySlug: string,
  mediaCategory: 'image' | 'gallery' | 'floor-plan' | 'brochure' | 'video',
  sequence: number,
  extension: string
): string {
  const id = generateRandomSuffix(4);
  const slug = slugify(propertySlug) || 'property';
  const seq = padSequence(sequence);
  const cleanExt = extension.replace(/^\./, '').toLowerCase();

  const subfolderMap: Record<string, string> = {
    image: 'images',
    gallery: 'images',
    'floor-plan': 'floor-plans',
    floor_plan: 'floor-plans',
    brochure: 'documents',
    video: 'videos',
  };

  const subfolder = subfolderMap[mediaCategory] ?? 'images';
  const filename = `${slug}-${mediaCategory}-${seq}-${id}.${cleanExt}`;
  return `properties/${slug}/${subfolder}/${filename}`;
}

/**
 * Generate a full R2 object key specifically for project assets.
 */
export function generateProjectMediaKey(
  projectSlug: string,
  mediaCategory: MediaCategory,
  sequence: number,
  extension: string
): string {
  const id = generateRandomSuffix(4);
  const slug = slugify(projectSlug) || 'project';
  const seq = padSequence(sequence);
  const cleanExt = extension.replace(/^\./, '').toLowerCase();

  const subfolderMap: Record<string, string> = {
    cover: 'images',
    exterior: 'images',
    interior: 'images',
    amenities: 'images',
    locality: 'images',
    image: 'images',
    gallery: 'images',
    thumbnail: 'thumbnails',
    brochure: 'documents',
    video: 'videos',
  };

  const subfolder = subfolderMap[mediaCategory] ?? 'images';
  const filename = `${slug}-${mediaCategory}-${seq}-${id}.${cleanExt}`;
  return `projects/${slug}/${subfolder}/${filename}`;
}

/**
 * Derive a thumbnail R2 key next to a primary key.
 */
export function deriveThumbnailKey(primaryR2Key: string): string {
  const lastSlash = primaryR2Key.lastIndexOf('/');
  const dir = lastSlash >= 0 ? primaryR2Key.slice(0, lastSlash) : '';
  const base = lastSlash >= 0 ? primaryR2Key.slice(lastSlash + 1) : primaryR2Key;
  const stem = base.replace(/\.[^.]+$/, '');
  return dir ? `${dir}/thumbs/${stem}-thumb.webp` : `thumbs/${stem}-thumb.webp`;
}

/**
 * Extract file extension from filename or MIME type.
 */
export function getExtension(filenameOrMime: string): string {
  if (filenameOrMime.includes('/')) {
    const mimeMap: Record<string, string> = {
      'image/jpeg': 'jpg',
      'image/png': 'png',
      'image/webp': 'webp',
      'image/avif': 'avif',
      'image/gif': 'gif',
      'video/mp4': 'mp4',
      'video/webm': 'webm',
      'video/quicktime': 'mov',
      'application/pdf': 'pdf',
    };
    return mimeMap[filenameOrMime] ?? 'bin';
  }
  return filenameOrMime.split('.').pop()?.toLowerCase() ?? 'bin';
}

