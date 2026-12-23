'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Search, MapPin, SlidersHorizontal, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';
import { CONFIGURATION_FILTER_OPTIONS, PROPERTY_CATEGORY_OPTIONS } from '@/lib/utils/property-types';

export function HeroSearchBox() {
  const router = useRouter();
  const { toast } = useToast();
  const [isNavigating, startTransition] = React.useTransition();
  const [listingType, setListingType] = React.useState<'sale' | 'rent'>('sale');

  // Level 1 Filters
  const [query, setQuery] = React.useState('');
  const [isLocating, setIsLocating] = React.useState(false);
  const [nearMe, setNearMe] = React.useState(false);
  const [configuration, setConfiguration] = React.useState('');
  const [maxPrice, setMaxPrice] = React.useState('');
  const [propertyType, setPropertyType] = React.useState('');
  const [possession, setPossession] = React.useState('');

  const handleLocateMe = () => {
    if (!navigator.geolocation) {
      toast({
        title: 'Geolocation Unsupported',
        description: 'Geolocation is not supported by your browser.',
        type: 'error',
      });
      return;
    }

    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      () => {
        setIsLocating(false);
        setNearMe(true);
        setQuery('Properties Near Me (2km)');
        toast({
          title: 'Location Detected',
          description: 'Showing properties near your current location.',
          type: 'success',
        });
      },
      () => {
        setIsLocating(false);
        toast({
          title: 'Location Access Denied',
          description: 'Unable to retrieve your location. Please check your browser permissions.',
          type: 'error',
        });
      }
    );
  };

  // Level 2 Filters (More Filters)
  const [isMoreFiltersOpen, setIsMoreFiltersOpen] = React.useState(false);
  const [minPrice, setMinPrice] = React.useState('');
  const [minArea, setMinArea] = React.useState('');
  const [maxArea, setMaxArea] = React.useState('');
  const [minFloor, setMinFloor] = React.useState('');
  const [maxFloor, setMaxFloor] = React.useState('');
  const [furnishing, setFurnishing] = React.useState('');
  const [parking, setParking] = React.useState('');
  const [bathrooms, setBathrooms] = React.useState('');
  const [reraStatus, setReraStatus] = React.useState('');
  const [saleType, setSaleType] = React.useState('');
  const [amenities, setAmenities] = React.useState<string[]>([]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();

    if (query && !nearMe) params.set('q', query);
    if (nearMe) params.set('nearMe', 'true');
    if (configuration) params.set('config', configuration);
    if (maxPrice) params.set('maxPrice', maxPrice);
    if (propertyType) params.set('propertyType', propertyType);
    if (possession) params.set('possession', possession);

    // Advanced
    if (minPrice) params.set('minPrice', minPrice);
    if (minArea) params.set('minArea', minArea);
    if (maxArea) params.set('maxArea', maxArea);
    if (minFloor) params.set('minFloor', minFloor);
    if (maxFloor) params.set('maxFloor', maxFloor);
    if (furnishing) params.set('furnishing', furnishing);
    if (parking) params.set('parking', parking);
    if (bathrooms) params.set('bathrooms', bathrooms);
    if (reraStatus) params.set('reraStatus', reraStatus);
    if (saleType) params.set('saleType', saleType);
    if (amenities.length > 0) params.set('amenities', amenities.join(','));

    const route = listingType === 'sale' ? '/buy' : '/rent';
    window.dispatchEvent(new Event('nav-start'));
    startTransition(() => {
      router.push(`${route}?${params.toString()}`);
    });
  };

  const clearAllFilters = () => {
    setQuery('');
    setNearMe(false);
    setConfiguration('');
    setMaxPrice('');
    setPropertyType('');
    setPossession('');
    setMinPrice('');
    setMinArea('');
    setMaxArea('');
    setMinFloor('');
    setMaxFloor('');
    setFurnishing('');
    setParking('');
    setBathrooms('');
    setReraStatus('');
    setSaleType('');
    setAmenities([]);
  };

  const activeAdvancedCount = [
    minPrice,
    minArea,
    maxArea,
    minFloor,
    maxFloor,
    furnishing,
    parking,
    bathrooms,
    reraStatus,
    saleType,
    ...(amenities.length > 0 ? ['amenities'] : []),
  ].filter(Boolean).length;

  const mobileMoreCount =
    activeAdvancedCount +
    [propertyType, listingType === 'sale' ? possession : ''].filter(Boolean).length;

  const toggleAmenity = (am: string) => {
    setAmenities((prev) =>
      prev.includes(am) ? prev.filter((x) => x !== am) : [...prev, am]
    );
  };

  return (
    <div className="mt-6 sm:mt-8 max-w-4xl mx-auto bg-white/95 backdrop-blur-md rounded-2xl p-3.5 sm:p-6 shadow-2xl border border-white/60 text-left">
      {/* Buy / Rent Segmented Switcher */}
      <div className="mb-3.5 sm:mb-4 pb-3 sm:pb-4 border-b border-border flex items-center justify-between gap-2">
        <div className="grid grid-cols-2 w-full sm:w-auto sm:inline-flex rounded-xl bg-surface p-1 border border-border/80 gap-1">
          <button
            type="button"
            onClick={() => {
              setListingType('sale');
              setMaxPrice('');
            }}
            className={`min-h-[40px] sm:min-h-[42px] px-4 sm:px-6 rounded-lg text-xs sm:text-sm font-semibold transition-all ${
              listingType === 'sale'
                ? 'bg-gradient-brand text-white shadow-sm'
                : 'text-body hover:text-ink'
            }`}
          >
            Buy Property
          </button>
          <button
            type="button"
            onClick={() => {
              setListingType('rent');
              setMaxPrice('');
            }}
            className={`min-h-[40px] sm:min-h-[42px] px-4 sm:px-6 rounded-lg text-xs sm:text-sm font-semibold transition-all ${
              listingType === 'rent'
                ? 'bg-gradient-brand text-white shadow-sm'
                : 'text-body hover:text-ink'
            }`}
          >
            Rent Property
          </button>
        </div>
      </div>

      <form onSubmit={handleSearch} className="space-y-3 sm:space-y-4">
        {/* Location Input + Search Button */}
        <div className="flex flex-col md:flex-row gap-2.5 sm:gap-3">
          <div className="flex-1 relative flex items-center">
            <MapPin className="absolute left-3.5 h-4 w-4 sm:h-5 sm:w-5 text-brand-orange z-10" aria-hidden="true" />
            <input
              id="hero-search-query"
              type="text"
              aria-label="Search by location, area, building, or project name"
              placeholder="Area, locality, or project..."
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setNearMe(false);
              }}
              className="w-full h-11 sm:h-12 rounded-xl border border-border bg-surface pl-10 sm:pl-11 pr-24 sm:pr-28 text-sm text-ink placeholder:text-muted focus:outline-none focus:border-brand-orange focus:ring-2 focus:ring-brand-orange/20"
            />
            <button
              type="button"
              onClick={handleLocateMe}
              disabled={isLocating}
              className="absolute right-1.5 sm:right-2 top-1/2 -translate-y-1/2 flex items-center gap-1 min-h-[34px] px-2.5 py-1 rounded-lg bg-white border border-border shadow-sm text-[11px] sm:text-xs font-semibold text-brand-purple hover:bg-gray-50 transition-colors disabled:opacity-50"
            >
              {isLocating ? (
                <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-brand-purple border-r-transparent"></span>
              ) : (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-3.5 w-3.5 shrink-0" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 22s-8-4.5-8-11.8A8 8 0 0 1 12 2a8 8 0 0 1 8 8.2c0 7.3-8 11.8-8 11.8z" />
                  <circle cx="12" cy="10" r="3" />
                </svg>
              )}
              <span>{nearMe ? 'Near Me' : 'Locate Me'}</span>
            </button>
          </div>
          <Button type="submit" variant="gradient" size="lg" isLoading={isNavigating} className="hidden md:inline-flex h-12 px-8 shrink-0 rounded-xl">
            {!isNavigating && <Search className="mr-2 h-4 w-4" />}
            {isNavigating ? 'Searching...' : 'Search'}
          </Button>
        </div>

        {/* Clean Filter Row: 2 crisp columns on mobile, full row on desktop */}
        <div
          className={`grid grid-cols-2 ${
            listingType === 'sale' ? 'md:grid-cols-6' : 'md:grid-cols-5'
          } gap-2.5 sm:gap-3 pt-1 items-end`}
        >
          {/* Configuration */}
          <div>
            <label htmlFor="hero-filter-configuration" className="block text-[10px] sm:text-[11px] font-semibold text-body uppercase tracking-wider mb-1">
              Configuration
            </label>
            <select
              id="hero-filter-configuration"
              value={configuration}
              onChange={(e) => setConfiguration(e.target.value)}
              className="w-full h-10 sm:h-11 px-2.5 sm:px-3 rounded-lg border border-border bg-surface text-xs text-ink focus:outline-none focus:border-brand-orange"
            >
              <option value="">Any BHK / Unit</option>
              {CONFIGURATION_FILTER_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {/* Budget */}
          <div>
            <label htmlFor="hero-filter-budget" className="block text-[10px] sm:text-[11px] font-semibold text-body uppercase tracking-wider mb-1">
              {listingType === 'sale' ? 'Max Budget' : 'Max Rent'}
            </label>
            <select
              id="hero-filter-budget"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              className="w-full h-10 sm:h-11 px-2.5 sm:px-3 rounded-lg border border-border bg-surface text-xs text-ink focus:outline-none focus:border-brand-orange"
            >
              <option value="">Any {listingType === 'sale' ? 'Budget' : 'Rent'}</option>
              {listingType === 'sale' ? (
                <>
                  <option value="2000000">Under ₹20 Lakh</option>
                  <option value="3000000">₹20–30 Lakh</option>
                  <option value="4000000">₹30–40 Lakh</option>
                  <option value="5000000">₹40–50 Lakh</option>
                  <option value="7500000">₹50–75 Lakh</option>
                  <option value="10000000">₹75 Lakh–₹1 Cr</option>
                  <option value="999999999">₹1 Cr+</option>
                </>
              ) : (
                <>
                  <option value="10000">Under ₹10,000</option>
                  <option value="20000">₹10,000–₹20,000</option>
                  <option value="30000">₹20,000–₹30,000</option>
                  <option value="50000">₹30,000–₹50,000</option>
                  <option value="9999999">₹50,000+</option>
                </>
              )}
            </select>
          </div>

          {/* Desktop-only quick selects (accessible on mobile cleanly via More Filters sheet) */}
          <div className="hidden md:block">
            <label htmlFor="hero-filter-property-type" className="block text-[11px] font-semibold text-body uppercase tracking-wider mb-1">
              Property Type
            </label>
            <select
              id="hero-filter-property-type"
              value={propertyType}
              onChange={(e) => setPropertyType(e.target.value)}
              className="w-full h-11 px-3 rounded-lg border border-border bg-surface text-xs text-ink focus:outline-none focus:border-brand-orange"
            >
              <option value="">Any Type</option>
              {PROPERTY_CATEGORY_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="hidden md:block">
            <label
              htmlFor={listingType === 'sale' ? 'hero-filter-possession' : 'hero-filter-furnishing'}
              className="block text-[11px] font-semibold text-body uppercase tracking-wider mb-1"
            >
              {listingType === 'sale' ? 'Possession' : 'Furnishing'}
            </label>
            {listingType === 'sale' ? (
              <select
                id="hero-filter-possession"
                value={possession}
                onChange={(e) => setPossession(e.target.value)}
                className="w-full h-11 px-3 rounded-lg border border-border bg-surface text-xs text-ink focus:outline-none focus:border-brand-orange"
              >
                <option value="">Any Status</option>
                <option value="ready_to_move">Ready to Move</option>
                <option value="under_construction">Under Construction</option>
              </select>
            ) : (
              <select
                id="hero-filter-furnishing"
                value={furnishing}
                onChange={(e) => setFurnishing(e.target.value)}
                className="w-full h-11 px-3 rounded-lg border border-border bg-surface text-xs text-ink focus:outline-none focus:border-brand-orange"
              >
                <option value="">Any Furnishing</option>
                <option value="Unfurnished">Unfurnished</option>
                <option value="Semi-Furnished">Semi-Furnished</option>
                <option value="Fully Furnished">Fully Furnished</option>
              </select>
            )}
          </div>

          {listingType === 'sale' && (
            <div className="hidden md:block">
              <label htmlFor="hero-filter-sale-type" className="block text-[11px] font-semibold text-body uppercase tracking-wider mb-1">
                Sale Type
              </label>
              <select
                id="hero-filter-sale-type"
                value={saleType}
                onChange={(e) => setSaleType(e.target.value)}
                className="w-full h-11 px-3 rounded-lg border border-border bg-surface text-xs text-ink focus:outline-none focus:border-brand-orange"
              >
                <option value="">Any</option>
                <option value="New Sale">New Sale</option>
                <option value="Resale">Resale</option>
              </select>
            </div>
          )}

          <div className="hidden md:block">
            <button
              type="button"
              onClick={() => setIsMoreFiltersOpen(true)}
              className="w-full h-11 flex items-center justify-center gap-2 rounded-lg border border-border bg-surface text-xs font-semibold text-brand-orange hover:bg-gray-50 transition-colors"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              More Filters {activeAdvancedCount > 0 && `(${activeAdvancedCount})`}
            </button>
          </div>
        </div>

        {/* Mobile Actions Row: Primary Search CTA + Clean All Filters Pill */}
        <div className="flex md:hidden flex-col gap-2 pt-1">
          <Button type="submit" variant="gradient" size="lg" isLoading={isNavigating} className="h-11 w-full rounded-xl font-bold">
            {!isNavigating && <Search className="mr-2 h-4 w-4" />}
            {isNavigating ? 'Searching...' : 'Search Properties'}
          </Button>
          <button
            type="button"
            onClick={() => setIsMoreFiltersOpen(true)}
            className="w-full h-10 flex items-center justify-center gap-2 rounded-xl border border-border bg-surface text-xs font-semibold text-brand-orange hover:bg-gray-50 transition-colors"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>
              Property Type, Possession &amp; More Filters
              {mobileMoreCount > 0 ? ` (${mobileMoreCount})` : ''}
            </span>
          </button>
        </div>
      </form>

      {/* Advanced Filters Modal */}
      {isMoreFiltersOpen && (
        <div className="fixed inset-0 z-[150] flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm sm:p-4">
          <div className="w-full max-w-2xl bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl flex flex-col max-h-[90vh]">
            <div className="flex items-center justify-between p-4 border-b border-border">
              <h3 className="font-bold text-lg text-ink font-heading">All Filters</h3>
              <button
                type="button"
                aria-label="Close filters"
                onClick={() => setIsMoreFiltersOpen(false)}
                className="p-2 bg-surface rounded-full text-ink hover:bg-gray-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-4 sm:p-6 overflow-y-auto space-y-6 flex-1">
              {/* Mobile Core Filters (hidden on md+ where they are already inline) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pb-5 border-b border-border md:hidden">
                <div>
                  <label className="block text-xs font-semibold text-ink uppercase tracking-wider mb-1.5">
                    Property Type
                  </label>
                  <select
                    value={propertyType}
                    onChange={(e) => setPropertyType(e.target.value)}
                    className="w-full h-10 px-3 rounded-md border border-border bg-surface text-sm text-ink focus:border-brand-orange focus:outline-none"
                  >
                    <option value="">Any Type</option>
                    {PROPERTY_CATEGORY_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                {listingType === 'sale' ? (
                  <>
                    <div>
                      <label className="block text-xs font-semibold text-ink uppercase tracking-wider mb-1.5">
                        Possession
                      </label>
                      <select
                        value={possession}
                        onChange={(e) => setPossession(e.target.value)}
                        className="w-full h-10 px-3 rounded-md border border-border bg-surface text-sm text-ink focus:border-brand-orange focus:outline-none"
                      >
                        <option value="">Any Status</option>
                        <option value="ready_to_move">Ready to Move</option>
                        <option value="under_construction">Under Construction</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-ink uppercase tracking-wider mb-1.5">
                        Sale Type
                      </label>
                      <select
                        value={saleType}
                        onChange={(e) => setSaleType(e.target.value)}
                        className="w-full h-10 px-3 rounded-md border border-border bg-surface text-sm text-ink focus:border-brand-orange focus:outline-none"
                      >
                        <option value="">Any</option>
                        <option value="New Sale">New Sale</option>
                        <option value="Resale">Resale</option>
                      </select>
                    </div>
                  </>
                ) : (
                  <div>
                    <label className="block text-xs font-semibold text-ink uppercase tracking-wider mb-1.5">
                      Furnishing
                    </label>
                    <select
                      value={furnishing}
                      onChange={(e) => setFurnishing(e.target.value)}
                      className="w-full h-10 px-3 rounded-md border border-border bg-surface text-sm text-ink focus:border-brand-orange focus:outline-none"
                    >
                      <option value="">Any Furnishing</option>
                      <option value="Unfurnished">Unfurnished</option>
                      <option value="Semi-Furnished">Semi-Furnished</option>
                      <option value="Fully Furnished">Fully Furnished</option>
                    </select>
                  </div>
                )}
              </div>

              {/* Grid 1: Numeric Ranges */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div>
                  <label className="block text-xs font-semibold text-ink uppercase tracking-wider mb-2">
                    {listingType === 'sale' ? 'Price Range (₹)' : 'Rent Range (₹)'}
                  </label>
                  <div className="flex items-center gap-2">
                    <input type="number" inputMode="numeric" placeholder="Min" value={minPrice} onChange={(e) => setMinPrice(e.target.value)} className="w-full h-10 px-3 rounded-md border border-border text-sm focus:border-brand-orange focus:outline-none" />
                    <span>-</span>
                    <input type="number" inputMode="numeric" placeholder="Max" value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} className="w-full h-10 px-3 rounded-md border border-border text-sm focus:border-brand-orange focus:outline-none" />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-ink uppercase tracking-wider mb-2">
                    Carpet Area (sq.ft)
                  </label>
                  <div className="flex items-center gap-2">
                    <input type="number" inputMode="numeric" placeholder="Min" value={minArea} onChange={(e) => setMinArea(e.target.value)} className="w-full h-10 px-3 rounded-md border border-border text-sm focus:border-brand-orange focus:outline-none" />
                    <span>-</span>
                    <input type="number" inputMode="numeric" placeholder="Max" value={maxArea} onChange={(e) => setMaxArea(e.target.value)} className="w-full h-10 px-3 rounded-md border border-border text-sm focus:border-brand-orange focus:outline-none" />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-ink uppercase tracking-wider mb-2">
                    Floor Level
                  </label>
                  <div className="flex items-center gap-2">
                    <input type="number" inputMode="numeric" placeholder="Min Floor" value={minFloor} onChange={(e) => setMinFloor(e.target.value)} className="w-full h-10 px-3 rounded-md border border-border text-sm focus:border-brand-orange focus:outline-none" />
                    <span>-</span>
                    <input type="number" inputMode="numeric" placeholder="Max Floor" value={maxFloor} onChange={(e) => setMaxFloor(e.target.value)} className="w-full h-10 px-3 rounded-md border border-border text-sm focus:border-brand-orange focus:outline-none" />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-ink uppercase tracking-wider mb-2">
                    Bathrooms
                  </label>
                  <select value={bathrooms} onChange={(e) => setBathrooms(e.target.value)} className="w-full h-10 px-3 rounded-md border border-border text-sm focus:border-brand-orange focus:outline-none">
                    <option value="">Any</option>
                    <option value="1">1+</option>
                    <option value="2">2+</option>
                    <option value="3">3+</option>
                    <option value="4">4+</option>
                  </select>
                </div>
              </div>

              {/* Grid 2: Selects */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div>
                  <label className="block text-xs font-semibold text-ink uppercase tracking-wider mb-2">Parking</label>
                  <select value={parking} onChange={(e) => setParking(e.target.value)} className="w-full h-10 px-3 rounded-md border border-border text-sm focus:border-brand-orange focus:outline-none">
                    <option value="">Any Parking</option>
                    <option value="No Parking">No Parking</option>
                    <option value="2 Wheeler">2 Wheeler</option>
                    <option value="4 Wheeler">4 Wheeler</option>
                    <option value="2 Wheeler + 4 Wheeler">2 Wheeler + 4 Wheeler</option>
                  </select>
                </div>
                {listingType === 'sale' && (
                  <div>
                    <label className="block text-xs font-semibold text-ink uppercase tracking-wider mb-2">Furnishing</label>
                    <select value={furnishing} onChange={(e) => setFurnishing(e.target.value)} className="w-full h-10 px-3 rounded-md border border-border text-sm focus:border-brand-orange focus:outline-none">
                      <option value="">Any Furnishing</option>
                      <option value="Unfurnished">Unfurnished</option>
                      <option value="Semi-Furnished">Semi-Furnished</option>
                      <option value="Fully Furnished">Fully Furnished</option>
                    </select>
                  </div>
                )}
                {listingType === 'sale' && (
                  <div>
                    <label className="block text-xs font-semibold text-ink uppercase tracking-wider mb-2">RERA Status</label>
                    <select value={reraStatus} onChange={(e) => setReraStatus(e.target.value)} className="w-full h-10 px-3 rounded-md border border-border text-sm focus:border-brand-orange focus:outline-none">
                      <option value="">Any</option>
                      <option value="RERA Registered">RERA Registered</option>
                    </select>
                  </div>
                )}
              </div>

              {/* Amenities */}
              <div>
                <label className="block text-xs font-semibold text-ink uppercase tracking-wider mb-3">
                  Amenities
                </label>
                <div className="flex flex-wrap gap-2">
                  {['Lift', 'Gym', 'Swimming Pool', 'Club House', 'Security', 'Garden', 'CCTV', 'Power Backup', 'Visitor Parking'].map((am) => (
                    <button
                      key={am}
                      type="button"
                      onClick={() => toggleAmenity(am)}
                      className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                        amenities.includes(am)
                          ? 'border-brand-orange bg-brand-orange/10 text-brand-orange'
                          : 'border-border bg-surface text-body hover:border-gray-300'
                      }`}
                    >
                      {am}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="p-4 border-t border-border flex items-center justify-between gap-4 bg-gray-50 rounded-b-2xl">
              <button type="button" onClick={clearAllFilters} className="text-sm font-semibold text-body hover:text-ink px-2 py-2">
                Clear All
              </button>
              <Button onClick={() => { setIsMoreFiltersOpen(false); handleSearch(new Event('submit') as any); }} variant="gradient" className="px-8">
                Apply Filters
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
