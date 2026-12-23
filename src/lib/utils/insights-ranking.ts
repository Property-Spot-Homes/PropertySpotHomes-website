export type ProjectStatusType = 'new_launch' | 'under_construction' | 'ready_to_move';

export interface ProjectPriceRangeResult {
  minPrice: number | null;
  maxPrice: number | null;
  source: 'listings' | 'manual' | 'none';
}

export interface ProjectInputForRanking {
  id: string;
  name: string;
  slug: string;
  developerId: string | null;
  localitySlug: string;
  localityName: string;
  status: ProjectStatusType;
  reraNo: string | null;
  isFeatured: boolean;
  sortOrder: number;
  isSample: boolean;
  manualPriceMin: number | null;
  manualPriceMax: number | null;
  listingPrices: number[];
}

export interface RankedProject {
  id: string;
  name: string;
  slug: string;
  developerId: string | null;
  localitySlug: string;
  localityName: string;
  status: ProjectStatusType;
  reraNo: string | null;
  isFeatured: boolean;
  sortOrder: number;
  linkedListingCount: number;
  minPrice: number | null;
  maxPrice: number | null;
  priceSource: 'listings' | 'manual' | 'none';
  isSample: boolean;
}

export interface DeveloperInputForRanking {
  id: string;
  name: string;
  slug: string;
  logoUrl: string | null;
  establishedYear: number | null;
  website: string | null;
  isFeatured: boolean;
  isSample: boolean;
}

export interface RankedDeveloper {
  id: string;
  name: string;
  slug: string;
  logoUrl: string | null;
  establishedYear: number | null;
  yearsExperience: number | null;
  website: string | null;
  projectCount: number;
  minPrice: number | null;
  maxPrice: number | null;
  isFeatured: boolean;
  isSample: boolean;
}

/**
 * Computes years of experience dynamically from established_year at query time.
 */
export function computeYearsExperience(
  establishedYear: number | null | undefined,
  currentYear: number = new Date().getUTCFullYear()
): number | null {
  if (
    typeof establishedYear !== 'number' ||
    !Number.isFinite(establishedYear) ||
    establishedYear < 1900 ||
    establishedYear > currentYear
  ) {
    return null;
  }
  return Math.max(0, currentYear - Math.floor(establishedYear));
}

/**
 * Prefers min/max of linked published sale listings; falls back to manual price bounds.
 */
export function resolveProjectPriceRange(params: {
  manualMin: number | null | undefined;
  manualMax: number | null | undefined;
  listingPrices: readonly number[];
}): ProjectPriceRangeResult {
  const validListings = params.listingPrices.filter(
    (p) => typeof p === 'number' && Number.isFinite(p) && p > 0
  );

  if (validListings.length > 0) {
    return {
      minPrice: Math.min(...validListings),
      maxPrice: Math.max(...validListings),
      source: 'listings',
    };
  }

  const mMin =
    typeof params.manualMin === 'number' && Number.isFinite(params.manualMin) && params.manualMin > 0
      ? params.manualMin
      : null;
  const mMax =
    typeof params.manualMax === 'number' && Number.isFinite(params.manualMax) && params.manualMax > 0
      ? params.manualMax
      : null;

  if (mMin !== null || mMax !== null) {
    return {
      minPrice: mMin ?? mMax,
      maxPrice: mMax ?? mMin,
      source: 'manual',
    };
  }

  return { minPrice: null, maxPrice: null, source: 'none' };
}

/**
 * Ranks published projects in a parent area:
 * 1. is_featured (true first)
 * 2. sort_order (ascending)
 * 3. number of linked published listings (descending)
 * 4. name (alphabetical tie-breaker)
 */
export function rankProjectsForArea(
  projects: readonly ProjectInputForRanking[]
): RankedProject[] {
  const mapped: RankedProject[] = projects.map((proj) => {
    const validListings = proj.listingPrices.filter(
      (p) => typeof p === 'number' && Number.isFinite(p) && p > 0
    );
    const resolved = resolveProjectPriceRange({
      manualMin: proj.manualPriceMin,
      manualMax: proj.manualPriceMax,
      listingPrices: validListings,
    });

    return {
      id: proj.id,
      name: proj.name,
      slug: proj.slug,
      developerId: proj.developerId,
      localitySlug: proj.localitySlug,
      localityName: proj.localityName,
      status: proj.status,
      reraNo: proj.reraNo,
      isFeatured: proj.isFeatured,
      sortOrder: proj.sortOrder,
      linkedListingCount: validListings.length,
      minPrice: resolved.minPrice,
      maxPrice: resolved.maxPrice,
      priceSource: resolved.source,
      isSample: proj.isSample,
    };
  });

  return mapped.sort((a, b) => {
    if (a.isFeatured !== b.isFeatured) return a.isFeatured ? -1 : 1;
    if (a.sortOrder !== b.sortOrder) return a.sortOrder - b.sortOrder;
    if (a.linkedListingCount !== b.linkedListingCount) {
      return b.linkedListingCount - a.linkedListingCount;
    }
    return a.name.localeCompare(b.name);
  });
}

/**
 * Ranks published developers by number of published projects in the selected area:
 * 1. projectCount (descending)
 * 2. is_featured (true breaks ties)
 * 3. yearsExperience (descending)
 * 4. name (alphabetical)
 */
export function rankDevelopersForArea(
  developers: readonly DeveloperInputForRanking[],
  rankedProjectsInArea: readonly RankedProject[],
  currentYear: number = new Date().getUTCFullYear()
): RankedDeveloper[] {
  const projectsByDev = new Map<string, RankedProject[]>();
  for (const proj of rankedProjectsInArea) {
    if (!proj.developerId) continue;
    const list = projectsByDev.get(proj.developerId) ?? [];
    list.push(proj);
    projectsByDev.set(proj.developerId, list);
  }

  const results: RankedDeveloper[] = [];

  for (const dev of developers) {
    const devProjects = projectsByDev.get(dev.id) ?? [];
    if (devProjects.length === 0) continue;

    const mins = devProjects
      .map((p) => p.minPrice)
      .filter((v): v is number => typeof v === 'number' && Number.isFinite(v) && v > 0);
    const maxs = devProjects
      .map((p) => p.maxPrice)
      .filter((v): v is number => typeof v === 'number' && Number.isFinite(v) && v > 0);

    results.push({
      id: dev.id,
      name: dev.name,
      slug: dev.slug,
      logoUrl: dev.logoUrl,
      establishedYear: dev.establishedYear,
      yearsExperience: computeYearsExperience(dev.establishedYear, currentYear),
      website: dev.website,
      projectCount: devProjects.length,
      minPrice: mins.length > 0 ? Math.min(...mins) : null,
      maxPrice: maxs.length > 0 ? Math.max(...maxs) : null,
      isFeatured: dev.isFeatured,
      isSample: dev.isSample || devProjects.some((p) => p.isSample),
    });
  }

  return results.sort((a, b) => {
    if (a.projectCount !== b.projectCount) return b.projectCount - a.projectCount;
    if (a.isFeatured !== b.isFeatured) return a.isFeatured ? -1 : 1;
    const expA = a.yearsExperience ?? -1;
    const expB = b.yearsExperience ?? -1;
    if (expA !== expB) return expB - expA;
    return a.name.localeCompare(b.name);
  });
}
