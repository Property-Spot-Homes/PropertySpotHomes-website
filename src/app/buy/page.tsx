import { ListingPageTemplate } from '@/components/property/ListingPageTemplate';
import { getGroupedPublicPropertyCards } from '@/lib/api/properties';
import { getLocalities } from '@/lib/api/localities';
import { Metadata } from 'next';

export const revalidate = 300;

export const metadata: Metadata = {
  title: 'Buy Property in Mumbai Western Suburbs | Property Spot Homes',
  description:
    'Find verified flats for sale in Virar, Vasai, Nalasopara, Naigaon, Bhayandar, Borivali, and Andheri. Verified developer projects and MahaRERA details.',
  alternates: {
    canonical: 'https://propertyspothomes.com/buy',
  },
  openGraph: {
    title: 'Buy Property in Mumbai Western Suburbs | Property Spot Homes',
    description: 'Verified flats for sale across Palghar–Andheri corridor. Direct builder connections.',
    url: 'https://propertyspothomes.com/buy',
    images: [{ url: 'https://propertyspothomes.com/og-default.jpg', width: 1200, height: 630 }],
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Buy Property in Mumbai Western Suburbs | Property Spot Homes',
    description: 'Verified flats for sale across Palghar–Andheri corridor. Direct builder connections.',
    images: ['https://propertyspothomes.com/og-default.jpg'],
  },
};

interface BuyPageProps {
  searchParams: Promise<{
    q?: string;
    locality?: string;
    config?: string;
    propertyType?: string;
    category?: string;
    possession?: string;
    maxPrice?: string;
    minPrice?: string;
    minArea?: string;
    maxArea?: string;
    furnishing?: string;
    parking?: string;
    bathrooms?: string;
    saleType?: string;
    sort?: 'default' | 'price-asc' | 'price-desc';
    page?: string;
  }>;
}

export default async function BuyPage({ searchParams }: BuyPageProps) {
  const sp = await searchParams;
  const page = sp.page ? Math.max(1, parseInt(sp.page, 10)) : 1;
  const maxPrice = sp.maxPrice && Number(sp.maxPrice) < 15000000 
    ? Number(sp.maxPrice) 
    : undefined;
  const minPrice = sp.minPrice ? Number(sp.minPrice) : undefined;
  const minArea = sp.minArea ? Number(sp.minArea) : undefined;
  const maxArea = sp.maxArea ? Number(sp.maxArea) : undefined;

  const [propertiesResult, localities] = await Promise.all([
    getGroupedPublicPropertyCards({
      listingType: 'sale',
      status: 'published',
      query: sp.q,
      localitySlug: sp.locality,
      configuration: sp.config,
      propertyType: sp.propertyType || sp.category,
      possession: sp.possession,
      maxPrice,
      minPrice,
      minArea,
      maxArea,
      furnishing: sp.furnishing,
      parking: sp.parking,
      bathrooms: sp.bathrooms,
      saleType: sp.saleType,
      sortBy: sp.sort,
      page,
      pageSize: 12,
    }),
    getLocalities({ includePropertyCounts: false }),
  ]);

  return (
    <ListingPageTemplate
      title="Properties for Sale"
      subtitle="Discover your ideal home across Mumbai's Western Suburbs with zero hassle and direct builder connections."
      initialListingType="sale"
      initialProperties={propertiesResult.properties}
      totalProperties={propertiesResult.total}
      currentPage={propertiesResult.page}
      totalPages={propertiesResult.totalPages}
      localities={localities}
    />
  );
}
