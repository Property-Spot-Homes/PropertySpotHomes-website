import { SITE_URL, resolveShareImageUrl } from './metadata.ts';

export interface BlogSeoSource {
  title: string;
  slug: string;
  seo_title?: string | null;
  meta_description?: string | null;
  excerpt?: string | null;
  cover_image?: string | null;
  cover_image_alt?: string | null;
  focus_keyword?: string | null;
  secondary_keywords?: string[] | null;
  tags?: string[] | null;
  category?: string | null;
  author?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface ResolvedBlogSeo {
  canonicalUrl: string;
  metaTitle: string;
  ogTitle: string;
  metaDescription: string;
  imageUrl: string;
  imageAlt: string;
  keywords: string[];
}

/**
 * Splits a comma- or newline-separated keyword string into unique clean terms
 * (case-insensitive deduplication preserving first-seen casing).
 */
export function parseKeywordsInput(raw?: string | null): string[] {
  if (!raw || typeof raw !== 'string') return [];
  const seen = new Set<string>();
  const result: string[] = [];

  for (const part of raw.split(/[,\n]+/)) {
    const clean = part.trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(clean);
  }

  return result;
}

/**
 * Merges focus keyword, secondary keywords, and article tags into a single
 * deduplicated list for metadata and Article JSON-LD.
 */
export function mergeBlogKeywords(
  focusKeyword?: string | null,
  secondaryKeywords?: string[] | null,
  tags?: string[] | null
): string[] {
  const seen = new Set<string>();
  const merged: string[] = [];

  const pushUnique = (item?: string | null) => {
    const clean = item?.trim();
    if (!clean) return;
    const key = clean.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    merged.push(clean);
  };

  pushUnique(focusKeyword);
  for (const kw of secondaryKeywords ?? []) pushUnique(kw);
  for (const tag of tags ?? []) pushUnique(tag);

  return merged;
}

/**
 * Resolves consistent on-page SEO metadata, canonical URL, image alt text,
 * and merged keywords for a blog post with safe fallbacks.
 */
export function resolveBlogSeoFields(post: BlogSeoSource): ResolvedBlogSeo {
  const normalizedSlug = post.slug.trim().replace(/^\/+|\/+$/g, '');
  const canonicalUrl = `${SITE_URL}/blog/${normalizedSlug}`;
  const customTitle = post.seo_title?.trim();
  const metaTitle = customTitle || `${post.title} | Property Spot Homes Blog`;
  const ogTitle = customTitle || post.title;
  const metaDescription =
    post.meta_description?.trim() ||
    post.excerpt?.trim() ||
    `Read ${post.title} on the Property Spot Homes Blog.`;
  const imageUrl = resolveShareImageUrl(post.cover_image);
  const imageAlt = post.cover_image_alt?.trim() || post.title;
  const keywords = mergeBlogKeywords(
    post.focus_keyword,
    post.secondary_keywords,
    post.tags
  );

  return {
    canonicalUrl,
    metaTitle,
    ogTitle,
    metaDescription,
    imageUrl,
    imageAlt,
    keywords,
  };
}

/**
 * Builds combined Article + BreadcrumbList JSON-LD structured data for /blog/[slug].
 */
export function buildBlogPostJsonLd(
  post: BlogSeoSource & { resolvedCoverUrl?: string }
) {
  const seo = resolveBlogSeoFields(post);
  const authorName = post.author?.trim() || 'Property Spot Homes Editorial';
  const isOrgAuthor = /property\s*spot/i.test(authorName);
  const imageForSchema = post.resolvedCoverUrl?.trim() || seo.imageUrl;

  const articleNode: Record<string, unknown> = {
    '@type': 'Article',
    '@id': `${seo.canonicalUrl}#article`,
    headline: seo.ogTitle,
    description: seo.metaDescription,
    image: [imageForSchema],
    url: seo.canonicalUrl,
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': seo.canonicalUrl,
    },
    ...(post.created_at ? { datePublished: post.created_at } : {}),
    ...(post.updated_at || post.created_at
      ? { dateModified: post.updated_at || post.created_at }
      : {}),
    author: isOrgAuthor
      ? {
          '@type': 'Organization',
          name: authorName,
          url: SITE_URL,
        }
      : {
          '@type': 'Person',
          name: authorName,
        },
    publisher: {
      '@type': 'Organization',
      name: 'Property Spot Homes Private Limited',
      url: SITE_URL,
      logo: {
        '@type': 'ImageObject',
        url: `${SITE_URL}/icon.png`,
      },
    },
    articleSection: post.category?.trim() || 'Real Estate Guide',
  };

  if (seo.keywords.length > 0) {
    articleNode.keywords = seo.keywords.join(', ');
  }

  return {
    '@context': 'https://schema.org',
    '@graph': [
      articleNode,
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Home',
            item: SITE_URL,
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: 'Blog',
            item: `${SITE_URL}/blog`,
          },
          {
            '@type': 'ListItem',
            position: 3,
            name: post.title,
            item: seo.canonicalUrl,
          },
        ],
      },
    ],
  };
}
