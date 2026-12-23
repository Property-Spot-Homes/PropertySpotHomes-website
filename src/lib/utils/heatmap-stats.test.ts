import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  HEATMAP_SEQUENTIAL_COLORS,
  MIN_LISTINGS_FOR_HEATMAP_ASKING,
  MIN_LOCALITIES_FOR_HEATMAP,
  assignSequentialColorBucket,
  buildHeatmapData,
  buildHeatmapLegendBuckets,
  selectLocalityHeatmapRate,
  type RawLocalityHeatmapInput,
} from './heatmap-stats.ts';

describe('selectLocalityHeatmapRate', () => {
  it('prioritizes IGR Registered > Ready Reckoner > Asking Median (>=5 listings)', () => {
    const allThree = selectLocalityHeatmapRate(
      {
        igr: { avgRatePsf: 4920, periodLabel: 'Dec 2025–Nov 2026', isSample: false },
        readyReckoner: { ratePsf: 4050, year: 2026, isSample: false },
        asking: { medianPsf: 5200, listingCount: 12 },
      },
      { isProduction: true }
    );
    assert.equal(allThree?.source, 'IGR Registered');
    assert.equal(allThree?.ratePsf, 4920);

    const rrFallback = selectLocalityHeatmapRate(
      {
        igr: null,
        readyReckoner: { ratePsf: 2640, year: 2026, isSample: false },
        asking: { medianPsf: 3800, listingCount: 8 },
      },
      { isProduction: true }
    );
    assert.equal(rrFallback?.source, 'Ready Reckoner');
    assert.equal(rrFallback?.ratePsf, 2640);

    const askingFallback = selectLocalityHeatmapRate(
      {
        igr: null,
        readyReckoner: null,
        asking: { medianPsf: 5180, listingCount: MIN_LISTINGS_FOR_HEATMAP_ASKING },
      },
      { isProduction: true }
    );
    assert.equal(askingFallback?.source, 'Asking Median (Carpet)');
    assert.equal(askingFallback?.ratePsf, 5180);
  });

  it('rejects asking median with fewer than 5 listings and excludes sample rows in production', () => {
    const thinAsking = selectLocalityHeatmapRate(
      {
        igr: null,
        readyReckoner: null,
        asking: { medianPsf: 5180, listingCount: 4 },
      },
      { isProduction: true }
    );
    assert.equal(thinAsking, null);

    const sampleIgrRealAsking = selectLocalityHeatmapRate(
      {
        igr: { avgRatePsf: 4920, periodLabel: 'Dec 2025–Nov 2026', isSample: true },
        readyReckoner: { ratePsf: 4050, year: 2026, isSample: true },
        asking: { medianPsf: 5100, listingCount: 6 },
      },
      { isProduction: true }
    );
    assert.equal(sampleIgrRealAsking?.source, 'Asking Median (Carpet)');
    assert.equal(sampleIgrRealAsking?.isSample, false);

    const devSample = selectLocalityHeatmapRate(
      {
        igr: { avgRatePsf: 4920, periodLabel: 'Dec 2025–Nov 2026', isSample: true },
        readyReckoner: null,
        asking: null,
      },
      { isProduction: false }
    );
    assert.equal(devSample?.source, 'IGR Registered');
    assert.equal(devSample?.isSample, true);
  });
});

describe('assignSequentialColorBucket & buildHeatmapLegendBuckets', () => {
  it('assigns endpoints and uniform rates cleanly', () => {
    assert.deepEqual(assignSequentialColorBucket(3000, 3000, 9000), {
      bucketIndex: 0,
      color: HEATMAP_SEQUENTIAL_COLORS[0],
    });
    assert.deepEqual(assignSequentialColorBucket(9000, 3000, 9000), {
      bucketIndex: 3,
      color: HEATMAP_SEQUENTIAL_COLORS[3],
    });
    assert.deepEqual(assignSequentialColorBucket(5000, 5000, 5000), {
      bucketIndex: 1,
      color: HEATMAP_SEQUENTIAL_COLORS[1],
    });
    assert.equal(buildHeatmapLegendBuckets(3000, 9000).length, 4);
    assert.equal(buildHeatmapLegendBuckets(5000, 5000).length, 1);
  });
});

describe('buildHeatmapData', () => {
  function makeLoc(
    slug: string,
    tabSlug: string,
    rate: number,
    isSample: boolean,
    lat: number | null = 19.45
  ): RawLocalityHeatmapInput {
    return {
      id: `id-${slug}`,
      slug,
      name: slug,
      tabSlug,
      tabName: tabSlug,
      centerLat: lat,
      centerLng: lat !== null ? 72.81 : null,
      igr: { avgRatePsf: rate, periodLabel: 'Dec 2025–Nov 2026', isSample },
      readyReckoner: null,
      asking: null,
    };
  }

  it('hides card in production when fewer than 3 localities have non-sample values', () => {
    assert.equal(MIN_LOCALITIES_FOR_HEATMAP, 3);
    const inputs: RawLocalityHeatmapInput[] = [
      makeLoc('virar-west', 'virar', 4920, false),
      makeLoc('virar-east', 'virar', 4360, false),
      makeLoc('vasai-west', 'vasai', 6280, true), // sample -> excluded in prod
      makeLoc('no-coords', 'palghar', 3300, false, null), // missing coords -> skipped
    ];

    const prod = buildHeatmapData(inputs, { isProduction: true, activeTabSlug: 'virar' });
    assert.equal(prod.markers.length, 2);
    assert.equal(prod.hasEnoughData, false);
    assert.equal(prod.markers.every((m) => m.isActive), true);

    const dev = buildHeatmapData(inputs, { isProduction: false, activeTabSlug: 'virar' });
    assert.equal(dev.markers.length, 3);
    assert.equal(dev.hasEnoughData, true);
    assert.equal(dev.isSample, true);
  });
});
