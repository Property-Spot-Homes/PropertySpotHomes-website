'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight } from 'lucide-react';
import type {
  InsightLocalityTab,
  LocalityInsightsBundle,
} from '@/types/price-insights';
import {
  evaluateLocalityCardsVisibility,
} from '@/lib/utils/insights-visibility';
import {
  mergeInsightsConfig,
  type InsightsConfigBundle,
} from '@/lib/utils/insights-config';
import { renderInsightCardByKey } from './renderInsightCard';

interface LocalityInsightsGridProps {
  localitySlug: string;
  localityName: string;
  bundle: LocalityInsightsBundle;
  isProduction: boolean;
  browseHref: string;
  otherLocalities: InsightLocalityTab[];
  config?: InsightsConfigBundle;
}

export function LocalityInsightsGrid({
  localitySlug,
  localityName,
  bundle,
  isProduction,
  browseHref,
  otherLocalities,
  config,
}: LocalityInsightsGridProps) {
  const router = useRouter();
  const resolvedConfig = React.useMemo(
    () => config ?? mergeInsightsConfig(null, null),
    [config]
  );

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

  if (visibility.showEmptyLocalityFallback) {
    return (
      <div className="rounded-2xl border border-border bg-white p-8 text-center shadow-card space-y-5">
        <div className="space-y-2">
          <p className="text-lg font-bold font-heading text-ink">
            Market insights for {localityName} are not available yet
          </p>
          <p className="text-sm text-body max-w-xl mx-auto">
            Verified price trends, registration stats, and benchmarks will appear here once sufficient market activity is recorded for {localityName}.
          </p>
        </div>

        <div>
          <Link
            href={browseHref}
            className="inline-flex items-center gap-1.5 rounded-full bg-brand-orange px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#CF5033] transition-colors"
          >
            <span>Browse properties in {localityName}</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>

        {otherLocalities.length > 0 ? (
          <div className="pt-4 border-t border-border/70">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted mb-3">
              Explore insights in nearby localities
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              {otherLocalities.map((tab) => (
                <Link
                  key={tab.slug}
                  href={`/price-insights/${tab.slug}`}
                  className="rounded-full border border-border bg-surface px-3.5 py-1.5 text-xs font-semibold text-ink hover:border-brand-orange hover:text-brand-orange transition-colors"
                >
                  {tab.name}
                </Link>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
      {visibility.visibleKeys.map((cardKey) => (
        <React.Fragment key={cardKey}>
          {renderInsightCardByKey({
            cardKey,
            bundle,
            cardConfig: cardConfigByKey.get(cardKey),
            isProduction,
            activeSlug: localitySlug,
            browseHref,
            insightsTargetHref: `/price-insights/${localitySlug}`,
            onSelectTab: (slug) => router.push(`/price-insights/${slug}`),
            navigate: (href) => router.push(href),
          })}
        </React.Fragment>
      ))}
    </div>
  );
}
