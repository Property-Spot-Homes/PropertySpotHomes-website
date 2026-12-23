import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight, ChevronRight, Home, MapPin } from 'lucide-react';
import {
  findInsightLocalityMetaStrict,
  getInsightLocalityTabs,
  getLocalityInsightsBundle,
  getLocalityInsightsIndexability,
} from '@/lib/api/price-insights';
import { getInsightsConfig } from '@/lib/api/insights-config';
import { formatPricePsf } from '@/lib/utils/format-indian';
import { buildProgrammaticSeoSlug } from '@/lib/utils/seo';
import type { Configuration } from '@/lib/types';
import { LocalityInsightsGrid } from '@/components/insights/LocalityInsightsGrid';
import { cn } from '@/components/ui/Button';

export const revalidate = 86400; // 24 hours ISR
export const dynamicParams = true;

const BASE_URL = 'https://propertyspothomes.com';
const POPULAR_BHK_CONFIGS: Configuration[] = ['1 BHK', '2 BHK', '3 BHK'];

interface LocalityPriceInsightsPageProps {
  params: Promise<{
    locality: string;
  }>;
}

export async function generateStaticParams() {
  const tabs = await getInsightLocalityTabs();
  return tabs.map((tab) => ({
    locality: tab.slug,
  }));
}

export async function generateMetadata({
  params,
}: LocalityPriceInsightsPageProps): Promise<Metadata> {
  const { locality } = await params;
  const meta = await findInsightLocalityMetaStrict(locality);
  if (!meta) {
    return { title: 'Locality Price Insights Not Found | Property Spot Homes' };
  }

  const [bundle, indexability, insightsConfig] = await Promise.all([
    getLocalityInsightsBundle(meta.slug),
    getLocalityInsightsIndexability(meta.slug),
    getInsightsConfig(),
  ]);

  if (!insightsConfig.settings.isSectionEnabled) {
    return {
      title: `Property Price Insights in ${meta.name} | Property Spot Homes`,
      robots: { index: false, follow: true },
    };
  }

  // Only include real (non-sample) metrics in SEO title/description
  const realRate =
    !bundle.priceTrend.isSample && bundle.priceTrend.latestAvgPsf
      ? formatPricePsf(bundle.priceTrend.latestAvgPsf, false)
      : !bundle.registrations.isSample && bundle.registrations.avgRatePsf > 0
      ? formatPricePsf(bundle.registrations.avgRatePsf, false)
      : bundle.askingPrice.medianPricePsf
      ? formatPricePsf(bundle.askingPrice.medianPricePsf, false)
      : null;

  const title = realRate
    ? `Property Price Insights in ${meta.name} (${realRate}) | Property Spot Homes`
    : `Property Price Insights in ${meta.name} | Property Spot Homes`;

  const descriptionParts: string[] = [
    `Property price trends, asking rates, and market insights in ${meta.name}, ${meta.region}.`,
  ];
  if (realRate) {
    descriptionParts.push(`Current benchmark rate: ${realRate}.`);
  }
  if (indexability.publishedListingCount >= 5) {
    descriptionParts.push(
      `Explore ${indexability.publishedListingCount} verified listings.`
    );
  }
  if (!bundle.registrations.isSample && bundle.registrations.transactions > 0) {
    descriptionParts.push(
      `${bundle.registrations.transactions.toLocaleString('en-IN')} IGR registered sales recorded.`
    );
  }

  const description = descriptionParts.join(' ').slice(0, 160);
  const canonicalUrl = `${BASE_URL}/price-insights/${meta.slug}`;

  return {
    title,
    description,
    alternates: {
      canonical: canonicalUrl,
    },
    robots: indexability.indexable
      ? { index: true, follow: true }
      : { index: false, follow: true },
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      siteName: 'Property Spot Homes',
      locale: 'en_IN',
      type: 'website',
      images: [
        {
          url: '/og-default.jpg',
          width: 1200,
          height: 630,
          alt: `Property Price Insights in ${meta.name}`,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: ['/og-default.jpg'],
    },
  };
}

export default async function LocalityPriceInsightsPage({
  params,
}: LocalityPriceInsightsPageProps) {
  const { locality } = await params;
  const meta = await findInsightLocalityMetaStrict(locality);
  if (!meta) {
    notFound();
  }

  const [tabs, bundle, insightsConfig] = await Promise.all([
    getInsightLocalityTabs(),
    getLocalityInsightsBundle(meta.slug),
    getInsightsConfig(),
  ]);

  if (!insightsConfig.settings.isSectionEnabled) {
    notFound();
  }

  const resolvedTabName = tabs.find((t) => t.slug === meta.slug)?.name ?? meta.name;

  const isProduction = true;
  const browseHref =
    meta.children.length === 1
      ? `/properties-in-${meta.children[0].slug}`
      : `/buy?q=${encodeURIComponent(meta.name)}`;

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Home',
        item: BASE_URL,
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'Localities',
        item: `${BASE_URL}/localities`,
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: `Property Price Insights in ${meta.name}`,
        item: `${BASE_URL}/price-insights/${meta.slug}`,
      },
    ],
  };

  return (
    <div className="min-h-screen bg-surface">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(breadcrumbJsonLd).replace(/</g, '\\u003c'),
        }}
      />

      {/* Page Header */}
      <header className="bg-white border-b border-border py-10 lg:py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-1.5 text-xs text-muted mb-4 flex-wrap"
          >
            <Link href="/" className="hover:text-ink transition-colors inline-flex items-center gap-1">
              <Home className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Home</span>
            </Link>
            <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
            <Link href="/localities" className="hover:text-ink transition-colors">
              Localities
            </Link>
            <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="font-semibold text-ink">{meta.name} Price Insights</span>
          </nav>

          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-brand-orange mb-1.5">
                <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{meta.region} Corridor</span>
              </div>
              <h1 className="text-3xl sm:text-4xl font-extrabold font-heading text-ink tracking-tight">
                Property Price Insights in {meta.name}
              </h1>
              <p className="mt-2 text-sm sm:text-base text-body max-w-2xl">
                Review asking rates per sq.ft (carpet area), Maharashtra IGR registration benchmarks, rental medians, and active developments in {meta.name}.
              </p>
            </div>

            <Link
              href={browseHref}
              className="inline-flex items-center gap-1.5 rounded-full bg-brand-orange px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#CF5033] transition-colors shrink-0 self-start md:self-auto"
            >
              <span>Browse listings in {meta.name}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>

          {/* Real Link Strip to Other Locality Insights Pages (Crawlable HTML Links) */}
          <nav
            aria-label="Explore price insights in other Mumbai and MMR localities"
            className="mt-7 pt-5 border-t border-border/70 flex items-center gap-2 overflow-x-auto hide-scrollbar min-w-0 w-full"
          >
            {tabs.map((tab) => {
              const isCurrent = tab.slug === meta.slug;
              return (
                <Link
                  key={tab.slug}
                  href={`/price-insights/${tab.slug}`}
                  aria-current={isCurrent ? 'page' : undefined}
                  className={cn(
                    'shrink-0 px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition-colors',
                    isCurrent
                      ? 'bg-ink text-white shadow-sm'
                      : 'bg-surface text-body border border-border hover:border-ink/30 hover:text-ink'
                  )}
                >
                  {tab.name}
                </Link>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Full-Width Responsive Grid of Insights Cards */}
      <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10">
        <LocalityInsightsGrid
          localitySlug={meta.slug}
          localityName={resolvedTabName}
          bundle={bundle}
          isProduction={isProduction}
          browseHref={browseHref}
          otherLocalities={tabs.filter((t) => t.slug !== meta.slug)}
          config={insightsConfig}
        />

        {/* Internal Links to Locality & Programmatic BHK Pages */}
        {meta.children.length > 0 ? (
          <section
            aria-labelledby="explore-locality-pages-heading"
            className="mt-12 rounded-2xl border border-border bg-white p-6 sm:p-8 shadow-card"
          >
            <h2
              id="explore-locality-pages-heading"
              className="text-xl font-bold font-heading text-ink"
            >
              Explore Homes in {meta.name}
            </h2>
            <p className="text-sm text-body mt-1">
              Jump directly to verified property listings and configuration guides across {meta.name}.
            </p>

            <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-4">
              {meta.children.map((child) => (
                <div
                  key={child.slug}
                  className="rounded-xl border border-border/80 bg-surface/60 p-4 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <Link
                      href={`/properties-in-${child.slug}`}
                      className="text-sm font-bold text-ink hover:text-brand-orange transition-colors inline-flex items-center gap-1"
                    >
                      <span>Properties in {child.name}</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </Link>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {POPULAR_BHK_CONFIGS.map((config) => (
                      <Link
                        key={config}
                        href={`/${buildProgrammaticSeoSlug(config, child.slug)}`}
                        className="rounded-full bg-white border border-border px-3 py-1 text-xs font-semibold text-body hover:border-brand-orange hover:text-brand-orange transition-colors"
                      >
                        {config} in {child.name}
                      </Link>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>
        ) : null}
      </main>
    </div>
  );
}
