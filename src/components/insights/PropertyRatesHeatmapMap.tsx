'use client';

import * as React from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { HeatmapMarkerItem } from '@/lib/utils/heatmap-stats';
import { formatPricePsf } from '@/lib/utils/format-indian';

interface PropertyRatesHeatmapMapProps {
  markers: HeatmapMarkerItem[];
  activeTabSlug: string;
  isProduction: boolean;
  onSelectTab?: (tabSlug: string) => void;
  mode?: 'heatmap' | 'pin';
  heightClassName?: string;
  ariaLabel?: string;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function PropertyRatesHeatmapMap({
  markers,
  activeTabSlug,
  isProduction,
  onSelectTab,
  mode = 'heatmap',
  heightClassName = 'h-[146px]',
  ariaLabel = 'Interactive Mumbai and MMR corridor property rates map',
}: PropertyRatesHeatmapMapProps) {
  const containerRef = React.useRef<HTMLDivElement | null>(null);
  const mapRef = React.useRef<L.Map | null>(null);
  const layerGroupRef = React.useRef<L.LayerGroup | null>(null);
  const fittedOnceRef = React.useRef(false);

  const envTileUrl = process.env.NEXT_PUBLIC_MAP_TILE_URL?.trim();
  const envTileAttribution = process.env.NEXT_PUBLIC_MAP_ATTRIBUTION?.trim();

  // Never hardcode OpenStreetMap's public tile server in production
  const tileUrl = envTileUrl || (!isProduction ? 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png' : '');
  const tileAttribution =
    envTileAttribution || (!isProduction ? '&copy; OpenStreetMap contributors' : '');

  // Initialize Leaflet map once
  React.useEffect(() => {
    const container = containerRef.current;
    if (!container || mapRef.current) return;

    const map = L.map(container, {
      zoomControl: true,
      scrollWheelZoom: false,
      attributionControl: Boolean(tileAttribution),
    });

    if (tileUrl) {
      L.tileLayer(tileUrl, {
        attribution: tileAttribution,
        maxZoom: 18,
      }).addTo(map);
    }

    const group = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerGroupRef.current = group;

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
      fittedOnceRef.current = false;
    };
  }, [tileUrl, tileAttribution]);

  // Render markers & popups whenever markers or activeTabSlug changes
  React.useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();
    if (markers.length === 0) return;

    const latLngs: L.LatLngExpression[] = [];
    let firstActiveMarker: L.Marker | null = null;

    markers.forEach((m) => {
      latLngs.push([m.lat, m.lng]);
      const isHighlighted = m.tabSlug === activeTabSlug;
      const size = isHighlighted ? 20 : 14;

      const icon =
        mode === 'pin'
          ? L.divIcon({
              className: 'ps-pin-marker-wrapper',
              iconSize: [24, 24],
              iconAnchor: [12, 12],
              html: `<button type="button" aria-label="${escapeHtml(
                `${m.name}${m.periodLabel ? ` — ${m.periodLabel}` : ''}`
              )}" style="width:18px;height:18px;background:#E8603F;border:3px solid #FFFFFF;border-radius:9999px;box-shadow:0 2px 8px rgba(0,0,0,0.35);cursor:pointer;display:block;margin:3px;"></button>`,
            })
          : L.divIcon({
              className: 'ps-heatmap-marker-wrapper',
              iconSize: [size + 8, size + 8],
              iconAnchor: [(size + 8) / 2, (size + 8) / 2],
              html: `<button type="button" aria-label="${escapeHtml(
                `${m.name}: ${formatPricePsf(m.ratePsf, false)} (${m.source}, ${m.periodLabel})`
              )}" style="width:${size}px;height:${size}px;background:${m.color};border:${
                isHighlighted ? '3px solid #1A1A1A' : '2px solid #FFFFFF'
              };border-radius:9999px;box-shadow:0 2px 6px rgba(0,0,0,0.28);cursor:pointer;display:block;margin:4px;outline-offset:2px;"></button>`,
            });

      const marker = L.marker([m.lat, m.lng], {
        icon,
        zIndexOffset: isHighlighted ? 500 : 100,
        keyboard: true,
      });

      const popupHtml =
        mode === 'pin'
          ? `
        <div style="font-family:inherit;min-width:150px;font-size:12px;line-height:1.4">
          <div style="font-weight:700;color:#1A1A1A;margin-bottom:2px">${escapeHtml(m.name)}</div>
          <div style="color:#4B5563;font-size:11px">${escapeHtml(m.periodLabel || '')}</div>
        </div>
      `
          : `
        <div style="font-family:inherit;min-width:160px;font-size:12px;line-height:1.4">
          <div style="font-weight:700;color:#1A1A1A;margin-bottom:2px">${escapeHtml(m.name)}</div>
          <div style="font-weight:800;color:#E8603F;font-size:14px">${escapeHtml(
            formatPricePsf(m.ratePsf, false)
          )}</div>
          <div style="color:#4B5563;font-size:11px;margin-top:3px">
            <span>${escapeHtml(m.source)}</span> &middot; <span>${escapeHtml(m.periodLabel)}</span>
          </div>
        </div>
      `;
      marker.bindPopup(popupHtml, { closeButton: false, offset: [0, -6] });

      marker.on('click', () => {
        marker.openPopup();
        if (onSelectTab) {
          onSelectTab(m.tabSlug);
        }
      });

      marker.addTo(group);
      if (isHighlighted && !firstActiveMarker) {
        firstActiveMarker = marker;
      }
    });

    if (!fittedOnceRef.current && latLngs.length > 0) {
      if (mode === 'pin' && markers.length === 1) {
        map.setView([markers[0].lat, markers[0].lng], 15);
      } else {
        map.fitBounds(L.latLngBounds(latLngs), { padding: [22, 22], maxZoom: 12 });
      }
      fittedOnceRef.current = true;
    }

    if (firstActiveMarker && mode !== 'pin') {
      const targetLatLng = (firstActiveMarker as L.Marker).getLatLng();
      map.panTo(targetLatLng, { animate: true });
    }
  }, [markers, activeTabSlug, onSelectTab, mode]);

  return (
    <div className={`relative w-full ${heightClassName} rounded-xl overflow-hidden border border-border bg-[#F3F4F6]`}>
      <div
        ref={containerRef}
        className="w-full h-full z-0"
        aria-label={ariaLabel}
      />
      {!tileUrl && isProduction ? (
        <div className="pointer-events-none absolute top-1.5 right-1.5 z-[400] rounded bg-white/90 px-2 py-0.5 text-[10px] font-medium text-muted border border-border">
          Basemap tile URL not configured
        </div>
      ) : null}
    </div>
  );
}
