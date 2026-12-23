export interface PropertyMediaRowLike {
  url?: string | null;
  type?: string | null;
  sort_order?: number | null;
}

/**
 * Builds an ordered, deduplicated list of all image URLs for a property page
 * from cover_image, property.images, and property_media image rows.
 */
export function buildPropertyGalleryImages(
  coverImage?: string | null,
  images?: Array<string | null | undefined> | null,
  mediaRows?: PropertyMediaRowLike[] | null
): string[] {
  const seen = new Set<string>();
  const result: string[] = [];

  const pushUnique = (raw?: string | null) => {
    const trimmed = typeof raw === 'string' ? raw.trim() : '';
    if (!trimmed || seen.has(trimmed)) return;
    seen.add(trimmed);
    result.push(trimmed);
  };

  pushUnique(coverImage);

  if (Array.isArray(images)) {
    for (const img of images) {
      pushUnique(img);
    }
  }

  if (Array.isArray(mediaRows)) {
    const sortedImages = mediaRows
      .filter((m) => m && m.type === 'image' && typeof m.url === 'string' && m.url.trim() !== '')
      .slice()
      .sort((a, b) => Number(a.sort_order ?? 0) - Number(b.sort_order ?? 0));

    for (const row of sortedImages) {
      pushUnique(row.url);
    }
  }

  return result.length > 0 ? result : ['/placeholder-property.jpg'];
}

const CONFIGURED_IMAGE_HOSTS = new Set([
  'images.unsplash.com',
  'media.propertyspot.in',
  'pub-1751cc21614b49b988e7e8ff17ed11eb.r2.dev',
  'propertyspothomes.com',
  'propertyspot.in',
]);

export function isConfiguredNextImageSrc(src: string): boolean {
  if (!src || src.startsWith('/')) return true;
  try {
    const parsed = new URL(src);
    if (parsed.protocol !== 'https:') return false;
    return (
      CONFIGURED_IMAGE_HOSTS.has(parsed.hostname) ||
      parsed.hostname.endsWith('.r2.dev')
    );
  } catch {
    return false;
  }
}
