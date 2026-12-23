import {
  getInsightLocalityTabs,
  getLocalityInsightsBundle,
} from '@/lib/api/price-insights';
import { getInsightsConfig } from '@/lib/api/insights-config';
import { PropertyPriceInsightsSection } from './PropertyPriceInsightsSection';

interface PropertyPriceInsightsProps {
  initialLocalitySlug?: string;
}

export async function PropertyPriceInsights({
  initialLocalitySlug,
}: PropertyPriceInsightsProps = {}) {
  const [tabs, config] = await Promise.all([
    getInsightLocalityTabs(),
    getInsightsConfig(),
  ]);

  if (!config.settings.isSectionEnabled || tabs.length === 0) {
    return null;
  }

  const configuredDefault = config.settings.defaultLocalitySlug
    ? tabs.find((t) => t.slug === config.settings.defaultLocalitySlug)?.slug
    : undefined;

  const validSlug =
    tabs.find((t) => t.slug === initialLocalitySlug)?.slug ??
    configuredDefault ??
    tabs[0].slug;

  const initialBundle = await getLocalityInsightsBundle(validSlug);

  return (
    <PropertyPriceInsightsSection
      tabs={tabs}
      initialLocalitySlug={validSlug}
      initialBundle={initialBundle}
      isProduction={true}
      config={config}
    />
  );
}
