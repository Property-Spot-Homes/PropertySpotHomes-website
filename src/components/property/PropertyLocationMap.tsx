'use client';

import * as React from 'react';
import dynamic from 'next/dynamic';
import { Skeleton } from '@/components/ui/Skeleton';
import { useInView } from '@/components/insights/useInView';
import type { HeatmapMarkerItem } from '@/lib/utils/heatmap-stats';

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
}

export function PropertyLocationMap({
  title,
  localityName,
  localitySlug,
  lat,
  lng,
  isProduction,
}: PropertyLocationMapProps) {
  const [containerRef, isVisible] = useInView('200px');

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
    <div ref={containerRef} className="pt-2">
      {isVisible ? (
        <DynamicLeafletMap
          markers={markers}
          activeTabSlug={localitySlug}
          isProduction={isProduction}
          mode="pin"
          heightClassName="h-[220px]"
          ariaLabel={`Map location preview for ${title} in ${localityName}`}
        />
      ) : (
        <Skeleton className="w-full h-[220px] rounded-xl" />
      )}
    </div>
  );
}
