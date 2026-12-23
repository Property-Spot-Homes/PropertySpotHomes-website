import { notFound } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { Metadata } from 'next';
import { getLocalityBySlug, getLocalities } from '@/lib/api/localities';
import { getGroupedPublicPropertyCards } from '@/lib/api/properties';
import { ListingPageTemplate } from '@/components/property/ListingPageTemplate';
import { parseProgrammaticSeoSlug, buildProgrammaticSeoSlug } from '@/lib/utils/seo';
import { isConfiguredNextImageSrc } from '@/lib/utils/property-gallery';
import { getLocalitySeoTemplates } from '@/lib/api/cms-pages';
import { interpolateLocalityTokens } from '@/lib/types/cms-pages';
import { Configuration } from '@/lib/types';
import { resolveShareImageUrl } from '@/lib/seo/metadata';
import {
  LocalityLandingPage,
  generateLocalityLandingMetadata,
  type LocalitySearchParams,
} from '@/components/locality/LocalityLandingPage';
import {
  MapPin, 
  TrendingUp, 
  Home, 
  ArrowLeft, 
  ShieldCheck, 
  CheckCircle2, 
  Building2, 
  HelpCircle,
  Train,
  ChevronRight
} from 'lucide-react';

export const revalidate = 300;

interface ProgrammaticSeoPageProps {
  params: Promise<{
    slug: string;
  }>;
  searchParams?: Promise<{
    q?: string;
    propertyType?: string;
    possession?: string;
    maxPrice?: string;
    minPrice?: string;
    sort?: 'default' | 'price-asc' | 'price-desc';
    page?: string;
  }>;
}

const POPULAR_CONFIGS: Configuration[] = ['1 BHK', '2 BHK', '3 BHK'];

function parseLocalityLandingSlug(slug: string): string | null {
  if (!slug.startsWith('properties-in-')) return null;
  const localitySlug = slug.slice('properties-in-'.length).trim();
  return localitySlug || null;
}

export async function generateStaticParams() {
  const localities = await getLocalities({ includePropertyCounts: false });
  const params: { slug: string }[] = [];

  for (const locality of localities) {
    params.push({
      slug: `properties-in-${locality.slug}`,
    });
    for (const config of POPULAR_CONFIGS) {
      params.push({
        slug: buildProgrammaticSeoSlug(config, locality.slug),
      });
    }
  }

  return params;
}

export async function generateMetadata({ params }: ProgrammaticSeoPageProps): Promise<Metadata> {
  const { slug } = await params;
  const localityLandingSlug = parseLocalityLandingSlug(slug);
  if (localityLandingSlug) {
    return generateLocalityLandingMetadata(localityLandingSlug);
  }

  const parsed = parseProgrammaticSeoSlug(slug);
  if (!parsed) {
    return { title: 'Page Not Found' };
  }

  const locality = await getLocalityBySlug(parsed.localitySlug);
  if (!locality) {
    return { title: 'Locality Not Found' };
  }

  // Smart Google noindex rule:
  // Programmatic SEO routes stay noindexed until that specific locality has >1 grouped card.
  const matchingResult = await getGroupedPublicPropertyCards({
    localitySlug: parsed.localitySlug,
    configuration: parsed.config,
    status: 'published',
    pageSize: 2,
  });

  const shouldIndex = matchingResult.total > 1;

  const title = `${parsed.config} Flats in ${locality.name} | Verified Apartments & Prices`;
  const rateClause =
    locality.avg_price_sqft > 0
      ? ` starting around ₹${locality.avg_price_sqft.toLocaleString('en-IN')}/sq.ft`
      : '';
  const description = `Explore verified ${parsed.config} flats for sale in ${locality.name}, ${locality.region}. Compare prices, carpet area, verified floor plans, and RERA approved builder projects${rateClause}.`;
  const canonicalUrl = `https://propertyspothomes.com/${slug}`;

  const shareImage = resolveShareImageUrl(locality.cover_image);

  return {
    title,
    description,
    robots: {
      index: shouldIndex,
      follow: true,
      googleBot: {
        index: shouldIndex,
        follow: true,
        'max-snippet': -1,
        'max-image-preview': 'large',
      },
    },
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      siteName: 'Property Spot Homes',
      images: [
        {
          url: shareImage,
          width: 1200,
          height: 630,
          alt: `${parsed.config} in ${locality.name}`,
        },
      ],
      locale: 'en_IN',
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [shareImage],
    },
  };
}

export default async function ProgrammaticSeoPage({ params, searchParams }: ProgrammaticSeoPageProps) {
  const [{ slug }, sp] = await Promise.all([
    params,
    searchParams ?? Promise.resolve({} as LocalitySearchParams),
  ]);

  const localityLandingSlug = parseLocalityLandingSlug(slug);
  if (localityLandingSlug) {
    return <LocalityLandingPage slug={localityLandingSlug} searchParams={sp} />;
  }

  const parsed = parseProgrammaticSeoSlug(slug);
  if (!parsed) {
    notFound();
  }

  const locality = await getLocalityBySlug(parsed.localitySlug);
  if (!locality) {
    notFound();
  }

  const page = sp?.page ? Math.max(1, parseInt(sp.page, 10)) : 1;
  const maxPrice = sp?.maxPrice && Number(sp.maxPrice) < 15000000
    ? Number(sp.maxPrice)
    : undefined;
  const minPrice = sp?.minPrice ? Number(sp.minPrice) : undefined;

  const [propertiesResult, allLocalities, seoTemplates] = await Promise.all([
    getGroupedPublicPropertyCards({
      localitySlug: locality.slug,
      configuration: parsed.config,
      status: 'published',
      query: sp?.q,
      propertyType: sp?.propertyType,
      possession: sp?.possession,
      maxPrice,
      minPrice,
      sortBy: sp?.sort as any,
      page,
      pageSize: 12,
    }),
    getLocalities(),
    getLocalitySeoTemplates(),
  ]);

  const tokenVars = {
    locality: locality.name,
    region: locality.region,
    avgPrice: locality.avg_price_sqft > 0 ? locality.avg_price_sqft.toLocaleString('en-IN') : '',
    config: parsed.config,
  };

  // Sibling configurations for internal cross-linking
  const siblingConfigs: Configuration[] = ['1 RK', '1 BHK', '2 BHK', '3 BHK'];

  // Other localities in the same region or nearby
  const siblingLocalities = allLocalities
    .filter((loc) => loc.slug !== locality.slug)
    .slice(0, 5);

  const liveAreas = propertiesResult.properties
    .map((p) => Number(p.carpet_area_sqft))
    .filter((n) => Number.isFinite(n) && n > 0);
  const liveCarpetSummary =
    liveAreas.length > 0
      ? Math.min(...liveAreas) === Math.max(...liveAreas)
        ? `${Math.min(...liveAreas).toLocaleString('en-IN')} sq.ft`
        : `${Math.min(...liveAreas).toLocaleString('en-IN')} – ${Math.max(...liveAreas).toLocaleString('en-IN')} sq.ft`
      : null;

  // Localized FAQs (BHK-specific + CMS template FAQs using real live data only)
  const cmsFaqs = seoTemplates.faqs.map((f) => {
    const usesAvg = f.question.includes('{avgPrice}') || f.answer.includes('{avgPrice}');
    return {
      question: interpolateLocalityTokens(f.question, tokenVars),
      answer:
        usesAvg && locality.avg_price_sqft <= 0
          ? `View verified unit-wise asking prices in ${locality.name} directly from live builder listings on Property Spot Homes.`
          : interpolateLocalityTokens(f.answer, tokenVars),
    };
  });

  const faqs = [
    {
      question: `What is the price range for ${parsed.config} flats in ${locality.name}?`,
      answer:
        locality.avg_price_sqft > 0
          ? `Based on current verified sale listings in ${locality.name}, asking rates average around ₹${locality.avg_price_sqft.toLocaleString('en-IN')} per sq.ft, varying by project amenities, station proximity, and possession status.`
          : `Browse live ${parsed.config} listings in ${locality.name} on Property Spot Homes to see unit-wise builder pricing and payment schedules.`,
    },
    {
      question: `What is the carpet area of a ${parsed.config} in ${locality.name}?`,
      answer: liveCarpetSummary
        ? `Available ${parsed.config} listings in ${locality.name} currently range from ${liveCarpetSummary} (RERA carpet area).`
        : `Contact our advisory desk or inspect individual project brochures in ${locality.name} for exact sanctioned RERA carpet areas.`,
    },
    ...cmsFaqs,
  ];

  // Schema.org JSON-LD Structured Data
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Home',
            item: 'https://propertyspothomes.com',
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: 'Localities',
            item: 'https://propertyspothomes.com/localities',
          },
          {
            '@type': 'ListItem',
            position: 3,
            name: locality.name,
            item: `https://propertyspothomes.com/properties-in-${locality.slug}`,
          },
          {
            '@type': 'ListItem',
            position: 4,
            name: `${parsed.config} Flats in ${locality.name}`,
            item: `https://propertyspothomes.com/${slug}`,
          },
        ],
      },
      {
        '@type': 'FAQPage',
        mainEntity: faqs.map((faq) => ({
          '@type': 'Question',
          name: faq.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: faq.answer,
          },
        })),
      },
    ],
  };

  return (
    <div>
      {/* Schema.org Injection */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c'),
        }}
      />

      {/* Hero Banner */}
      <div className="relative bg-ink text-white py-12 lg:py-16 overflow-hidden">
        <div className="absolute inset-0 -z-10">
          <Image
            src={locality.cover_image || '/placeholder-property.jpg'}
            alt={`${parsed.config} Flats in ${locality.name}`}
            fill
            sizes="100vw"
            unoptimized={!isConfiguredNextImageSrc(locality.cover_image || '/placeholder-property.jpg')}
            className="object-cover opacity-20"
            priority
          />
          <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/80 to-transparent" />
        </div>

        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {/* Breadcrumb Navigation */}
          <nav aria-label="Breadcrumb" className="mb-6 flex flex-wrap items-center gap-1.5 text-xs text-gray-300">
            <Link href="/" className="hover:text-white transition-colors">
              Home
            </Link>
            <ChevronRight className="h-3 w-3 text-gray-500" />
            <Link href="/localities" className="hover:text-white transition-colors">
              Localities
            </Link>
            <ChevronRight className="h-3 w-3 text-gray-500" />
            <Link href={`/properties-in-${locality.slug}`} className="hover:text-white transition-colors">
              {locality.name}
            </Link>
            <ChevronRight className="h-3 w-3 text-gray-500" />
            <span className="text-brand-orange font-medium">{parsed.config} Flats</span>
          </nav>

          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-3xl">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-orange uppercase tracking-wider mb-2">
                <MapPin className="h-3.5 w-3.5" />
                <span>{interpolateLocalityTokens(seoTemplates.corridorBadgeTemplate, tokenVars)} · MahaRERA Verified</span>
              </div>
              <h1 className="text-3xl sm:text-5xl font-extrabold font-heading text-white tracking-tight">
                {parsed.config} Flats in {locality.name}
              </h1>
              <p className="mt-3 text-sm sm:text-base text-gray-300 leading-relaxed">
                Browse verified {parsed.config} apartments for sale in {locality.name}. 
                Enjoy transparent pricing{liveCarpetSummary ? `, verified carpet layouts (${liveCarpetSummary})` : ', verified floor plans'}, 
                and RERA-registered builder projects with zero brokerage fees.
              </p>
            </div>

            {/* Quick Stats Badges */}
            <div className="flex items-center gap-4 sm:gap-6 bg-white/10 backdrop-blur-md px-5 py-3 rounded-xl border border-white/10 shrink-0">
              {locality.avg_price_sqft > 0 && (
                <div>
                  <div className="text-[11px] uppercase tracking-wider text-gray-400 font-semibold">
                    Avg. Asking
                  </div>
                  <div className="text-lg sm:text-xl font-bold text-brand-orange flex items-center gap-1">
                    <TrendingUp className="h-4 w-4" />
                    <span>₹ {locality.avg_price_sqft.toLocaleString('en-IN')}</span>
                    <span className="text-xs text-gray-300 font-normal">/ sq.ft</span>
                  </div>
                </div>
              )}
              <div className={locality.avg_price_sqft > 0 ? 'border-l border-white/20 pl-4 sm:pl-6' : ''}>
                <div className="text-[11px] uppercase tracking-wider text-gray-400 font-semibold">
                  Matching Homes
                </div>
                <div className="text-lg sm:text-xl font-bold text-white flex items-center gap-1">
                  <Home className="h-4 w-4 text-brand-rose" />
                  <span>{propertiesResult.total} Listed</span>
                </div>
              </div>
            </div>
          </div>

          {/* Quick Cross-Link Pill Navigation */}
          <div className="mt-8 pt-6 border-t border-white/10 flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider mr-2">
              Other Sizes in {locality.name}:
            </span>
            {siblingConfigs.map((cfg) => {
              const isCurrent = cfg === parsed.config;
              const linkUrl = buildProgrammaticSeoSlug(cfg, locality.slug);

              return isCurrent ? (
                <span
                  key={cfg}
                  className="px-3 py-1 rounded-full text-xs font-semibold bg-brand-orange text-white shadow-sm"
                >
                  {cfg} Flats
                </span>
              ) : (
                <Link
                  key={cfg}
                  href={`/${linkUrl}`}
                  className="px-3 py-1 rounded-full text-xs font-medium bg-white/10 hover:bg-white/20 text-gray-200 transition-colors"
                >
                  {cfg} Flats
                </Link>
              );
            })}
            <Link
              href={`/properties-in-${locality.slug}`}
              className="px-3 py-1 rounded-full text-xs font-medium bg-white/5 hover:bg-white/15 text-gray-300 transition-colors ml-auto flex items-center gap-1"
            >
              <span>View All Properties in {locality.name}</span>
              <ChevronRight className="h-3 w-3" />
            </Link>
          </div>
        </div>
      </div>

      {/* Main Filterable Listing Component */}
      <ListingPageTemplate
        title={`All ${parsed.config} Flats in ${locality.name}`}
        subtitle={`Discover currently available ${parsed.config} configurations in ${locality.name}. Filter by price, possession date, or property type.`}
        initialLocalitySlug={locality.slug}
        initialConfig={parsed.config}
        initialProperties={propertiesResult.properties}
        totalProperties={propertiesResult.total}
        currentPage={propertiesResult.page}
        totalPages={propertiesResult.totalPages}
        localities={allLocalities}
      />

      {/* SEO Information & Localized Buyer Guide */}
      <section className="bg-white border-t border-border py-12 lg:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Left Column: Locality & Buying Guide */}
            <div className="lg:col-span-7 space-y-6">
              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-brand-orange">
                  Buyer Guide & Market Insights
                </span>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-ink tracking-tight mt-1">
                  Buying a {parsed.config} Flat in {locality.name}
                </h2>
              </div>

              <div className="prose prose-sm text-body leading-relaxed space-y-4">
                <p>
                  {locality.name} has emerged as one of the most attractive micro-markets along the {locality.region} belt. 
                  Whether you are a first-time homebuyer looking for a budget-friendly home or upgrading to a spacious {parsed.config}, 
                  this locality provides a high standard of living with strong future capital appreciation potential.
                </p>
                <p>
                  {locality.description}
                </p>
              </div>

              {/* Feature Highlights Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div className="flex items-start gap-3 p-3.5 rounded-xl bg-surface border border-border">
                  <ShieldCheck className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
                  <div>
                    <div className="text-xs font-bold text-ink">100% RERA Verified</div>
                    <div className="text-xs text-body mt-0.5">Every builder project is vetted for clean title and approvals.</div>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3.5 rounded-xl bg-surface border border-border">
                  <CheckCircle2 className="h-5 w-5 text-brand-orange shrink-0 mt-0.5" />
                  <div>
                    <div className="text-xs font-bold text-ink">Zero Brokerage Guarantee</div>
                    <div className="text-xs text-body mt-0.5">Pay zero brokerage on all verified direct developer listings.</div>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3.5 rounded-xl bg-surface border border-border">
                  <Train className="h-5 w-5 text-blue-600 shrink-0 mt-0.5" />
                  <div>
                    <div className="text-xs font-bold text-ink">Daily Commute Friendly</div>
                    <div className="text-xs text-body mt-0.5">Quick access to local suburban train networks and highways.</div>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3.5 rounded-xl bg-surface border border-border">
                  <Building2 className="h-5 w-5 text-purple-600 shrink-0 mt-0.5" />
                  <div>
                    <div className="text-xs font-bold text-ink">Modern Amenities</div>
                    <div className="text-xs text-body mt-0.5">Gated townships with clubhouses, parks, and parking.</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column: Localized FAQs */}
            <div className="lg:col-span-5">
              <div className="bg-surface rounded-2xl p-6 border border-border">
                <div className="flex items-center gap-2 mb-4">
                  <HelpCircle className="h-5 w-5 text-brand-orange" />
                  <h3 className="text-lg font-bold text-ink">Frequently Asked Questions</h3>
                </div>

                <div className="space-y-4">
                  {faqs.map((faq, idx) => (
                    <div key={idx} className="border-b border-border/60 pb-3.5 last:border-0 last:pb-0">
                      <h4 className="text-sm font-semibold text-ink mb-1">
                        {faq.question}
                      </h4>
                      <p className="text-xs text-body leading-relaxed">
                        {faq.answer}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Sibling Localities Cross-Links */}
          {siblingLocalities.length > 0 && (
            <div className="mt-12 pt-8 border-t border-border">
              <h3 className="text-sm font-bold text-ink uppercase tracking-wider mb-4">
                Explore {parsed.config} Flats in Nearby Localities
              </h3>
              <div className="flex flex-wrap gap-2.5">
                {siblingLocalities.map((loc) => (
                  <Link
                    key={loc.id}
                    href={`/${buildProgrammaticSeoSlug(parsed.config, loc.slug)}`}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium bg-surface border border-border hover:border-brand-orange hover:text-brand-orange text-body transition-colors"
                  >
                    <MapPin className="h-3 w-3 text-brand-orange" />
                    <span>
                      {parsed.config} Flats in {loc.name}
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

