'use client';

import React from 'react';
import Link from 'next/link';
import { ExternalLink, MapPin, Navigation } from 'lucide-react';
import { PropertyLocationMap } from '@/components/property/PropertyLocationMap';
import { useOptionalEnquiryGate } from '@/components/property/EnquiryGateModal';

interface GatedLocationSectionProps {
  title: string;
  heading: string;
  description?: string | null;
  fullAddress?: string | null;
  localityName: string;
  localitySlug: string;
  lat: number | null;
  lng: number | null;
  isProduction: boolean;
  hasExactCoords: boolean;
  safeGoogleMapsUrl: string | null;
  directionsUrl: string | null;
  googleMapsButtonLabel?: string;
}

export function GatedLocationSection({
  title,
  heading,
  description,
  fullAddress,
  localityName,
  localitySlug,
  lat,
  lng,
  isProduction,
  hasExactCoords,
  safeGoogleMapsUrl,
  directionsUrl,
  googleMapsButtonLabel = 'View on Google Maps',
}: GatedLocationSectionProps) {
  const gate = useOptionalEnquiryGate();
  const isUnlocked = Boolean(gate?.isUnlocked) || !gate;
  const hasMapPreview = lat !== null && lng !== null;

  return (
    <div className="bg-white rounded-2xl p-6 sm:p-8 border border-border shadow-sm space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl font-bold font-heading text-ink">{heading}</h2>
        <Link
          href={`/properties-in-${localitySlug}`}
          className="text-xs font-semibold text-brand-orange hover:underline"
        >
          Explore Locality →
        </Link>
      </div>

      {description && (
        <p className="text-sm text-body leading-relaxed">{description}</p>
      )}

      {fullAddress && (
        <p className="text-xs text-muted flex items-start gap-1.5">
          <MapPin className="w-3.5 h-3.5 text-brand-orange shrink-0 mt-0.5" />
          <span>{fullAddress}</span>
        </p>
      )}

      {(safeGoogleMapsUrl || directionsUrl || hasMapPreview) && (
        <div className="pt-2 border-t border-border/60 space-y-3">
          <div className="flex flex-wrap items-center gap-2.5">
            {hasMapPreview && !isUnlocked && (
              <button
                type="button"
                onClick={() => gate?.openGate('view_map')}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-brand-orange text-white px-4 py-2 text-xs font-semibold hover:bg-[#CF5033] transition-colors"
              >
                <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                <span>View Map</span>
              </button>
            )}

            {safeGoogleMapsUrl &&
              (isUnlocked ? (
                <a
                  href={safeGoogleMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-border bg-surface px-4 py-2 text-xs font-semibold text-ink hover:border-brand-orange hover:text-brand-orange transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{googleMapsButtonLabel}</span>
                </a>
              ) : (
                <button
                  type="button"
                  onClick={() => gate?.openGate('view_map')}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-border bg-surface px-4 py-2 text-xs font-semibold text-ink hover:border-brand-orange hover:text-brand-orange transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{googleMapsButtonLabel}</span>
                </button>
              ))}

            {directionsUrl &&
              (isUnlocked ? (
                <a
                  href={directionsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-brand-orange/10 border border-brand-orange/30 px-4 py-2 text-xs font-semibold text-brand-orange hover:bg-brand-orange hover:text-white transition-colors"
                >
                  <Navigation className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Get directions</span>
                </a>
              ) : (
                <button
                  type="button"
                  onClick={() => gate?.openGate('view_map')}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-brand-orange/10 border border-brand-orange/30 px-4 py-2 text-xs font-semibold text-brand-orange hover:bg-brand-orange hover:text-white transition-colors"
                >
                  <Navigation className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Get directions</span>
                </button>
              ))}
          </div>

          {hasMapPreview && lat !== null && lng !== null && (
            <div className="relative">
              <div className={isUnlocked ? undefined : 'pointer-events-none select-none'}>
                <PropertyLocationMap
                  title={title}
                  localityName={localityName}
                  localitySlug={localitySlug}
                  lat={lat}
                  lng={lng}
                  isProduction={isProduction}
                  zoom={hasExactCoords ? 16 : 14}
                  isApproximate={!hasExactCoords}
                />
              </div>

              {!isUnlocked && (
                <button
                  type="button"
                  onClick={() => gate?.openGate('view_map')}
                  aria-label={`View interactive map for ${title}`}
                  className="absolute inset-0 z-10 cursor-pointer flex items-end justify-end p-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-orange"
                >
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/95 border border-border px-3.5 py-1.5 text-xs font-bold text-ink shadow-md">
                    <MapPin className="w-3.5 h-3.5 text-brand-orange" aria-hidden="true" />
                    <span>View Interactive Map</span>
                  </span>
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
