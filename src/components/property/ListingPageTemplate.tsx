'use client';

import * as React from 'react';
import { useSearchParams, useRouter, usePathname } from 'next/navigation';
import { Property, Configuration, ListingType, Locality } from '@/lib/types';
import { PropertyCard } from '@/components/home/PropertyCard';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { useToast } from '@/components/ui/Toast';
import { createSavedSearch } from '@/lib/api/saved-searches';
import {
  CONFIGURATION_VALUES,
  normalizePropertyCategory,
  PROPERTY_CATEGORY_OPTIONS,
} from '@/lib/utils/property-types';
import {
  Filter, X, SlidersHorizontal, ArrowUpDown, Sparkles, Building2,
  ChevronLeft, ChevronRight, Bookmark
} from 'lucide-react';

interface ListingPageTemplateProps {
  title: string;
  subtitle?: string;
  initialListingType?: ListingType;
  initialLocalitySlug?: string;
  initialConfig?: string;
  initialProperties?: Property[];
  totalProperties?: number;
  currentPage?: number;
  totalPages?: number;
  localities?: Locality[];
}

function ListingPageContent({
  title,
  subtitle,
  initialListingType,
  initialLocalitySlug,
  initialConfig,
  initialProperties = [],
  totalProperties = 0,
  currentPage = 1,
  totalPages = 1,
  localities = [],
}: ListingPageTemplateProps) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const { toast } = useToast();
  const [isNavigationPending, startNavigation] = React.useTransition();
  const navigationPendingRef = React.useRef(false);
  const searchParamsKey = searchParams.toString();

  React.useEffect(() => {
    if (!isNavigationPending) navigationPendingRef.current = false;
  }, [isNavigationPending, pathname, searchParamsKey]);

  const navigateTo = (href: string) => {
    const currentHref = searchParamsKey ? `${pathname}?${searchParamsKey}` : pathname;
    if (navigationPendingRef.current || href === currentHref) return;

    navigationPendingRef.current = true;
    window.dispatchEvent(new Event('nav-start'));
    startNavigation(() => router.push(href, { scroll: false }));
  };

  // Read query params from URL
  const paramListingType = (searchParams.get('type') as ListingType) || initialListingType || '';
  const paramQuery = searchParams.get('q') || '';
  const paramConfig = searchParams.get('config') || initialConfig || '';

  // Normalize category/propertyType aliases
  const rawPropertyType = searchParams.get('propertyType') || searchParams.get('category') || '';
  const normalizedPropertyType = React.useMemo(() => {
    return normalizePropertyCategory(rawPropertyType) || rawPropertyType;
  }, [rawPropertyType]);

  const paramPropertyType = normalizedPropertyType;
  const paramPossession = searchParams.get('possession') || '';
  const paramLocality = searchParams.get('locality') || initialLocalitySlug || '';
  const paramSort = (searchParams.get('sort') as any) || 'default';
  const paramCarpet = searchParams.get('carpet') || '';
  const paramFloor = searchParams.get('floor') || '';

  // Local state synced with URL
  const [listingType, setListingType] = React.useState<string>(paramListingType);
  const [searchQuery, setSearchQuery] = React.useState<string>(paramQuery);
  const [selectedLocality, setSelectedLocality] = React.useState<string>(paramLocality);
  const [selectedConfig, setSelectedConfig] = React.useState<string>(paramConfig);
  const [propertyType, setPropertyType] = React.useState<string>(paramPropertyType);
  const [possession, setPossession] = React.useState<string>(paramPossession);

  // Dynamic rental budget logic
  const isRent = (initialListingType === 'rent') || (listingType === 'rent');
  const defaultMaxPrice = isRent ? 150000 : 15000000;
  const paramMaxPrice = searchParams.get('maxPrice') ? Number(searchParams.get('maxPrice')) : defaultMaxPrice;

  const [maxPrice, setMaxPrice] = React.useState<number>(paramMaxPrice);
  const [carpetArea, setCarpetArea] = React.useState<string>(paramCarpet);
  const [floorLevel, setFloorLevel] = React.useState<string>(paramFloor);
  const [sortBy, setSortBy] = React.useState<string>(paramSort);
  const [isSavingSearch, setIsSavingSearch] = React.useState(false);

  const [mobileFiltersOpen, setMobileFiltersOpen] = React.useState(false);

  const configs: Configuration[] = [...CONFIGURATION_VALUES];

  // Helper to push updated search parameters to the URL
  const updateFilters = (updates: Record<string, string | number | null | undefined>) => {
    const params = new URLSearchParams(searchParams.toString());

    // Always reset to page 1 on filter change unless specifically changing page
    if (!('page' in updates)) {
      params.delete('page');
    }

    Object.entries(updates).forEach(([key, value]) => {
      if (value === null || value === undefined || value === '' || value === 'all') {
        params.delete(key);
      } else {
        params.set(key, String(value));
      }
    });

    const query = params.toString();
    navigateTo(query ? `${pathname}?${query}` : pathname);
  };

  const clearAllFilters = () => {
    setListingType(initialListingType || '');
    setSearchQuery('');
    setSelectedLocality(initialLocalitySlug || '');
    setSelectedConfig(initialConfig || '');
    setPropertyType('');
    setPossession('');
    setMaxPrice(isRent ? 150000 : 15000000);
    setCarpetArea('');
    setFloorLevel('');
    setSortBy('default');

    const params = new URLSearchParams();
    if (initialListingType) params.set('type', initialListingType);
    if (initialLocalitySlug) params.set('locality', initialLocalitySlug);
    if (initialConfig) params.set('config', initialConfig);
    const query = params.toString();
    navigateTo(query ? `${pathname}?${query}` : pathname);
  };

  const handlePageChange = (newPage: number) => {
    if (newPage < 1 || newPage > totalPages) return;
    updateFilters({ page: newPage });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const hasActiveFilters = Boolean(
    (listingType && listingType !== initialListingType) ||
    searchQuery ||
    (selectedLocality && selectedLocality !== initialLocalitySlug) ||
    (selectedConfig && selectedConfig !== initialConfig) ||
    propertyType ||
    possession ||
    carpetArea ||
    floorLevel ||
    (isRent ? maxPrice < 150000 : maxPrice < 15000000) ||
    sortBy !== 'default'
  );

  const handleSaveSearch = async () => {
    setIsSavingSearch(true);
    try {
      const activeFilterPayload: Record<string, unknown> = {};
      if (listingType) activeFilterPayload.type = listingType;
      if (searchQuery) activeFilterPayload.q = searchQuery;
      if (selectedLocality) activeFilterPayload.locality = selectedLocality;
      if (selectedConfig) activeFilterPayload.config = selectedConfig;
      if (propertyType) activeFilterPayload.propertyType = propertyType;
      if (possession) activeFilterPayload.possession = possession;
      if (isRent ? maxPrice < 150000 : maxPrice < 15000000) activeFilterPayload.maxPrice = maxPrice;
      if (carpetArea) activeFilterPayload.carpet = carpetArea;
      if (floorLevel) activeFilterPayload.floor = floorLevel;
      if (sortBy !== 'default') activeFilterPayload.sort = sortBy;

      const res = await createSavedSearch(activeFilterPayload);
      if (res.success) {
        toast({
          title: 'Search Saved!',
          description: 'You can quickly access this search preset anytime from your profile.',
          type: 'success',
        });
      } else {
        if (res.error?.includes('sign in')) {
          toast({
            title: 'Sign In Required',
            description: 'Please log in to save your customized search presets.',
            type: 'info',
          });
          const fullQuery = searchParams.toString();
          const targetUrl = fullQuery ? `${pathname}?${fullQuery}` : pathname;
          navigateTo(`/?auth=login&redirect=${encodeURIComponent(targetUrl)}`);
        } else {
          toast({
            title: 'Error Saving Search',
            description: res.error || 'Could not save search preset.',
            type: 'error',
          });
        }
      }
    } catch (err: any) {
      toast({
        title: 'Error',
        description: err.message || 'Failed to save search preset.',
        type: 'error',
      });
    } finally {
      setIsSavingSearch(false);
    }
  };

  return (
    <div className="relative bg-surface min-h-screen py-5 sm:py-8 lg:py-12" aria-busy={isNavigationPending}>
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header Breadcrumb & Title */}
        <div className="mb-5 sm:mb-8">
          <div className="flex items-center gap-1.5 text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-brand-orange mb-1.5 sm:mb-2">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Curated Properties · Western Suburbs Corridor</span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-extrabold font-heading text-ink tracking-tight">
            {title}
          </h1>
          <p className="mt-1.5 sm:mt-2 text-xs sm:text-base text-body max-w-3xl">
            {subtitle ||
              'Browse verified apartments, flats, and commercial spaces with transparent details across Naigaon, Vasai, Virar, and Andheri corridor.'}
          </p>
        </div>

        {/* Filter Bar Controls & Results Counter */}
        <div className="mb-5 sm:mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-white p-3.5 sm:p-4 rounded-xl border border-border shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs sm:text-sm font-semibold text-ink">
              Showing <span className="text-brand-orange">{initialProperties.length}</span> of{' '}
              <span className="text-brand-orange">{totalProperties}</span> Properties
            </span>
            {hasActiveFilters && (
              <button
                onClick={clearAllFilters}
                className="text-xs font-medium text-brand-rose hover:underline"
              >
                Clear filters
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 sm:flex sm:items-center gap-2.5 w-full sm:w-auto">
            {/* Save Search Button */}
            {hasActiveFilters && (
              <Button
                variant="outline"
                size="sm"
                onClick={handleSaveSearch}
                disabled={isSavingSearch}
                className="col-span-2 sm:col-span-1 flex items-center justify-center gap-1.5 text-xs text-brand-purple border-brand-purple/30 hover:bg-brand-purple/5 font-semibold h-10 sm:h-11"
                title="Save current search criteria to your profile"
              >
                <Bookmark className="h-3.5 w-3.5" />
                <span>{isSavingSearch ? 'Saving...' : 'Save This Search'}</span>
              </Button>
            )}

            {/* Mobile Filter Toggle Button */}
            <Button
              variant="outline"
              size="sm"
              onClick={() => setMobileFiltersOpen(true)}
              className="lg:hidden flex items-center justify-center gap-2 text-xs h-10 sm:h-11 w-full sm:w-auto"
            >
              <SlidersHorizontal className="h-4 w-4 text-brand-orange" />
              <span>Filters {hasActiveFilters && '•'}</span>
            </Button>

            {/* Sort Dropdown */}
            <div className="flex items-center gap-2 text-xs w-full sm:w-auto">
              <ArrowUpDown className="h-3.5 w-3.5 text-body hidden sm:inline shrink-0" />
              <label htmlFor="sort-select" className="text-body sr-only sm:not-sr-only">
                Sort:
              </label>
              <select
                id="sort-select"
                value={sortBy}
                onChange={(e) => {
                  const val = e.target.value;
                  setSortBy(val);
                  updateFilters({ sort: val === 'default' ? null : val });
                }}
                className="w-full sm:w-auto h-10 sm:h-11 px-3 rounded-lg border border-border bg-white text-xs font-medium text-ink focus:outline-none focus:border-brand-orange"
              >
                <option value="default">Recommended</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
              </select>
            </div>
          </div>
        </div>

        {/* Main Grid & Sidebar Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Desktop Filter Sidebar */}
          <aside className="hidden lg:block lg:col-span-1">
            <div className="sticky top-24 bg-white rounded-2xl border border-border p-6 shadow-sm space-y-6">
              <div className="flex items-center justify-between pb-3 border-b border-border">
                <div className="flex items-center gap-2 font-bold text-ink">
                  <Filter className="h-4 w-4 text-brand-orange" />
                  <span>Filters</span>
                </div>
                {hasActiveFilters && (
                  <button
                    onClick={clearAllFilters}
                    className="text-xs text-brand-orange hover:underline font-semibold"
                  >
                    Reset
                  </button>
                )}
              </div>

              {/* Type Switcher (if not locked by initialListingType) */}
              {!initialListingType && (
                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-ink uppercase tracking-wider">
                    Looking to
                  </label>
                  <div className="grid grid-cols-3 gap-1 bg-surface p-1 rounded-lg border border-border text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        setListingType('');
                        updateFilters({ type: null });
                      }}
                      className={`py-1.5 rounded-md font-medium transition-all ${listingType === ''
                        ? 'bg-white text-ink shadow-sm'
                        : 'text-body hover:text-ink'
                        }`}
                    >
                      All
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setListingType('sale');
                        updateFilters({ type: 'sale' });
                      }}
                      className={`py-1.5 rounded-md font-medium transition-all ${listingType === 'sale'
                        ? 'bg-brand-orange text-white shadow-sm'
                        : 'text-body hover:text-ink'
                        }`}
                    >
                      Buy
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setListingType('rent');
                        updateFilters({ type: 'rent' });
                      }}
                      className={`py-1.5 rounded-md font-medium transition-all ${listingType === 'rent'
                        ? 'bg-brand-orange text-white shadow-sm'
                        : 'text-body hover:text-ink'
                        }`}
                    >
                      Rent
                    </button>
                  </div>
                </div>
              )}

              {/* Locality Dropdown */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-ink uppercase tracking-wider">
                  Locality
                </label>
                <select
                  value={selectedLocality}
                  onChange={(e) => {
                    const val = e.target.value;
                    setSelectedLocality(val);
                    updateFilters({ locality: val || null });
                  }}
                  className="w-full h-10 px-3 rounded-lg border border-border bg-surface text-xs text-ink focus:outline-none focus:border-brand-orange"
                >
                  <option value="">All Localities</option>
                  {localities.map((loc) => (
                    <option key={loc.id} value={loc.slug}>
                      {loc.name} ({loc.region})
                    </option>
                  ))}
                </select>
              </div>

              {/* Configuration Chips */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-ink uppercase tracking-wider">
                  Configuration
                </label>
                <div className="flex flex-wrap gap-1.5">
                  <Chip
                    className="px-3 py-1.5"
                    active={selectedConfig === ''}
                    onClick={() => {
                      setSelectedConfig('');
                      updateFilters({ config: null });
                    }}
                  >
                    Any
                  </Chip>
                  {configs.map((cfg) => (
                    <Chip
                      key={cfg}
                      className="px-3 py-1.5"
                      active={selectedConfig === cfg}
                      onClick={() => {
                        const next = selectedConfig === cfg ? '' : cfg;
                        setSelectedConfig(next);
                        updateFilters({ config: next || null });
                      }}
                    >
                      {cfg}
                    </Chip>
                  ))}
                </div>
              </div>

              {/* Property Type Dropdown */}
              <div className="space-y-2 pt-2 border-t border-border">
                <label className="block text-xs font-semibold text-ink uppercase tracking-wider">
                  Property Type
                </label>
                <select
                  value={propertyType}
                  onChange={(e) => {
                    const val = e.target.value;
                    setPropertyType(val);
                    updateFilters({ propertyType: val || null });
                  }}
                  className="w-full h-10 px-3 rounded-lg border border-border bg-surface text-xs text-ink focus:outline-none focus:border-brand-orange"
                >
                  <option value="">Any Type</option>
                  {PROPERTY_CATEGORY_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Possession Status */}
              <div className="space-y-2 pt-2 border-t border-border">
                <label className="block text-xs font-semibold text-ink uppercase tracking-wider">
                  Possession
                </label>
                <select
                  value={possession}
                  onChange={(e) => {
                    const val = e.target.value;
                    setPossession(val);
                    updateFilters({ possession: val || null });
                  }}
                  className="w-full h-10 px-3 rounded-lg border border-border bg-surface text-xs text-ink focus:outline-none focus:border-brand-orange"
                >
                  <option value="">Any Status</option>
                  <option value="ready_to_move">Ready to Move</option>
                  <option value="under_construction">Under Construction</option>
                  <option value="new_launch">New Launch</option>
                </select>
              </div>

              {/* Max Budget Slider */}
              <div className="space-y-2 pt-2 border-t border-border">
                <div className="flex justify-between items-center text-xs">
                  <span className="font-semibold text-ink uppercase tracking-wider">Max Budget</span>
                  <span className="font-bold text-brand-orange">
                    {isRent
                      ? maxPrice >= 150000
                        ? 'Any'
                        : `₹ ${maxPrice.toLocaleString('en-IN')}/mo`
                      : maxPrice >= 15000000
                        ? 'Any'
                        : `₹ ${(maxPrice / 100000).toFixed(0)} Lakhs`}
                  </span>
                </div>
                <input
                  type="range"
                  min={isRent ? 5000 : 1500000}
                  max={isRent ? 150000 : 15000000}
                  step={isRent ? 5000 : 500000}
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(Number(e.target.value))}
                  onMouseUp={() =>
                    updateFilters({
                      maxPrice: isRent
                        ? maxPrice >= 150000
                          ? null
                          : maxPrice
                        : maxPrice >= 15000000
                          ? null
                          : maxPrice,
                    })
                  }
                  onTouchEnd={() =>
                    updateFilters({
                      maxPrice: isRent
                        ? maxPrice >= 150000
                          ? null
                          : maxPrice
                        : maxPrice >= 15000000
                          ? null
                          : maxPrice,
                    })
                  }
                  className="w-full h-1.5 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-brand-orange"
                />
                <div className="flex justify-between text-[10px] text-muted">
                  {isRent ? (
                    <>
                      <span>₹ 5k</span>
                      <span>₹ 75k</span>
                      <span>₹ 1.5L+</span>
                    </>
                  ) : (
                    <>
                      <span>₹ 15L</span>
                      <span>₹ 75L</span>
                      <span>₹ 1.5Cr+</span>
                    </>
                  )}
                </div>
              </div>
            </div>
          </aside>

          {/* Properties Grid Column */}
          <main className="lg:col-span-3 space-y-8">
            <h2 className="sr-only">Property Listings</h2>
            {initialProperties.length > 0 ? (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                  {initialProperties.map((prop, idx) => (
                    <PropertyCard key={prop.id} property={prop} priorityImage={idx === 0} />
                  ))}
                </div>

                {/* Pagination Controls */}
                {totalPages > 1 && (
                  <div className="bg-white rounded-xl border border-border p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
                    <p className="text-xs text-body">
                      Showing page <span className="font-semibold text-ink">{currentPage}</span> of{' '}
                      <span className="font-semibold text-ink">{totalPages}</span>
                    </p>

                    <div className="flex items-center gap-1.5">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handlePageChange(currentPage - 1)}
                        disabled={currentPage <= 1}
                        className="px-2.5"
                      >
                        <ChevronLeft className="w-4 h-4 mr-1" />
                        Prev
                      </Button>

                      {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => {
                        // Display sliding window around current page
                        if (
                          p === 1 ||
                          p === totalPages ||
                          (p >= currentPage - 1 && p <= currentPage + 1)
                        ) {
                          return (
                            <button
                              key={p}
                              onClick={() => handlePageChange(p)}
                              className={`w-8 h-8 rounded-lg text-xs font-semibold transition-colors ${p === currentPage
                                ? 'bg-brand-orange text-white shadow-sm'
                                : 'text-body hover:bg-surface hover:text-ink'
                                }`}
                            >
                              {p}
                            </button>
                          );
                        } else if (p === currentPage - 2 || p === currentPage + 2) {
                          return (
                            <span key={p} className="text-muted px-1 text-xs">
                              ...
                            </span>
                          );
                        }
                        return null;
                      })}

                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handlePageChange(currentPage + 1)}
                        disabled={currentPage >= totalPages}
                        className="px-2.5"
                      >
                        Next
                        <ChevronRight className="w-4 h-4 ml-1" />
                      </Button>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="bg-white rounded-2xl border border-dashed border-border p-12 text-center space-y-4">
                <Building2 className="h-12 w-12 text-muted mx-auto opacity-50" />
                <h2 className="text-xl font-bold font-heading text-ink">
                  No Properties Match Your Filters
                </h2>
                <p className="text-sm text-body max-w-md mx-auto">
                  We couldn&apos;t find any listings matching your exact criteria in this corridor. Try adjusting your budget or selecting all configurations.
                </p>
                <Button variant="primary" size="sm" onClick={clearAllFilters}>
                  Clear All Filters
                </Button>
              </div>
            )}
          </main>
        </div>
      </div>

      {/* Mobile Filters Drawer Modal */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-[120] flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm p-0 sm:p-4 animate-in fade-in duration-200">
          <div className="w-full sm:max-w-md bg-white rounded-t-2xl sm:rounded-2xl p-6 space-y-5 max-h-[85dvh] overflow-y-auto animate-in slide-in-from-bottom-8 duration-300">
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <h2 className="text-lg font-bold text-ink">Filter Properties</h2>
              <button
                type="button"
                aria-label="Close filters"
                onClick={() => setMobileFiltersOpen(false)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full text-body hover:text-ink hover:bg-surface"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Locality */}
            <div>
              <label className="block text-xs font-semibold text-ink uppercase tracking-wider mb-1.5">
                Locality
              </label>
              <select
                value={selectedLocality}
                onChange={(e) => {
                  setSelectedLocality(e.target.value);
                  updateFilters({ locality: e.target.value || null });
                }}
                className="w-full h-11 px-3 rounded-lg border border-border bg-surface text-sm text-ink"
              >
                <option value="">All Localities</option>
                {localities.map((loc) => (
                  <option key={loc.id} value={loc.slug}>
                    {loc.name} ({loc.region})
                  </option>
                ))}
              </select>
            </div>

            {/* Configuration */}
            <div>
              <label className="block text-xs font-semibold text-ink uppercase tracking-wider mb-1.5">
                Configuration
              </label>
              <div className="flex flex-wrap gap-2">
                <Chip
                  active={selectedConfig === ''}
                  onClick={() => {
                    setSelectedConfig('');
                    updateFilters({ config: null });
                  }}
                >
                  Any
                </Chip>
                {configs.map((cfg) => (
                  <Chip
                    key={cfg}
                    active={selectedConfig === cfg}
                    onClick={() => {
                      const next = selectedConfig === cfg ? '' : cfg;
                      setSelectedConfig(next);
                      updateFilters({ config: next || null });
                    }}
                  >
                    {cfg}
                  </Chip>
                ))}
              </div>
            </div>

            {/* Property Type Dropdown */}
            <div>
              <label className="block text-xs font-semibold text-ink uppercase tracking-wider mb-1.5">
                Property Type
              </label>
              <select
                value={propertyType}
                onChange={(e) => {
                  setPropertyType(e.target.value);
                  updateFilters({ propertyType: e.target.value || null });
                }}
                className="w-full h-11 px-3 rounded-lg border border-border bg-surface text-sm text-ink"
              >
                <option value="">Any Type</option>
                {PROPERTY_CATEGORY_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Price Slider */}
            <div>
              <div className="flex justify-between items-center text-xs mb-1.5">
                <span className="font-semibold text-ink uppercase tracking-wider">Max Budget</span>
                <span className="font-bold text-brand-orange">
                  {isRent
                    ? maxPrice >= 150000
                      ? 'Any'
                      : `₹ ${maxPrice.toLocaleString('en-IN')}/mo`
                    : maxPrice >= 15000000
                      ? 'Any'
                      : `₹ ${(maxPrice / 100000).toFixed(0)} Lakhs`}
                </span>
              </div>
              <input
                type="range"
                min={isRent ? 5000 : 1500000}
                max={isRent ? 150000 : 15000000}
                step={isRent ? 5000 : 500000}
                value={maxPrice}
                onChange={(e) => setMaxPrice(Number(e.target.value))}
                onMouseUp={() =>
                  updateFilters({
                    maxPrice: isRent
                      ? maxPrice >= 150000
                        ? null
                        : maxPrice
                      : maxPrice >= 15000000
                        ? null
                        : maxPrice,
                  })
                }
                onTouchEnd={() =>
                  updateFilters({
                    maxPrice: isRent
                      ? maxPrice >= 150000
                        ? null
                        : maxPrice
                      : maxPrice >= 15000000
                        ? null
                        : maxPrice,
                  })
                }
                className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-brand-orange"
              />
              <div className="flex justify-between text-[10px] text-muted mt-1">
                {isRent ? (
                  <>
                    <span>₹ 5k</span>
                    <span>₹ 75k</span>
                    <span>₹ 1.5L+</span>
                  </>
                ) : (
                  <>
                    <span>₹ 15L</span>
                    <span>₹ 75L</span>
                    <span>₹ 1.5Cr+</span>
                  </>
                )}
              </div>
            </div>

            <div className="pt-3 border-t border-border flex gap-3">
              <Button
                variant="outline"
                className="flex-1"
                onClick={clearAllFilters}
              >
                Reset
              </Button>
              <Button
                variant="primary"
                className="flex-1"
                onClick={() => setMobileFiltersOpen(false)}
              >
                Apply Filters
              </Button>
            </div>
          </div>
        </div>
      )}
      {isNavigationPending && (
        <div className="absolute inset-0 z-40 flex justify-center bg-white/35 pt-28 backdrop-blur-[1px]" role="status" aria-live="polite">
          <span className="h-fit rounded-full bg-white px-5 py-3 text-sm font-semibold text-ink shadow-lg">
            Updating property results…
          </span>
        </div>
      )}
    </div>
  );
}

export function ListingPageTemplate(props: ListingPageTemplateProps) {
  return (
    <React.Suspense
      fallback={
        <div className="bg-surface min-h-screen py-8 lg:py-12">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="animate-pulse flex flex-col gap-8">
              <div className="h-32 bg-gray-200 rounded-2xl w-full"></div>
              <div className="h-16 bg-gray-200 rounded-xl w-full"></div>
              <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
                <div className="hidden lg:block h-96 bg-gray-200 rounded-2xl"></div>
                <div className="lg:col-span-3 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                  {[1, 2, 3, 4, 5, 6].map((i) => (
                    <div key={i} className="h-80 bg-gray-200 rounded-2xl"></div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      }
    >
      <ListingPageContent {...props} />
    </React.Suspense>
  );
}
