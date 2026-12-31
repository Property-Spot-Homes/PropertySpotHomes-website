'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Building2,
  Calendar,
  CheckCircle,
  ExternalLink,
  FileText,
  Layers,
  Lock,
  MapPin,
  Maximize2,
  Navigation,
  ShieldCheck,
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { PropertyImageGallery } from '@/components/property/PropertyImageGallery';
import { PropertyLocationMap } from '@/components/property/PropertyLocationMap';
import { LeadContactForm } from '@/components/property/LeadContactForm';
import { ProtectedPropertyContent } from '@/components/property/ProtectedPropertyContent';
import { FloorPlansGallery } from '@/components/property/FloorPlansGallery';
import { PropertyMobileStickyBar } from '@/components/property/PropertyMobileStickyBar';
import { useAuthSession } from '@/components/auth/AuthModalProvider';
import type { PublicProjectDetail } from '@/lib/api/projects-public';
import { formatIndianPriceRange } from '@/lib/utils/format-indian';
import { buildAuthQueryHref } from '@/lib/utils/member-gate';
import {
  buildGoogleMapsDirectionsUrl,
  hasValidMapCoordinates,
  validateGoogleMapsUrl,
} from '@/lib/utils/google-maps';
import type { PhotoGalleryBucket } from '@/lib/utils/effective-media';

interface ProjectDetailClientProps {
  project: PublicProjectDetail;
  initialConfigFilter?: string;
}

const GALLERY_TABS: Array<{ key: 'all' | PhotoGalleryBucket; label: string }> = [
  { key: 'all', label: 'All Photos' },
  { key: 'exterior', label: 'Exterior' },
  { key: 'interior', label: 'Interior' },
  { key: 'amenities', label: 'Amenities' },
  { key: 'locality', label: 'Locality' },
];

export function ProjectDetailClient({
  project,
  initialConfigFilter,
}: ProjectDetailClientProps) {
  const router = useRouter();
  const { isLoggedIn } = useAuthSession();
  const isMember = isLoggedIn === true;
  const [galleryTab, setGalleryTab] = useState<'all' | PhotoGalleryBucket>('all');

  const configOptions = useMemo(
    () => Array.from(new Set(project.configs.map((c) => c.configuration))),
    [project.configs]
  );

  const defaultSelectedConfig = useMemo(() => {
    if (
      initialConfigFilter &&
      project.configs.some(
        (c) => c.configuration.toLowerCase() === initialConfigFilter.toLowerCase()
      )
    ) {
      return (
        project.configs.find(
          (c) => c.configuration.toLowerCase() === initialConfigFilter.toLowerCase()
        )?.configuration || configOptions[0] || ''
      );
    }
    return configOptions[0] || '';
  }, [initialConfigFilter, project.configs, configOptions]);

  const [selectedConfig, setSelectedConfig] = useState<string>(defaultSelectedConfig);

  const hasSyncedConfigParamRef = useRef(false);
  useEffect(() => {
    if (hasSyncedConfigParamRef.current || typeof window === 'undefined') return;
    hasSyncedConfigParamRef.current = true;
    if (initialConfigFilter) return;
    const requestedConfig = new URLSearchParams(window.location.search).get('config')?.trim();
    if (!requestedConfig) return;
    const matched = project.configs.find(
      (c) => c.configuration.toLowerCase() === requestedConfig.toLowerCase()
    );
    if (matched) {
      setSelectedConfig(matched.configuration);
    }
  }, [initialConfigFilter, project.configs]);

  const activeGallery = useMemo(() => {
    const media = project.effective_media;
    if (galleryTab === 'all') {
      return {
        cover: media.coverImage || '/placeholder-property.jpg',
        images: media.galleryImages.map((g) => g.url),
      };
    }
    const bucketItems = media.photosByCategory[galleryTab] || [];
    const urls = bucketItems.map((i) => i.url);
    return {
      cover: urls[0] || media.coverImage || '/placeholder-property.jpg',
      images: urls,
    };
  }, [galleryTab, project.effective_media]);

  const statusLabel =
    project.status === 'ready_to_move'
      ? 'Ready to Move'
      : project.status === 'new_launch'
      ? 'New Launch'
      : 'Under Construction';

  const mapsCheck = validateGoogleMapsUrl(project.google_maps_link);
  const safeMapsUrl = mapsCheck.valid ? mapsCheck.normalizedUrl : null;
  const hasCoords = hasValidMapCoordinates(project.map_lat, project.map_lng);
  const hasLocalityCoords = hasValidMapCoordinates(
    project.locality_lat,
    project.locality_lng
  );
  const mapDisplayLat = hasCoords
    ? Number(project.map_lat)
    : hasLocalityCoords
    ? Number(project.locality_lat)
    : null;
  const mapDisplayLng = hasCoords
    ? Number(project.map_lng)
    : hasLocalityCoords
    ? Number(project.locality_lng)
    : null;
  const directionsUrl = hasCoords
    ? buildGoogleMapsDirectionsUrl(project.map_lat, project.map_lng)
    : null;

  const videoLink = project.effective_media.videoLink;
  const uploadedVideoUrl = project.effective_media.uploadedVideoUrl;
  const brochureUrl = project.effective_media.brochureUrl;
  const priceRangeDisplay = formatIndianPriceRange(project.price_min, project.price_max);

  const projectConfigs = project.configs;
  const directFloorPlans = project.effective_media.floorPlans;
  const projectName = project.name;

  const projectFloorPlans = useMemo(() => {
    const items: Array<(typeof directFloorPlans)[number] & { label: string }> = [];
    const seenUrls = new Set<string>();

    for (const cfg of projectConfigs) {
      for (const fp of cfg.effective_media.floorPlans) {
        if (!fp.url || seenUrls.has(fp.url)) continue;
        seenUrls.add(fp.url);
        items.push({
          ...fp,
          label: cfg.unit_label
            ? `${cfg.configuration} (${cfg.unit_label})`
            : cfg.configuration,
        });
      }
    }

    for (const fp of directFloorPlans) {
      if (!fp.url || seenUrls.has(fp.url)) continue;
      seenUrls.add(fp.url);
      items.push({
        ...fp,
        label: `${projectName} Floor Plan`,
      });
    }

    return items;
  }, [projectConfigs, directFloorPlans, projectName]);

  const openFloorPlanAuth = () => {
    const pathname = typeof window !== 'undefined' ? window.location.pathname : '';
    const search = typeof window !== 'undefined' ? window.location.search : '';
    router.push(buildAuthQueryHref('register', pathname, search), { scroll: false });
  };

  return (
    <div className="bg-surface min-h-screen py-8 pb-24 lg:py-10">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-1.5 text-xs text-muted flex-wrap">
          <Link href="/" className="hover:text-ink">
            Home
          </Link>
          <span>/</span>
          <Link href={`/properties-in-${project.locality_slug}`} className="hover:text-ink">
            {project.locality_name}
          </Link>
          <span>/</span>
          <span className="text-ink font-semibold truncate">{project.name}</span>
        </nav>

        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div className="space-y-2.5 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="available">{statusLabel}</Badge>
              {project.rera_no && (
                <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-200 gap-1">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  MahaRERA: {project.rera_no}
                </Badge>
              )}
              {project.developer_name && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-ink bg-white border border-border px-2.5 py-0.5 rounded-full">
                  <Building2 className="h-3.5 w-3.5 text-brand-orange" />
                  By {project.developer_name}
                </span>
              )}
            </div>

            <h1 className="text-2xl sm:text-4xl font-extrabold font-heading text-ink leading-tight">
              {project.name}
            </h1>

            <div className="flex items-center gap-1.5 text-sm text-body">
              <MapPin className="h-4 w-4 text-brand-orange shrink-0" />
              <span>{project.locality_name}, {project.region}</span>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-border px-5 py-4 shadow-sm shrink-0">
            <p className="text-[11px] uppercase tracking-wider text-muted font-semibold">
              Price Range
            </p>
            <p className="text-2xl sm:text-3xl font-extrabold font-heading text-brand-orange">
              {priceRangeDisplay}
            </p>
            {configOptions.length > 0 && (
              <p className="text-xs text-muted mt-0.5">{configOptions.join(' · ')}</p>
            )}
          </div>
        </div>

        {/* Media Gallery (Public), Floor Plans / Brochure / Maps (Members-Only) */}
        <div className="space-y-8">
          <div className="space-y-3">
            <div className="flex items-center gap-2 flex-wrap">
              {GALLERY_TABS.map((tab) => {
                const count =
                  tab.key === 'all'
                    ? project.effective_media.galleryImages.length
                    : (project.effective_media.photosByCategory[tab.key] || []).length;
                if (tab.key !== 'all' && count === 0) return null;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setGalleryTab(tab.key)}
                    className={`min-h-[40px] px-3.5 py-2 rounded-full text-xs font-semibold transition-colors ${
                      galleryTab === tab.key
                        ? 'bg-ink text-white'
                        : 'bg-white text-body border border-border hover:text-ink'
                    }`}
                  >
                    {tab.label} ({count})
                  </button>
                );
              })}
            </div>

            <PropertyImageGallery
              title={project.name}
              coverImage={activeGallery.cover}
              images={activeGallery.images}
            />
          </div>

          {/* Main 2-Column Layout */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-8 space-y-8">
              {/* Configurations Tabs & Table */}
              <div className="bg-white rounded-2xl border border-border shadow-sm p-6 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="text-xl font-bold font-heading text-ink">
                      Configurations &amp; Floor Plans
                    </h2>
                    <p className="text-xs text-muted mt-0.5">
                      Select a configuration to compare carpet area and pricing. Floor plans unlock with a free account.
                    </p>
                  </div>

                  {configOptions.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {configOptions.map((cfgName) => (
                        <button
                          key={cfgName}
                          type="button"
                          onClick={() => setSelectedConfig(cfgName)}
                          className={`min-h-[40px] px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                            selectedConfig === cfgName
                              ? 'bg-brand-orange text-white'
                              : 'bg-surface text-ink border border-border hover:border-brand-orange'
                          }`}
                        >
                          {cfgName}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {project.configs.length === 0 ? (
                  <p className="text-sm text-muted">
                    Configuration details will be available soon. Enquire for latest price sheet.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {project.configs.map((cfg) => {
                      const floorPlan = cfg.effective_media.floorPlans[0] || null;
                      const isHighlighted =
                        selectedConfig &&
                        cfg.configuration.toLowerCase() === selectedConfig.toLowerCase();

                      return (
                        <div
                          key={cfg.id}
                          onClick={() => setSelectedConfig(cfg.configuration)}
                          className={`rounded-xl border p-4 transition-all cursor-pointer ${
                            isHighlighted
                              ? 'border-brand-orange bg-brand-orange/[0.03]'
                              : 'border-border hover:border-gray-300'
                          }`}
                        >
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div className="space-y-1">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-base font-bold text-ink">
                                  {cfg.configuration}
                                </span>
                                {cfg.category && cfg.category !== project.category && (
                                  <span className="rounded-full bg-amber-50 border border-amber-200 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                                    {cfg.category}
                                  </span>
                                )}
                                {cfg.unit_label && (
                                  <span className="text-xs text-muted">({cfg.unit_label})</span>
                                )}
                                <span className="text-sm font-bold text-brand-orange">
                                  {cfg.price_display}
                                </span>
                              </div>
                              <div className="flex flex-wrap items-center gap-4 text-xs text-body">
                                <span className="inline-flex items-center gap-1">
                                  <Maximize2 className="h-3.5 w-3.5 text-muted" />
                                  {cfg.carpet_area_sqft} sq.ft {cfg.category === 'Plot' ? 'plot' : 'carpet'}
                                </span>
                                <span>{cfg.floor === 0 ? 'Ground Floor' : `Floor ${cfg.floor}`}</span>
                                {cfg.furnishing && <span>{cfg.furnishing}</span>}
                                {cfg.parking && <span>{cfg.parking}</span>}
                                {cfg.bathrooms ? <span>{cfg.bathrooms} Bath</span> : null}
                              </div>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              {floorPlan &&
                                (isMember ? (
                                  <a
                                    href={floorPlan.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    onClick={(e) => e.stopPropagation()}
                                    className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-ink hover:border-brand-orange hover:text-brand-orange"
                                  >
                                    <FileText className="h-3.5 w-3.5" />
                                    Floor Plan
                                  </a>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      openFloorPlanAuth();
                                    }}
                                    className="inline-flex items-center gap-1.5 rounded-lg border border-brand-orange/30 bg-brand-orange/10 px-3 py-1.5 text-xs font-semibold text-brand-orange hover:bg-brand-orange hover:text-white transition-colors"
                                  >
                                    <Lock className="h-3 w-3" />
                                    Floor Plan
                                  </button>
                                ))}
                              <Link
                                href={`/property/${cfg.slug}`}
                                onClick={(e) => e.stopPropagation()}
                                className="inline-flex items-center gap-1 rounded-lg bg-ink px-3 py-1.5 text-xs font-semibold text-white hover:bg-ink/90"
                              >
                                View Unit
                                <ExternalLink className="h-3 w-3" />
                              </Link>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Members-Only: Floor Plans Preview / Gallery */}
              {projectFloorPlans.length > 0 && (
                <ProtectedPropertyContent
                  featureType="floor_plan"
                  lockTitle={`Register to View ${project.name} Floor Plans`}
                  subtitle="Create a free account or sign in to view detailed unit layouts and downloadable floor plan files."
                >
                  <FloorPlansGallery title={project.name} floorPlans={projectFloorPlans} />
                </ProtectedPropertyContent>
              )}

              {/* Members-Only: Official Project Brochure */}
              {brochureUrl && (
                <ProtectedPropertyContent
                  featureType="brochure"
                  lockTitle={`Register to Download ${project.name} Brochure`}
                  subtitle="Create a free account or sign in to download the official PDF brochure, floor plans, and payment schedule."
                >
                  <div className="bg-white rounded-2xl p-5 border border-border shadow-sm flex items-center justify-between gap-4">
                    <div>
                      <h2 className="text-base font-bold text-ink">Official Project Brochure</h2>
                      <p className="text-xs text-muted mt-0.5">
                        Download floor plans, specifications, and payment schedule
                      </p>
                    </div>
                    <a
                      href={brochureUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      download
                      className="shrink-0 inline-flex items-center gap-2 bg-brand-orange text-white text-sm font-semibold px-4 py-2 rounded-xl hover:bg-brand-orange/90 transition-colors"
                    >
                      <FileText className="h-4 w-4" />
                      Download PDF
                    </a>
                  </div>
                </ProtectedPropertyContent>
              )}

              {/* Video Block (Public Media) */}
              {videoLink && (
                <div className="bg-white rounded-2xl border border-border shadow-sm overflow-hidden">
                  <div className="px-6 pt-5 pb-3 flex items-center justify-between gap-2">
                    <h2 className="text-xl font-bold font-heading text-ink">Video Walkthrough</h2>
                    <a
                      href={videoLink.canonicalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-brand-orange hover:underline"
                    >
                      <span>Open video</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                  {videoLink.embedUrl ? (
                    <div className="aspect-video bg-black">
                      <iframe
                        src={videoLink.embedUrl}
                        className="w-full h-full"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      />
                    </div>
                  ) : (
                    <div className="px-6 pb-5">
                      <a
                        href={videoLink.canonicalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 rounded-xl bg-brand-orange px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-orange/90"
                      >
                        <span>Watch video</span>
                        <ExternalLink className="h-4 w-4" />
                      </a>
                    </div>
                  )}
                </div>
              )}

              {uploadedVideoUrl && (
                <div className="bg-white rounded-2xl border border-border shadow-sm overflow-hidden">
                  <div className="px-6 pt-5 pb-3">
                    <h2 className="text-xl font-bold font-heading text-ink">
                      {videoLink ? 'Project Video Tour' : 'Video Walkthrough'}
                    </h2>
                  </div>
                  <div className="aspect-video bg-black">
                    <video
                      src={uploadedVideoUrl}
                      poster={project.effective_media.coverImage || undefined}
                      controls
                      playsInline
                      preload="metadata"
                      className="w-full h-full object-contain"
                    />
                  </div>
                </div>
              )}

              {/* Overview, Specs & Amenities (Public Details) */}
              <div className="bg-white rounded-2xl p-6 border border-border shadow-sm space-y-5">
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pb-4 border-b border-border">
                  <div>
                    <div className="flex items-center gap-1.5 text-xs text-muted">
                      <Layers className="h-4 w-4 text-brand-orange" />
                      <span>Total Floors</span>
                    </div>
                    <p className="text-base font-bold text-ink mt-1">
                      {project.total_floors ? `${project.total_floors} Floors` : 'Multiple Towers'}
                    </p>
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5 text-xs text-muted">
                      <Calendar className="h-4 w-4 text-brand-orange" />
                      <span>Possession</span>
                    </div>
                    <p className="text-base font-bold text-ink mt-1">
                      {project.possession_date || statusLabel}
                    </p>
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5 text-xs text-muted">
                      <ShieldCheck className="h-4 w-4 text-brand-orange" />
                      <span>RERA</span>
                    </div>
                    <p className="text-base font-bold text-ink mt-1 truncate">
                      {project.rera_no || 'Registered'}
                    </p>
                  </div>
                </div>

                {project.description && (
                  <div>
                    <h2 className="text-xl font-bold font-heading text-ink mb-2">
                      About {project.name}
                    </h2>
                    <p className="text-sm text-body whitespace-pre-line leading-relaxed">
                      {project.description}
                    </p>
                  </div>
                )}

                {project.amenities.length > 0 && (
                  <div className="pt-4 border-t border-border">
                    <h3 className="text-lg font-bold font-heading text-ink mb-3">
                      Project Amenities
                    </h3>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                      {project.amenities.map((amenity) => (
                        <div
                          key={amenity}
                          className="flex items-center gap-2 text-sm text-body"
                        >
                          <CheckCircle className="h-4 w-4 text-emerald-600 shrink-0" />
                          <span>{amenity}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Location Highlights + Members-Only Interactive Map & Directions */}
              {(hasCoords || hasLocalityCoords || safeMapsUrl || project.full_address) && (
                <div className="bg-white rounded-2xl p-6 border border-border shadow-sm space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-xl font-bold font-heading text-ink">
                      Location &amp; Connectivity · {project.locality_name}
                    </h2>
                    <Link
                      href={`/properties-in-${project.locality_slug}`}
                      className="text-xs font-semibold text-brand-orange hover:underline"
                    >
                      Explore Locality →
                    </Link>
                  </div>

                  <ProtectedPropertyContent
                    featureType="map"
                    lockTitle="Register to View Exact Location & Interactive Map"
                    subtitle="Sign in or register free to unlock the exact project street address, interactive map pin, and Google Maps directions."
                  >
                    <div className="space-y-4 pt-2 border-t border-border/60">
                      {project.full_address && (
                        <p className="text-xs text-muted flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-brand-orange shrink-0" />
                          <span>{project.full_address}, {project.locality_name}</span>
                        </p>
                      )}
                      <div className="flex items-center gap-3 flex-wrap">
                        {directionsUrl && (
                          <a
                            href={directionsUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-orange hover:underline"
                          >
                            <Navigation className="h-3.5 w-3.5" />
                            Get directions
                          </a>
                        )}
                        {safeMapsUrl && (
                          <a
                            href={safeMapsUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink hover:text-brand-orange hover:underline"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                            Open in Google Maps
                          </a>
                        )}
                      </div>
                      {mapDisplayLat !== null && mapDisplayLng !== null && (
                        <PropertyLocationMap
                          lat={mapDisplayLat}
                          lng={mapDisplayLng}
                          title={project.name}
                          localityName={project.locality_name}
                          localitySlug={project.locality_slug}
                          isProduction={process.env.NODE_ENV === 'production'}
                          zoom={hasCoords ? 16 : 14}
                          isApproximate={!hasCoords}
                        />
                      )}
                    </div>
                  </ProtectedPropertyContent>
                </div>
              )}
            </div>

            {/* Sticky Enquiry Form */}
            <div id="contact" className="lg:col-span-4 lg:sticky lg:top-24 scroll-mt-28">
              <LeadContactForm
                propertyTitle={project.name}
                propertyPrice={priceRangeDisplay}
                projectId={project.id}
                initialConfiguration={selectedConfig}
                configurationOptions={configOptions}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Bottom Sticky Action Bar */}
      <PropertyMobileStickyBar
        propertyTitle={project.name}
        priceDisplay={priceRangeDisplay}
      />
    </div>
  );
}
