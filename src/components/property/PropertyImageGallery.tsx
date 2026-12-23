'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Expand,
  Images,
  X,
} from 'lucide-react';
import {
  buildPropertyGalleryImages,
  isConfiguredNextImageSrc,
} from '@/lib/utils/property-gallery';

interface PropertyImageGalleryProps {
  title: string;
  coverImage: string;
  images: string[];
}

export function PropertyImageGallery({
  title,
  coverImage,
  images,
}: PropertyImageGalleryProps) {
  const allImages = useMemo(
    () => buildPropertyGalleryImages(coverImage, images),
    [coverImage, images]
  );

  const [isExpanded, setIsExpanded] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const extraCount = Math.max(0, allImages.length - 3);
  const extraImages = useMemo(() => allImages.slice(3), [allImages]);

  useEffect(() => {
    if (lightboxIndex === null) {
      document.body.style.overflow = '';
      return;
    }

    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLightboxIndex(null);
      } else if (e.key === 'ArrowRight') {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev + 1) % allImages.length
        );
      } else if (e.key === 'ArrowLeft') {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev - 1 + allImages.length) % allImages.length
        );
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [lightboxIndex, allImages.length]);

  const openLightbox = (index: number) => {
    if (index < 0 || index >= allImages.length) return;
    setLightboxIndex(index);
  };

  return (
    <>
      <div className="rounded-2xl overflow-hidden mb-8 shadow-card border border-border bg-white p-2.5 sm:p-3 space-y-3">
        {/* Top Hero Bento Grid */}
        {allImages.length === 1 ? (
          <div className="group relative w-full aspect-[16/10] md:aspect-auto md:h-[420px] rounded-xl overflow-hidden bg-gray-100">
            <button
              type="button"
              onClick={() => openLightbox(0)}
              aria-label={`Expand ${title} photo 1 of 1`}
              className="relative block w-full h-full text-left focus:outline-none focus:ring-2 focus:ring-brand-orange"
            >
              <Image
                src={allImages[0]}
                alt=""
                fill
                aria-hidden="true"
                unoptimized={!isConfiguredNextImageSrc(allImages[0])}
                className="object-cover blur-xl scale-110 opacity-35 pointer-events-none select-none"
                sizes="100vw"
              />
              <Image
                src={allImages[0]}
                alt={title}
                fill
                priority
                unoptimized={!isConfiguredNextImageSrc(allImages[0])}
                className="object-contain transition-transform duration-500 group-hover:scale-[1.02]"
                sizes="100vw"
              />
            </button>
            <span aria-hidden="true" className="pointer-events-none absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full bg-black/65 backdrop-blur-sm px-3 py-1.5 text-xs font-semibold text-white opacity-90 group-hover:opacity-100 transition-opacity">
              <Expand className="h-3.5 w-3.5" />
              Click to expand
            </span>
          </div>
        ) : allImages.length === 2 ? (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            {allImages.map((img, idx) => (
              <div
                key={`${img}-${idx}`}
                className="group relative w-full aspect-[16/10] md:aspect-auto md:col-span-2 md:h-[420px] rounded-xl overflow-hidden bg-gray-100"
              >
                <button
                  type="button"
                  onClick={() => openLightbox(idx)}
                  aria-label={`Expand ${title} photo ${idx + 1} of 2`}
                  className="relative block w-full h-full text-left focus:outline-none focus:ring-2 focus:ring-brand-orange"
                >
                  <Image
                    src={img}
                    alt={idx === 0 ? title : `${title} view ${idx + 1}`}
                    fill
                    priority={idx === 0}
                    unoptimized={!isConfiguredNextImageSrc(img)}
                    className="object-cover group-hover:scale-105 transition-transform duration-500"
                    sizes="(max-width: 768px) 100vw, 50vw"
                  />
                </button>
                <span aria-hidden="true" className="pointer-events-none absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full bg-black/65 backdrop-blur-sm px-2.5 py-1 text-xs font-semibold text-white opacity-0 group-hover:opacity-100 transition-opacity">
                  <Expand className="h-3.5 w-3.5" />
                  Expand
                </span>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            {/* Main Large Image */}
            <div className="group relative w-full aspect-[16/10] md:aspect-auto md:col-span-2 md:h-[420px] rounded-xl overflow-hidden bg-gray-100">
              <button
                type="button"
                onClick={() => openLightbox(0)}
                aria-label={`Expand ${title} cover photo 1 of ${allImages.length}`}
                className="relative block w-full h-full text-left focus:outline-none focus:ring-2 focus:ring-brand-orange"
              >
                <Image
                  src={allImages[0]}
                  alt=""
                  fill
                  aria-hidden="true"
                  unoptimized={!isConfiguredNextImageSrc(allImages[0])}
                  className="object-cover blur-xl scale-110 opacity-35 pointer-events-none select-none"
                  sizes="(max-width: 768px) 100vw, 50vw"
                />
                <Image
                  src={allImages[0]}
                  alt={title}
                  fill
                  priority
                  unoptimized={!isConfiguredNextImageSrc(allImages[0])}
                  className="object-contain transition-transform duration-500 group-hover:scale-[1.02]"
                  sizes="(max-width: 768px) 100vw, 50vw"
                />
              </button>
              <span aria-hidden="true" className="pointer-events-none absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-black/65 backdrop-blur-sm px-3 py-1 text-xs font-semibold text-white">
                <Images className="h-3.5 w-3.5" />
                {allImages.length} Photos
              </span>
              <span aria-hidden="true" className="pointer-events-none absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full bg-black/65 backdrop-blur-sm px-2.5 py-1 text-xs font-semibold text-white opacity-0 group-hover:opacity-100 transition-opacity">
                <Expand className="h-3.5 w-3.5" />
                Expand
              </span>
            </div>

            {/* Right 2 Sub Images */}
            <div className="grid grid-cols-2 md:grid-cols-1 md:col-span-2 gap-3 h-full">
              {allImages.slice(1, 3).map((img, idx) => {
                const actualIndex = idx + 1;
                const isThirdTileWithMore = idx === 1 && extraCount > 0 && !isExpanded;

                return (
                  <div
                    key={`${img}-${actualIndex}`}
                    className="group relative w-full aspect-[4/3] md:aspect-auto md:h-[204px] rounded-xl overflow-hidden bg-gray-100"
                  >
                    <button
                      type="button"
                      onClick={() => openLightbox(actualIndex)}
                      aria-label={`Expand ${title} photo ${actualIndex + 1} of ${allImages.length}`}
                      className="relative block w-full h-full text-left focus:outline-none focus:ring-2 focus:ring-brand-orange"
                    >
                      <Image
                        src={img}
                        alt={`${title} view ${actualIndex + 1}`}
                        fill
                        unoptimized={!isConfiguredNextImageSrc(img)}
                        className="object-cover group-hover:scale-105 transition-transform duration-500"
                        sizes="(max-width: 768px) 50vw, 25vw"
                      />
                    </button>
                    {isThirdTileWithMore ? (
                      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-black/35 group-hover:bg-black/45 transition-colors flex items-center justify-center">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3.5 py-1.5 text-xs sm:text-sm font-bold text-ink shadow-md">
                          <Images className="h-4 w-4 text-brand-orange" />
                          +{extraCount} more photo{extraCount === 1 ? '' : 's'}
                        </span>
                      </div>
                    ) : (
                      <span aria-hidden="true" className="pointer-events-none absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 rounded-full bg-black/65 backdrop-blur-sm px-2.5 py-1 text-xs font-semibold text-white opacity-0 group-hover:opacity-100 transition-opacity">
                        <Expand className="h-3 w-3" />
                        Expand
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Expanded "View More" All-Images Grid */}
        {isExpanded && extraImages.length > 0 && (
          <div
            id="property-more-photos"
            className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 pt-1 animate-in fade-in duration-200"
          >
            {extraImages.map((img, idx) => {
              const actualIndex = idx + 3;
              return (
                <div
                  key={`${img}-${actualIndex}`}
                  className="group relative w-full aspect-[4/3] rounded-xl overflow-hidden bg-gray-100 border border-border"
                >
                  <button
                    type="button"
                    onClick={() => openLightbox(actualIndex)}
                    aria-label={`Expand ${title} photo ${actualIndex + 1} of ${allImages.length}`}
                    className="relative block w-full h-full text-left focus:outline-none focus:ring-2 focus:ring-brand-orange"
                  >
                    <Image
                      src={img}
                      alt={`${title} view ${actualIndex + 1}`}
                      fill
                      unoptimized={!isConfiguredNextImageSrc(img)}
                      className="object-cover group-hover:scale-105 transition-transform duration-500"
                      sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                    />
                  </button>
                  <span aria-hidden="true" className="pointer-events-none absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-full bg-black/65 backdrop-blur-sm px-2 py-0.5 text-[11px] font-semibold text-white opacity-0 group-hover:opacity-100 transition-opacity">
                    <Expand className="h-3 w-3" />
                    Expand
                  </span>
                </div>
              );
            })}
          </div>
        )}

        {/* Gallery Action Bar (View More Tab + Fullscreen Button) */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 px-0.5 border-t border-border/70">
          <div className="text-xs text-body font-medium">
            {isExpanded
              ? `Showing all ${allImages.length} photos — click any photo to expand`
              : allImages.length > 3
              ? `Showing 3 of ${allImages.length} photos — click any photo to expand`
              : `${allImages.length} photo${allImages.length === 1 ? '' : 's'} — click any photo to expand`}
          </div>

          <div className="flex items-center gap-2">
            {extraCount > 0 && (
              <button
                type="button"
                aria-expanded={isExpanded}
                aria-controls="property-more-photos"
                onClick={() => setIsExpanded((prev) => !prev)}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-brand-orange/30 bg-brand-orange/10 px-3.5 py-1.5 text-xs font-bold text-brand-orange hover:bg-brand-orange hover:text-white transition-colors"
              >
                {isExpanded ? (
                  <>
                    <ChevronUp className="h-3.5 w-3.5" />
                    Show Less
                  </>
                ) : (
                  <>
                    <ChevronDown className="h-3.5 w-3.5" />
                    View More (+{extraCount} Photo{extraCount === 1 ? '' : 's'})
                  </>
                )}
              </button>
            )}

            <button
              type="button"
              onClick={() => openLightbox(0)}
              className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3.5 py-1.5 text-xs font-semibold text-ink hover:bg-gray-100 transition-colors"
            >
              <Expand className="h-3.5 w-3.5" />
              View Fullscreen
            </button>
          </div>
        </div>
      </div>

      {/* Fullscreen Interactive Lightbox */}
      {lightboxIndex !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${title} photo gallery viewer`}
          className="fixed inset-0 z-[120] bg-black/95 flex flex-col justify-between p-4 sm:p-6 animate-in fade-in duration-150"
          onClick={() => setLightboxIndex(null)}
        >
          {/* Top Bar */}
          <div
            className="flex items-center justify-between text-white gap-4 shrink-0"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="min-w-0">
              <p className="text-sm sm:text-base font-bold truncate">{title}</p>
              <p className="text-xs text-white/70">
                Photo {lightboxIndex + 1} of {allImages.length}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setLightboxIndex(null)}
              aria-label="Close fullscreen gallery"
              className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors shrink-0"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Main Expanded Image Area */}
          <div
            className="relative flex-1 flex items-center justify-center my-4 min-h-0"
            onClick={(e) => e.stopPropagation()}
          >
            {allImages.length > 1 && (
              <button
                type="button"
                onClick={() =>
                  setLightboxIndex((prev) =>
                    prev === null
                      ? 0
                      : (prev - 1 + allImages.length) % allImages.length
                  )
                }
                aria-label="Previous photo"
                className="absolute left-1 sm:left-3 z-10 p-2.5 sm:p-3 rounded-full bg-black/60 hover:bg-black/80 text-white border border-white/15 transition-colors"
              >
                <ChevronLeft className="h-5 w-5 sm:h-6 sm:w-6" />
              </button>
            )}

            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={allImages[lightboxIndex]}
              alt={`${title} expanded view ${lightboxIndex + 1}`}
              className="max-h-full max-w-full object-contain rounded-lg shadow-2xl select-none"
            />

            {allImages.length > 1 && (
              <button
                type="button"
                onClick={() =>
                  setLightboxIndex((prev) =>
                    prev === null ? 0 : (prev + 1) % allImages.length
                  )
                }
                aria-label="Next photo"
                className="absolute right-1 sm:right-3 z-10 p-2.5 sm:p-3 rounded-full bg-black/60 hover:bg-black/80 text-white border border-white/15 transition-colors"
              >
                <ChevronRight className="h-5 w-5 sm:h-6 sm:w-6" />
              </button>
            )}
          </div>

          {/* Bottom Thumbnail Strip */}
          {allImages.length > 1 && (
            <div
              className="flex items-center justify-start sm:justify-center gap-2 overflow-x-auto pb-1 shrink-0"
              onClick={(e) => e.stopPropagation()}
            >
              {allImages.map((img, idx) => {
                const isSelected = idx === lightboxIndex;
                return (
                  <button
                    key={`thumb-${img}-${idx}`}
                    type="button"
                    onClick={() => setLightboxIndex(idx)}
                    aria-label={`Jump to photo ${idx + 1}`}
                    className={`relative h-14 w-20 shrink-0 rounded-lg overflow-hidden border-2 transition-all ${
                      isSelected
                        ? 'border-brand-orange scale-105 opacity-100'
                        : 'border-white/20 opacity-60 hover:opacity-100'
                    }`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={img}
                      alt={`${title} thumbnail ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </>
  );
}
