import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { resolveEffectiveMedia, type MediaAttachmentInput } from './effective-media.ts';

const projCover: MediaAttachmentInput = {
  assetId: '00000000-0000-4000-8000-000000000001',
  url: 'https://cdn.example.com/proj-cover.webp',
  thumbnailUrl: 'https://cdn.example.com/proj-cover-thumb.webp',
  kind: 'image',
  category: 'cover',
  sortOrder: 0,
};

const projExterior: MediaAttachmentInput = {
  assetId: '00000000-0000-4000-8000-000000000002',
  url: 'https://cdn.example.com/proj-exterior.webp',
  thumbnailUrl: 'https://cdn.example.com/proj-exterior-thumb.webp',
  kind: 'image',
  category: 'exterior',
  sortOrder: 1,
};

const projAmenity: MediaAttachmentInput = {
  assetId: '00000000-0000-4000-8000-000000000003',
  url: 'https://cdn.example.com/proj-pool.webp',
  kind: 'image',
  category: 'amenities',
  sortOrder: 2,
};

const projBrochure: MediaAttachmentInput = {
  assetId: '00000000-0000-4000-8000-000000000004',
  url: 'https://cdn.example.com/proj-brochure.pdf',
  kind: 'document',
  category: 'brochure',
  sortOrder: 0,
};

const projVideo: MediaAttachmentInput = {
  assetId: '00000000-0000-4000-8000-000000000005',
  url: 'https://cdn.example.com/proj-tour.mp4',
  kind: 'video',
  category: 'video',
  sortOrder: 0,
};

const cfgFloorPlan: MediaAttachmentInput = {
  assetId: '00000000-0000-4000-8000-000000000006',
  url: 'https://cdn.example.com/2bhk-floorplan.webp',
  kind: 'image',
  category: 'floor_plan',
  sortOrder: 0,
};

const cfgCustomCover: MediaAttachmentInput = {
  assetId: '00000000-0000-4000-8000-000000000007',
  url: 'https://cdn.example.com/2bhk-custom.webp',
  kind: 'image',
  category: 'cover',
  sortOrder: 0,
};

describe('resolveEffectiveMedia', () => {
  it('inherits project photos, brochure, uploaded video, and video link when useCustomMedia = false while keeping per-config floor plan', () => {
    const resolved = resolveEffectiveMedia({
      project: {
        id: 'proj-1',
        videoUrl: 'https://www.instagram.com/reel/AbCdEf12345/',
        mediaAssets: [projCover, projExterior, projAmenity, projBrochure, projVideo],
      },
      property: {
        id: 'cfg-1',
        useCustomMedia: false,
        mediaAssets: [cfgFloorPlan],
      },
    });

    assert.equal(resolved.photoSource, 'project');
    assert.equal(resolved.coverImage, projCover.url);
    assert.deepEqual(
      resolved.galleryImages.map((g) => g.url),
      [projCover.url, projExterior.url, projAmenity.url]
    );
    assert.equal(resolved.photosByCategory.exterior.length, 1);
    assert.equal(resolved.photosByCategory.amenities.length, 1);
    assert.equal(resolved.floorPlans.length, 1);
    assert.equal(resolved.floorPlans[0].url, cfgFloorPlan.url);
    assert.equal(resolved.brochureUrl, projBrochure.url);
    assert.equal(resolved.uploadedVideoUrl, projVideo.url);
    assert.equal(resolved.videoLink?.platform, 'instagram');
    assert.equal(resolved.videoLink?.embedUrl, 'https://www.instagram.com/reel/AbCdEf12345/embed/');
    assert.equal(resolved.hasAnyVideo, true);
  });

  it('overrides ONLY cover & gallery photos when useCustomMedia = true; still inherits brochure, videos, and keeps floor plan', () => {
    const resolved = resolveEffectiveMedia({
      project: {
        id: 'proj-1',
        videoUrl: 'https://youtu.be/dQw4w9WgXcQ',
        mediaAssets: [projCover, projExterior, projBrochure, projVideo],
      },
      property: {
        id: 'cfg-2',
        useCustomMedia: true,
        mediaAssets: [cfgCustomCover, cfgFloorPlan],
      },
    });

    assert.equal(resolved.photoSource, 'custom_property');
    assert.equal(resolved.coverImage, cfgCustomCover.url);
    assert.deepEqual(resolved.galleryImages.map((g) => g.url), [cfgCustomCover.url]);
    // Brochure & both video types still inherit from project
    assert.equal(resolved.brochureUrl, projBrochure.url);
    assert.equal(resolved.uploadedVideoUrl, projVideo.url);
    assert.equal(resolved.videoLink?.embedUrl, 'https://www.youtube.com/embed/dQw4w9WgXcQ');
    assert.equal(resolved.floorPlans[0].url, cfgFloorPlan.url);
  });

  it('handles projects with NO video at all cleanly', () => {
    const resolved = resolveEffectiveMedia({
      project: {
        id: 'proj-no-video',
        videoUrl: null,
        mediaAssets: [projCover, projBrochure],
      },
      property: {
        id: 'cfg-no-video',
        useCustomMedia: false,
        videoUrl: 'https://should-be-ignored-because-inherited.example.com',
        mediaAssets: [],
      },
    });

    assert.equal(resolved.uploadedVideoUrl, null);
    assert.equal(resolved.videoLink, null);
    assert.equal(resolved.hasAnyVideo, false);
    assert.equal(resolved.brochureUrl, projBrochure.url);
  });

  it('handles link-only and uploaded-video-only combinations', () => {
    const linkOnly = resolveEffectiveMedia({
      project: {
        id: 'p1',
        videoUrl: 'https://vimeo.com/76979871',
        mediaAssets: [projCover],
      },
      property: { id: 'c1', useCustomMedia: false, mediaAssets: [] },
    });
    assert.equal(linkOnly.hasAnyVideo, true);
    assert.equal(linkOnly.uploadedVideoUrl, null);
    assert.equal(linkOnly.videoLink?.platform, 'vimeo');

    const uploadOnly = resolveEffectiveMedia({
      project: {
        id: 'p2',
        videoUrl: null,
        mediaAssets: [projCover, projVideo],
      },
      property: { id: 'c2', useCustomMedia: false, mediaAssets: [] },
    });
    assert.equal(uploadOnly.hasAnyVideo, true);
    assert.equal(uploadOnly.uploadedVideoUrl, projVideo.url);
    assert.equal(uploadOnly.videoLink, null);
  });

  it('resolves legacy standalone listing media cleanly when media_assets join rows are absent', () => {
    const legacy = resolveEffectiveMedia({
      project: null,
      property: {
        id: 'standalone-1',
        videoUrl: 'https://www.loom.com/share/house-tour',
        mediaAssets: [],
        legacyCoverImage: 'https://images.unsplash.com/photo-1',
        legacyImages: [
          'https://images.unsplash.com/photo-1',
          'https://images.unsplash.com/photo-2',
        ],
        legacyMediaRows: [
          { url: 'https://media.propertyspot.in/b.pdf', type: 'document', sort_order: 99 },
          { url: 'https://media.propertyspot.in/tour.mp4', type: 'video', sort_order: 98 },
        ],
      },
    });

    assert.equal(legacy.photoSource, 'legacy');
    assert.equal(legacy.coverImage, 'https://images.unsplash.com/photo-1');
    assert.deepEqual(
      legacy.galleryImages.map((g) => g.url),
      ['https://images.unsplash.com/photo-1', 'https://images.unsplash.com/photo-2']
    );
    assert.equal(legacy.brochureUrl, 'https://media.propertyspot.in/b.pdf');
    assert.equal(legacy.uploadedVideoUrl, 'https://media.propertyspot.in/tour.mp4');
    assert.equal(legacy.videoLink?.platform, 'other');
    assert.equal(legacy.videoLink?.embedUrl, null);
    assert.equal(legacy.hasAnyVideo, true);
  });

  it('allows custom uploaded video on project-linked config when useCustomMedia = true', () => {
    const customVideo = {
      assetId: 'prop-video-1',
      url: 'https://media.propertyspot.in/custom-2bhk-tour.mp4',
      kind: 'video' as const,
      category: 'video' as const,
      sortOrder: 0,
    };

    const withCustom = resolveEffectiveMedia({
      project: {
        id: 'p1',
        videoUrl: null,
        mediaAssets: [projCover, projVideo],
      },
      property: {
        id: 'c1',
        useCustomMedia: true,
        mediaAssets: [customVideo],
      },
    });
    assert.equal(withCustom.uploadedVideoUrl, customVideo.url);
    assert.equal(withCustom.hasAnyVideo, true);

    const inherited = resolveEffectiveMedia({
      project: {
        id: 'p1',
        videoUrl: null,
        mediaAssets: [projCover, projVideo],
      },
      property: {
        id: 'c1',
        useCustomMedia: false,
        mediaAssets: [customVideo],
      },
    });
    assert.equal(inherited.uploadedVideoUrl, projVideo.url);
  });
});
