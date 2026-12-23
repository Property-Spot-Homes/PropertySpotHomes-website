'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import { ArrowRight, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { isConfiguredNextImageSrc } from '@/lib/utils/property-gallery';
import type { AboutGalleryImage } from '@/lib/types/about';

export function AboutGallery({
  title,
  subtitle,
  images,
}: {
  title: string;
  subtitle: string;
  images: AboutGalleryImage[];
}) {
  const [isGalleryOpen, setIsGalleryOpen] = useState(false);
  const [selectedImage, setSelectedImage] = useState(0);

  const galleryImages =
    images && images.length > 0
      ? images
      : [
          {
            id: '1',
            src: '/life%20at%20property%20spot%20image/20250825_135423.jpg',
            alt: 'Team at Property Spot',
          },
          {
            id: '2',
            src: '/life%20at%20property%20spot%20image/20260302_202929.jpg',
            alt: 'Office Culture',
          },
          {
            id: '3',
            src: '/life%20at%20property%20spot%20image/20260308_193952.jpg',
            alt: 'Team Discussion',
          },
          {
            id: '4',
            src: '/life%20at%20property%20spot%20image/20251225_194916.jpg',
            alt: 'Site Visit',
          },
          {
            id: '5',
            src: '/life%20at%20property%20spot%20image/20251222_221058.jpg',
            alt: 'Team Meeting',
          },
        ];

  const openLightbox = (index: number) => {
    setSelectedImage(index);
    setIsGalleryOpen(true);
  };

  const closeLightbox = () => setIsGalleryOpen(false);
  const nextImage = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setSelectedImage((prev) => (prev + 1) % galleryImages.length);
  };
  const prevImage = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setSelectedImage(
      (prev) => (prev - 1 + galleryImages.length) % galleryImages.length
    );
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isGalleryOpen) return;
      if (e.key === 'Escape') setIsGalleryOpen(false);
      if (e.key === 'ArrowRight')
        setSelectedImage((prev) => (prev + 1) % galleryImages.length);
      if (e.key === 'ArrowLeft')
        setSelectedImage(
          (prev) => (prev - 1 + galleryImages.length) % galleryImages.length
        );
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isGalleryOpen, galleryImages.length]);

  return (
    <section className="py-20 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-16">
          <h2 className="text-3xl font-extrabold font-heading text-ink mb-4">
            {title}
          </h2>
          <p className="text-lg text-body">{subtitle}</p>
        </div>

        {galleryImages.length >= 3 ? (
          <>
            {/* Top block: Featured image (left, 50% width) + stacked images (right) */}
            <div className="flex flex-col md:flex-row gap-4 h-auto md:h-[560px]">
              {/* Featured image */}
              <div
                className="group flex-1 md:flex-[0_0_50%] h-[320px] md:h-[560px] rounded-2xl overflow-hidden shadow-md cursor-pointer relative"
                onClick={() => openLightbox(0)}
              >
                <Image
                  src={galleryImages[0].src}
                  alt={galleryImages[0].alt}
                  fill
                  sizes="(max-width: 768px) 100vw, 50vw"
                  unoptimized={!isConfiguredNextImageSrc(galleryImages[0].src)}
                  className="object-cover object-top group-hover:scale-105 transition-transform duration-700"
                />
              </div>

              {/* Right column — 2 images stacked */}
              <div className="flex-1 h-auto md:h-[560px] flex flex-col gap-4">
                {[1, 2].map((i) => {
                  const img = galleryImages[i] || galleryImages[0];
                  return (
                    <div
                      key={i}
                      className="group flex-1 min-h-[160px] md:min-h-0 rounded-2xl overflow-hidden shadow-md cursor-pointer relative"
                      onClick={() => openLightbox(i)}
                    >
                      <Image
                        src={img.src}
                        alt={img.alt}
                        fill
                        sizes="(max-width: 768px) 100vw, 50vw"
                        unoptimized={!isConfiguredNextImageSrc(img.src)}
                        className="object-cover object-top group-hover:scale-105 transition-transform duration-700"
                      />
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Bottom row: Remaining images + View All */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 mt-4">
              {galleryImages.slice(3, 5).map((img, i) => (
                <div
                  key={img.id || i}
                  className="group h-[220px] rounded-2xl overflow-hidden shadow-md cursor-pointer relative"
                  onClick={() => openLightbox(i + 3)}
                >
                  <Image
                    src={img.src}
                    alt={img.alt}
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 768px) 50vw, 33vw"
                    unoptimized={!isConfiguredNextImageSrc(img.src)}
                    className="object-cover object-top group-hover:scale-105 transition-transform duration-700"
                  />
                </div>
              ))}

              <div
                onClick={() => openLightbox(0)}
                className="group hover:bg-brand-orange/20 transition-all duration-300 bg-brand-orange/10 border border-brand-orange/20 flex flex-col items-center justify-center h-[220px] rounded-2xl cursor-pointer"
              >
                <div className="w-14 h-14 bg-white rounded-full flex items-center justify-center mb-3 shadow-sm group-hover:scale-110 transition-transform duration-300">
                  <ArrowRight className="w-6 h-6 text-brand-orange" />
                </div>
                <h3 className="font-bold text-ink text-center group-hover:text-brand-orange transition-colors duration-300 text-sm">
                  View All Photos
                </h3>
                <p className="text-xs text-body mt-1">
                  {galleryImages.length} photos
                </p>
              </div>
            </div>
          </>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {galleryImages.map((img, idx) => (
              <div
                key={img.id || idx}
                className="h-[300px] rounded-2xl overflow-hidden shadow-md cursor-pointer relative group"
                onClick={() => openLightbox(idx)}
              >
                <Image
                  src={img.src}
                  alt={img.alt}
                  fill
                  sizes="(max-width: 640px) 100vw, 50vw"
                  unoptimized={!isConfiguredNextImageSrc(img.src)}
                  className="object-cover object-top group-hover:scale-105 transition-transform duration-500"
                />
              </div>
            ))}
          </div>
        )}

        {/* Lightbox Modal */}
        {isGalleryOpen && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 backdrop-blur-sm"
            onClick={closeLightbox}
          >
            <button
              className="absolute top-4 right-4 sm:top-8 sm:right-8 p-3 bg-white/10 hover:bg-white/20 rounded-full text-white transition-colors z-50"
              onClick={closeLightbox}
              aria-label="Close modal"
            >
              <X className="w-6 h-6" />
            </button>

            <button
              className="absolute left-4 sm:left-8 top-1/2 -translate-y-1/2 p-3 bg-white/10 hover:bg-white/20 rounded-full text-white transition-colors z-50"
              onClick={prevImage}
              aria-label="Previous image"
            >
              <ChevronLeft className="w-8 h-8" />
            </button>

            <button
              className="absolute right-4 sm:right-8 top-1/2 -translate-y-1/2 p-3 bg-white/10 hover:bg-white/20 rounded-full text-white transition-colors z-50"
              onClick={nextImage}
              aria-label="Next image"
            >
              <ChevronRight className="w-8 h-8" />
            </button>

            <div className="absolute top-4 sm:top-8 left-1/2 -translate-x-1/2 text-white font-medium tracking-widest text-sm bg-black/60 px-5 py-2 rounded-full backdrop-blur-md z-50">
              {selectedImage + 1} / {galleryImages.length}
            </div>

            <div
              className="relative w-full h-full max-w-5xl max-h-[85vh] m-4 sm:m-16 flex items-center justify-center"
              onClick={(e) => e.stopPropagation()}
            >
              <Image
                src={galleryImages[selectedImage].src}
                alt={galleryImages[selectedImage].alt}
                fill
                sizes="100vw"
                unoptimized={!isConfiguredNextImageSrc(galleryImages[selectedImage].src)}
                className="object-contain"
              />
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
