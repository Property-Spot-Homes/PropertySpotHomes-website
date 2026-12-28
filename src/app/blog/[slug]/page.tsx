import React from 'react';
import { notFound, permanentRedirect } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { Calendar, Clock, ChevronLeft, ChevronRight, Share2, Facebook, Twitter, Linkedin } from 'lucide-react';
import { getPostBySlug, getPublishedPosts, resolveBlogSlugRedirect } from '@/lib/api/blog';
import { getProperties } from '@/lib/api/properties';
import { Badge } from '@/components/ui/Badge';
import { isConfiguredNextImageSrc } from '@/lib/utils/property-gallery';
import { sanitizeBlogHtml } from '@/lib/utils/sanitize-html';
import { buildBlogPostJsonLd, resolveBlogSeoFields } from '@/lib/seo/blog-seo';
import type { Metadata } from 'next';

export const revalidate = 3600;

export async function generateStaticParams() {
  const posts = await getPublishedPosts();
  return posts.map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPostBySlug(slug);
  if (!post) {
    return {
      title: 'Article Not Found | Property Spot Homes Blog',
      robots: { index: false, follow: false },
    };
  }

  const seo = resolveBlogSeoFields(post);

  return {
    title: seo.metaTitle,
    description: seo.metaDescription,
    ...(seo.keywords.length > 0 ? { keywords: seo.keywords } : {}),
    alternates: {
      canonical: seo.canonicalUrl,
    },
    openGraph: {
      title: seo.ogTitle,
      description: seo.metaDescription,
      url: seo.canonicalUrl,
      siteName: 'Property Spot Homes',
      locale: 'en_IN',
      images: [{ url: seo.imageUrl, width: 1200, height: 630, alt: seo.imageAlt }],
      type: 'article',
      publishedTime: post.created_at,
      modifiedTime: post.updated_at || post.created_at,
      authors: [post.author || 'Property Spot Homes Editorial'],
    },
    twitter: {
      card: 'summary_large_image',
      title: seo.ogTitle,
      description: seo.metaDescription,
      images: [seo.imageUrl],
    },
  };
}

const FALLBACK_COVER = 'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=800&q=80';

function resolveBlogCoverUrl(url?: string | null): string {
  if (!url || url.includes('1541888081682-12cb4fa34f18')) {
    return FALLBACK_COVER;
  }
  return url;
}

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export default async function BlogPostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [post, recentPosts, { properties: featuredProperties }] = await Promise.all([
    getPostBySlug(slug),
    getPublishedPosts(4),
    getProperties({ status: 'published', pageSize: 3 }),
  ]);

  if (!post) {
    const redirectedSlug = await resolveBlogSlugRedirect(slug);
    if (redirectedSlug && redirectedSlug !== slug) {
      permanentRedirect(`/blog/${redirectedSlug}`);
    }
    notFound();
  }

  const relatedPosts = recentPosts.filter((p) => p.id !== post.id).slice(0, 2);
  const coverUrl = resolveBlogCoverUrl(post.cover_image);
  const seo = resolveBlogSeoFields(post);
  const articleJsonLd = buildBlogPostJsonLd({
    ...post,
    resolvedCoverUrl: coverUrl,
  });
  const hasHtmlTags = /<\/?[a-z][\s\S]*>/i.test(post.content);

  return (
    <div className="min-h-screen bg-surface pb-20">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(articleJsonLd).replace(/</g, '\\u003c'),
        }}
      />
      {/* Hero Header */}
      <section className="bg-ink text-white pt-32 pb-32 px-4 relative">
        <div className="max-w-4xl mx-auto">
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-xs text-gray-400 mb-6">
            <Link href="/" className="hover:text-brand-orange transition-colors">
              Home
            </Link>
            <ChevronRight className="w-3.5 h-3.5 text-gray-600" aria-hidden="true" />
            <Link href="/blog" className="inline-flex items-center hover:text-brand-orange transition-colors">
              Blog
            </Link>
            <ChevronRight className="w-3.5 h-3.5 text-gray-600" aria-hidden="true" />
            <span className="text-gray-300 line-clamp-1">{post.title}</span>
          </nav>

          <Link
            href="/blog"
            className="inline-flex items-center text-sm text-gray-400 hover:text-brand-orange transition-colors mb-8"
          >
            <ChevronLeft className="w-4 h-4 mr-1" /> Back to Blog
          </Link>

          <div className="mb-6">
            <Badge variant="available" className="bg-brand-orange text-white border-transparent">
              {post.category}
            </Badge>
          </div>

          <h1 className="text-3xl sm:text-5xl font-extrabold font-heading text-white mb-6 leading-tight">
            {post.title}
          </h1>

          <div className="flex flex-wrap items-center gap-6 text-sm text-gray-400">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4" /> {formatDate(post.created_at)}
            </div>
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4" /> {post.read_time} min read
            </div>
            <div className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-gray-600"></span>
              By {post.author || 'Property Spot Homes Editorial'}
            </div>
          </div>
        </div>
      </section>

      {/* Main Content Area */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 -mt-20 relative z-10">
        {/* Cover Image */}
        <div className="relative aspect-video w-full rounded-2xl overflow-hidden shadow-2xl mb-12 border border-border bg-white">
          <Image
            src={coverUrl}
            alt={seo.imageAlt}
            fill
            sizes="(max-width: 1024px) 100vw, 896px"
            unoptimized={!isConfiguredNextImageSrc(coverUrl)}
            className="object-cover"
            priority
          />
        </div>

        {/* Article Body & Sidebar */}
        <div className="flex flex-col md:flex-row gap-12">
          {/* Social Share (Desktop left sidebar) */}
          <div className="hidden md:flex flex-col items-center gap-4 pt-4 sticky top-24 h-fit">
            <span
              className="text-xs font-bold text-muted uppercase tracking-wider mb-2"
              style={{ writingMode: 'vertical-rl' }}
            >
              Share
            </span>
            <a
              href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(`https://propertyspothomes.com/blog/${post.slug}`)}`}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Share on Facebook"
              className="w-10 h-10 rounded-full bg-white border border-border flex items-center justify-center text-body hover:text-blue-600 hover:border-blue-600 transition-colors shadow-sm"
            >
              <Facebook className="w-4 h-4" />
            </a>
            <a
              href={`https://twitter.com/intent/tweet?url=${encodeURIComponent(`https://propertyspothomes.com/blog/${post.slug}`)}&text=${encodeURIComponent(post.title)}`}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Share on Twitter"
              className="w-10 h-10 rounded-full bg-white border border-border flex items-center justify-center text-body hover:text-blue-400 hover:border-blue-400 transition-colors shadow-sm"
            >
              <Twitter className="w-4 h-4" />
            </a>
            <a
              href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(`https://propertyspothomes.com/blog/${post.slug}`)}`}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Share on LinkedIn"
              className="w-10 h-10 rounded-full bg-white border border-border flex items-center justify-center text-body hover:text-blue-700 hover:border-blue-700 transition-colors shadow-sm"
            >
              <Linkedin className="w-4 h-4" />
            </a>
            <a
              href={`https://api.whatsapp.com/send?text=${encodeURIComponent(`${post.title} - https://propertyspothomes.com/blog/${post.slug}`)}`}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Share on WhatsApp"
              className="w-10 h-10 rounded-full bg-white border border-border flex items-center justify-center text-body hover:text-emerald-600 hover:border-emerald-600 transition-colors shadow-sm mt-4"
            >
              <Share2 className="w-4 h-4" />
            </a>
          </div>

          {/* Text Content */}
          <article className="prose prose-lg prose-orange max-w-none flex-grow bg-white p-8 sm:p-12 rounded-2xl shadow-sm border border-border text-body">
            {post.excerpt && (
              <p className="text-xl leading-relaxed text-ink font-medium mb-8">
                {post.excerpt}
              </p>
            )}
            {hasHtmlTags ? (
              <div dangerouslySetInnerHTML={{ __html: sanitizeBlogHtml(post.content, seo.imageAlt) }} />
            ) : (
              <div className="space-y-4 whitespace-pre-line leading-relaxed">
                {post.content}
              </div>
            )}

            {post.tags && post.tags.length > 0 && (
              <div className="mt-10 pt-6 border-t border-border flex flex-wrap gap-2">
                {post.tags.map((tag) => (
                  <span
                    key={tag}
                    className="px-3 py-1 bg-surface text-xs font-medium text-body rounded-full border border-border"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            )}
          </article>
        </div>

        {/* Internal Linking: Browse Properties by Locality */}
        <div className="mt-10 p-6 bg-brand-orange/5 border border-brand-orange/20 rounded-2xl not-prose">
          <div className="flex items-start gap-4">
            <div className="w-10 h-10 rounded-xl bg-brand-orange/15 flex items-center justify-center shrink-0">
              <span className="text-xl" aria-hidden="true">🏡</span>
            </div>
            <div className="flex-1">
              <h3 className="font-bold text-base text-ink mb-1">Explore Properties in This Corridor</h3>
              <p className="text-sm text-muted mb-4">
                Browse verified, MahaRERA-approved listings across the Palghar–Andheri Western Suburbs.
              </p>
              <div className="flex flex-wrap gap-2">
                {[
                  { name: 'Virar West', slug: 'virar-west' },
                  { name: 'Vasai East', slug: 'vasai-east' },
                  { name: 'Vasai West', slug: 'vasai-west' },
                  { name: 'Nalasopara West', slug: 'nalasopara-west' },
                  { name: 'Naigaon East', slug: 'naigaon-east' },
                  { name: 'Bhayandar', slug: 'bhayandar' },
                  { name: 'Mira Road', slug: 'mira-road' },
                ].map((loc) => (
                  <Link
                    key={loc.slug}
                    href={`/properties-in-${loc.slug}`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-brand-orange/30 text-brand-orange rounded-full text-xs font-semibold hover:bg-brand-orange hover:text-white transition-colors"
                  >
                    Properties in {loc.name} →
                  </Link>
                ))}
                <Link
                  href="/buy"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-brand-orange text-white rounded-full text-xs font-semibold hover:bg-[#CF5033] transition-colors"
                >
                  View All Properties →
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Related Articles */}
      {relatedPosts.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-24">
          <h2 className="text-2xl font-bold font-heading text-ink mb-8 border-t border-border pt-12">
            Related Articles
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {relatedPosts.map((rPost) => {
              const rCover = rPost.cover_image || FALLBACK_COVER;
              return (
                <Link href={`/blog/${rPost.slug}`} key={rPost.id} className="block group">
                  <div className="flex flex-col sm:flex-row gap-6 bg-white p-4 rounded-xl border border-border shadow-sm hover:shadow-md transition-shadow">
                    <div className="relative w-full sm:w-48 aspect-video sm:aspect-square rounded-lg overflow-hidden shrink-0">
                      <Image
                        src={rCover}
                        alt={rPost.title}
                        fill
                        sizes="(max-width: 768px) 100vw, 192px"
                        unoptimized={!isConfiguredNextImageSrc(rCover)}
                        className="object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    </div>
                    <div className="flex flex-col justify-center">
                      <Badge variant="outline" className="w-fit mb-3 text-xs">
                        {rPost.category}
                      </Badge>
                      <h3 className="font-bold text-ink mb-2 group-hover:text-brand-orange transition-colors line-clamp-2">
                        {rPost.title}
                      </h3>
                      <p className="text-sm text-body line-clamp-2 mb-3">
                        {rPost.excerpt || ''}
                      </p>
                      <div className="text-xs text-muted font-medium">
                        {formatDate(rPost.created_at)} · {rPost.read_time} min read
                      </div>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* Related Properties CTA */}
      {featuredProperties.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-16 mb-8">
          <div className="bg-ink rounded-2xl p-8 sm:p-12 text-white">
            <div className="mb-6">
              <span className="text-xs font-semibold uppercase tracking-wider text-brand-orange">
                Ready to Explore?
              </span>
              <h2 className="text-2xl font-bold font-heading text-white mt-1">
                Featured Properties in the Corridor
              </h2>
              <p className="text-sm text-gray-400 mt-1">
                Browse verified listings in Virar, Vasai, Nalasopara & beyond.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
              {featuredProperties.map((prop) => (
                <Link
                  key={prop.id}
                  href={`/property/${prop.slug}`}
                  className="block bg-white/10 hover:bg-white/20 transition-colors rounded-xl p-4"
                >
                  <div className="text-xs font-semibold text-brand-orange uppercase tracking-wider mb-1">
                    {prop.configuration}
                  </div>
                  <div className="font-bold text-white text-sm leading-snug mb-1 line-clamp-2">
                    {prop.title}
                  </div>
                  <div className="text-xs text-gray-400">{prop.locality_name}</div>
                  <div className="text-sm font-bold text-brand-orange mt-2">
                    {prop.price_display}
                  </div>
                </Link>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-4">
              <a
                href="https://wa.me/917219765947?text=Hi%2C%20I%20read%20your%20blog%20and%20want%20to%20enquire%20about%20properties."
                target="_blank"
                rel="noopener noreferrer"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-emerald-500 hover:bg-emerald-600 text-white font-semibold px-6 py-3 rounded-xl transition-colors text-sm"
              >
                WhatsApp Us
              </a>
              <a
                href="tel:+917219765947"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-brand-orange hover:bg-brand-orange/90 text-white font-semibold px-6 py-3 rounded-xl transition-colors text-sm"
              >
                Call Now: +91 72197 65947
              </a>
              <Link
                href="/buy"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 border border-white/30 hover:bg-white/10 text-white font-semibold px-6 py-3 rounded-xl transition-colors text-sm"
              >
                View All Properties →
              </Link>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
