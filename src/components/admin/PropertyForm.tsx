'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Save, Building2, ExternalLink, MapPin } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input, Select, Textarea } from '@/components/ui/Input';
import { useToast } from '@/components/ui/Toast';
import { Property, Locality, PropertyCategory, ListingType, Configuration, PossessionStatus, PropertyStatus } from '@/lib/types';
import { CONFIGURATION_FILTER_OPTIONS, PROPERTY_CATEGORY_OPTIONS } from '@/lib/utils/property-types';
import { createProperty, updateProperty } from '@/lib/api/properties';
import type { ProjectSelectOption } from '@/lib/api/projects-admin';
import { MediaUploader } from '@/components/admin/MediaUploader';
import { LocalityCombobox } from '@/components/admin/LocalityCombobox';
import { AmenitiesSelector } from '@/components/admin/AmenitiesSelector';
import { formatIndianPrice, type NewInlineLocalityInput } from '@/lib/validations/property';
import { hasValidMapCoordinates, validateGoogleMapsUrl } from '@/lib/utils/google-maps';

const POPULAR_AMENITIES = [
  'Clubhouse',
  'Swimming Pool',
  'Gymnasium',
  '24/7 Security',
  'Power Backup',
  'Kids Play Area',
  'Landscape Garden',
  'Jogging Track',
  'CCTV Surveillance',
  'Intercom Facility',
  'Solar Water Heating',
  'Rooftop Lounge',
  'Covered Parking',
  'EV Charging Station',
  'High-Speed Elevators',
  'Fire Fighting System',
];

interface PropertyFormProps {
  initialData?: Property | null;
  localities: Locality[];
  projects?: ProjectSelectOption[];
  mode: 'create' | 'edit';
}

export function PropertyForm({ initialData, localities, projects = [], mode }: PropertyFormProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form State
  const [title, setTitle] = useState(initialData?.title || '');
  const [slug, setSlug] = useState(initialData?.slug || '');
  const [description, setDescription] = useState(initialData?.description || '');
  const [category, setCategory] = useState<PropertyCategory>(initialData?.category || 'Apartment');
  const [listingType, setListingType] = useState<ListingType>(initialData?.listing_type || 'sale');
  const [status, setStatus] = useState<PropertyStatus>(initialData?.status || 'published');
  const [localityId, setLocalityId] = useState(initialData?.locality_id || (localities[0]?.id || ''));
  const [newLocality, setNewLocality] = useState<NewInlineLocalityInput | null>(null);
  const [projectId, setProjectId] = useState(initialData?.project_id || '');
  const [configuration, setConfiguration] = useState<Configuration>(initialData?.configuration || '2 BHK');
  const [price, setPrice] = useState<number | string>(initialData?.price || '');
  const [priceDisplay, setPriceDisplay] = useState(initialData?.price_display || '');
  const [carpetArea, setCarpetArea] = useState<number | string>(initialData?.carpet_area_sqft || '');
  const [floor, setFloor] = useState<number | string>(initialData?.floor ?? 0);
  const [totalFloors, setTotalFloors] = useState<number | string>(initialData?.total_floors ?? 1);
  const [possessionStatus, setPossessionStatus] = useState<PossessionStatus>(initialData?.possession_status || 'ready_to_move');
  const [possessionDate, setPossessionDate] = useState(initialData?.possession_date || '');
  const [reraNumber, setReraNumber] = useState(initialData?.rera_number || '');
  const [mediaState, setMediaState] = useState({
    coverImage: initialData?.cover_image || '',
    gallery: (initialData?.images || []).filter((img: string) => img !== initialData?.cover_image),
    brochureUrl: (initialData as any)?.brochure_url || '',
    videoUrl: (initialData as any)?.video_url || '',
    uploadedVideoUrl: (initialData as any)?.uploaded_video_url || '',
  });
  const [amenities, setAmenities] = useState<string[]>(initialData?.amenities || []);
  const [isFeatured, setIsFeatured] = useState<boolean>(initialData?.is_featured || false);
  const [city, setCity] = useState(initialData?.city || 'Mumbai');
  const [state, setState] = useState(initialData?.state || 'Maharashtra');
  const [pincode, setPincode] = useState(initialData?.pincode || '401201');
  const [fullAddress, setFullAddress] = useState(initialData?.full_address || '');
  const [googleMapsLink, setGoogleMapsLink] = useState(initialData?.google_maps_link || '');
  const [mapLat, setMapLat] = useState<string>(
    hasValidMapCoordinates(initialData?.map_lat, initialData?.map_lng)
      ? String(initialData!.map_lat)
      : ''
  );
  const [mapLng, setMapLng] = useState<string>(
    hasValidMapCoordinates(initialData?.map_lat, initialData?.map_lng)
      ? String(initialData!.map_lng)
      : ''
  );
  const [resolvingMapLink, setResolvingMapLink] = useState(false);
  const [furnishing, setFurnishing] = useState(initialData?.furnishing || 'Unfurnished');
  const [parking, setParking] = useState(initialData?.parking || 'No Parking');
  const [bathrooms, setBathrooms] = useState<number | string>(initialData?.bathrooms ?? 2);
  const [saleType, setSaleType] = useState<'New Sale' | 'Resale'>(initialData?.sale_type || 'New Sale');
  const [useCustomMedia, setUseCustomMedia] = useState<boolean>(
    Boolean(initialData?.use_custom_media)
  );

  const linkedProject = projects.find((p) => p.id === projectId) || null;

  const toggleAmenity = (item: string) => {
    setAmenities((prev) =>
      prev.includes(item) ? prev.filter((a) => a !== item) : [...prev, item]
    );
  };

  const mapsValidation = validateGoogleMapsUrl(googleMapsLink);

  const resolveShortMapLink = async (rawUrl: string) => {
    setResolvingMapLink(true);
    try {
      const res = await fetch('/api/admin/maps/resolve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: rawUrl }),
      });
      const json = (await res.json()) as {
        coords?: { lat: number; lng: number } | null;
        error?: string;
      };
      if (json.coords && hasValidMapCoordinates(json.coords.lat, json.coords.lng)) {
        setMapLat(String(json.coords.lat));
        setMapLng(String(json.coords.lng));
        toast({
          title: 'Coordinates Extracted',
          description: `Pinned ${json.coords.lat}, ${json.coords.lng} from Google Maps link.`,
          type: 'success',
        });
      } else {
        toast({
          title: 'Could Not Extract Pin',
          description: json.error || 'Enter Latitude and Longitude manually or paste a full Google Maps URL.',
          type: 'info',
        });
      }
    } catch {
      toast({
        title: 'Resolve Failed',
        description: 'Could not reach server to resolve the Google Maps link.',
        type: 'error',
      });
    } finally {
      setResolvingMapLink(false);
    }
  };

  const handleGoogleMapsLinkChange = (value: string) => {
    setGoogleMapsLink(value);
    const parsed = validateGoogleMapsUrl(value);
    if (parsed.valid && parsed.coords && mapLat.trim() === '' && mapLng.trim() === '') {
      setMapLat(String(parsed.coords.lat));
      setMapLng(String(parsed.coords.lng));
    } else if (parsed.valid && parsed.isShortLink && mapLat.trim() === '' && mapLng.trim() === '') {
      void resolveShortMapLink(value);
    }
  };

  const handlePriceChange = (val: string) => {
    const num = Number(val);
    setPrice(val);
    if (!isNaN(num) && num > 0) {
      setPriceDisplay(formatIndianPrice(num, listingType));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    const numPrice = Number(price);
    const numArea = Number(carpetArea);

    if (isNaN(numPrice) || numPrice <= 0) {
      toast({ title: 'Validation Error', description: 'Please enter a valid price.', type: 'error' });
      setIsSubmitting(false);
      return;
    }

    if (isNaN(numArea) || numArea <= 0) {
      toast({ title: 'Validation Error', description: 'Please enter a valid carpet area.', type: 'error' });
      setIsSubmitting(false);
      return;
    }

    if (!mediaState.coverImage.trim() && !(projectId && !useCustomMedia)) {
      toast({ title: 'Validation Error', description: 'Please upload a cover image.', type: 'error' });
      setIsSubmitting(false);
      return;
    }

    if (!mapsValidation.valid) {
      toast({
        title: 'Invalid Google Maps Link',
        description: mapsValidation.error || 'Please enter a valid Google Maps HTTPS link.',
        type: 'error',
      });
      setIsSubmitting(false);
      return;
    }

    const hasLat = mapLat.trim() !== '';
    const hasLng = mapLng.trim() !== '';
    if (hasLat !== hasLng) {
      toast({
        title: 'Coordinates Incomplete',
        description: 'Enter both Latitude and Longitude, or leave both blank.',
        type: 'error',
      });
      setIsSubmitting(false);
      return;
    }

    const allImages = [
      mediaState.coverImage,
      ...mediaState.gallery.filter((img) => img !== mediaState.coverImage),
    ];

    const payload = {
      title: title.trim(),
      slug: slug.trim() || undefined,
      description: description.trim(),
      category,
      listing_type: listingType,
      status,
      locality_id: newLocality ? '' : localityId,
      new_locality: newLocality,
      project_id: projectId || null,
      configuration,
      price: numPrice,
      price_display: priceDisplay.trim() || formatIndianPrice(numPrice, listingType),
      carpet_area_sqft: numArea,
      floor: Number(floor) || 0,
      total_floors: Number(totalFloors) || 1,
      possession_status: possessionStatus,
      possession_date: possessionDate.trim() || null,
      rera_number: reraNumber.trim() || 'N/A',
      cover_image: mediaState.coverImage.trim() || '/placeholder-property.jpg',
      images: allImages,
      amenities,
      is_featured: isFeatured,
      city: city.trim(),
      state: state.trim(),
      pincode: pincode.trim(),
      full_address: fullAddress.trim(),
      google_maps_link: mapsValidation.normalizedUrl,
      map_lat: hasLat ? Number(mapLat) : null,
      map_lng: hasLng ? Number(mapLng) : null,
      furnishing: furnishing as any,
      parking: parking as any,
      bathrooms: Number(bathrooms) || 1,
      sale_type: saleType,
      video_url: mediaState.videoUrl.trim() || null,
      uploaded_video_url: mediaState.uploadedVideoUrl.trim() || null,
      brochure_url: mediaState.brochureUrl.trim() || null,
      use_custom_media: projectId ? useCustomMedia : false,
    } as any;

    try {
      if (mode === 'create') {
        const res = await createProperty(payload);
        if (res.success) {
          toast({
            title: 'Property Created',
            description: `"${title}" has been successfully created.`,
            type: 'success',
          });
          router.push('/admin/properties');
          router.refresh();
        } else {
          toast({
            title: 'Failed to Save',
            description: res.error || 'Could not create property.',
            type: 'error',
          });
        }
      } else if (initialData?.id) {
        const res = await updateProperty(initialData.id, payload);
        if (res.success) {
          toast({
            title: 'Property Updated',
            description: `"${title}" has been updated.`,
            type: 'success',
          });
          router.push('/admin/properties');
          router.refresh();
        } else {
          toast({
            title: 'Failed to Update',
            description: res.error || 'Could not update property.',
            type: 'error',
          });
        }
      }
    } catch (err: any) {
      toast({
        title: 'Error',
        description: err.message || 'Something went wrong.',
        type: 'error',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-12">
      {/* Top Bar */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/admin/properties">
            <Button variant="icon" type="button">
              <ArrowLeft className="w-5 h-5" />
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-ink">
              {mode === 'create' ? 'Add New Property' : 'Edit Property'}
            </h1>
            <p className="text-body text-sm mt-1">
              {mode === 'create'
                ? 'Create a new verified real estate listing'
                : `Editing: ${initialData?.title || 'Property'}`}
            </p>
          </div>
        </div>
        <div className="flex gap-3">
          <Link href="/admin/properties">
            <Button variant="outline" type="button">
              Cancel
            </Button>
          </Link>
          <Button variant="primary" onClick={handleSubmit} isLoading={isSubmitting}>
            <Save className="w-4 h-4 mr-2" />
            {mode === 'create' ? 'Save Property' : 'Update Property'}
          </Button>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Column */}
        <div className="lg:col-span-2 space-y-6">
          {/* Basic Information */}
          <Card hoverEffect={false} className="p-6">
            <h2 className="text-lg font-bold text-ink mb-4 flex items-center gap-2">
              <Building2 className="w-5 h-5 text-brand-orange" />
              Basic Information
            </h2>
            <div className="space-y-4">
              <Input
                label="Property Title"
                placeholder="e.g. Sunteck West World 2 BHK Garden Facing Flat"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
              <Textarea
                label="Description"
                placeholder="Detailed property description, USPs, project highlights..."
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                required
              />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Select
                  label="Category"
                  value={category}
                  onChange={(e) => {
                    const nextCat = e.target.value as PropertyCategory;
                    setCategory(nextCat);
                    if (nextCat === 'Shop') {
                      setConfiguration('Shop');
                      if (!floor) setFloor('0');
                    } else if (nextCat === 'Commercial' && (configuration === '2 BHK' || configuration === '1 BHK')) {
                      setConfiguration('Commercial');
                    } else if (nextCat === 'Plot') {
                      setConfiguration('Plot');
                      if (!floor) setFloor('0');
                    }
                  }}
                  options={[...PROPERTY_CATEGORY_OPTIONS]}
                />
                <Select
                  label="Listing Type"
                  value={listingType}
                  onChange={(e) => {
                    const next = e.target.value as ListingType;
                    setListingType(next);
                    if (Number(price) > 0) {
                      setPriceDisplay(formatIndianPrice(Number(price), next));
                    }
                  }}
                  options={[
                    { label: 'For Sale', value: 'sale' },
                    { label: 'For Rent', value: 'rent' },
                  ]}
                />
              </div>
            </div>
          </Card>

          {/* Pricing & Dimensions */}
          <Card hoverEffect={false} className="p-6">
            <h2 className="text-lg font-bold text-ink mb-4">Pricing & Dimensions</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                label="Price (INR)"
                type="number"
                placeholder="e.g. 4800000"
                value={price}
                onChange={(e) => handlePriceChange(e.target.value)}
                required
              />
              <Input
                label="Price Display Text"
                placeholder="e.g. ₹ 48 Lakhs or ₹ 18,000 / mo"
                value={priceDisplay}
                onChange={(e) => setPriceDisplay(e.target.value)}
                required
              />
              <Input
                label={category === 'Plot' ? 'Plot Area (sq.ft)' : 'Carpet Area (sq.ft)'}
                type="number"
                placeholder="e.g. 640"
                value={carpetArea}
                onChange={(e) => setCarpetArea(e.target.value)}
                required
              />
              <Select
                label="Configuration / Unit Type"
                value={configuration}
                onChange={(e) => setConfiguration(e.target.value as Configuration)}
                options={[...CONFIGURATION_FILTER_OPTIONS]}
              />
            </div>
          </Card>

          {/* Building & Possession */}
          <Card hoverEffect={false} className="p-6">
            <h2 className="text-lg font-bold text-ink mb-4">Building & Possession</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                label="Floor Number"
                type="number"
                placeholder="e.g. 14"
                value={floor}
                onChange={(e) => setFloor(e.target.value)}
              />
              <Input
                label="Total Floors"
                type="number"
                placeholder="e.g. 23"
                value={totalFloors}
                onChange={(e) => setTotalFloors(e.target.value)}
              />
              <Select
                label="Possession Status"
                value={possessionStatus}
                onChange={(e) => setPossessionStatus(e.target.value as PossessionStatus)}
                options={[
                  { label: 'Ready to Move', value: 'ready_to_move' },
                  { label: 'Under Construction', value: 'under_construction' },
                  { label: 'New Launch', value: 'new_launch' },
                ]}
              />
              <Input
                label="Possession Date (if Under Construction)"
                placeholder="e.g. Dec 2026"
                value={possessionDate}
                onChange={(e) => setPossessionDate(e.target.value)}
              />
              <Input
                label="RERA Number"
                placeholder="e.g. P51900017627"
                value={reraNumber}
                onChange={(e) => setReraNumber(e.target.value)}
              />
              <Select
                label="Sale Type"
                value={saleType}
                onChange={(e) => setSaleType(e.target.value as 'New Sale' | 'Resale')}
                options={[
                  { label: 'New Sale (Builder)', value: 'New Sale' },
                  { label: 'Resale Property', value: 'Resale' },
                ]}
              />
            </div>
          </Card>

          {/* Location & Address */}
          <Card hoverEffect={false} className="p-6">
            <h2 className="text-lg font-bold text-ink mb-4">Location & Address Details</h2>
            <div className="space-y-4">
              <Textarea
                label="Full Address"
                placeholder="e.g. Sunteck West World, Tivri Road, Naigaon East"
                rows={2}
                value={fullAddress}
                onChange={(e) => setFullAddress(e.target.value)}
                required
              />
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <Input
                  label="City"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  required
                />
                <Input
                  label="State"
                  value={state}
                  onChange={(e) => setState(e.target.value)}
                  required
                />
                <Input
                  label="Pincode"
                  placeholder="e.g. 401208"
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-3 pt-2 border-t border-border/60">
                <div className="flex flex-col sm:flex-row sm:items-end gap-2">
                  <div className="flex-1">
                    <Input
                      label="Google Maps Link (Optional)"
                      placeholder="https://www.google.com/maps/... or https://maps.app.goo.gl/..."
                      value={googleMapsLink}
                      onChange={(e) => handleGoogleMapsLinkChange(e.target.value)}
                    />
                  </div>
                  {mapsValidation.valid && mapsValidation.normalizedUrl ? (
                    <a
                      href={mapsValidation.normalizedUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-1.5 h-11 px-4 rounded-lg border border-border bg-surface text-xs font-semibold text-ink hover:border-brand-orange hover:text-brand-orange transition-colors shrink-0"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Test link</span>
                    </a>
                  ) : (
                    <button
                      type="button"
                      disabled
                      className="inline-flex items-center justify-center gap-1.5 h-11 px-4 rounded-lg border border-border bg-surface/60 text-xs font-semibold text-muted opacity-60 cursor-not-allowed shrink-0"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Test link</span>
                    </button>
                  )}
                </div>

                <p className="text-[11px] text-muted">
                  How to get it: Open <strong>Google Maps &gt; Share &gt; Copy link</strong>. Paste full URLs to auto-extract coordinates, or enter coordinates manually below.
                </p>

                {!mapsValidation.valid && googleMapsLink.trim() !== '' && (
                  <p className="text-xs font-medium text-error">{mapsValidation.error}</p>
                )}

                {mapsValidation.valid && mapsValidation.isShortLink && (
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                    <span>Short link detected. Extract Latitude &amp; Longitude automatically or enter manually below:</span>
                    <button
                      type="button"
                      disabled={resolvingMapLink}
                      onClick={() => void resolveShortMapLink(googleMapsLink)}
                      className="inline-flex items-center gap-1 font-semibold text-brand-orange hover:underline disabled:opacity-60"
                    >
                      <MapPin className="w-3.5 h-3.5" />
                      <span>{resolvingMapLink ? 'Extracting...' : 'Extract Coordinates'}</span>
                    </button>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    label="Latitude (Optional)"
                    type="number"
                    step="any"
                    placeholder="e.g. 19.4559"
                    value={mapLat}
                    onChange={(e) => setMapLat(e.target.value)}
                  />
                  <Input
                    label="Longitude (Optional)"
                    type="number"
                    step="any"
                    placeholder="e.g. 72.8114"
                    value={mapLng}
                    onChange={(e) => setMapLng(e.target.value)}
                  />
                </div>

                {mapsValidation.valid && mapsValidation.coords && (
                  <button
                    type="button"
                    onClick={() => {
                      setMapLat(String(mapsValidation.coords!.lat));
                      setMapLng(String(mapsValidation.coords!.lng));
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-orange hover:underline"
                  >
                    <MapPin className="w-3.5 h-3.5" />
                    <span>
                      Use coordinates extracted from URL ({mapsValidation.coords.lat}, {mapsValidation.coords.lng})
                    </span>
                  </button>
                )}
              </div>
            </div>
          </Card>
        </div>

        {/* Sidebar Column */}
        <div className="space-y-6">
          {/* Status & Locality */}
          <Card hoverEffect={false} className="p-6 overflow-visible">
            <h2 className="text-lg font-bold text-ink mb-4">Status & Corridor</h2>
            <div className="space-y-4">
              <Select
                label="Publish Status"
                value={status}
                onChange={(e) => setStatus(e.target.value as PropertyStatus)}
                options={[
                  { label: 'Published (Live)', value: 'published' },
                  { label: 'Available', value: 'available' },
                  { label: 'Sold Out', value: 'sold' },
                  { label: 'Rented Out', value: 'rented' },
                  { label: 'Draft (Hidden)', value: 'draft' },
                  { label: 'Unpublished', value: 'unpublished' },
                ]}
              />
              <LocalityCombobox
                localities={localities}
                selectedLocalityId={localityId}
                newLocality={newLocality}
                onSelectExisting={(id) => setLocalityId(id)}
                onChangeNewLocality={(val) => setNewLocality(val)}
              />
              <Select
                label="Project (Optional)"
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                options={[
                  { label: 'None (Independent Listing)', value: '' },
                  ...projects.map((proj) => ({
                    label: `${proj.name} (${proj.locality_slug})`,
                    value: proj.id,
                  })),
                ]}
              />

              <div className="pt-2">
                <label className="flex items-center gap-2 cursor-pointer text-sm font-semibold text-ink">
                  <input
                    type="checkbox"
                    checked={isFeatured}
                    onChange={(e) => setIsFeatured(e.target.checked)}
                    className="w-4 h-4 rounded border-border text-brand-orange focus:ring-brand-orange"
                  />
                  <span>Mark as Featured Listing</span>
                </label>
                <p className="text-xs text-muted mt-1 pl-6">
                  Featured properties appear in the homepage premium carousel.
                </p>
              </div>
            </div>
          </Card>

          {/* Media & Images */}
          <Card hoverEffect={false} className="p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-bold text-ink">Media</h2>
              {projectId ? (
                <span className="inline-flex items-center rounded-full bg-brand-orange/10 text-brand-orange px-2.5 py-0.5 text-[11px] font-semibold">
                  {useCustomMedia ? 'Custom Photos' : 'Inherits Project Media'}
                </span>
              ) : null}
            </div>

            {projectId ? (
              <div className="rounded-lg border border-border bg-surface/60 p-3 space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-ink">
                    Parent Project:{' '}
                    <Link
                      href={`/admin/projects/${projectId}`}
                      className="text-brand-orange hover:underline"
                    >
                      {linkedProject?.name || 'Open Project Wizard'}
                    </Link>
                  </span>
                </div>
                <label className="flex items-center gap-2 text-xs font-medium text-ink cursor-pointer">
                  <input
                    type="checkbox"
                    checked={useCustomMedia}
                    onChange={(e) => setUseCustomMedia(e.target.checked)}
                    className="w-4 h-4 rounded border-border text-brand-orange"
                  />
                  <span>Use different photos for this configuration (override cover &amp; gallery)</span>
                </label>
              </div>
            ) : null}

            <MediaUploader
              propertyId={initialData?.id}
              propertySlug={slug || initialData?.slug}
              initialCoverImage={mediaState.coverImage}
              initialGallery={mediaState.gallery}
              initialBrochureUrl={mediaState.brochureUrl}
              initialVideoUrl={mediaState.videoUrl}
              initialUploadedVideoUrl={mediaState.uploadedVideoUrl}
              onChange={setMediaState}
            />
          </Card>

          {/* Unit Specs */}
          <Card hoverEffect={false} className="p-6">
            <h2 className="text-lg font-bold text-ink mb-4">Unit Specifications</h2>
            <div className="space-y-4">
              <Select
                label="Furnishing"
                value={furnishing}
                onChange={(e) => setFurnishing(e.target.value as any)}
                options={[
                  { label: 'Unfurnished', value: 'Unfurnished' },
                  { label: 'Semi-Furnished', value: 'Semi-Furnished' },
                  { label: 'Fully Furnished', value: 'Fully Furnished' },
                ]}
              />
              <Select
                label="Parking"
                value={parking}
                onChange={(e) => setParking(e.target.value as any)}
                options={[
                  { label: 'No Parking', value: 'No Parking' },
                  { label: '2 Wheeler Parking', value: '2 Wheeler' },
                  { label: '4 Wheeler Parking', value: '4 Wheeler' },
                  { label: '2 Wheeler + 4 Wheeler', value: '2 Wheeler + 4 Wheeler' },
                ]}
              />
              <Input
                label="Bathrooms"
                type="number"
                value={bathrooms}
                onChange={(e) => setBathrooms(e.target.value)}
              />
            </div>
          </Card>

          {/* Amenities Checklist */}
          <Card hoverEffect={false} className="p-6">
            <h2 className="text-lg font-bold text-ink mb-4">Amenities</h2>
            <AmenitiesSelector selected={amenities} onChange={setAmenities} />
          </Card>
        </div>
      </form>
    </div>
  );
}
