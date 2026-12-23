import React from 'react';
import { getAboutPageData } from '@/lib/api/about';
import { AboutPageView } from '@/components/about/AboutPageView';
import { buildShareMetadata } from '@/lib/seo/metadata';

export const revalidate = 3600;

export const metadata = buildShareMetadata({
  title: 'About Us | Property Spot Homes',
  description:
    'Learn about Property Spot Homes, our journey, leadership team, and our mission to simplify real estate in Mumbai.',
  path: '/about',
});

export default async function AboutPage() {
  const data = await getAboutPageData();
  return <AboutPageView data={data} />;
}
