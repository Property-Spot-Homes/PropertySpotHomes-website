import { ListingPageTemplate } from '@/components/property/ListingPageTemplate';
import { getGroupedPublicPropertyCards } from '@/lib/api/properties';
import { getLocalities } from '@/lib/api/localities';
import { Metadata } from 'next';

export const revalidate = 300;

export const metadata: Metadata = {
  title: 'Rent Property in Mumbai Western Suburbs | Property Spot Homes',
  description:
    'Find verified flats for rent in Virar, Vasai, Nalasopara, Naigaon, and Andheri. No brokerage, verified landlords, immediate possession available.',
  alternates: {
    canonical: 'https://propertyspothomes.com/rent',
  },
  openGraph: {
    title: 'Rent Property in Mumbai Western Suburbs | Property Spot Homes',
    description: 'Verified rental properties across the Palghar–Andheri corridor.',
    url: 'https://propertyspothomes.com/rent',
    images: [{ url: 'https://propertyspothomes.com/og-default.jpg', width: 1200, height: 630 }],
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Rent Property in Mumbai Western Suburbs | Property Spot Homes',
    description: 'Verified rental properties across the Palghar–Andheri corridor.',
    images: ['https://propertyspothomes.com/og-default.jpg'],
  },
};

interface RentPageProps {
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

export default async function RentPage({ searchParams }: RentPageProps) {
  const sp = await searchParams;
  const page = sp.page ? Math.max(1, parseInt(sp.page, 10)) : 1;
  const maxPrice = sp.maxPrice && Number(sp.maxPrice) < 150000 
    ? Number(sp.maxPrice) 
    : undefined;
  const minPrice = sp.minPrice ? Number(sp.minPrice) : undefined;
  const minArea = sp.minArea ? Number(sp.minArea) : undefined;
  const maxArea = sp.maxArea ? Number(sp.maxArea) : undefined;

  const [propertiesResult, localities] = await Promise.all([
    getGroupedPublicPropertyCards({
      listingType: 'rent',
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
      title="Properties for Rent"
      subtitle="Find ready-to-move rental flats and apartments with verified landlords and zero hassle."
      initialListingType="rent"
      initialProperties={propertiesResult.properties}
      totalProperties={propertiesResult.total}
      currentPage={propertiesResult.page}
      totalPages={propertiesResult.totalPages}
      localities={localities}
    />
  );
}
