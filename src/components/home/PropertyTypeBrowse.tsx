import Link from 'next/link';
import Image from 'next/image';
import { Building2, Home, Castle, LandPlot, Building } from 'lucide-react';
import { getVisiblePropertyCategories, type PropertyCategoryItem } from '@/lib/api/property-categories';
import { isConfiguredNextImageSrc } from '@/lib/utils/property-gallery';

function getCategoryMeta(slug: string, name: string) {
  const s = slug.toLowerCase();
  if (s.includes('apartment') || s.includes('flat')) {
    return { icon: Building2, href: '/buy?propertyType=Apartment' };
  }
  if (s.includes('row') || s.includes('house')) {
    return { icon: Home, href: '/buy?propertyType=Row+House' };
  }
  if (s.includes('villa') || s.includes('bungalow')) {
    return { icon: Castle, href: '/buy?propertyType=Bungalow' };
  }
  if (s.includes('plot') || s.includes('land')) {
    return { icon: LandPlot, href: '/buy?propertyType=Plot' };
  }
  if (s.includes('commercial') || s.includes('shop') || s.includes('office')) {
    return { icon: Building, href: '/buy?propertyType=Commercial' };
  }
  return { icon: Home, href: `/buy?query=${encodeURIComponent(name)}` };
}

interface PropertyTypeBrowseProps {
  categories?: PropertyCategoryItem[];
}

export async function PropertyTypeBrowse({ categories }: PropertyTypeBrowseProps = {}) {
  const categoryList = categories ?? (await getVisiblePropertyCategories());

  if (categoryList.length === 0) {
    return null;
  }

  return (
    <section className="py-16 bg-surface border-b border-border">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <span className="text-xs font-semibold uppercase tracking-wider text-brand-orange block mb-1">
            Browse By Category
          </span>
          <h2 className="text-3xl font-bold font-heading text-ink">
            Find Your Ideal Property Type
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {categoryList.map((cat) => {
            const { icon: Icon, href } = getCategoryMeta(cat.slug, cat.name);
            const fallbackImage = 'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&q=80&w=800';

            return (
              <Link
                key={cat.id}
                href={href}
                className="group relative h-[340px] rounded-2xl overflow-hidden shadow-sm hover:shadow-2xl transition-all duration-300 flex flex-col justify-end p-6 hover:-translate-y-1.5 border border-transparent hover:border-brand-orange/50"
              >
                {/* Background Image */}
                <div className="absolute inset-0 z-0">
                  <Image
                    src={cat.image_url || fallbackImage}
                    alt={cat.name}
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                    unoptimized={!isConfiguredNextImageSrc(cat.image_url || fallbackImage)}
                    className="object-cover transition-transform duration-700 group-hover:scale-110"
                  />
                </div>

                {/* Gradient Overlay */}
                <div className="absolute inset-0 z-10 bg-gradient-to-t from-ink/95 via-ink/40 to-transparent opacity-90 group-hover:opacity-100 transition-opacity duration-300" />

                {/* Content */}
                <div className="relative z-20 flex flex-col h-full justify-between">
                  {/* Top Badge/Icon */}
                  <div className="w-12 h-12 rounded-full bg-white/20 backdrop-blur-md border border-white/30 flex items-center justify-center text-white shadow-lg">
                    <Icon className="h-6 w-6" />
                  </div>

                  {/* Bottom Text */}
                  <div className="mt-auto transform transition-transform duration-300 group-hover:-translate-y-2">
                    <h3 className="text-xl font-extrabold font-heading text-white mb-2 group-hover:text-brand-orange transition-colors">
                      {cat.name}
                    </h3>
                    <p className="text-sm text-gray-300 mb-5 line-clamp-2 leading-relaxed">
                      {cat.description || 'Explore verified properties in this segment.'}
                    </p>
                    <div className="flex items-center justify-between text-xs font-semibold text-white">
                      <span className="bg-brand-orange text-white px-3 py-1.5 rounded-lg shadow-sm">
                        Verified Listings
                      </span>
                      <span className="flex items-center gap-1.5 opacity-80 group-hover:opacity-100 group-hover:translate-x-1 transition-all">
                        Explore <span className="text-brand-orange font-bold text-lg leading-none">→</span>
                      </span>
                    </div>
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
