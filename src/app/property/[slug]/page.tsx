import { notFound } from 'next/navigation';
import Link from 'next/link';
import { getPropertyBySlug, getRelatedProperties, getProperties } from '@/lib/api/properties';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { LeadContactForm } from '@/components/property/LeadContactForm';
import { PropertyHeaderPriceCard } from '@/components/property/PropertyHeaderPriceCard';
import { PropertyEMICalculator } from '@/components/property/PropertyEMICalculator';
import { PropertyCard } from '@/components/home/PropertyCard';
import { ProtectedPropertyContent } from '@/components/property/ProtectedPropertyContent';
import { FloorPlansGallery } from '@/components/property/FloorPlansGallery';
import { PropertyMobileStickyBar } from '@/components/property/PropertyMobileStickyBar';
import { PropertyLocationMap } from '@/components/property/PropertyLocationMap';
import { PropertyImageGallery } from '@/components/property/PropertyImageGallery';
import {
  buildGoogleMapsDirectionsUrl,
  hasValidMapCoordinates,
  validateGoogleMapsUrl,
} from '@/lib/utils/google-maps';
import { parseVideoLink } from '@/lib/utils/video-link';
import { isProductionRuntime } from '@/lib/utils/insights-visibility';
import { resolveShareImageUrl } from '@/lib/seo/metadata';
import {
  MapPin,
  Maximize2,
  Layers,
  Calendar,
  ShieldCheck,
  CheckCircle,
  ChevronRight,
  Phone,
  MessageSquare,
  ExternalLink,
  Navigation,
} from 'lucide-react';
import { Metadata } from 'next';

export const revalidate = 3600;

interface PropertyDetailPageProps {
  params: Promise<{
    slug: string;
  }>;
}

export async function generateStaticParams() {
  const { properties } = await getProperties({ status: 'published', pageSize: 100 });
  return properties.map((prop) => ({
    slug: prop.slug,
  }));
}

export async function generateMetadata({ params }: PropertyDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const property = await getPropertyBySlug(slug);
  if (!property) return { title: 'Property Not Found' };

  const ogImageUrl = resolveShareImageUrl(property.cover_image);
  const possessionText =
    property.possession_status === 'ready_to_move'
      ? 'Ready to Move'
      : property.possession_status === 'under_construction'
      ? 'Under Construction'
      : property.possession_status || 'Available';
  const metaDescription = `${property.title} (${property.price_display}) — ${property.configuration} in ${property.locality_name} (${possessionText}). View photos, amenities & details on Property Spot Homes.`.substring(0, 160);

  const canonicalUrl =
    property.project_id && property.project_slug
      ? `https://propertyspothomes.com/projects/${property.project_slug}`
      : `https://propertyspothomes.com/property/${property.slug}`;

  return {
    title: `${property.configuration} in ${property.locality_name} | Property Spot Homes`,
    description: metaDescription,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title: `${property.title} | Property Spot Homes`,
      description: `${property.price_display} · ${property.configuration} in ${property.locality_name}. View photos, amenities & carpet area; register for floor plans, brochures & maps.`,
      url: canonicalUrl,
      siteName: 'Property Spot Homes',
      locale: 'en_IN',
      images: [{ url: ogImageUrl, width: 1200, height: 630, alt: property.title }],
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title: `${property.title} | Property Spot Homes`,
      description: `${property.price_display} · ${property.configuration} in ${property.locality_name}. View photos, amenities & details.`,
      images: [ogImageUrl],
    },
  };
}

export default async function PropertyDetailPage({ params }: PropertyDetailPageProps) {
  const { slug } = await params;
  const property = await getPropertyBySlug(slug);

  if (!property) {
    notFound();
  }

  // Find related properties in the same locality or listing type from Supabase
  const relatedProperties = await getRelatedProperties(
    property.id,
    property.locality_id,
    property.listing_type,
    3
  );

  const possessionLabel =
    property.possession_status === 'ready_to_move'
      ? 'Ready to Move'
      : property.possession_status === 'under_construction'
      ? 'Under Construction'
      : 'New Launch';

  const mapsCheck = validateGoogleMapsUrl(property.google_maps_link);
  const safeGoogleMapsUrl = mapsCheck.valid ? mapsCheck.normalizedUrl : null;
  const hasCoords = hasValidMapCoordinates(property.map_lat, property.map_lng);
  const hasLocalityCoords = hasValidMapCoordinates(
    property.locality_lat,
    property.locality_lng
  );
  const mapDisplayLat = hasCoords
    ? Number(property.map_lat)
    : hasLocalityCoords
    ? Number(property.locality_lat)
    : null;
  const mapDisplayLng = hasCoords
    ? Number(property.map_lng)
    : hasLocalityCoords
    ? Number(property.locality_lng)
    : null;
  const directionsUrl = hasCoords
    ? buildGoogleMapsDirectionsUrl(property.map_lat, property.map_lng)
    : null;
  const isProd = isProductionRuntime();
  const floorPlans = property.effective_media?.floorPlans ?? [];
  const hasMapOrLocationData = Boolean(
    property.full_address ||
      safeGoogleMapsUrl ||
      directionsUrl ||
      (mapDisplayLat !== null && mapDisplayLng !== null)
  );

  const propertyJsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'RealEstateListing',
        name: property.title,
        url: `https://propertyspothomes.com/property/${property.slug}`,
        image: property.cover_image ? [property.cover_image] : undefined,
        address: {
          '@type': 'PostalAddress',
          addressLocality: property.locality_name,
          addressRegion: property.state || 'Maharashtra',
          addressCountry: 'IN',
        },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Home',
            item: 'https://propertyspothomes.com',
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: property.listing_type === 'sale' ? 'Buy' : 'Rent',
            item: `https://propertyspothomes.com/${property.listing_type === 'sale' ? 'buy' : 'rent'}`,
          },
          {
            '@type': 'ListItem',
            position: 3,
            name: property.locality_name,
            item: `https://propertyspothomes.com/properties-in-${property.locality_slug}`,
          },
          {
            '@type': 'ListItem',
            position: 4,
            name: property.title,
            item: `https://propertyspothomes.com/property/${property.slug}`,
          },
        ],
      },
    ],
  };

  return (
    <div className="bg-surface min-h-screen pb-24 lg:pb-16">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(propertyJsonLd).replace(/</g, '\\u003c'),
        }}
      />
      {/* Top Breadcrumb Navigation */}
      <div className="bg-white border-b border-border py-3.5 sm:py-4">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <nav className="flex items-center gap-1.5 text-xs text-muted overflow-x-auto whitespace-nowrap">
            <Link href="/" className="hover:text-ink transition-colors">
              Home
            </Link>
            <ChevronRight className="h-3.5 w-3.5 shrink-0" />
            <Link
              href={property.listing_type === 'sale' ? '/buy' : '/rent'}
              className="hover:text-ink transition-colors"
            >
              {property.listing_type === 'sale' ? 'Buy' : 'Rent'}
            </Link>
            <ChevronRight className="h-3.5 w-3.5 shrink-0" />
            <Link
              href={`/properties-in-${property.locality_slug}`}
              className="hover:text-ink transition-colors"
            >
              {property.locality_name}
            </Link>
            <ChevronRight className="h-3.5 w-3.5 shrink-0" />
            <span className="text-ink font-medium truncate max-w-xs">{property.title}</span>
          </nav>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-6">
        {/* Title, Badges, and Quick Actions */}
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 mb-6">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={property.status}>
                {property.status === 'published' || property.status === 'available'
                  ? 'Verified Available'
                  : property.status === 'sold'
                  ? 'Sold Out'
                  : property.status === 'rented'
                  ? 'Rented Out'
                  : property.status}
              </Badge>
              <Badge variant="outline" className="bg-white text-ink border-border">
                {property.listing_type === 'sale' ? 'For Sale' : 'For Rent'}
              </Badge>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-brand-orange/10 text-brand-orange">
                {property.configuration}
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-brand-purple/10 text-brand-purple">
                {property.category}
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold font-heading text-ink tracking-tight">
              {property.title}
            </h1>

            <div className="flex items-center gap-2 text-xs sm:text-sm text-body">
              <MapPin className="h-4 w-4 text-brand-orange shrink-0" />
              <span>{property.locality_name}, Mumbai Western Suburbs Corridor</span>
            </div>

            {property.project_id && property.project_slug && (
              <div className="pt-2 space-y-2.5">
                <div className="inline-flex items-center gap-2 rounded-xl bg-white border border-border px-3.5 py-2 text-xs">
                  <span className="text-muted">Part of project:</span>
                  <Link
                    href={`/projects/${property.project_slug}`}
                    className="font-bold text-brand-orange hover:underline inline-flex items-center gap-1"
                  >
                    <span>{property.project_name || 'View Project'}</span>
                    <ExternalLink className="h-3 w-3" />
                  </Link>
                </div>

                {property.sibling_configs && property.sibling_configs.length > 1 && (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold text-muted">Other configurations:</span>
                    {property.sibling_configs.map((sib) => {
                      const isCurrent = sib.id === property.id;
                      return (
                        <Link
                          key={sib.id}
                          href={`/property/${sib.slug}`}
                          className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors ${
                            isCurrent
                              ? 'bg-brand-orange text-white'
                              : 'bg-white border border-border text-ink hover:border-brand-orange hover:text-brand-orange'
                          }`}
                        >
                          {sib.configuration}
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Price Header Block */}
          <PropertyHeaderPriceCard
            propertyId={property.id}
            priceDisplay={property.price_display}
            price={property.price}
            carpetAreaSqft={property.carpet_area_sqft}
          />
        </div>

        {/* Media, Pricing, Specs, Amenities & Enquiry Open; Floor Plans, Brochures & Maps Members-Only */}
        <div className="space-y-8">
          <PropertyImageGallery
            title={property.title}
            coverImage={property.cover_image}
            images={property.images}
          />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left Column: Details, Specs, Amenities, Description */}
            <div className="lg:col-span-8 space-y-8">
              {/* Video Walkthrough (Instagram, YouTube, Facebook, Vimeo, or HTTPS link) */}
              {(() => {
                const parsedVideo = parseVideoLink(property.video_url);
                if (!parsedVideo) return null;
                return (
                  <div className="bg-white rounded-2xl border border-border shadow-sm overflow-hidden">
                    <div className="px-6 pt-5 pb-3 flex items-center justify-between gap-2">
                      <h2 className="text-xl font-bold font-heading text-ink">Video Walkthrough</h2>
                      <a
                        href={parsedVideo.canonicalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-brand-orange hover:underline"
                      >
                        <span>Open video</span>
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    </div>
                    {parsedVideo.embedUrl ? (
                      <div className="aspect-video bg-black">
                        <iframe
                          src={parsedVideo.embedUrl}
                          className="w-full h-full"
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                          allowFullScreen
                        />
                      </div>
                    ) : (
                      <div className="px-6 pb-5">
                        <a
                          href={parsedVideo.canonicalUrl}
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
                );
              })()}

              {/* Direct Uploaded Property Video (Non-Social Media) */}
              {property.uploaded_video_url && (
                <div className="bg-white rounded-2xl border border-border shadow-sm overflow-hidden">
                  <div className="px-6 pt-5 pb-3">
                    <h2 className="text-xl font-bold font-heading text-ink">
                      {property.video_url ? 'Property Video Tour' : 'Video Walkthrough'}
                    </h2>
                  </div>
                  <div className="aspect-video bg-black">
                    <video
                      src={property.uploaded_video_url}
                      poster={property.cover_image}
                      controls
                      playsInline
                      preload="metadata"
                      className="w-full h-full object-contain"
                    />
                  </div>
                </div>
              )}

              {/* Quick Metrics Bar */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 bg-white rounded-2xl p-5 border border-border shadow-sm">
                <div className="space-y-1">
                  <div className="flex items-center gap-1.5 text-xs text-muted font-medium">
                    <Maximize2 className="h-4 w-4 text-brand-orange shrink-0" />
                    <span>Carpet Area</span>
                  </div>
                  <div className="text-base sm:text-lg font-bold text-ink">
                    {property.carpet_area_sqft} <span className="text-xs font-normal">sq.ft</span>
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="flex items-center gap-1.5 text-xs text-muted font-medium">
                    <Layers className="h-4 w-4 text-brand-purple shrink-0" />
                    <span>Floor Level</span>
                  </div>
                  <div className="text-base sm:text-lg font-bold text-ink">
                    {property.floor > 0 ? `${property.floor} of ${property.total_floors}` : 'Ground'}
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="flex items-center gap-1.5 text-xs text-muted font-medium">
                    <Calendar className="h-4 w-4 text-emerald-600 shrink-0" />
                    <span>Possession</span>
                  </div>
                  <div className="text-base sm:text-lg font-bold text-ink truncate">
                    {possessionLabel}
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="flex items-center gap-1.5 text-xs text-muted font-medium">
                    <ShieldCheck className="h-4 w-4 text-brand-rose shrink-0" />
                    <span>RERA ID</span>
                  </div>
                  <div className="text-sm sm:text-base font-bold text-ink truncate" title={property.rera_number}>
                    {property.rera_number || 'Verified'}
                  </div>
                </div>
              </div>

              {/* Property Description */}
              <div className="bg-white rounded-2xl p-6 sm:p-8 border border-border shadow-sm space-y-4">
                <h2 className="text-xl font-bold font-heading text-ink">
                  About this Property
                </h2>
                <p className="text-sm sm:text-base text-body leading-relaxed whitespace-pre-line">
                  {property.description}
                </p>
                <div className="pt-4 border-t border-border flex flex-wrap gap-4 text-xs text-body">
                  <div className="flex items-center gap-1.5">
                    <CheckCircle className="h-4 w-4 text-emerald-600" />
                    <span>Direct Builder Connection (No Middlemen)</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <CheckCircle className="h-4 w-4 text-emerald-600" />
                    <span>100% Title Verified & OC Received / In-Process</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <CheckCircle className="h-4 w-4 text-emerald-600" />
                    <span>Home Loan Assistance from SBI, HDFC & ICICI</span>
                  </div>
                </div>
              </div>

              {/* EMI Calculator — auto-pulls property price */}
              <PropertyEMICalculator propertyPrice={property.price} />

              {/* Members-Only: Floor Plans */}
              {floorPlans.length > 0 && (
                <ProtectedPropertyContent
                  featureType="floor_plan"
                  lockTitle={`Register to View ${floorPlans.length === 1 ? 'Floor Plan' : `${floorPlans.length} Floor Plans`}`}
                  subtitle="Create a free account or sign in to view exact layout floor plans and room dimensions."
                >
                  <FloorPlansGallery title={property.title} floorPlans={floorPlans} />
                </ProtectedPropertyContent>
              )}

              {/* Members-Only: Brochure Download */}
              {property.brochure_url && (
                <ProtectedPropertyContent
                  featureType="brochure"
                  lockTitle="Register to Download Project Brochure"
                  subtitle="Create a free account or sign in to download the official PDF brochure, floor plans, and specification sheet."
                >
                  <div className="bg-white rounded-2xl p-5 border border-border shadow-sm flex items-center justify-between gap-4">
                    <div>
                      <h2 className="text-base font-bold text-ink">Project Brochure</h2>
                      <p className="text-xs text-muted mt-0.5">Download floor plans and project details</p>
                    </div>
                    <a
                      href={property.brochure_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      download
                      className="shrink-0 inline-flex items-center gap-2 bg-brand-orange text-white text-sm font-semibold px-4 py-2 rounded-xl hover:bg-brand-orange/90 transition-colors"
                    >
                      Download PDF
                    </a>
                  </div>
                </ProtectedPropertyContent>
              )}

              {/* Amenities Grid */}
              {property.amenities && property.amenities.length > 0 && (
                <div className="bg-white rounded-2xl p-6 sm:p-8 border border-border shadow-sm space-y-4">
                  <h2 className="text-xl font-bold font-heading text-ink">
                    Amenities & Features
                  </h2>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {property.amenities.map((amenity, idx) => (
                      <div
                        key={idx}
                        className="flex items-center gap-2.5 p-3 rounded-xl border border-border/80 bg-surface/50 text-xs font-semibold text-ink"
                      >
                        <div className="h-2 w-2 rounded-full bg-brand-orange" />
                        <span>{amenity}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Neighborhood & Locality Highlights */}
              <div className="bg-white rounded-2xl p-6 sm:p-8 border border-border shadow-sm space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-bold font-heading text-ink">
                    Location Highlights · {property.locality_name}
                  </h2>
                  <Link
                    href={`/properties-in-${property.locality_slug}`}
                    className="text-xs font-semibold text-brand-orange hover:underline"
                  >
                    Explore Locality →
                  </Link>
                </div>
                <p className="text-sm text-body leading-relaxed">
                  Situated in prime {property.locality_name} with fast commuting to local railway stations, Western Express Highway (NH-48), major schools, and healthcare centers.
                </p>

                {hasMapOrLocationData && (
                  <ProtectedPropertyContent
                    featureType="map"
                    lockTitle="Register to View Exact Location & Map"
                    subtitle="Sign in or register free to unlock the exact street address, interactive map pin, and Google Maps directions."
                  >
                    <div className="space-y-3 pt-2 border-t border-border/60">
                      {property.full_address && (
                        <p className="text-xs text-muted flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-brand-orange shrink-0" />
                          <span>{property.full_address}</span>
                        </p>
                      )}

                      <div className="flex flex-wrap items-center gap-2.5">
                        {safeGoogleMapsUrl && (
                          <a
                            href={safeGoogleMapsUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface px-4 py-2 text-xs font-semibold text-ink hover:border-brand-orange hover:text-brand-orange transition-colors"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            <span>View on Google Maps</span>
                          </a>
                        )}
                        {directionsUrl && (
                          <a
                            href={directionsUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-xl bg-brand-orange/10 border border-brand-orange/30 px-4 py-2 text-xs font-semibold text-brand-orange hover:bg-brand-orange hover:text-white transition-colors"
                          >
                            <Navigation className="w-3.5 h-3.5" />
                            <span>Get directions</span>
                          </a>
                        )}
                      </div>

                      {mapDisplayLat !== null && mapDisplayLng !== null && (
                        <PropertyLocationMap
                          title={property.title}
                          localityName={property.locality_name}
                          localitySlug={property.locality_slug}
                          lat={mapDisplayLat}
                          lng={mapDisplayLng}
                          isProduction={isProd}
                          zoom={hasCoords ? 16 : 14}
                          isApproximate={!hasCoords}
                        />
                      )}
                    </div>
                  </ProtectedPropertyContent>
                )}
              </div>
            </div>

            {/* Right Column: Sticky Contact & Enquiry Form */}
            <div id="contact" className="lg:col-span-4 sticky top-24 space-y-4 scroll-mt-28">
              <LeadContactForm
                propertyTitle={property.title}
                propertyPrice={property.price_display}
                propertyId={property.id}
                projectId={property.project_id}
                initialConfiguration={property.configuration}
              />

              {/* Office & Direct Contact Card */}
              <div className="bg-gradient-to-br from-brand-purple/5 via-white to-brand-orange/5 rounded-2xl p-5 border border-border text-center space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-brand-purple">
                  Property Spot Homes Midtown Office
                </h4>
                <p className="text-xs text-body leading-relaxed">
                  Property Spot Homes Private Limited, Shop 12/13, 2nd Floor, The Midtown, Virar Nalasopara Link Road, Near St. Anne&apos;s High School, Sri Prastha Complex, Nalasopara West, Palghar - 401203
                </p>
                <div className="pt-2 text-xs font-semibold text-ink">
                  Helpline: <a href="tel:+917219765947" className="text-brand-orange hover:underline">+91 7219765947</a>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Similar / Related Properties Carousel */}
        {relatedProperties.length > 0 && (
          <div className="mt-16 pt-12 border-t border-border">
            <div className="flex items-center justify-between mb-8">
              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-brand-orange">
                  Explore More
                </span>
                <h2 className="text-2xl font-bold font-heading text-ink mt-0.5">
                  Similar Properties in this Corridor
                </h2>
              </div>
              <Link
                href={property.listing_type === 'sale' ? '/buy' : '/rent'}
                className="text-xs font-semibold text-brand-orange hover:underline"
              >
                View All →
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {relatedProperties.map((prop) => (
                <PropertyCard key={prop.id} property={prop} />
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Mobile Bottom Sticky Action Bar */}
      <PropertyMobileStickyBar
        propertyTitle={property.title}
        priceDisplay={property.price_display}
      />
    </div>
  );
}
