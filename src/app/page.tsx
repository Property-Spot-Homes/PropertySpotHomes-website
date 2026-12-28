import { Suspense } from 'react';
import type { Metadata } from 'next';
import { buildShareMetadata } from '@/lib/seo/metadata';
import { HeroSection } from '@/components/home/HeroSection';
import { FeaturedCarousel } from '@/components/home/FeaturedCarousel';
import { LocalityGrid } from '@/components/home/LocalityGrid';
import { PropertyTypeBrowse } from '@/components/home/PropertyTypeBrowse';
import { PropertyPriceInsights } from '@/components/insights/PropertyPriceInsights';
import { InsightCardSkeleton } from '@/components/insights/InsightCardShell';
import { RecentlyAdded } from '@/components/home/RecentlyAdded';
import { EMICalculator } from '@/components/home/EMICalculator';
import { FAQSection } from '@/components/home/FAQSection';
import { SocialMediaFeed } from '@/components/home/SocialMediaFeed';
import { BlogTeaser } from '@/components/home/BlogTeaser';
import { getFeaturedProperties, getRecentProperties } from '@/lib/api/properties';
import { getLocalities } from '@/lib/api/localities';
import { getGlobalSettings } from '@/lib/api/global-settings';
import { getVisiblePropertyCategories } from '@/lib/api/property-categories';
import { getVisibleFaqs } from '@/lib/api/faqs';
import { getPublishedPosts } from '@/lib/api/blog';
import { getSocialVideos } from '@/lib/api/social-videos';

export const revalidate = 300;

export const metadata: Metadata = buildShareMetadata({
  title: 'Property Spot Homes',
  description:
    'Discover properties for buy and rent across Naigaon, Vasai, Virar, Nalasopara, and Andheri corridor. Verified listings, direct lead connection, zero hassle.',
  path: '/',
  keywords: ['Property Spot', 'Real Estate Virar', 'Flats in Naigaon', 'Flats in Vasai', 'Mumbai Western Suburbs'],
  imageAlt: 'Property Spot Homes Private Limited',
});

function PriceInsightsSectionFallback() {
  return (
    <section className="py-16 bg-white border-y border-border" aria-busy="true">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="h-8 w-80 bg-gray-200 rounded-md animate-shimmer mb-2" />
        <div className="h-4 w-96 max-w-full bg-gray-200 rounded-md animate-shimmer mb-8" />
        <div className="flex gap-5 overflow-hidden">
          <div className="shrink-0 w-[85vw] sm:w-[370px] lg:w-[388px]">
            <InsightCardSkeleton pastelClassName="bg-[#F5F0FA]" />
          </div>
          <div className="shrink-0 w-[85vw] sm:w-[370px] lg:w-[388px]">
            <InsightCardSkeleton pastelClassName="bg-[#FDF2EE]" />
          </div>
          <div className="shrink-0 w-[85vw] sm:w-[370px] lg:w-[388px]">
            <InsightCardSkeleton pastelClassName="bg-[#FCF0F5]" />
          </div>
        </div>
      </div>
    </section>
  );
}

export default async function HomePage() {
  const [
    featuredProperties,
    recentProperties,
    localities,
    globalSettings,
    categories,
    faqs,
    blogPosts,
    socialVideos,
  ] = await Promise.all([
    getFeaturedProperties(8),
    getRecentProperties(8),
    getLocalities(),
    getGlobalSettings(),
    getVisiblePropertyCategories(),
    getVisibleFaqs(),
    getPublishedPosts(3),
    getSocialVideos(),
  ]);

  return (
    <div className="flex flex-col min-h-screen">
      <HeroSection settings={globalSettings} />
      <FeaturedCarousel properties={featuredProperties} />
      <LocalityGrid localities={localities} />
      <PropertyTypeBrowse categories={categories} />
      <Suspense fallback={<PriceInsightsSectionFallback />}>
        <PropertyPriceInsights />
      </Suspense>
      <RecentlyAdded properties={recentProperties} />
      <EMICalculator />
      <FAQSection faqs={faqs} />
      <SocialMediaFeed videos={socialVideos} />
      <BlogTeaser posts={blogPosts} />
    </div>
  );
}
