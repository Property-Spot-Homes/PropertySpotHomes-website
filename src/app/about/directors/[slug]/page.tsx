import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { buildShareMetadata } from '@/lib/seo/metadata';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import {
  getAllDirectors,
  getDirectorBySlug,
  getDirectorMetaDescription,
  getOtherDirectors,
} from '@/lib/data/directors';
import {
  DirectorCard,
  DirectorPortrait,
} from '@/components/about/DirectorCard';
import {
  COMPANY_LEGAL_NAME,
  COMPANY_POSTAL_ADDRESS_JSONLD,
  OFFICIAL_RERA_NUMBER,
  OFFICIAL_SUPPORT_PHONE,
} from '@/lib/constants/company';

export function generateStaticParams() {
  return getAllDirectors().map((director) => ({
    slug: director.slug,
  }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const director = getDirectorBySlug(slug);

  if (!director) {
    return {
      title: 'Director Not Found | Property Spot Homes',
    };
  }

  return buildShareMetadata({
    title: `${director.name} – ${director.designation} | Property Spot Homes`,
    description: getDirectorMetaDescription(director),
    path: `/about/directors/${director.slug}`,
    imageUrl: director.photo,
    imageAlt: `${director.name} — ${director.designation}`,
  });
}

export default async function DirectorProfilePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const director = getDirectorBySlug(slug);

  if (!director) {
    notFound();
  }

  const otherDirectors = getOtherDirectors(director.slug);

  const personJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: director.name,
    jobTitle: director.designation,
    worksFor: {
      '@type': 'RealEstateAgent',
      name: COMPANY_LEGAL_NAME,
      telephone: OFFICIAL_SUPPORT_PHONE,
      identifier: OFFICIAL_RERA_NUMBER,
      address: COMPANY_POSTAL_ADDRESS_JSONLD,
    },
  };

  return (
    <div className="min-h-screen bg-surface font-sans">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(personJsonLd).replace(/</g, '\\u003c'),
        }}
      />

      {/* Breadcrumb & Back Link */}
      <div className="bg-white border-b border-border py-4">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-wrap items-center justify-between gap-4">
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-1.5 text-sm text-body flex-wrap"
          >
            <Link
              href="/"
              className="hover:text-[#B83D1F] transition-colors focus:outline-none focus-visible:underline"
            >
              Home
            </Link>
            <ChevronRight className="w-4 h-4 text-muted shrink-0" aria-hidden="true" />
            <Link
              href="/about"
              className="hover:text-[#B83D1F] transition-colors focus:outline-none focus-visible:underline"
            >
              About
            </Link>
            <ChevronRight className="w-4 h-4 text-muted shrink-0" aria-hidden="true" />
            <span className="font-semibold text-ink" aria-current="page">
              {director.name}
            </span>
          </nav>

          <Link
            href="/about#directors"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#B83D1F] hover:text-ink transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-orange focus-visible:ring-offset-2 rounded-md px-1"
          >
            <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            Back to About
          </Link>
        </div>
      </div>

      {/* Director Header & Bio */}
      <section className="py-12 sm:py-16 bg-white border-b border-border">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 sm:gap-12 items-start">
            {/* Portrait */}
            <div className="md:col-span-4 flex justify-center md:justify-start">
              <div className="w-full max-w-[280px] sm:max-w-[320px] rounded-2xl overflow-hidden border border-border shadow-md bg-white">
                <DirectorPortrait
                  name={director.name}
                  photo={director.photo}
                  sizes="(max-width: 768px) 280px, 320px"
                  priority={true}
                  circleClassName="w-28 h-28"
                  initialsClassName="text-4xl"
                />
              </div>
            </div>

            {/* Name, Designation, Bio, Expertise */}
            <div className="md:col-span-8 space-y-8">
              <header className="border-b border-border pb-6">
                <h1 className="text-3xl sm:text-4xl font-extrabold font-heading text-ink tracking-tight">
                  {director.name}
                </h1>
                <p className="text-[#B83D1F] font-semibold text-base sm:text-lg mt-2">
                  {director.designation}
                </p>
              </header>

              {/* Ordered Bio Blocks */}
              <div className="space-y-4">
                {director.bio.map((block, idx) =>
                  'p' in block ? (
                    <p
                      key={idx}
                      className="text-body text-base sm:text-lg leading-relaxed"
                    >
                      {block.p}
                    </p>
                  ) : (
                    <ul key={idx} className="space-y-2.5 pl-1 py-1">
                      {block.list.map((item) => (
                        <li
                          key={item}
                          className="flex items-start gap-3 text-body text-base sm:text-lg leading-relaxed"
                        >
                          <span
                            className="w-2 h-2 rounded-full bg-brand-orange mt-2.5 shrink-0"
                            aria-hidden="true"
                          />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  )
                )}
              </div>

              {/* Expertise */}
              <div className="pt-4 border-t border-border">
                <h2 className="text-2xl font-extrabold font-heading text-ink mb-4">
                  {director.expertiseHeading}
                </h2>
                <div className="flex flex-wrap gap-2.5">
                  {director.expertise.map((item) => (
                    <span
                      key={item}
                      className="inline-flex items-center px-4 py-2 rounded-full text-sm font-medium bg-surface border border-border text-ink"
                    >
                      {item}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Meet the Other Directors */}
      <section className="py-16 bg-surface">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <h2 className="text-2xl sm:text-3xl font-extrabold font-heading text-ink">
              Meet the other directors
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl mx-auto">
            {otherDirectors.map((other) => (
              <DirectorCard key={other.slug} director={other} />
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
