'use client';

import * as React from 'react';
import dynamic from 'next/dynamic';
import { Skeleton } from '@/components/ui/Skeleton';
import { useInView } from '@/components/insights/useInView';
import type { HeatmapMarkerItem } from '@/lib/utils/heatmap-stats';
import { buildGoogleMapsEmbedUrl } from '@/lib/utils/google-maps';

const DynamicLeafletMap = dynamic(
  () =>
    import('@/components/insights/PropertyRatesHeatmapMap').then(
      (mod) => mod.PropertyRatesHeatmapMap
    ),
  {
    ssr: false,
    loading: () => <Skeleton className="w-full h-[220px] rounded-xl" />,
  }
);

interface PropertyLocationMapProps {
  title: string;
  localityName: string;
  localitySlug: string;
  lat: number;
  lng: number;
  isProduction: boolean;
  zoom?: number;
  isApproximate?: boolean;
}

export function PropertyLocationMap({
  title,
  localityName,
  localitySlug,
  lat,
  lng,
  isProduction,
  zoom = 16,
  isApproximate = false,
}: PropertyLocationMapProps) {
  const [containerRef, isVisible] = useInView('200px');
  const envTileUrl = process.env.NEXT_PUBLIC_MAP_TILE_URL?.trim();
  const useGoogleEmbedFallback = isProduction && !envTileUrl;
  const googleEmbedUrl = buildGoogleMapsEmbedUrl(lat, lng, zoom);

  const markers: HeatmapMarkerItem[] = [
    {
      id: 'property-pin',
      slug: localitySlug,
      name: title,
      tabSlug: localitySlug,
      tabName: localityName,
      lat,
      lng,
      ratePsf: 0,
      source: 'IGR Registered',
      periodLabel: localityName,
      isSample: false,
      color: '#E8603F',
      bucketIndex: 0,
      isActive: true,
    },
  ];

  return (
    <div ref={containerRef} className="pt-2 space-y-2">
      {!isVisible ? (
        <Skeleton className="w-full h-[220px] rounded-xl" />
      ) : useGoogleEmbedFallback && googleEmbedUrl ? (
        <div className="w-full h-[220px] rounded-xl overflow-hidden border border-border bg-surface">
          <iframe
            src={googleEmbedUrl}
            width="100%"
            height="100%"
            style={{ border: 0 }}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            title={`Map location preview for ${title} in ${localityName}`}
          />
        </div>
      ) : (
        <DynamicLeafletMap
          markers={markers}
          activeTabSlug={localitySlug}
          isProduction={isProduction}
          mode="pin"
          heightClassName="h-[220px]"
          ariaLabel={`Map location preview for ${title} in ${localityName}`}
        />
      )}
      {isApproximate && (
        <p className="text-[11px] text-muted">
          Showing approximate {localityName} area. Open Google Maps above for exact site directions.
        </p>
      )}
    </div>
  );
}
