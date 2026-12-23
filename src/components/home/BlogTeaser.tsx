import Link from 'next/link';
import Image from 'next/image';
import { BookOpen, Clock, ArrowRight } from 'lucide-react';
import { getPublishedPosts, type BlogPostRecord } from '@/lib/api/blog';
import { isConfiguredNextImageSrc } from '@/lib/utils/property-gallery';

const FALLBACK_COVER = 'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=800&q=80';

interface BlogTeaserProps {
  posts?: BlogPostRecord[];
}

export async function BlogTeaser({ posts }: BlogTeaserProps = {}) {
  const recentPosts = posts ?? (await getPublishedPosts(3));

  if (recentPosts.length === 0) {
    return null;
  }

  return (
    <section className="py-10 sm:py-16 bg-surface">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 sm:gap-4 mb-6 sm:mb-10">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-brand-orange mb-1">
              <BookOpen className="h-3.5 w-3.5" />
              <span>Real Estate Knowledge Hub</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold font-heading text-ink">
              Latest Property Spot Homes Articles
            </h2>
          </div>
          <Link
            href="/blog"
            className="inline-flex items-center gap-1 text-sm font-semibold text-brand-orange hover:text-brand-orange/80 transition-colors"
          >
            <span>Visit Blog Hub</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {/* Blog Cards Grid */}
        <div className="flex items-stretch overflow-x-auto snap-x snap-mandatory gap-4 sm:gap-6 pb-4 sm:pb-8 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
          {recentPosts.map((post) => {
            const coverUrl = post.cover_image || FALLBACK_COVER;
            const formattedDate = new Date(post.created_at).toLocaleDateString('en-IN', {
              day: '2-digit',
              month: 'short',
              year: 'numeric',
            });

            return (
              <Link
                key={post.id}
                href={`/blog/${post.slug}`}
                className="w-[78vw] sm:w-[320px] lg:w-[360px] flex-shrink-0 snap-start group rounded-xl border border-border bg-white shadow-card overflow-hidden transition-all duration-200 hover:-translate-y-1 hover:shadow-lg flex flex-col"
              >
                <div className="relative aspect-[16/9] w-full bg-gray-100 overflow-hidden shrink-0">
                  <Image
                    src={coverUrl}
                    alt={post.title}
                    fill
                    unoptimized={!isConfiguredNextImageSrc(coverUrl)}
                    className="object-cover transition-transform duration-300 group-hover:scale-105"
                    sizes="(max-width: 768px) 100vw, 360px"
                  />
                  <span className="absolute top-3 left-3 bg-white/90 backdrop-blur-sm text-ink text-[11px] font-semibold px-2.5 py-0.5 rounded-full uppercase tracking-wider shadow-sm">
                    {post.category}
                  </span>
                </div>

                <div className="p-5 flex flex-col justify-between flex-1">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-xs text-muted">
                      <Clock className="h-3.5 w-3.5" />
                      <span>
                        {formattedDate} · {post.read_time} min read
                      </span>
                    </div>
                    <h3 className="text-base font-bold font-heading text-ink group-hover:text-brand-orange transition-colors line-clamp-2">
                      {post.title}
                    </h3>
                    <p className="text-xs text-body line-clamp-2 leading-relaxed">
                      {post.excerpt || post.meta_description || ''}
                    </p>
                  </div>

                  <div className="pt-4 mt-2 border-t border-border flex items-center text-xs font-semibold text-brand-orange group-hover:translate-x-1 transition-transform">
                    <span>Read Full Article →</span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
