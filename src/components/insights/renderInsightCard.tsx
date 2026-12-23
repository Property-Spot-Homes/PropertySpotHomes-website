'use client';

import * as React from 'react';
import type { LocalityInsightsBundle } from '@/types/price-insights';
import type { InsightCardKey } from '@/lib/utils/insights-visibility';
import type { InsightsCardConfig } from '@/lib/utils/insights-config';
import { PropertyRatesHeatmapCard } from './PropertyRatesHeatmapCard';
import { PriceTrendCard } from './PriceTrendCard';
import { AskingPriceCard } from './AskingPriceCard';
import { PriceByPropertyTypeCard } from './PriceByPropertyTypeCard';
import { GovtRegistrationsCard } from './GovtRegistrationsCard';
import { MicromarketComparisonCard } from './MicromarketComparisonCard';
import { RentalSupplyCard } from './RentalSupplyCard';
import { TopDevelopersCard } from './TopDevelopersCard';
import { TopProjectsCard } from './TopProjectsCard';

interface RenderInsightCardParams {
  cardKey: InsightCardKey;
  bundle: LocalityInsightsBundle;
  cardConfig?: InsightsCardConfig;
  isProduction: boolean;
  isLoading?: boolean;
  activeSlug: string;
  browseHref: string;
  onSelectTab: (slug: string) => void;
  navigate: (href: string) => void;
  insightsTargetHref: string;
}

export function renderInsightCardByKey({
  cardKey,
  bundle,
  cardConfig,
  isProduction,
  isLoading = false,
  onSelectTab,
  navigate,
  browseHref,
  insightsTargetHref,
}: RenderInsightCardParams): React.ReactNode {
  switch (cardKey) {
    case 'heatmap':
      return (
        <PropertyRatesHeatmapCard
          data={bundle.heatmap}
          isProduction={isProduction}
          isLoading={isLoading}
          cardConfig={cardConfig}
          onSelectTab={onSelectTab}
          onExploreInsights={() => navigate(insightsTargetHref)}
        />
      );
    case 'priceTrend':
      return (
        <PriceTrendCard
          data={bundle.priceTrend}
          isLoading={isLoading}
          cardConfig={cardConfig}
          onExploreTrend={() => navigate(insightsTargetHref)}
        />
      );
    case 'askingPrice':
      return (
        <AskingPriceCard
          data={bundle.askingPrice}
          isLoading={isLoading}
          cardConfig={cardConfig}
          onExploreAskingPrice={() => navigate(browseHref)}
        />
      );
    case 'priceGuide':
      return (
        <PriceByPropertyTypeCard
          data={bundle.priceGuide}
          isLoading={isLoading}
          cardConfig={cardConfig}
          onExploreAll={() => navigate(browseHref)}
        />
      );
    case 'registrations':
      return (
        <GovtRegistrationsCard
          data={bundle.registrations}
          isLoading={isLoading}
          cardConfig={cardConfig}
          onExploreRegistrations={() => navigate(insightsTargetHref)}
        />
      );
    case 'micromarkets':
      return (
        <MicromarketComparisonCard
          data={bundle.micromarkets}
          isLoading={isLoading}
          cardConfig={cardConfig}
          onExploreMicromarkets={() => navigate(insightsTargetHref)}
        />
      );
    case 'rentalSupply':
      return (
        <RentalSupplyCard
          data={bundle.rentalSupply}
          isLoading={isLoading}
          cardConfig={cardConfig}
          onExploreRentals={() => navigate(bundle.rentalSupply.viewMoreHref)}
        />
      );
    case 'developers':
      return (
        <TopDevelopersCard
          data={bundle.developers}
          isLoading={isLoading}
          cardConfig={cardConfig}
          onExploreDevelopers={() => navigate(bundle.developers.viewMoreHref)}
        />
      );
    case 'projects':
      return (
        <TopProjectsCard
          data={bundle.projects}
          isLoading={isLoading}
          cardConfig={cardConfig}
          onExploreProjects={() => navigate(bundle.projects.viewMoreHref)}
        />
      );
  }
}
