import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  buildAuthQueryHref,
  redactPropertyForPublicApi,
} from './member-gate.ts';

describe('member-gate helpers', () => {
  it('builds auth query URLs preserving existing search filters', () => {
    assert.equal(
      buildAuthQueryHref('register', '/projects/deep-sky', '?config=2+BHK'),
      '/projects/deep-sky?config=2+BHK&auth=register'
    );
    assert.equal(
      buildAuthQueryHref('login', '/property/deep-sky-2-bhk', '?auth=register'),
      '/property/deep-sky-2-bhk?auth=login'
    );
    assert.equal(buildAuthQueryHref('register', '', ''), '?auth=register');
  });

  it('keeps public property details while gating only floorPlans when unauthenticated', () => {
    const sample = {
      id: 'prop-1',
      title: 'Deep Sky 2 BHK',
      price: 4500000,
      price_display: '₹ 45 Lakhs',
      carpet_area_sqft: 620,
      floor: 5,
      total_floors: 14,
      amenities: ['Gym', 'Parking'],
      rera_number: 'P99000012345',
      cover_image: 'https://cdn.example.com/cover.jpg',
      images: ['https://cdn.example.com/1.jpg', 'https://cdn.example.com/2.jpg'],
      video_url: 'https://www.youtube.com/watch?v=abc123',
      uploaded_video_url: 'https://cdn.example.com/tour.mp4',
      brochure_url: 'https://cdn.example.com/brochure.pdf',
      full_address: 'Plot 12, Sector 4, Vasai East',
      google_maps_link: 'https://maps.google.com/?q=19.39,72.83',
      map_lat: 19.39,
      map_lng: 72.83,
      effective_media: {
        coverImage: 'https://cdn.example.com/cover.jpg',
        galleryImages: [{ url: 'https://cdn.example.com/1.jpg', category: 'exterior' }],
        brochureUrl: 'https://cdn.example.com/brochure.pdf',
        floorPlans: [{ url: 'https://cdn.example.com/fp.pdf', category: 'floor_plan' }],
      },
    };

    const out = redactPropertyForPublicApi(sample);

    assert.equal(out.price_display, '₹ 45 Lakhs');
    assert.equal(out.brochure_url, 'https://cdn.example.com/brochure.pdf');
    assert.equal(out.full_address, 'Plot 12, Sector 4, Vasai East');
    assert.equal(out.google_maps_link, 'https://maps.google.com/?q=19.39,72.83');
    assert.equal(out.map_lat, 19.39);
    assert.equal(out.map_lng, 72.83);
    assert.equal(out.effective_media.brochureUrl, 'https://cdn.example.com/brochure.pdf');
    assert.deepEqual(out.effective_media.floorPlans, []);
  });
});
