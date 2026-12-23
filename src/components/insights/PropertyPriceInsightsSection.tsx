'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import type {
  AskingPriceHistogramResponse,
  GovtRegistrationsResponse,
  HeatmapResponse,
  InsightLocalityTab,
  LocalityInsightsBundle,
  MicromarketComparisonResponse,
  PriceByPropertyTypeResponse,
  PriceTrendResponse,
  RentalSupplyResponse,
  TopDevelopersResponse,
  TopProjectsResponse,
} from '@/types/price-insights';
import {
  evaluateLocalityCardsVisibility,
  type InsightCardKey,
} from '@/lib/utils/insights-visibility';
import {
  formatInsightsTemplate,
  mergeInsightsConfig,
  resolveTintClass,
  type InsightsConfigBundle,
} from '@/lib/utils/insights-config';
import { renderInsightCardByKey } from './renderInsightCard';
import { cn } from '@/components/ui/Button';

interface PropertyPriceInsightsSectionProps {
  tabs: InsightLocalityTab[];
  initialLocalitySlug: string;
  initialBundle: LocalityInsightsBundle;
  isProduction: boolean;
  config?: InsightsConfigBundle;
}

async function fetchJsonStrict<T>(url: string, signal: AbortSignal): Promise<T> {
  const res = await fetch(url, { signal });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} fetching ${url}`);
  }
  return res.json() as Promise<T>;
}

export function PropertyPriceInsightsSection({
  tabs,
  initialLocalitySlug,
  initialBundle,
  isProduction,
  config,
}: PropertyPriceInsightsSectionProps) {
  const resolvedConfig = React.useMemo(
    () => config ?? mergeInsightsConfig(null, null),
    [config]
  );

  const router = useRouter();
  const [activeSlug, setActiveSlug] = React.useState(initialLocalitySlug);
  const [bundle, setBundle] = React.useState<LocalityInsightsBundle>(initialBundle);
  const [isLoading, setIsLoading] = React.useState(false);

  const cacheRef = React.useRef<Map<string, LocalityInsightsBundle>>(
    new Map([[initialLocalitySlug, initialBundle]])
  );
  const abortRef = React.useRef<AbortController | null>(null);
  const tabRefs = React.useRef<Array<HTMLButtonElement | null>>([]);
  const carouselRef = React.useRef<HTMLDivElement | null>(null);

  const [canScrollLeft, setCanScrollLeft] = React.useState(false);
  const [canScrollRight, setCanScrollRight] = React.useState(true);

  const activeTab = tabs.find((t) => t.slug === activeSlug) ?? tabs[0];
  const activeName = activeTab?.name ?? bundle.priceTrend.localityName;
  const browseHref = `/buy?q=${encodeURIComponent(activeName)}`;

  const cardConfigByKey = React.useMemo(
    () => new Map(resolvedConfig.cards.map((c) => [c.cardKey, c])),
    [resolvedConfig.cards]
  );

  const enabledCardKeys = React.useMemo(
    () =>
      resolvedConfig.cards
        .filter((c) => c.isEnabled)
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .map((c) => c.cardKey),
    [resolvedConfig.cards]
  );

  const visibility = evaluateLocalityCardsVisibility(
    {
      heatmap: bundle.heatmap,
      priceTrend: bundle.priceTrend,
      askingPrice: bundle.askingPrice,
      priceGuide: bundle.priceGuide,
      registrations: bundle.registrations,
      micromarkets: bundle.micromarkets,
      rentalSupply: bundle.rentalSupply,
      developers: bundle.developers,
      projects: bundle.projects,
    },
    {
      isProduction,
      minCards: resolvedConfig.settings.minInsightsCardsForSection,
      enabledKeys: enabledCardKeys,
    }
  );

  const renderOrderKeys: InsightCardKey[] = isLoading
    ? enabledCardKeys
    : visibility.visibleKeys;

  const updateScrollButtons = React.useCallback(() => {
    const el = carouselRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 8);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 8);
  }, []);

  React.useEffect(() => {
    updateScrollButtons();
    window.addEventListener('resize', updateScrollButtons);
    return () => window.removeEventListener('resize', updateScrollButtons);
  }, [updateScrollButtons, activeSlug, visibility.visibleCount]);

  const handleSelectLocality = React.useCallback(
    async (slug: string) => {
      if (slug === activeSlug) return;
      setActiveSlug(slug);

      if (typeof window !== 'undefined') {
        const url = new URL(window.location.href);
        url.searchParams.set('locality', slug);
        window.history.replaceState(null, '', url.toString());
      }

      const cached = cacheRef.current.get(slug);
      if (cached) {
        setBundle(cached);
        setIsLoading(false);
        return;
      }

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      setIsLoading(true);

      const encoded = encodeURIComponent(slug);
      try {
        const [
          heatmap,
          priceTrend,
          askingPrice,
          priceGuide,
          registrations,
          micromarkets,
          rentalSupply,
          developers,
          projects,
        ] = await Promise.all([
          fetchJsonStrict<HeatmapResponse>(`/api/insights/${encoded}/heatmap`, controller.signal),
          fetchJsonStrict<PriceTrendResponse>(`/api/insights/${encoded}/price-trend`, controller.signal),
          fetchJsonStrict<AskingPriceHistogramResponse>(`/api/insights/${encoded}/asking-price`, controller.signal),
          fetchJsonStrict<PriceByPropertyTypeResponse>(`/api/insights/${encoded}/price-guide`, controller.signal),
          fetchJsonStrict<GovtRegistrationsResponse>(`/api/insights/${encoded}/registrations`, controller.signal),
          fetchJsonStrict<MicromarketComparisonResponse>(`/api/insights/${encoded}/micromarkets`, controller.signal),
          fetchJsonStrict<RentalSupplyResponse>(`/api/insights/${encoded}/rental-supply`, controller.signal),
          fetchJsonStrict<TopDevelopersResponse>(`/api/insights/${encoded}/developers`, controller.signal),
          fetchJsonStrict<TopProjectsResponse>(`/api/insights/${encoded}/projects`, controller.signal),
        ]);

        const nextBundle: LocalityInsightsBundle = {
          heatmap,
          priceTrend,
          askingPrice,
          priceGuide,
          registrations,
          micromarkets,
          rentalSupply,
          developers,
          projects,
        };
        cacheRef.current.set(slug, nextBundle);
        setBundle(nextBundle);
      } catch (err: unknown) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        console.error('Failed to load locality price insights:', err);
      } finally {
        if (abortRef.current === controller) {
          setIsLoading(false);
        }
      }
    },
    [activeSlug]
  );

  const hasSyncedInitialUrlLocalityRef = React.useRef(false);
  React.useEffect(() => {
    if (hasSyncedInitialUrlLocalityRef.current || typeof window === 'undefined') return;
    hasSyncedInitialUrlLocalityRef.current = true;
    const requestedSlug = new URLSearchParams(window.location.search)
      .get('locality')
      ?.trim()
      .toLowerCase();
    if (!requestedSlug) return;
    const matchedTab = tabs.find((t) => t.slug === requestedSlug);
    if (matchedTab && matchedTab.slug !== activeSlug) {
      void handleSelectLocality(matchedTab.slug);
    }
  }, [tabs, activeSlug, handleSelectLocality]);

  const handleTabKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, idx: number) => {
    let nextIdx: number | null = null;
    if (e.key === 'ArrowRight') nextIdx = (idx + 1) % tabs.length;
    else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + tabs.length) % tabs.length;
    else if (e.key === 'Home') nextIdx = 0;
    else if (e.key === 'End') nextIdx = tabs.length - 1;

    if (nextIdx !== null) {
      e.preventDefault();
      const targetTab = tabs[nextIdx];
      tabRefs.current[nextIdx]?.focus();
      if (targetTab) {
        void handleSelectLocality(targetTab.slug);
      }
    }
  };

  const scrollCarousel = (direction: 'left' | 'right') => {
    const el = carouselRef.current;
    if (!el) return;
    const distance = Math.max(320, Math.round(el.clientWidth * 0.75));
    el.scrollBy({
      left: direction === 'left' ? -distance : distance,
      behavior: 'smooth',
    });
  };

  const handleCarouselKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      scrollCarousel('left');
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      scrollCarousel('right');
    }
  };

  const rawFooterLink = formatInsightsTemplate(
    resolvedConfig.settings.footerLinkTemplate,
    activeName,
    'Property Price Insights in {locality}'
  );
  const footerLinkLabel = rawFooterLink.endsWith('→')
    ? rawFooterLink.slice(0, -1).trim()
    : rawFooterLink;

  return (
    <section
      aria-labelledby="property-price-insights-heading"
      className="py-16 bg-white border-y border-border"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl mb-7">
          <h2
            id="property-price-insights-heading"
            className="text-2xl sm:text-3xl font-bold font-heading text-ink"
          >
            {resolvedConfig.settings.heading}
          </h2>
          <p className="mt-1.5 text-sm sm:text-base text-body">
            {resolvedConfig.settings.subtitle}
          </p>
        </div>

        {/* Locality Pill Tabs */}
        <div
          role="tablist"
          aria-label="Select locality for property price insights"
          className="flex items-center gap-2 overflow-x-auto hide-scrollbar pb-2 mb-6"
        >
          {tabs.map((tab, idx) => {
            const isSelected = tab.slug === activeSlug;
            return (
              <button
                key={tab.slug}
                ref={(el) => {
                  tabRefs.current[idx] = el;
                }}
                type="button"
                role="tab"
                id={`insight-tab-${tab.slug}`}
                aria-selected={isSelected}
                aria-controls="price-insights-carousel-panel"
                tabIndex={isSelected ? 0 : -1}
                onClick={() => void handleSelectLocality(tab.slug)}
                onKeyDown={(e) => handleTabKeyDown(e, idx)}
                className={cn(
                  'shrink-0 px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-orange/50',
                  isSelected
                    ? 'bg-ink text-white shadow-sm'
                    : 'bg-surface text-body border border-border hover:border-ink/30 hover:text-ink'
                )}
              >
                {tab.name}
              </button>
            );
          })}
        </div>

        {/* Hide carousel when fewer than minInsightsCardsForSection have data */}
        {!isLoading && !visibility.showSection ? (
          <div
            id="price-insights-carousel-panel"
            role="tabpanel"
            aria-labelledby={`insight-tab-${activeSlug}`}
            className="rounded-2xl border border-border bg-surface/70 px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <p className="text-sm text-body">
              Detailed market analytics for <strong className="text-ink">{activeName}</strong> are not available yet.
            </p>
            <Link
              href={browseHref}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-orange hover:text-[#CF5033] transition-colors shrink-0"
            >
              <span>{resolvedConfig.settings.browseFallbackText}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>
        ) : (
          <>
            <div
              id="price-insights-carousel-panel"
              role="tabpanel"
              aria-labelledby={`insight-tab-${activeSlug}`}
              className="relative group/carousel"
            >
              <button
                type="button"
                onClick={() => scrollCarousel('left')}
                disabled={!canScrollLeft}
                aria-label="Scroll insight cards left"
                className={cn(
                  'hidden md:flex items-center justify-center w-10 h-10 rounded-full bg-white border border-border shadow-md text-ink absolute -left-3 top-1/2 -translate-y-1/2 z-20 transition-all duration-200 hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-orange/50',
                  canScrollLeft
                    ? 'opacity-0 group-hover/carousel:opacity-100 focus:opacity-100'
                    : 'opacity-0 pointer-events-none'
                )}
              >
                <ChevronLeft className="w-5 h-5" />
              </button>

              <button
                type="button"
                onClick={() => scrollCarousel('right')}
                disabled={!canScrollRight}
                aria-label="Scroll insight cards right"
                className={cn(
                  'hidden md:flex items-center justify-center w-10 h-10 rounded-full bg-white border border-border shadow-md text-ink absolute -right-3 top-1/2 -translate-y-1/2 z-20 transition-all duration-200 hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-orange/50',
                  canScrollRight
                    ? 'opacity-0 group-hover/carousel:opacity-100 focus:opacity-100'
                    : 'opacity-0 pointer-events-none'
                )}
              >
                <ChevronRight className="w-5 h-5" />
              </button>

              <div
                ref={carouselRef}
                onScroll={updateScrollButtons}
                onKeyDown={handleCarouselKeyDown}
                tabIndex={0}
                aria-label={`Price insight cards for ${activeName}`}
                className="flex overflow-x-auto snap-x snap-mandatory hide-scrollbar gap-5 pb-3 -mx-4 px-4 sm:mx-0 sm:px-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-orange/30 rounded-2xl"
              >
                {renderOrderKeys.map((cardKey) => {
                  const cfg = cardConfigByKey.get(cardKey);
                  void resolveTintClass(cfg?.tintKey);
                  return (
                    <div
                      key={cardKey}
                      className="snap-start shrink-0 w-[85vw] sm:w-[370px] lg:w-[388px]"
                    >
                      {renderInsightCardByKey({
                        cardKey,
                        bundle,
                        cardConfig: cfg,
                        isProduction,
                        isLoading,
                        activeSlug,
                        browseHref,
                        insightsTargetHref: `/price-insights/${activeSlug}`,
                        onSelectTab: (slug) => void handleSelectLocality(slug),
                        navigate: (href) => router.push(href),
                      })}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="mt-5 flex items-center justify-end">
              <Link
                href={`/price-insights/${activeSlug}`}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-orange hover:text-[#CF5033] transition-colors"
              >
                <span>{footerLinkLabel}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
