'use client';

import * as React from 'react';
import { createPortal } from 'react-dom';
import { useRouter } from 'next/navigation';
import { Search, MapPin, SlidersHorizontal, X, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';
import { CONFIGURATION_FILTER_OPTIONS, PROPERTY_CATEGORY_OPTIONS } from '@/lib/utils/property-types';

const SELECT_CLS =
  'w-full h-10 sm:h-11 px-3 rounded-xl border border-border/80 bg-surface/80 hover:bg-surface hover:border-gray-300 text-xs font-medium text-ink transition-colors focus:outline-none focus:bg-white focus:border-brand-orange focus:ring-2 focus:ring-brand-orange/15';

export function HeroSearchBox() {
  const router = useRouter();
  const { toast } = useToast();
  const [isNavigating, startTransition] = React.useTransition();
  const [listingType, setListingType] = React.useState<'sale' | 'rent'>('sale');
  const [portalMounted, setPortalMounted] = React.useState(false);

  // Level 1 Filters
  const [query, setQuery] = React.useState('');
  const [isLocating, setIsLocating] = React.useState(false);
  const [nearMe, setNearMe] = React.useState(false);
  const [configuration, setConfiguration] = React.useState('');
  const [maxPrice, setMaxPrice] = React.useState('');
  const [propertyType, setPropertyType] = React.useState('');
  const [possession, setPossession] = React.useState('');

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

  React.useEffect(() => {
    setPortalMounted(true);
  }, []);

  React.useEffect(() => {
    if (!isMoreFiltersOpen) {
      document.body.style.overflow = '';
      return;
    }
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsMoreFiltersOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isMoreFiltersOpen]);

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

  const submitSearch = () => {
    const params = new URLSearchParams();

    if (query && !nearMe) params.set('q', query);
    if (nearMe) params.set('nearMe', 'true');
    if (configuration) params.set('config', configuration);
    if (maxPrice) params.set('maxPrice', maxPrice);
    if (propertyType) params.set('propertyType', propertyType);
    if (possession) params.set('possession', possession);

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

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    submitSearch();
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

  const hasAnyFilter =
    Boolean(query || nearMe || configuration || maxPrice || propertyType || possession) ||
    activeAdvancedCount > 0;

  const toggleAmenity = (am: string) => {
    setAmenities((prev) =>
      prev.includes(am) ? prev.filter((x) => x !== am) : [...prev, am]
    );
  };

  const filtersModal =
    portalMounted && isMoreFiltersOpen
      ? createPortal(
          <div
            className="fixed inset-0 z-[200] flex items-end sm:items-center justify-center bg-ink/60 backdrop-blur-sm sm:p-4 animate-in fade-in duration-150"
            role="dialog"
            aria-modal="true"
            aria-labelledby="hero-all-filters-title"
            onClick={() => setIsMoreFiltersOpen(false)}
          >
            <div
              className="w-full max-w-2xl bg-white rounded-t-3xl sm:rounded-2xl shadow-2xl flex flex-col max-h-[85dvh] overflow-hidden animate-in slide-in-from-bottom-6 sm:zoom-in-95 duration-200"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Mobile drag handle */}
              <div className="pt-2.5 pb-1 sm:hidden flex justify-center shrink-0">
                <div className="w-10 h-1 rounded-full bg-gray-300" />
              </div>

              <div className="flex items-center justify-between px-5 py-3.5 sm:py-4 border-b border-border shrink-0">
                <h3 id="hero-all-filters-title" className="font-bold text-base sm:text-lg text-ink font-heading">
                  Filter Properties
                </h3>
                <button
                  type="button"
                  aria-label="Close filters"
                  onClick={() => setIsMoreFiltersOpen(false)}
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center bg-surface rounded-full text-ink hover:bg-gray-200 transition-colors"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="p-5 sm:p-6 overflow-y-auto overscroll-contain space-y-6 flex-1">
                {/* Mobile Core Filters (already inline on md+) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pb-5 border-b border-border md:hidden">
                  <div>
                    <label className="block text-xs font-semibold text-ink uppercase tracking-wider mb-1.5">
                      Property Type
                    </label>
                    <select
                      value={propertyType}
                      onChange={(e) => setPropertyType(e.target.value)}
                      className="w-full h-11 px-3 rounded-xl border border-border bg-surface text-sm text-ink focus:border-brand-orange focus:outline-none"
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
                          className="w-full h-11 px-3 rounded-xl border border-border bg-surface text-sm text-ink focus:border-brand-orange focus:outline-none"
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
                          className="w-full h-11 px-3 rounded-xl border border-border bg-surface text-sm text-ink focus:border-brand-orange focus:outline-none"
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
                        className="w-full h-11 px-3 rounded-xl border border-border bg-surface text-sm text-ink focus:border-brand-orange focus:outline-none"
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
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-xs font-semibold text-ink uppercase tracking-wider mb-2">
                      {listingType === 'sale' ? 'Price Range (₹)' : 'Rent Range (₹)'}
                    </label>
                    <div className="flex items-center gap-2">
                      <input type="number" inputMode="numeric" placeholder="Min" value={minPrice} onChange={(e) => setMinPrice(e.target.value)} className="w-full h-11 px-3 rounded-xl border border-border bg-surface text-sm focus:bg-white focus:border-brand-orange focus:outline-none" />
                      <span className="text-muted">-</span>
                      <input type="number" inputMode="numeric" placeholder="Max" value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} className="w-full h-11 px-3 rounded-xl border border-border bg-surface text-sm focus:bg-white focus:border-brand-orange focus:outline-none" />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-ink uppercase tracking-wider mb-2">
                      Carpet Area (sq.ft)
                    </label>
                    <div className="flex items-center gap-2">
                      <input type="number" inputMode="numeric" placeholder="Min" value={minArea} onChange={(e) => setMinArea(e.target.value)} className="w-full h-11 px-3 rounded-xl border border-border bg-surface text-sm focus:bg-white focus:border-brand-orange focus:outline-none" />
                      <span className="text-muted">-</span>
                      <input type="number" inputMode="numeric" placeholder="Max" value={maxArea} onChange={(e) => setMaxArea(e.target.value)} className="w-full h-11 px-3 rounded-xl border border-border bg-surface text-sm focus:bg-white focus:border-brand-orange focus:outline-none" />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-ink uppercase tracking-wider mb-2">
                      Floor Level
                    </label>
                    <div className="flex items-center gap-2">
                      <input type="number" inputMode="numeric" placeholder="Min Floor" value={minFloor} onChange={(e) => setMinFloor(e.target.value)} className="w-full h-11 px-3 rounded-xl border border-border bg-surface text-sm focus:bg-white focus:border-brand-orange focus:outline-none" />
                      <span className="text-muted">-</span>
                      <input type="number" inputMode="numeric" placeholder="Max Floor" value={maxFloor} onChange={(e) => setMaxFloor(e.target.value)} className="w-full h-11 px-3 rounded-xl border border-border bg-surface text-sm focus:bg-white focus:border-brand-orange focus:outline-none" />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-ink uppercase tracking-wider mb-2">
                      Bathrooms
                    </label>
                    <select value={bathrooms} onChange={(e) => setBathrooms(e.target.value)} className="w-full h-11 px-3 rounded-xl border border-border bg-surface text-sm focus:bg-white focus:border-brand-orange focus:outline-none">
                      <option value="">Any</option>
                      <option value="1">1+</option>
                      <option value="2">2+</option>
                      <option value="3">3+</option>
                      <option value="4">4+</option>
                    </select>
                  </div>
                </div>

                {/* Grid 2: Selects */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-xs font-semibold text-ink uppercase tracking-wider mb-2">Parking</label>
                    <select value={parking} onChange={(e) => setParking(e.target.value)} className="w-full h-11 px-3 rounded-xl border border-border bg-surface text-sm focus:bg-white focus:border-brand-orange focus:outline-none">
                      <option value="">Any Parking</option>
                      <option value="No Parking">No Parking</option>
                      <option value="2 Wheeler">2 Wheeler</option>
                      <option value="4 Wheeler">4 Wheeler</option>
                      <option value="2 Wheeler + 4 Wheeler">2 Wheeler + 4 Wheeler</option>
                    </select>
                  </div>
                  {listingType === 'sale' && (
                    <>
                      <div>
                        <label className="block text-xs font-semibold text-ink uppercase tracking-wider mb-2">Furnishing</label>
                        <select value={furnishing} onChange={(e) => setFurnishing(e.target.value)} className="w-full h-11 px-3 rounded-xl border border-border bg-surface text-sm focus:bg-white focus:border-brand-orange focus:outline-none">
                          <option value="">Any Furnishing</option>
                          <option value="Unfurnished">Unfurnished</option>
                          <option value="Semi-Furnished">Semi-Furnished</option>
                          <option value="Fully Furnished">Fully Furnished</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-ink uppercase tracking-wider mb-2">RERA Status</label>
                        <select value={reraStatus} onChange={(e) => setReraStatus(e.target.value)} className="w-full h-11 px-3 rounded-xl border border-border bg-surface text-sm focus:bg-white focus:border-brand-orange focus:outline-none">
                          <option value="">Any</option>
                          <option value="RERA Registered">RERA Registered</option>
                        </select>
                      </div>
                    </>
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
                        className={`min-h-[36px] px-3.5 py-1.5 rounded-full text-xs font-medium border transition-colors ${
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

              <div className="p-4 sm:px-6 border-t border-border flex items-center justify-between gap-4 bg-surface shrink-0">
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="min-h-[44px] text-sm font-semibold text-body hover:text-ink px-2"
                >
                  Clear All
                </button>
                <Button
                  type="button"
                  onClick={() => {
                    setIsMoreFiltersOpen(false);
                    submitSearch();
                  }}
                  variant="gradient"
                  className="px-7 min-h-[44px] rounded-xl font-bold shadow-brand"
                >
                  Apply Filters
                </Button>
              </div>
            </div>
          </div>,
          document.body
        )
      : null;

  return (
    <div className="mt-6 sm:mt-8 max-w-4xl mx-auto bg-white rounded-[24px] p-4 sm:p-6 shadow-[0_24px_60px_-12px_rgba(17,24,39,0.45)] ring-1 ring-black/5 text-left">
      {/* Header Row: Buy/Rent Segmented Control + Verification / Reset */}
      <div className="mb-3.5 sm:mb-4 flex items-center justify-between gap-3">
        <div className="grid grid-cols-2 w-full sm:w-auto sm:inline-flex rounded-xl bg-surface p-1 border border-border/80 gap-1">
          <button
            type="button"
            onClick={() => {
              setListingType('sale');
              setMaxPrice('');
            }}
            className={`min-h-[40px] px-4 sm:px-6 rounded-lg text-xs sm:text-sm font-bold transition-all ${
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
            className={`min-h-[40px] px-4 sm:px-6 rounded-lg text-xs sm:text-sm font-bold transition-all ${
              listingType === 'rent'
                ? 'bg-gradient-brand text-white shadow-sm'
                : 'text-body hover:text-ink'
            }`}
          >
            Rent Property
          </button>
        </div>

        <div className="hidden sm:flex items-center gap-3">
          {hasAnyFilter ? (
            <button
              type="button"
              onClick={clearAllFilters}
              className="text-xs font-semibold text-brand-orange hover:underline"
            >
              Reset filters
            </button>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
              MahaRERA Verified Listings
            </span>
          )}
        </div>
      </div>

      <form onSubmit={handleSearch} className="space-y-3 sm:space-y-3.5">
        {/* Unified Search Input Dock */}
        <div className="rounded-2xl bg-surface/90 border border-border p-1.5 flex items-center gap-2 transition-all focus-within:bg-white focus-within:border-brand-orange/60 focus-within:ring-4 focus-within:ring-brand-orange/10">
          <div className="flex-1 min-w-0 relative flex items-center">
            <MapPin className="ml-2.5 sm:ml-3 h-4 w-4 sm:h-5 sm:w-5 text-brand-orange shrink-0" aria-hidden="true" />
            <input
              id="hero-search-query"
              type="text"
              aria-label="Search by location, area, building, or project name"
              placeholder="Location, area, or project..."
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setNearMe(false);
              }}
              className="w-full h-10 sm:h-11 bg-transparent px-2.5 sm:px-3 text-sm text-ink placeholder:text-muted focus:outline-none min-w-0"
            />
            <button
              type="button"
              onClick={handleLocateMe}
              disabled={isLocating}
              className="shrink-0 mr-1 flex items-center gap-1 min-h-[34px] px-2.5 py-1.5 rounded-xl bg-white border border-border/80 shadow-sm text-[11px] sm:text-xs font-semibold text-brand-purple hover:border-brand-purple/40 hover:bg-purple-50/40 transition-colors disabled:opacity-50"
            >
              {isLocating ? (
                <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-brand-purple border-r-transparent" />
              ) : (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-3.5 w-3.5 shrink-0" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 22s-8-4.5-8-11.8A8 8 0 0 1 12 2a8 8 0 0 1 8 8.2c0 7.3-8 11.8-8 11.8z" />
                  <circle cx="12" cy="10" r="3" />
                </svg>
              )}
              <span>{nearMe ? 'Near Me' : 'Locate Me'}</span>
            </button>
          </div>

          <Button
            type="submit"
            variant="gradient"
            size="lg"
            isLoading={isNavigating}
            className="hidden md:inline-flex h-11 px-7 shrink-0 rounded-xl font-bold shadow-brand"
          >
            {!isNavigating && <Search className="mr-2 h-4 w-4" />}
            {isNavigating ? 'Searching...' : 'Search'}
          </Button>
        </div>

        {/* Clean Filter Controls: 2 columns on mobile, full horizontal bar on desktop */}
        <div
          className={`grid grid-cols-2 ${
            listingType === 'sale' ? 'md:grid-cols-6' : 'md:grid-cols-5'
          } gap-2 sm:gap-2.5 items-end`}
        >
          {/* Configuration */}
          <div>
            <label htmlFor="hero-filter-configuration" className="block text-[11px] font-medium text-muted mb-1 pl-0.5">
              Configuration
            </label>
            <select
              id="hero-filter-configuration"
              value={configuration}
              onChange={(e) => setConfiguration(e.target.value)}
              className={SELECT_CLS}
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
            <label htmlFor="hero-filter-budget" className="block text-[11px] font-medium text-muted mb-1 pl-0.5">
              {listingType === 'sale' ? 'Max Budget' : 'Max Rent'}
            </label>
            <select
              id="hero-filter-budget"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              className={SELECT_CLS}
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

          {/* Desktop Inline Secondary Filters */}
          <div className="hidden md:block">
            <label htmlFor="hero-filter-property-type" className="block text-[11px] font-medium text-muted mb-1 pl-0.5">
              Property Type
            </label>
            <select
              id="hero-filter-property-type"
              value={propertyType}
              onChange={(e) => setPropertyType(e.target.value)}
              className={SELECT_CLS}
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
              className="block text-[11px] font-medium text-muted mb-1 pl-0.5"
            >
              {listingType === 'sale' ? 'Possession' : 'Furnishing'}
            </label>
            {listingType === 'sale' ? (
              <select
                id="hero-filter-possession"
                value={possession}
                onChange={(e) => setPossession(e.target.value)}
                className={SELECT_CLS}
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
                className={SELECT_CLS}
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
              <label htmlFor="hero-filter-sale-type" className="block text-[11px] font-medium text-muted mb-1 pl-0.5">
                Sale Type
              </label>
              <select
                id="hero-filter-sale-type"
                value={saleType}
                onChange={(e) => setSaleType(e.target.value)}
                className={SELECT_CLS}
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
              className="w-full h-11 flex items-center justify-center gap-2 rounded-xl border border-border/80 bg-surface/80 text-xs font-semibold text-brand-orange hover:bg-brand-orange/5 hover:border-brand-orange/40 transition-colors"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              More Filters {activeAdvancedCount > 0 && `(${activeAdvancedCount})`}
            </button>
          </div>
        </div>

        {/* Mobile Actions Row: Primary Search + Compact Filter Trigger side-by-side */}
        <div className="flex md:hidden items-center gap-2 pt-0.5">
          <Button
            type="submit"
            variant="gradient"
            size="lg"
            isLoading={isNavigating}
            className="flex-1 h-11 rounded-xl font-bold shadow-brand whitespace-nowrap"
          >
            {!isNavigating && <Search className="mr-2 h-4 w-4 shrink-0" />}
            {isNavigating ? 'Searching...' : 'Search'}
          </Button>
          <button
            type="button"
            onClick={() => setIsMoreFiltersOpen(true)}
            className="shrink-0 h-11 px-4 flex items-center justify-center gap-1.5 rounded-xl border border-border bg-surface text-xs font-semibold text-ink hover:border-brand-orange transition-colors whitespace-nowrap"
          >
            <SlidersHorizontal className="h-3.5 w-3.5 text-brand-orange shrink-0" />
            <span>Filters{mobileMoreCount > 0 ? ` (${mobileMoreCount})` : ''}</span>
          </button>
        </div>
      </form>

      {filtersModal}
    </div>
  );
}
