import React from 'react';
import { getLocalities } from '@/lib/api/localities';
import { LocalitiesExplorer } from '@/components/locality/LocalitiesExplorer';
import { Metadata } from 'next';
import { buildShareMetadata } from '@/lib/seo/metadata';

export const revalidate = 3600;

export const metadata: Metadata = buildShareMetadata({
  title: 'Explore All Localities | Property Spot Homes',
  description:
    'Neighborhood guides, property price benchmarks, and active listings across Naigaon, Vasai, Virar, and Mumbai Western Suburbs corridor.',
  path: '/localities',
});

export default async function LocalitiesPage() {
  const localities = await getLocalities();

  return <LocalitiesExplorer initialLocalities={localities} />;
}
