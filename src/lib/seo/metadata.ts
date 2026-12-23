import type { Metadata } from 'next';

export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || 'https://propertyspothomes.com'
).replace(/\/+$/, '');

export const DEFAULT_OG_IMAGE_URL = `${SITE_URL}/og-default.jpg`;

export function resolveShareImageUrl(rawUrl?: string | null): string {
  const trimmed = rawUrl?.trim();
  if (!trimmed || trimmed === '/placeholder-property.jpg') {
    return DEFAULT_OG_IMAGE_URL;
  }
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  return `${SITE_URL}${trimmed.startsWith('/') ? '' : '/'}${trimmed}`;
}

export interface ShareMetadataOptions {
  title: string;
  description: string;
  path?: string;
  imageUrl?: string | null;
  imageAlt?: string;
  type?: 'website' | 'article';
  robots?: Metadata['robots'];
  keywords?: Metadata['keywords'];
}

/**
 * Builds consistent Next.js Metadata including complete Open Graph & Twitter tags
 * so link previews never break due to shallow-merged page metadata overrides.
 */
export function buildShareMetadata({
  title,
  description,
  path = '/',
  imageUrl,
  imageAlt,
  type = 'website',
  robots,
  keywords,
}: ShareMetadataOptions): Metadata {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const canonicalUrl = `${SITE_URL}${normalizedPath === '/' ? '' : normalizedPath}`;
  const resolvedImage = resolveShareImageUrl(imageUrl);
  const altText = imageAlt || title;

  return {
    title,
    description,
    ...(keywords ? { keywords } : {}),
    alternates: {
      canonical: canonicalUrl,
    },
    ...(robots ? { robots } : {}),
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      siteName: 'Property Spot Homes',
      locale: 'en_IN',
      type,
      images: [
        {
          url: resolvedImage,
          width: 1200,
          height: 630,
          alt: altText,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [resolvedImage],
    },
  };
}
