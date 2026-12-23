'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Property } from '@/lib/types';
import { Badge } from '@/components/ui/Badge';
import { Button, buttonVariants, cn } from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';
import { isConfiguredNextImageSrc } from '@/lib/utils/property-gallery';
import { useAuthSession } from '@/components/auth/AuthModalProvider';
import { MapPin, Maximize2, Layers, PhoneCall, Share2, X, Heart, Lock } from 'lucide-react';

export function PropertyCard({ 
  property,
  selectable = false,
  selected = false,
  onSelect,
  onUnsave,
  onShare,
  isSaved = false,
  onSaveToggle,
  priorityImage = false,
}: { 
  property: Property;
  selectable?: boolean;
  selected?: boolean;
  onSelect?: (id: string) => void;
  onUnsave?: (id: string) => void;
  onShare?: (id: string) => void;
  isSaved?: boolean;
  onSaveToggle?: (id: string) => void;
  priorityImage?: boolean;
}) {
  const { toast } = useToast();
  const router = useRouter();
  const { isLoggedIn } = useAuthSession();
  const showSensitiveDetails = isLoggedIn === true;

  const targetHref = property.card_href || `/property/${property.slug}`;

  const handleCardClick = (e: React.MouseEvent) => {
    // Prevent navigating if clicking on internal buttons, inputs, or links
    if ((e.target as HTMLElement).closest('button, input, label, a')) {
      return;
    }
    router.push(targetHref);
  };

  const toggleSelect = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (onSelect) onSelect(property.id);
  };

  const handleSaveToggle = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (onSaveToggle) onSaveToggle(property.id);
  };

  const coverSrc = property.cover_image?.trim() || '/placeholder-property.jpg';
  const coverUnoptimized = !isConfiguredNextImageSrc(coverSrc);

  return (
    <div
      onClick={handleCardClick}
      className={`relative group rounded-xl border ${selected ? 'border-brand-orange ring-2 ring-brand-orange/20' : 'border-border'} bg-white shadow-card overflow-hidden transition-all duration-200 hover:-translate-y-1 hover:shadow-lg flex flex-col h-full w-full cursor-pointer`}
    >
      {selectable && (
        <label 
          className="absolute top-3 right-3 z-20 bg-white/90 backdrop-blur-sm p-2 rounded-md cursor-pointer hover:bg-white shadow-sm transition-colors flex items-center justify-center"
          onClick={(e) => e.stopPropagation()}
        >
          <input 
            type="checkbox" 
            checked={selected} 
            onChange={() => {
              if (onSelect) onSelect(property.id);
            }} 
            className="w-4 h-4 text-brand-orange border-gray-300 rounded focus:ring-brand-orange cursor-pointer"
          />
        </label>
      )}

      {/* Heart / Save Toggle Button */}
      {onSaveToggle && (
        <button
          onClick={handleSaveToggle}
          className={cn(
            "absolute top-3 z-20 bg-white/90 backdrop-blur-sm p-2 rounded-full shadow-sm transition-all hover:scale-110",
            selectable ? "right-14" : "right-3"
          )}
          title={isSaved ? "Remove from saved" : "Save property"}
          aria-label={isSaved ? "Remove from saved" : "Save property"}
        >
          <Heart 
            className={cn(
              "w-4 h-4 transition-colors",
              isSaved ? "fill-rose-500 text-rose-500" : "text-gray-400 hover:text-rose-400"
            )} 
          />
        </button>
      )}

      {/* Property Cover Image Header */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100 shrink-0">
        {/* Subtle blurred ambient backdrop so portrait or wide images fit cleanly without cropping */}
        <Image
          src={coverSrc}
          alt=""
          fill
          aria-hidden="true"
          priority={priorityImage}
          unoptimized={coverUnoptimized}
          className="object-cover blur-xl scale-110 opacity-35 pointer-events-none select-none"
          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
        />
        {/* Full uncropped cover image */}
        <Image
          src={coverSrc}
          alt={property.title}
          fill
          priority={priorityImage}
          unoptimized={coverUnoptimized}
          className="object-contain transition-transform duration-300 group-hover:scale-[1.02]"
          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
        />
        {/* Subtle bottom scrim only behind locality text */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/65 via-black/25 to-transparent" />

        {/* Top Badges */}
        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5 z-10">
          {property.is_project_group ? (
            <Badge variant="available" className="bg-ink/85 text-white border-0">
              Project
            </Badge>
          ) : (
            <Badge variant={property.status === 'available' ? 'available' : 'sold'}>
              {property.status}
            </Badge>
          )}
          <Badge variant="outline" className="bg-white/90 backdrop-blur-sm text-ink">
            {property.listing_type === 'sale' ? 'For Sale' : 'For Rent'}
          </Badge>
        </div>

        {property.is_featured && (
          <div className={cn("absolute top-3 z-10", (selectable || onSaveToggle) ? "right-14" : "right-3")}>
            <Badge variant="featured">Featured</Badge>
          </div>
        )}

        {/* Bottom Locality Tag on Image */}
        <div className="absolute bottom-3 left-3 flex items-center gap-1 text-xs font-medium text-white z-10 drop-shadow-md">
          <MapPin className="h-3.5 w-3.5 text-brand-orange" />
          <span>{property.locality_name}</span>
        </div>
      </div>

      {/* Content Body */}
      <div className="p-4 flex flex-col flex-1 justify-between gap-3">
        <div className="space-y-2">
          {/* Price & Configuration Row */}
          <div className="flex items-center justify-between gap-2 flex-wrap">
            {showSensitiveDetails ? (
              <p className="text-xl font-bold font-heading text-brand-orange">
                {property.price_display}
              </p>
            ) : (
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  router.push(`?auth=login&redirect=${encodeURIComponent(targetHref)}`, { scroll: false });
                }}
                className="inline-flex items-center gap-1.5 rounded-full bg-brand-orange/10 border border-brand-orange/30 px-2.5 py-1 text-xs font-bold text-brand-orange hover:bg-brand-orange hover:text-white transition-colors"
              >
                <Lock className="h-3 w-3 shrink-0" />
                <span>Login to View Price</span>
              </button>
            )}
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-brand-orange/10 text-brand-orange">
              {property.configuration_label || property.configuration}
            </span>
          </div>

          {/* Title */}
          <Link href={targetHref} className="block group-hover:text-brand-orange transition-colors">
            <h3 className="text-sm font-semibold text-ink line-clamp-2 leading-snug">
              {property.title}
            </h3>
          </Link>
        </div>

        {/* Property Metadata Specs */}
        <div className="grid grid-cols-2 gap-2 pt-2 border-t border-border text-xs text-body">
          <div className="flex items-center gap-1.5">
            <Maximize2 className="h-3.5 w-3.5 text-muted shrink-0" />
            <span>
              {showSensitiveDetails
                ? property.is_project_group &&
                  property.min_carpet_area &&
                  property.max_carpet_area &&
                  property.max_carpet_area > property.min_carpet_area
                  ? `${property.min_carpet_area}–${property.max_carpet_area} sq ft`
                  : `${property.carpet_area_sqft} sq ft carpet`
                : 'Carpet area locked'}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <Layers className="h-3.5 w-3.5 text-muted shrink-0" />
            <span>
              {showSensitiveDetails
                ? property.is_project_group
                  ? `${property.matching_config_count || 1} config${(property.matching_config_count || 1) === 1 ? '' : 's'}`
                  : property.floor > 0
                  ? `Floor ${property.floor} of ${property.total_floors}`
                  : 'Ground Floor'
                : property.is_project_group
                ? `${property.matching_config_count || 1} config${(property.matching_config_count || 1) === 1 ? '' : 's'}`
                : 'Specs locked'}
            </span>
          </div>
        </div>

        {/* CTA Button */}
        <div className="pt-2 flex gap-2">
          {onShare && (
            <Button
              onClick={(e) => { e.preventDefault(); e.stopPropagation(); onShare(property.id); }}
              variant="outline"
              size="sm"
              className="px-3 border-border hover:bg-surface"
              title="Share Property"
            >
              <Share2 className="h-3.5 w-3.5 text-ink" />
            </Button>
          )}
          {onUnsave && (
            <Button
              onClick={(e) => { e.preventDefault(); e.stopPropagation(); onUnsave(property.id); }}
              variant="outline"
              size="sm"
              className="px-3 text-error hover:text-error hover:bg-error/5 border-error/20"
              title="Remove from saved"
            >
              <X className="h-4 w-4" />
            </Button>
          )}
          {showSensitiveDetails ? (
            <Link
              href={`${targetHref}#contact`}
              className={cn(
                buttonVariants({ variant: 'primary', size: 'sm' }),
                'flex-1 w-full justify-center group-hover:bg-[#CF5033]'
              )}
            >
              <PhoneCall className="mr-1.5 h-3.5 w-3.5" />
              Enquire Now
            </Link>
          ) : (
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                router.push(`?auth=login&redirect=${encodeURIComponent(targetHref)}`, { scroll: false });
              }}
              className={cn(
                buttonVariants({ variant: 'primary', size: 'sm' }),
                'flex-1 w-full justify-center group-hover:bg-[#CF5033]'
              )}
            >
              <Lock className="mr-1.5 h-3.5 w-3.5" />
              Unlock Details
            </button>
          )}
        </div>
      </div>
    </div>
  );
}