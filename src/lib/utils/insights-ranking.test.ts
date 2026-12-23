import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  computeYearsExperience,
  rankDevelopersForArea,
  rankProjectsForArea,
  resolveProjectPriceRange,
  type DeveloperInputForRanking,
  type ProjectInputForRanking,
} from './insights-ranking.ts';

describe('computeYearsExperience', () => {
  it('computes years dynamically from established_year and handles missing/invalid years', () => {
    assert.equal(computeYearsExperience(2004, 2026), 22);
    assert.equal(computeYearsExperience(2026, 2026), 0);
    assert.equal(computeYearsExperience(null, 2026), null);
    assert.equal(computeYearsExperience(2035, 2026), null);
  });
});

describe('resolveProjectPriceRange', () => {
  it('prefers linked published listing prices over manual price_min/price_max', () => {
    const res = resolveProjectPriceRange({
      manualMin: 3_500_000,
      manualMax: 6_000_000,
      listingPrices: [4_200_000, 7_100_000, 5_100_000],
    });
    assert.deepEqual(res, { minPrice: 4_200_000, maxPrice: 7_100_000, source: 'listings' });
  });

  it('falls back to manual prices when no listings exist and handles missing prices', () => {
    assert.deepEqual(
      resolveProjectPriceRange({ manualMin: 3_600_000, manualMax: 6_200_000, listingPrices: [] }),
      { minPrice: 3_600_000, maxPrice: 6_200_000, source: 'manual' }
    );
    assert.deepEqual(
      resolveProjectPriceRange({ manualMin: null, manualMax: 8_000_000, listingPrices: [] }),
      { minPrice: 8_000_000, maxPrice: 8_000_000, source: 'manual' }
    );
    assert.deepEqual(
      resolveProjectPriceRange({ manualMin: null, manualMax: null, listingPrices: [0, -10] }),
      { minPrice: null, maxPrice: null, source: 'none' }
    );
  });
});

describe('rankProjectsForArea & rankDevelopersForArea', () => {
  it('returns empty arrays when there are no projects', () => {
    const projects = rankProjectsForArea([]);
    const devs = rankDevelopersForArea(
      [
        {
          id: 'd1',
          name: 'Builder A',
          slug: 'builder-a',
          logoUrl: null,
          establishedYear: 2005,
          website: null,
          isFeatured: true,
          isSample: false,
        },
      ],
      projects,
      2026
    );
    assert.equal(projects.length, 0);
    assert.equal(devs.length, 0);
  });

  it('handles a single project and computes developer price range and experience', () => {
    const rawProjects: ProjectInputForRanking[] = [
      {
        id: 'p1',
        name: 'Project Alpha',
        slug: 'project-alpha',
        developerId: 'd1',
        localitySlug: 'virar-west',
        localityName: 'Virar West',
        status: 'ready_to_move',
        reraNo: 'P99000012345',
        isFeatured: false,
        sortOrder: 10,
        isSample: false,
        manualPriceMin: 3_400_000,
        manualPriceMax: 5_200_000,
        listingPrices: [3_800_000],
      },
    ];
    const rankedProjects = rankProjectsForArea(rawProjects);
    assert.equal(rankedProjects[0].minPrice, 3_800_000);
    assert.equal(rankedProjects[0].maxPrice, 3_800_000);
    assert.equal(rankedProjects[0].priceSource, 'listings');

    const devs = rankDevelopersForArea(
      [
        {
          id: 'd1',
          name: 'Builder A',
          slug: 'builder-a',
          logoUrl: null,
          establishedYear: 2000,
          website: null,
          isFeatured: false,
          isSample: false,
        },
      ],
      rankedProjects,
      2026
    );
    assert.equal(devs.length, 1);
    assert.equal(devs[0].projectCount, 1);
    assert.equal(devs[0].yearsExperience, 26);
    assert.equal(devs[0].minPrice, 3_800_000);
    assert.equal(devs[0].maxPrice, 3_800_000);
  });

  it('orders projects by is_featured, sort_order, then linked listing count, and breaks developer ties by is_featured', () => {
    const rawProjects: ProjectInputForRanking[] = [
      {
        id: 'p1',
        name: 'Beta Tower',
        slug: 'beta-tower',
        developerId: 'd1',
        localitySlug: 'virar-east',
        localityName: 'Virar East',
        status: 'under_construction',
        reraNo: null,
        isFeatured: false,
        sortOrder: 5,
        isSample: false,
        manualPriceMin: 3_500_000,
        manualPriceMax: 4_800_000,
        listingPrices: [],
      },
      {
        id: 'p2',
        name: 'Gamma Enclave',
        slug: 'gamma-enclave',
        developerId: 'd2',
        localitySlug: 'virar-west',
        localityName: 'Virar West',
        status: 'new_launch',
        reraNo: 'P99000099999',
        isFeatured: true,
        sortOrder: 20,
        isSample: false,
        manualPriceMin: null,
        manualPriceMax: null,
        listingPrices: [4_100_000, 6_500_000],
      },
      {
        id: 'p3',
        name: 'Alpha Heights',
        slug: 'alpha-heights',
        developerId: 'd2',
        localitySlug: 'virar-west',
        localityName: 'Virar West',
        status: 'ready_to_move',
        reraNo: null,
        isFeatured: false,
        sortOrder: 5,
        isSample: false,
        manualPriceMin: null,
        manualPriceMax: null,
        listingPrices: [4_500_000, 5_000_000, 5_500_000],
      },
    ];

    const rankedProjects = rankProjectsForArea(rawProjects);
    // p2 is featured -> 1st; p3 & p1 tie on sortOrder=5, p3 has 3 listings > p1's 0 -> 2nd
    assert.deepEqual(
      rankedProjects.map((p) => p.id),
      ['p2', 'p3', 'p1']
    );

    const rawDevs: DeveloperInputForRanking[] = [
      {
        id: 'd1',
        name: 'Non-Featured Dev',
        slug: 'non-featured-dev',
        logoUrl: null,
        establishedYear: 1995,
        website: null,
        isFeatured: false,
        isSample: false,
      },
      {
        id: 'd2',
        name: 'Featured Dev',
        slug: 'featured-dev',
        logoUrl: null,
        establishedYear: 2010,
        website: null,
        isFeatured: true,
        isSample: false,
      },
      {
        id: 'd3',
        name: 'Tie Featured Test',
        slug: 'tie-featured-test',
        logoUrl: null,
        establishedYear: 2005,
        website: null,
        isFeatured: true,
        isSample: false,
      },
    ];

    // Give d3 1 project as well to test 1-vs-1 tie with d1 broken by is_featured
    const tieProjects = rankProjectsForArea([
      rawProjects[0],
      { ...rawProjects[1], id: 'p4', developerId: 'd3' },
    ]);
    const tiedDevs = rankDevelopersForArea(rawDevs, tieProjects, 2026);
    assert.deepEqual(
      tiedDevs.map((d) => d.id),
      ['d3', 'd1']
    );
  });
});
