import { parseVideoLink, type ParsedVideoLink } from './video-link.ts';

export type MediaAssetKind = 'image' | 'video' | 'document';

export type ProjectMediaCategory =
  | 'cover'
  | 'exterior'
  | 'interior'
  | 'amenities'
  | 'locality'
  | 'brochure'
  | 'video';

export type PropertyMediaCategory =
  | ProjectMediaCategory
  | 'gallery'
  | 'floor_plan';

export type PhotoGalleryBucket = 'exterior' | 'interior' | 'amenities' | 'locality' | 'other';

export interface MediaAttachmentInput {
  assetId: string;
  url: string;
  thumbnailUrl?: string | null;
  kind: MediaAssetKind;
  category: PropertyMediaCategory;
  sortOrder?: number;
  width?: number | null;
  height?: number | null;
  sizeBytes?: number | null;
}

export interface LegacyMediaRowInput {
  url?: string | null;
  type?: string | null;
  sort_order?: number | null;
}

export interface ResolvedMediaItem {
  assetId: string | null;
  url: string;
  thumbnailUrl: string | null;
  kind: MediaAssetKind;
  category: PropertyMediaCategory;
  sortOrder: number;
  width: number | null;
  height: number | null;
  sizeBytes: number | null;
}

export interface ResolveEffectiveMediaInput {
  project?: {
    id: string;
    coverImage?: string | null;
    videoUrl?: string | null;
    mediaAssets?: MediaAttachmentInput[];
  } | null;
  property: {
    id?: string;
    useCustomMedia?: boolean;
    videoUrl?: string | null;
    mediaAssets?: MediaAttachmentInput[];
    // Legacy fallbacks for existing standalone or pre-migration rows
    legacyCoverImage?: string | null;
    legacyImages?: Array<string | null | undefined>;
    legacyBrochureUrl?: string | null;
    legacyUploadedVideoUrl?: string | null;
    legacyMediaRows?: LegacyMediaRowInput[];
  };
}

export interface EffectivePropertyMedia {
  coverImage: string | null;
  galleryImages: ResolvedMediaItem[];
  photosByCategory: Record<PhotoGalleryBucket, ResolvedMediaItem[]>;
  floorPlans: ResolvedMediaItem[];
  brochureAsset: ResolvedMediaItem | null;
  brochureUrl: string | null;
  uploadedVideoAsset: ResolvedMediaItem | null;
  uploadedVideoUrl: string | null;
  videoLink: ParsedVideoLink | null;
  hasAnyVideo: boolean;
  photoSource: 'project' | 'custom_property' | 'legacy' | 'none';
  sharedMediaSource: 'project' | 'property' | 'legacy' | 'none';
}

const PHOTO_CATEGORIES = new Set<PropertyMediaCategory>([
  'cover',
  'exterior',
  'interior',
  'amenities',
  'locality',
  'gallery',
]);

function toResolvedItem(item: MediaAttachmentInput): ResolvedMediaItem {
  return {
    assetId: item.assetId,
    url: item.url.trim(),
    thumbnailUrl: item.thumbnailUrl?.trim() || null,
    kind: item.kind,
    category: item.category,
    sortOrder: Number(item.sortOrder ?? 0),
    width: item.width ?? null,
    height: item.height ?? null,
    sizeBytes: item.sizeBytes ?? null,
  };
}

function isRealMediaUrl(url?: string | null): url is string {
  const trimmed = typeof url === 'string' ? url.trim() : '';
  return trimmed.length > 0 && trimmed !== '/placeholder-property.jpg';
}

function buildPhotoSelection(
  rawPhotos: ResolvedMediaItem[]
): {
  coverImage: string | null;
  galleryImages: ResolvedMediaItem[];
  photosByCategory: Record<PhotoGalleryBucket, ResolvedMediaItem[]>;
} {
  const sorted = rawPhotos
    .filter((item) => PHOTO_CATEGORIES.has(item.category) && isRealMediaUrl(item.url))
    .slice()
    .sort((a, b) => {
      if (a.category === 'cover' && b.category !== 'cover') return -1;
      if (a.category !== 'cover' && b.category === 'cover') return 1;
      return a.sortOrder - b.sortOrder;
    });

  const seenUrls = new Set<string>();
  const deduped: ResolvedMediaItem[] = [];
  for (const item of sorted) {
    if (seenUrls.has(item.url)) continue;
    seenUrls.add(item.url);
    deduped.push(item);
  }

  const photosByCategory: Record<PhotoGalleryBucket, ResolvedMediaItem[]> = {
    exterior: [],
    interior: [],
    amenities: [],
    locality: [],
    other: [],
  };

  for (const item of deduped) {
    if (item.category === 'exterior') photosByCategory.exterior.push(item);
    else if (item.category === 'interior') photosByCategory.interior.push(item);
    else if (item.category === 'amenities') photosByCategory.amenities.push(item);
    else if (item.category === 'locality') photosByCategory.locality.push(item);
    else if (item.category !== 'cover') photosByCategory.other.push(item);
  }

  return {
    coverImage: deduped[0]?.url ?? null,
    galleryImages: deduped,
    photosByCategory,
  };
}

function buildLegacyPhotos(property: ResolveEffectiveMediaInput['property']): ResolvedMediaItem[] {
  const items: ResolvedMediaItem[] = [];
  let sortIdx = 0;

  const pushLegacyUrl = (url?: string | null, category: PropertyMediaCategory = 'gallery') => {
    if (!isRealMediaUrl(url)) return;
    items.push({
      assetId: null,
      url: url.trim(),
      thumbnailUrl: null,
      kind: 'image',
      category,
      sortOrder: sortIdx++,
      width: null,
      height: null,
      sizeBytes: null,
    });
  };

  pushLegacyUrl(property.legacyCoverImage, 'cover');

  for (const img of property.legacyImages ?? []) {
    pushLegacyUrl(img, sortIdx === 0 ? 'cover' : 'gallery');
  }

  const legacyRows = (property.legacyMediaRows ?? [])
    .filter((row) => row && row.type === 'image' && isRealMediaUrl(row.url))
    .slice()
    .sort((a, b) => Number(a.sort_order ?? 0) - Number(b.sort_order ?? 0));

  for (const row of legacyRows) {
    pushLegacyUrl(row.url, sortIdx === 0 ? 'cover' : 'gallery');
  }

  return items;
}

/**
 * Single source of truth deciding inherited project media vs custom per-configuration media,
 * with clean fallback to legacy `property_media`, `cover_image`, and `images` columns.
 *
 * Rules:
 * - Floor plans are ALWAYS per configuration (`property.mediaAssets` category `'floor_plan'`).
 * - When `project` is present:
 *   - `useCustomMedia = false`: cover & gallery photos inherit from project (`project_media_assets`).
 *   - `useCustomMedia = true`: cover & gallery photos come from configuration (`property_media_assets` or legacy fallback).
 *   - Brochure PDF, uploaded video file, and video link ALWAYS inherit from `project`.
 * - When `project` is absent (standalone resale / rent listing):
 *   - All media resolves from `property.mediaAssets` with legacy fallback.
 * - Video is optional everywhere (neither / link only / uploaded only / both).
 */
export function resolveEffectiveMedia(
  input: ResolveEffectiveMediaInput
): EffectivePropertyMedia {
  const { project, property } = input;
  const propertyResolved = (property.mediaAssets ?? []).map(toResolvedItem);
  const projectResolved = (project?.mediaAssets ?? []).map(toResolvedItem);

  const floorPlans = propertyResolved
    .filter((item) => item.category === 'floor_plan' && isRealMediaUrl(item.url))
    .sort((a, b) => a.sortOrder - b.sortOrder);

  // Standalone listing
  if (!project) {
    const assetPhotos = propertyResolved.filter((m) => PHOTO_CATEGORIES.has(m.category));
    const useLegacyPhotos = assetPhotos.length === 0;
    const rawPhotos = useLegacyPhotos ? buildLegacyPhotos(property) : assetPhotos;
    const photoResult = buildPhotoSelection(rawPhotos);

    const brochureAsset =
      propertyResolved
        .filter((m) => m.category === 'brochure' && isRealMediaUrl(m.url))
        .sort((a, b) => a.sortOrder - b.sortOrder)[0] ?? null;

    const legacyBrochureRow = (property.legacyMediaRows ?? []).find(
      (r) => r && r.type === 'document' && isRealMediaUrl(r.url)
    );
    const brochureUrl =
      brochureAsset?.url ??
      (isRealMediaUrl(property.legacyBrochureUrl)
        ? property.legacyBrochureUrl.trim()
        : isRealMediaUrl(legacyBrochureRow?.url)
        ? legacyBrochureRow!.url!.trim()
        : null);

    const uploadedVideoAsset =
      propertyResolved
        .filter((m) => m.category === 'video' && isRealMediaUrl(m.url))
        .sort((a, b) => a.sortOrder - b.sortOrder)[0] ?? null;

    const legacyVideoRow = (property.legacyMediaRows ?? []).find(
      (r) => r && r.type === 'video' && isRealMediaUrl(r.url)
    );
    const uploadedVideoUrl =
      uploadedVideoAsset?.url ??
      (isRealMediaUrl(property.legacyUploadedVideoUrl)
        ? property.legacyUploadedVideoUrl.trim()
        : isRealMediaUrl(legacyVideoRow?.url)
        ? legacyVideoRow!.url!.trim()
        : null);

    const videoLink = parseVideoLink(property.videoUrl);
    const hasAnyVideo = Boolean(uploadedVideoUrl || videoLink);

    return {
      ...photoResult,
      floorPlans,
      brochureAsset,
      brochureUrl,
      uploadedVideoAsset,
      uploadedVideoUrl,
      videoLink,
      hasAnyVideo,
      photoSource:
        photoResult.galleryImages.length === 0
          ? 'none'
          : useLegacyPhotos
          ? 'legacy'
          : 'custom_property',
      sharedMediaSource:
        brochureAsset || uploadedVideoAsset
          ? 'property'
          : brochureUrl || uploadedVideoUrl || videoLink
          ? 'legacy'
          : 'none',
    };
  }

  // Project-linked configuration
  const useCustomPhotos = Boolean(property.useCustomMedia);
  let photoSource: EffectivePropertyMedia['photoSource'] = 'project';
  let photoCandidates: ResolvedMediaItem[] = [];

  if (useCustomPhotos) {
    const customPhotos = propertyResolved.filter((m) => PHOTO_CATEGORIES.has(m.category));
    if (customPhotos.length > 0) {
      photoCandidates = customPhotos;
      photoSource = 'custom_property';
    } else {
      const legacyCustomPhotos = buildLegacyPhotos(property);
      if (legacyCustomPhotos.length > 0) {
        photoCandidates = legacyCustomPhotos;
        photoSource = 'legacy';
      } else {
        // Custom toggle is ON, fallback only to project photos if zero custom photos exist
        photoCandidates = projectResolved.filter((m) => PHOTO_CATEGORIES.has(m.category));
        photoSource = photoCandidates.length > 0 ? 'project' : 'none';
      }
    }
  } else {
    const projPhotos = projectResolved.filter((m) => PHOTO_CATEGORIES.has(m.category));
    if (projPhotos.length > 0) {
      photoCandidates = projPhotos;
      photoSource = 'project';
    } else if (isRealMediaUrl(project.coverImage)) {
      photoCandidates = [
        {
          assetId: null,
          url: project.coverImage.trim(),
          thumbnailUrl: null,
          kind: 'image',
          category: 'cover',
          sortOrder: 0,
          width: null,
          height: null,
          sizeBytes: null,
        },
      ];
      photoSource = 'project';
    } else {
      const legacyPhotos = buildLegacyPhotos(property);
      photoCandidates = legacyPhotos;
      photoSource = legacyPhotos.length > 0 ? 'legacy' : 'none';
    }
  }

  const photoResult = buildPhotoSelection(photoCandidates);

  // Brochure and video link inherit from the project; uploaded video uses config custom video
  // when `useCustomMedia = true` and a custom video is attached, otherwise inherits project video.
  const brochureAsset =
    projectResolved
      .filter((m) => m.category === 'brochure' && isRealMediaUrl(m.url))
      .sort((a, b) => a.sortOrder - b.sortOrder)[0] ?? null;

  const customUploadedVideoAsset = useCustomPhotos
    ? propertyResolved
        .filter((m) => m.category === 'video' && isRealMediaUrl(m.url))
        .sort((a, b) => a.sortOrder - b.sortOrder)[0] ?? null
    : null;

  const projectUploadedVideoAsset =
    projectResolved
      .filter((m) => m.category === 'video' && isRealMediaUrl(m.url))
      .sort((a, b) => a.sortOrder - b.sortOrder)[0] ?? null;

  const uploadedVideoAsset = customUploadedVideoAsset ?? projectUploadedVideoAsset;

  const videoLink = parseVideoLink(project.videoUrl);
  const uploadedVideoUrl =
    customUploadedVideoAsset?.url ??
    (useCustomPhotos && isRealMediaUrl(property.legacyUploadedVideoUrl)
      ? property.legacyUploadedVideoUrl.trim()
      : null) ??
    projectUploadedVideoAsset?.url ??
    null;
  const brochureUrl = brochureAsset?.url ?? null;
  const hasAnyVideo = Boolean(uploadedVideoUrl || videoLink);

  return {
    ...photoResult,
    floorPlans,
    brochureAsset,
    brochureUrl,
    uploadedVideoAsset,
    uploadedVideoUrl,
    videoLink,
    hasAnyVideo,
    photoSource: photoResult.galleryImages.length === 0 ? 'none' : photoSource,
    sharedMediaSource: brochureUrl || uploadedVideoUrl || videoLink ? 'project' : 'none',
  };
}
