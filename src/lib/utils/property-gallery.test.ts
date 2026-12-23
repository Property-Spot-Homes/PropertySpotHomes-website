import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildPropertyGalleryImages,
  isConfiguredNextImageSrc,
} from './property-gallery.ts';

describe('buildPropertyGalleryImages', () => {
  it('preserves 4+ images in order without truncating and deduplicates cover image', () => {
    const urls = buildPropertyGalleryImages(
      'https://cdn.example.com/1.jpg',
      [
        'https://cdn.example.com/1.jpg',
        'https://cdn.example.com/2.jpg',
        'https://cdn.example.com/3.jpg',
        'https://cdn.example.com/4.jpg',
        'https://cdn.example.com/5.jpg',
      ],
      [
        { url: 'https://cdn.example.com/2.jpg', type: 'image', sort_order: 1 },
        { url: 'https://cdn.example.com/6.jpg', type: 'image', sort_order: 5 },
        { url: 'https://cdn.example.com/brochure.pdf', type: 'document', sort_order: 99 },
        { url: 'https://cdn.example.com/tour.mp4', type: 'video', sort_order: 98 },
      ]
    );

    assert.deepEqual(urls, [
      'https://cdn.example.com/1.jpg',
      'https://cdn.example.com/2.jpg',
      'https://cdn.example.com/3.jpg',
      'https://cdn.example.com/4.jpg',
      'https://cdn.example.com/5.jpg',
      'https://cdn.example.com/6.jpg',
    ]);
  });

  it('returns only 1 unique image when cover and images match, and ignores empty entries', () => {
    const urls = buildPropertyGalleryImages(
      'https://cdn.example.com/only.jpg',
      ['', '  ', 'https://cdn.example.com/only.jpg'],
      []
    );
    assert.deepEqual(urls, ['https://cdn.example.com/only.jpg']);
  });

  it('falls back to placeholder when no images are provided', () => {
    assert.deepEqual(buildPropertyGalleryImages('', [], []), ['/placeholder-property.jpg']);
  });

  it('recognizes configured R2/Unsplash hosts and flags unconfigured remote hosts for unoptimized fallback', () => {
    assert.equal(isConfiguredNextImageSrc('/placeholder-property.jpg'), true);
    assert.equal(isConfiguredNextImageSrc('https://media.propertyspot.in/a.jpg'), true);
    assert.equal(isConfiguredNextImageSrc('https://pub-123.r2.dev/a.jpg'), true);
    assert.equal(isConfiguredNextImageSrc('https://images.unsplash.com/photo-1'), true);
    assert.equal(isConfiguredNextImageSrc('https://other-cdn.example.com/a.jpg'), false);
  });
});
