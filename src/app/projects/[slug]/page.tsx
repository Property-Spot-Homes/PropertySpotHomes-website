import React from 'react';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import {
  getPublishedProjectBySlug,
  getPublishedProjectsForSitemap,
} from '@/lib/api/projects-public';
import { ProjectDetailClient } from '@/components/project/ProjectDetailClient';
import { resolveShareImageUrl } from '@/lib/seo/metadata';

export const revalidate = 3600;

export async function generateStaticParams() {
  const projects = await getPublishedProjectsForSitemap().catch(() => []);
  return projects.map((project) => ({ slug: project.slug }));
}

interface ProjectDetailPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: ProjectDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const project = await getPublishedProjectBySlug(slug);
  if (!project) {
    return { title: 'Project Not Found' };
  }

  const ogImage = resolveShareImageUrl(project.effective_media.coverImage);
  const canonicalUrl = `https://propertyspothomes.com/projects/${project.slug}`;
  const description =
    `${project.name} in ${project.locality_name}, ${project.region}. Register or sign in on Property Spot Homes to unlock verified pricing, photos, floor plans & MahaRERA details.`.substring(
      0,
      160
    );

  return {
    title: `${project.name} in ${project.locality_name} | Property Spot Homes`,
    description,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title: `${project.name} | Property Spot Homes`,
      description,
      url: canonicalUrl,
      images: [{ url: ogImage, width: 1200, height: 630, alt: project.name }],
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title: `${project.name} | Property Spot Homes`,
      description,
      images: [ogImage],
    },
  };
}

export default async function ProjectDetailPage({
  params,
}: ProjectDetailPageProps) {
  const { slug } = await params;
  const project = await getPublishedProjectBySlug(slug);
  if (!project) {
    notFound();
  }

  const canonicalUrl = `https://propertyspothomes.com/projects/${project.slug}`;
  const projectJsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'RealEstateListing',
        name: project.name,
        url: canonicalUrl,
        image: project.effective_media.coverImage
          ? [project.effective_media.coverImage]
          : undefined,
        address: {
          '@type': 'PostalAddress',
          addressLocality: project.locality_name,
          addressRegion: 'Maharashtra',
          addressCountry: 'IN',
        },
      },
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
            name: 'Buy',
            item: 'https://propertyspothomes.com/buy',
          },
          ...(project.locality_slug
            ? [
                {
                  '@type': 'ListItem',
                  position: 3,
                  name: project.locality_name,
                  item: `https://propertyspothomes.com/properties-in-${project.locality_slug}`,
                },
                {
                  '@type': 'ListItem',
                  position: 4,
                  name: project.name,
                  item: canonicalUrl,
                },
              ]
            : [
                {
                  '@type': 'ListItem',
                  position: 3,
                  name: project.name,
                  item: canonicalUrl,
                },
              ]),
        ],
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(projectJsonLd).replace(/</g, '\\u003c'),
        }}
      />
      <ProjectDetailClient project={project} />
    </>
  );
}
