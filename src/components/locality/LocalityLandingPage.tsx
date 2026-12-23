import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { ArrowLeft, Home, MapPin, TrendingUp } from 'lucide-react';
import { getLocalityBySlug, getLocalities } from '@/lib/api/localities';
import { getGroupedPublicPropertyCards } from '@/lib/api/properties';
import { getLocalitySeoTemplates } from '@/lib/api/cms-pages';
import { interpolateLocalityTokens } from '@/lib/types/cms-pages';
import { isConfiguredNextImageSrc } from '@/lib/utils/property-gallery';
import { ListingPageTemplate } from '@/components/property/ListingPageTemplate';
import { resolveShareImageUrl } from '@/lib/seo/metadata';

export interface LocalitySearchParams {
  q?: string;
  config?: string;
  propertyType?: string;
  category?: string;
  possession?: string;
  maxPrice?: string;
  minPrice?: string;
  sort?: 'default' | 'price-asc' | 'price-desc';
  page?: string;
}

export async function generateLocalityLandingMetadata(slug: string): Promise<Metadata> {
  const locality = await getLocalityBySlug(slug);
  if (!locality) return { title: 'Locality Not Found' };

  const [{ total: listingCount }, seoTemplates] = await Promise.all([
    getGroupedPublicPropertyCards({
      localitySlug: slug,
      status: 'published',
      pageSize: 1,
    }),
    getLocalitySeoTemplates(),
  ]);

  const shouldIndex = listingCount > 0;
  const tokenVars = {
    locality: locality.name,
    region: locality.region,
    avgPrice: locality.avg_price_sqft > 0 ? locality.avg_price_sqft.toLocaleString('en-IN') : '',
  };

  const fallbackDescription =
    locality.description && locality.description.length > 20
      ? locality.description
      : locality.avg_price_sqft > 0
        ? interpolateLocalityTokens(seoTemplates.metaDescriptionTemplate, tokenVars)
        : `Explore verified properties for sale in ${locality.name}, ${locality.region}. Direct MahaRERA-verified builder listings.`;

  const metaTitle =
    locality.seo_title?.trim() ||
    interpolateLocalityTokens(seoTemplates.metaTitleTemplate, tokenVars);
  const descriptionText = locality.seo_description?.trim() || fallbackDescription;
  const canonicalUrl = `https://propertyspothomes.com/properties-in-${locality.slug}`;

  const shareImage = resolveShareImageUrl(locality.cover_image);

  return {
    title: metaTitle,
    description: descriptionText.substring(0, 160),
    alternates: {
      canonical: canonicalUrl,
    },
    robots: shouldIndex
      ? { index: true, follow: true }
      : { index: false, follow: false },
    openGraph: {
      title: metaTitle,
      description: descriptionText.substring(0, 200),
      url: canonicalUrl,
      siteName: 'Property Spot Homes',
      locale: 'en_IN',
      images: [{ url: shareImage, width: 1200, height: 630, alt: `Properties in ${locality.name}` }],
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title: metaTitle,
      description: descriptionText.substring(0, 200),
      images: [shareImage],
    },
  };
}

export async function LocalityLandingPage({
  slug,
  searchParams = {},
}: {
  slug: string;
  searchParams?: LocalitySearchParams;
}) {
  const locality = await getLocalityBySlug(slug);
  if (!locality) {
    notFound();
  }

  const page = searchParams.page ? Math.max(1, parseInt(searchParams.page, 10)) : 1;
  const maxPrice =
    searchParams.maxPrice && Number(searchParams.maxPrice) < 15000000
      ? Number(searchParams.maxPrice)
      : undefined;
  const minPrice = searchParams.minPrice ? Number(searchParams.minPrice) : undefined;

  const [propertiesResult, allLocalities, seoTemplates] = await Promise.all([
    getGroupedPublicPropertyCards({
      localitySlug: locality.slug,
      status: 'published',
      query: searchParams.q,
      configuration: searchParams.config,
      propertyType: searchParams.propertyType || searchParams.category,
      possession: searchParams.possession,
      maxPrice,
      minPrice,
      sortBy: searchParams.sort,
      page,
      pageSize: 12,
    }),
    getLocalities({ includePropertyCounts: false }),
    getLocalitySeoTemplates(),
  ]);

  const tokenVars = {
    locality: locality.name,
    region: locality.region,
    avgPrice: locality.avg_price_sqft > 0 ? locality.avg_price_sqft.toLocaleString('en-IN') : '',
  };

  return (
    <div>
      {/* Locality Hero Banner */}
      <div className="relative bg-ink text-white py-12 lg:py-16 overflow-hidden">
        <div className="absolute inset-0 -z-10">
          <Image
            src={locality.cover_image || '/placeholder-property.jpg'}
            alt={locality.name}
            fill
            sizes="100vw"
            unoptimized={!isConfiguredNextImageSrc(locality.cover_image || '/placeholder-property.jpg')}
            className="object-cover opacity-25"
            priority
          />
          <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/80 to-transparent" />
        </div>

        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Link
            href="/localities"
            className="inline-flex min-h-[44px] items-center gap-1.5 text-xs font-semibold text-gray-300 hover:text-white mb-2 transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>All Localities</span>
          </Link>

          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div>
              <div className="inline-flex items-center gap-1 text-xs font-semibold text-[#FF8A6B] uppercase tracking-wider mb-2">
                <MapPin className="h-3.5 w-3.5" />
                <span>{interpolateLocalityTokens(seoTemplates.corridorBadgeTemplate, tokenVars)}</span>
              </div>
              <h1 className="text-3xl sm:text-5xl font-extrabold font-heading text-white tracking-tight">
                {interpolateLocalityTokens(seoTemplates.heroTitleTemplate, tokenVars)}
              </h1>
              <p className="mt-2.5 text-sm sm:text-base text-gray-300 max-w-2xl whitespace-pre-line leading-relaxed">
                {locality.description}
              </p>
            </div>

            <div className="flex items-center gap-6 bg-white/10 backdrop-blur-md px-5 py-3 rounded-xl border border-white/10 shrink-0">
              {locality.avg_price_sqft > 0 && (
                <div>
                  <div className="text-[11px] uppercase tracking-wider text-gray-300 font-semibold">
                    Avg. Asking
                  </div>
                  <div className="text-xl font-bold text-[#FF8A6B] flex items-center gap-1">
                    <TrendingUp className="h-4 w-4" />
                    <span>₹ {locality.avg_price_sqft.toLocaleString('en-IN')}</span>
                    <span className="text-xs text-gray-300 font-normal">/ sq.ft</span>
                  </div>
                </div>
              )}
              <div className={locality.avg_price_sqft > 0 ? 'border-l border-white/20 pl-6' : ''}>
                <div className="text-[11px] uppercase tracking-wider text-gray-300 font-semibold">
                  Listings
                </div>
                <div className="text-xl font-bold text-white flex items-center gap-1">
                  <Home className="h-4 w-4 text-rose-300" />
                  <span>{propertiesResult.total} Homes</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Embedded Listings Filter & Grid */}
      <ListingPageTemplate
        title={interpolateLocalityTokens(seoTemplates.listingsTitleTemplate, tokenVars)}
        subtitle={interpolateLocalityTokens(seoTemplates.listingsSubtitleTemplate, tokenVars)}
        initialLocalitySlug={locality.slug}
        initialProperties={propertiesResult.properties}
        totalProperties={propertiesResult.total}
        currentPage={propertiesResult.page}
        totalPages={propertiesResult.totalPages}
        localities={allLocalities}
      />

      {/* Locality SEO FAQs */}
      {seoTemplates.faqs.length > 0 && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 border-t border-border">
          <h2 className="font-bold text-xl text-ink mb-6">
            Frequently Asked Questions — {locality.name}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {seoTemplates.faqs.map((faq, idx) => {
              const usesAvgPrice = faq.question.includes('{avgPrice}') || faq.answer.includes('{avgPrice}');
              const resolvedAnswer =
                usesAvgPrice && locality.avg_price_sqft <= 0
                  ? `Explore live unit-wise pricing and carpet areas for ${locality.name} directly in our verified listings above.`
                  : interpolateLocalityTokens(faq.answer, tokenVars);
              return (
                <div
                  key={idx}
                  className="rounded-xl border border-border bg-white p-5 space-y-2"
                >
                  <h3 className="font-semibold text-sm text-ink">
                    {interpolateLocalityTokens(faq.question, tokenVars)}
                  </h3>
                  <p className="text-xs text-body leading-relaxed">
                    {resolvedAnswer}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Internal Linking: Related Blog Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 border-t border-border">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-bold text-lg text-ink">
              {interpolateLocalityTokens(seoTemplates.blogHeadingTemplate, tokenVars)}
            </h2>
            <p className="text-sm text-body mt-0.5">
              {interpolateLocalityTokens(seoTemplates.blogSubtitleTemplate, tokenVars)}
            </p>
          </div>
          <Link
            href="/blog"
            className="inline-flex min-h-[44px] items-center gap-2 px-4 py-2 bg-surface border border-border rounded-full text-sm font-semibold text-ink hover:border-brand-orange hover:text-brand-orange transition-colors shrink-0 self-start sm:self-auto"
          >
            View All Articles →
          </Link>
        </div>
      </div>
    </div>
  );
}
