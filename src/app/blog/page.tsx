import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Calendar, Clock, ChevronRight, FileText } from 'lucide-react';
import { getPublishedPosts } from '@/lib/api/blog';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import Logo from '@/components/ui/Logo';
import { isConfiguredNextImageSrc } from '@/lib/utils/property-gallery';
import type { Metadata } from 'next';
import { buildShareMetadata } from '@/lib/seo/metadata';

export const revalidate = 300;

export const metadata: Metadata = buildShareMetadata({
  title: 'Real Estate Blog | Property Spot Homes — Vasai-Virar Corridor Insights',
  description:
    'Market trends, investment tips, RERA updates, and hyper-local property guides for the Palghar to Andheri corridor.',
  path: '/blog',
  imageAlt: 'Property Spot Homes Real Estate Blog',
});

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

export default async function BlogIndexPage() {
  const posts = await getPublishedPosts();
  const featuredPost = posts[0];
  const regularPosts = posts.slice(1);

  return (
    <div className="min-h-screen bg-surface pb-20">
      {/* Header */}
      <section className="bg-ink text-white pt-32 pb-16 text-center px-4 flex flex-col items-center">
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-4">
          <Logo className="h-9 sm:h-16 w-auto grayscale brightness-200" />
          <span className="hidden sm:block text-4xl font-light text-gray-400">|</span>
          <h1 className="text-3xl sm:text-5xl font-extrabold font-heading text-white tracking-widest uppercase mt-2 sm:mt-0">
            Blog
          </h1>
        </div>
        <p className="text-gray-300 max-w-2xl mx-auto text-lg">
          Market trends, investment tips, and hyper-local updates for the Palghar-to-Andheri corridor.
        </p>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-12 space-y-16">
        {posts.length === 0 ? (
          <Card hoverEffect={false} className="p-16 text-center bg-white border border-border">
            <div className="w-16 h-16 bg-surface rounded-full flex items-center justify-center mx-auto mb-4">
              <FileText className="w-8 h-8 text-muted" />
            </div>
            <h2 className="text-xl font-bold text-ink mb-2">No Articles Published Yet</h2>
            <p className="text-body text-sm max-w-md mx-auto">
              Our real estate insights and corridor guides are being curated. Check back soon for fresh articles.
            </p>
          </Card>
        ) : (
          <>
            {/* Featured Post */}
            {featuredPost && (
              <section>
                <h2 className="text-xl font-bold font-heading text-ink mb-6 flex items-center">
                  <span className="w-2 h-6 bg-brand-orange rounded-full mr-3"></span>
                  Featured Article
                </h2>
                <Link href={`/blog/${featuredPost.slug}`} className="block group">
                  <Card hoverEffect={true} className="overflow-hidden border-border p-0 grid grid-cols-1 lg:grid-cols-2">
                    <div className="relative aspect-video lg:aspect-auto lg:min-h-[260px]">
                      <Image
                        src={resolveBlogCoverUrl(featuredPost.cover_image)}
                        alt={featuredPost.title}
                        fill
                        priority
                        sizes="(max-width: 1024px) 100vw, 50vw"
                        unoptimized={!isConfiguredNextImageSrc(resolveBlogCoverUrl(featuredPost.cover_image))}
                        className="object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    </div>
                    <div className="p-8 sm:p-12 flex flex-col justify-center bg-white">
                      <div className="mb-4">
                        <Badge variant="available" className="bg-brand-orange text-white border-transparent">
                          {featuredPost.category}
                        </Badge>
                      </div>
                      <h3 className="text-2xl sm:text-3xl font-bold font-heading text-ink mb-4 group-hover:text-brand-orange transition-colors">
                        {featuredPost.title}
                      </h3>
                      <p className="text-body text-base leading-relaxed mb-6">
                        {featuredPost.excerpt || featuredPost.meta_description || ''}
                      </p>
                      <div className="flex items-center gap-4 text-sm text-muted mb-6">
                        <div className="flex items-center gap-1.5">
                          <Calendar className="w-4 h-4" /> {formatDate(featuredPost.created_at)}
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Clock className="w-4 h-4" /> {featuredPost.read_time} min read
                        </div>
                      </div>
                      <div className="inline-flex items-center text-brand-orange font-bold text-sm uppercase tracking-wider group-hover:translate-x-2 transition-transform">
                        Read Full Article <ChevronRight className="w-4 h-4 ml-1" />
                      </div>
                    </div>
                  </Card>
                </Link>
              </section>
            )}

            {/* Regular Posts Grid */}
            {regularPosts.length > 0 && (
              <section>
                <h2 className="text-xl font-bold font-heading text-ink mb-6 flex items-center">
                  <span className="w-2 h-6 bg-brand-purple rounded-full mr-3"></span>
                  Latest Updates
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
                  {regularPosts.map((post) => {
                    const coverUrl = resolveBlogCoverUrl(post.cover_image);
                    return (
                      <Link href={`/blog/${post.slug}`} key={post.id} className="block group">
                        <Card hoverEffect={true} className="h-full flex flex-col overflow-hidden border-border p-0">
                          <div className="relative aspect-video overflow-hidden">
                            <Image
                              src={coverUrl}
                              alt={post.title}
                              fill
                              sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
                              unoptimized={!isConfiguredNextImageSrc(coverUrl)}
                              className="object-cover group-hover:scale-105 transition-transform duration-500"
                            />
                            <div className="absolute top-4 left-4">
                              <Badge variant="outline" className="bg-white/90 backdrop-blur-sm border-white text-ink">
                                {post.category}
                              </Badge>
                            </div>
                          </div>
                          <div className="p-6 flex flex-col flex-grow bg-white">
                            <h3 className="text-xl font-bold font-heading text-ink mb-3 group-hover:text-brand-orange transition-colors line-clamp-2">
                              {post.title}
                            </h3>
                            <p className="text-body text-sm leading-relaxed mb-4 line-clamp-3 flex-grow">
                              {post.excerpt || post.meta_description || ''}
                            </p>
                            <div className="flex items-center justify-between text-xs text-muted pt-4 border-t border-border mt-auto">
                              <span className="flex items-center gap-1.5">
                                <Calendar className="w-3.5 h-3.5" /> {formatDate(post.created_at)}
                              </span>
                              <span className="flex items-center gap-1.5 text-brand-orange font-semibold">
                                Read More <ChevronRight className="w-3.5 h-3.5" />
                              </span>
                            </div>
                          </div>
                        </Card>
                      </Link>
                    );
                  })}
                </div>
              </section>
            )}
          </>
        )}
      </div>
    </div>
  );
}
