import type { Metadata } from 'next';
import { getLocalities } from '@/lib/api/localities';
import {
  LocalityLandingPage,
  generateLocalityLandingMetadata,
  type LocalitySearchParams,
} from '@/components/locality/LocalityLandingPage';

export const revalidate = 300;

interface LocalityPageProps {
  params: Promise<{ slug: string }>;
  searchParams?: Promise<LocalitySearchParams>;
}

export async function generateStaticParams() {
  const localities = await getLocalities({ includePropertyCounts: false });
  return localities.map((loc) => ({ slug: loc.slug }));
}

export async function generateMetadata({ params }: LocalityPageProps): Promise<Metadata> {
  const { slug } = await params;
  return generateLocalityLandingMetadata(slug);
}

export default async function LocalityPropertiesPage({ params, searchParams }: LocalityPageProps) {
  const [{ slug }, sp] = await Promise.all([
    params,
    searchParams ?? Promise.resolve({} as LocalitySearchParams),
  ]);
  return <LocalityLandingPage slug={slug} searchParams={sp} />;
}
