'use client';

import React, { useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  Copy,
  ExternalLink,
  FileText,
  Image as ImageIcon,
  Layers,
  Loader2,
  MapPin,
  Plus,
  Save,
  Sparkles,
  Trash2,
  Upload,
  Video,
  AlertTriangle,
} from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input, Select, Textarea } from '@/components/ui/Input';
import { useToast } from '@/components/ui/Toast';
import { LocalityCombobox } from '@/components/admin/LocalityCombobox';
import { AmenitiesSelector } from '@/components/admin/AmenitiesSelector';
import type { Locality, PropertyCategory } from '@/lib/types';
import {
  CONFIGURATION_FILTER_OPTIONS,
  inferCategoryForConfiguration,
  PROPERTY_CATEGORY_OPTIONS,
} from '@/lib/utils/property-types';
import type { AdminDeveloperItem } from '@/lib/api/developers-admin';
import {
  saveProjectWithConfigsAction,
  type AdminProjectDetail,
} from '@/lib/api/projects-admin';
import { uploadFileToR2, deleteFileFromR2 } from '@/lib/upload/client-upload';
import { hasValidMapCoordinates, validateGoogleMapsUrl } from '@/lib/utils/google-maps';
import { parseVideoLink, validateVideoLinkInput } from '@/lib/utils/video-link';
import { formatIndianPriceRange } from '@/lib/utils/format-indian';
import { getProjectReraWarning } from '@/lib/validations/insights-admin';
import { formatIndianPrice, slugify } from '@/lib/validations/property';
import {
  buildQuickGenerateConfigs,
  buildWizardSavePayload,
  createEmptyConfigRow,
  duplicateConfigRow,
  type WizardConfigRow,
  type WizardConfigStatus,
  type WizardMediaItem,
} from '@/lib/utils/project-wizard-helpers';
import type { ProjectMediaCategory, PropertyMediaCategory } from '@/lib/utils/effective-media';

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

const PHOTO_CATEGORY_LABELS: Array<{ key: Exclude<ProjectMediaCategory, 'brochure' | 'video'>; label: string; hint: string }> = [
  { key: 'cover', label: 'Cover Photo (1 main photo)', hint: 'Used on project cards and hero banner' },
  { key: 'exterior', label: 'Exterior Photos', hint: 'Elevation, towers, facade' },
  { key: 'interior', label: 'Interior Photos', hint: 'Sample flat, living room, kitchen' },
  { key: 'amenities', label: 'Amenities Photos', hint: 'Clubhouse, pool, garden, gym' },
  { key: 'locality', label: 'Locality & Surroundings', hint: 'Nearby roads, station, view' },
];

const STEPS = [
  { step: 1, title: 'Details', icon: Building2 },
  { step: 2, title: 'Shared Media', icon: ImageIcon },
  { step: 3, title: 'Configurations', icon: Layers },
  { step: 4, title: 'Review & Publish', icon: CheckCircle2 },
] as const;

interface ProjectWizardFormProps {
  initialData?: AdminProjectDetail | null;
  developers: AdminDeveloperItem[];
  localities: Locality[];
  mode: 'create' | 'edit';
}

function mapDetailMediaToWizard(detail?: AdminProjectDetail | null): WizardMediaItem[] {
  if (!detail) return [];
  return detail.project_media.map((m) => ({
    asset_id: m.asset_id,
    url: m.asset.public_url,
    thumbnail_url: m.asset.thumbnail_url,
    category: m.category,
    sort_order: m.sort_order,
  }));
}

function mapDetailConfigsToWizard(detail?: AdminProjectDetail | null): WizardConfigRow[] {
  if (!detail) return [];
  return detail.configs.map((c, idx) => ({
    localKey: c.id || `cfg-${idx}`,
    id: c.id,
    slug: c.slug,
    title: c.title,
    configuration: (c.configuration as WizardConfigRow['configuration']) || '2 BHK',
    category: (c.category as PropertyCategory) || '',
    unit_label: c.unit_label || '',
    carpet_area_sqft: String(c.carpet_area_sqft ?? ''),
    price: String(c.price ?? ''),
    floor: String(c.floor ?? 0),
    furnishing: (c.furnishing as WizardConfigRow['furnishing']) || 'Unfurnished',
    parking: (c.parking as WizardConfigRow['parking']) || 'No Parking',
    bathrooms: String(c.bathrooms ?? 2),
    sale_type: (c.sale_type as WizardConfigRow['sale_type']) || 'New Sale',
    rera_number: c.rera_number || '',
    status: (c.status as WizardConfigStatus) || 'published',
    use_custom_media: Boolean(c.use_custom_media),
    sort_order: c.sort_order ?? idx,
    media: c.media.map((m) => ({
      asset_id: m.asset_id,
      url: m.asset.public_url,
      thumbnail_url: m.asset.thumbnail_url,
      category: m.category,
      sort_order: m.sort_order,
    })),
    mediaDirty: false,
  }));
}

export function ProjectWizardForm({
  initialData,
  developers,
  localities,
  mode,
}: ProjectWizardFormProps) {
  const router = useRouter();
  const { toast } = useToast();

  const [currentStep, setCurrentStep] = useState<number>(
    Math.min(4, Math.max(1, initialData?.wizard_step ?? 1))
  );
  const [isSaving, setIsSaving] = useState(false);
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);
  const [dedupeNotice, setDedupeNotice] = useState<string | null>(null);

  // Step 1: Project details
  const [projectId, setProjectId] = useState<string | null>(initialData?.id ?? null);
  const [name, setName] = useState(initialData?.name || '');
  const [slug, setSlug] = useState(initialData?.slug || '');
  const [developerId, setDeveloperId] = useState(
    initialData?.developer_id || developers[0]?.id || ''
  );
  const [localityId, setLocalityId] = useState(
    initialData?.locality_id || localities[0]?.id || ''
  );
  const [newLocality, setNewLocality] = useState<{
    name: string;
    parent_area: string;
    side: 'East' | 'West' | 'none';
    region: 'Palghar' | 'Vasai-Virar' | 'Western Suburbs';
  } | null>(null);
  const [category, setCategory] = useState<PropertyCategory>(
    initialData?.category || 'Apartment'
  );
  const [listingType, setListingType] = useState<'sale' | 'rent'>(
    initialData?.listing_type || 'sale'
  );
  const [status, setStatus] = useState<'new_launch' | 'under_construction' | 'ready_to_move'>(
    initialData?.status || 'under_construction'
  );
  const [reraNo, setReraNo] = useState(initialData?.rera_no || '');
  const [possessionDate, setPossessionDate] = useState(initialData?.possession_date || '');
  const [totalFloors, setTotalFloors] = useState(
    initialData?.total_floors !== null && initialData?.total_floors !== undefined
      ? String(initialData.total_floors)
      : ''
  );
  const [description, setDescription] = useState(initialData?.description || '');
  const [amenities, setAmenities] = useState<string[]>(initialData?.amenities || []);
  const [city, setCity] = useState(initialData?.city || 'Mumbai');
  const [state, setState] = useState(initialData?.state || 'Maharashtra');
  const [pincode, setPincode] = useState(initialData?.pincode || '401208');
  const [fullAddress, setFullAddress] = useState(initialData?.full_address || '');
  const [googleMapsLink, setGoogleMapsLink] = useState(initialData?.google_maps_link || '');
  const [mapLat, setMapLat] = useState(
    hasValidMapCoordinates(initialData?.map_lat, initialData?.map_lng)
      ? String(initialData!.map_lat)
      : ''
  );
  const [mapLng, setMapLng] = useState(
    hasValidMapCoordinates(initialData?.map_lat, initialData?.map_lng)
      ? String(initialData!.map_lng)
      : ''
  );
  const [resolvingMapLink, setResolvingMapLink] = useState(false);
  const [isFeatured, setIsFeatured] = useState(Boolean(initialData?.is_featured));
  const [sortOrder, setSortOrder] = useState(String(initialData?.sort_order ?? 100));
  const [isPublished, setIsPublished] = useState(Boolean(initialData?.is_published));

  // Step 2: Shared Media + Video link
  const [projectMedia, setProjectMedia] = useState<WizardMediaItem[]>(() =>
    mapDetailMediaToWizard(initialData)
  );
  const [mediaDirty, setMediaDirty] = useState(false);
  const [videoUrl, setVideoUrl] = useState(initialData?.video_url || '');

  // Step 3: Configurations
  const [configs, setConfigs] = useState<WizardConfigRow[]>(() =>
    mapDetailConfigsToWizard(initialData)
  );
  const [configsDirty, setConfigsDirty] = useState(false);
  const [removedExistingConfig, setRemovedExistingConfig] = useState(false);

  const fileInputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  const liveReraWarning = getProjectReraWarning(status, reraNo);
  const mapsValidation = validateGoogleMapsUrl(googleMapsLink);
  const videoValidation = validateVideoLinkInput(videoUrl);
  const parsedVideo = videoValidation.valid ? videoValidation.parsed : parseVideoLink(videoUrl);

  const brochureItem = useMemo(
    () => projectMedia.find((m) => m.category === 'brochure') || null,
    [projectMedia]
  );
  const uploadedVideoItem = useMemo(
    () => projectMedia.find((m) => m.category === 'video') || null,
    [projectMedia]
  );

  const effectiveSlug = slug.trim() || slugify(name) || 'project';

  const resolveShortMapLink = async (rawUrl: string) => {
    setResolvingMapLink(true);
    try {
      const res = await fetch('/api/admin/maps/resolve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: rawUrl }),
      });
      const json = (await res.json()) as {
        success?: boolean;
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

  const toggleAmenity = (item: string) => {
    setAmenities((prev) =>
      prev.includes(item) ? prev.filter((a) => a !== item) : [...prev, item]
    );
  };

  const handleProjectMediaUpload = async (
    categoryKey: ProjectMediaCategory,
    files: FileList | null
  ) => {
    if (!files || files.length === 0) return;
    setUploadingKey(`proj-${categoryKey}`);

    try {
      const uploadedItems: WizardMediaItem[] = [];
      let reusedCount = 0;

      for (const file of Array.from(files)) {
        const result = await uploadFileToR2(file, {
          folder: 'projects',
          projectId: projectId ?? undefined,
          slug: effectiveSlug,
          entityType: 'project',
          mediaCategory: categoryKey,
          includeThumbnail: categoryKey !== 'brochure' && categoryKey !== 'video',
        });

        if (!result.assetId) {
          throw new Error(`Could not register "${file.name}" in media_assets.`);
        }
        if (result.deduplicated) reusedCount++;

        uploadedItems.push({
          asset_id: result.assetId,
          url: result.publicUrl,
          thumbnail_url: result.thumbnailUrl ?? null,
          category: categoryKey,
          sort_order: projectMedia.length + uploadedItems.length,
          filename: file.name,
        });
      }

      if (reusedCount > 0) {
        setDedupeNotice(
          `Reused ${reusedCount} existing uploaded file${reusedCount === 1 ? '' : 's'} (SHA-256 match).`
        );
      }

      setProjectMedia((prev) => {
        // Cover, brochure, and direct video are single-slot categories
        if (categoryKey === 'cover' || categoryKey === 'brochure' || categoryKey === 'video') {
          const filtered = prev.filter((m) => m.category !== categoryKey);
          return [...filtered, uploadedItems[0]];
        }
        return [...prev, ...uploadedItems];
      });
      setMediaDirty(true);
    } catch (err: any) {
      toast({
        title: 'Upload failed',
        description: err?.message || 'Could not upload file.',
        type: 'error',
      });
    } finally {
      setUploadingKey(null);
    }
  };

  const removeProjectMediaItem = (assetId: string, cat: ProjectMediaCategory) => {
    setProjectMedia((prev) =>
      prev.filter((m) => !(m.asset_id === assetId && m.category === cat))
    );
    setMediaDirty(true);
    if (assetId) {
      void deleteFileFromR2({ assetId }).catch(() => {});
    }
  };

  const updateConfigRow = (localKey: string, patch: Partial<WizardConfigRow>) => {
    setConfigs((prev) =>
      prev.map((row) => (row.localKey === localKey ? { ...row, ...patch } : row))
    );
    setConfigsDirty(true);
  };

  const handleConfigMediaUpload = async (
    localKey: string,
    mediaCategory: PropertyMediaCategory,
    files: FileList | null
  ) => {
    if (!files || files.length === 0) return;
    setUploadingKey(`cfg-${localKey}-${mediaCategory}`);
    try {
      const added: WizardMediaItem[] = [];
      let reusedCount = 0;

      for (const rawFile of Array.from(files)) {
        let file = rawFile;
        if (mediaCategory === 'video') {
          const allowedVideo = new Set(['video/mp4', 'video/webm', 'video/quicktime']);
          if (!allowedVideo.has(file.type)) {
            const lower = file.name.toLowerCase();
            if (lower.endsWith('.mp4')) file = new File([file], file.name, { type: 'video/mp4' });
            else if (lower.endsWith('.webm')) file = new File([file], file.name, { type: 'video/webm' });
            else if (lower.endsWith('.mov')) file = new File([file], file.name, { type: 'video/quicktime' });
            else throw new Error('Unsupported video format. Please upload MP4, WebM, or MOV.');
          }
          if (file.size > 100 * 1024 * 1024) {
            throw new Error('Video file too large. Maximum size is 100 MB.');
          }
        }

        const result = await uploadFileToR2(file, {
          folder: 'properties',
          slug: effectiveSlug,
          entityType: 'property',
          mediaCategory: mediaCategory === 'floor_plan' ? 'floor-plan' : mediaCategory,
          includeThumbnail: mediaCategory !== 'video' && file.type.startsWith('image/'),
        });
        if (!result.assetId) {
          throw new Error(`Could not register "${file.name}" in media_assets.`);
        }
        if (result.deduplicated) reusedCount++;
        added.push({
          asset_id: result.assetId,
          url: result.publicUrl,
          thumbnail_url: result.thumbnailUrl ?? null,
          category: mediaCategory,
          sort_order: added.length,
          filename: file.name,
        });
      }

      if (reusedCount > 0) {
        setDedupeNotice(
          `Reused ${reusedCount} existing uploaded file${reusedCount === 1 ? '' : 's'} (SHA-256 match).`
        );
      }

      setConfigs((prev) =>
        prev.map((row) => {
          if (row.localKey !== localKey) return row;
          const nextMedia =
            mediaCategory === 'cover' ||
            mediaCategory === 'floor_plan' ||
            mediaCategory === 'video'
              ? [...row.media.filter((m) => m.category !== mediaCategory), added[0]]
              : [...row.media, ...added];
          return { ...row, media: nextMedia, mediaDirty: true };
        })
      );
      setConfigsDirty(true);
    } catch (err: any) {
      toast({
        title: 'Config upload failed',
        description: err?.message || 'Could not upload configuration media.',
        type: 'error',
      });
    } finally {
      setUploadingKey(null);
    }
  };

  const removeConfigMediaItem = (
    localKey: string,
    assetId: string,
    cat: PropertyMediaCategory
  ) => {
    setConfigs((prev) =>
      prev.map((row) =>
        row.localKey === localKey
          ? {
              ...row,
              media: row.media.filter((m) => !(m.asset_id === assetId && m.category === cat)),
              mediaDirty: true,
            }
          : row
      )
    );
    setConfigsDirty(true);
    if (assetId) {
      void deleteFileFromR2({ assetId }).catch(() => {});
    }
  };

  const saveWizard = async (options: {
    targetStep: number;
    publishOverride?: boolean;
    advanceToStep?: number;
  }) => {
    if (!name.trim()) {
      toast({ title: 'Project name required', description: 'Enter a project name.', type: 'error' });
      return;
    }
    if (!developerId) {
      toast({ title: 'Developer required', description: 'Select a developer.', type: 'error' });
      return;
    }
    if (!localityId && !newLocality) {
      toast({ title: 'Locality required', description: 'Select or add a locality.', type: 'error' });
      return;
    }
    if (!mapsValidation.valid) {
      toast({
        title: 'Invalid Google Maps link',
        description: mapsValidation.error || 'Enter a valid HTTPS Google Maps link.',
        type: 'error',
      });
      return;
    }
    if (!videoValidation.valid) {
      toast({
        title: 'Invalid video link',
        description: videoValidation.error || 'Enter a valid HTTPS video link.',
        type: 'error',
      });
      return;
    }

    if (configsDirty) {
      for (let i = 0; i < configs.length; i++) {
        const cfg = configs[i];
        const area = Number(cfg.carpet_area_sqft);
        const priceNum = Number(cfg.price);
        if (!Number.isFinite(area) || area <= 0 || !Number.isFinite(priceNum) || priceNum <= 0) {
          toast({
            title: `Configuration #${i + 1} incomplete`,
            description: `${cfg.configuration} needs valid Carpet Area (> 0) and Price (> 0).`,
            type: 'error',
          });
          return;
        }
      }
    }

    setIsSaving(true);
    try {
      const nextPublished =
        options.publishOverride !== undefined ? options.publishOverride : isPublished;

      const payload = buildWizardSavePayload({
        projectId,
        name,
        slug: slug.trim() || undefined,
        developerId,
        localityId,
        newLocality,
        category,
        listingType,
        status,
        reraNo,
        possessionDate,
        description,
        amenities,
        totalFloors,
        city,
        state,
        pincode,
        fullAddress,
        googleMapsLink,
        mapLat,
        mapLng,
        videoUrl,
        isFeatured,
        sortOrder,
        isPublished: nextPublished,
        wizardStep: options.targetStep,
        projectMedia,
        configs,
        mediaDirty,
        configsDirty,
        syncRemovedConfigs: removedExistingConfig || options.targetStep === 4,
      });

      const res = await saveProjectWithConfigsAction(payload as any);
      if (!res.success || !res.projectId) {
        toast({
          title: 'Failed to save project',
          description: res.error || 'Could not save project.',
          type: 'error',
        });
        return;
      }

      setProjectId(res.projectId);
      if (res.projectSlug && !slug) setSlug(res.projectSlug);
      setIsPublished(nextPublished);
      setMediaDirty(false);
      setConfigsDirty(false);
      setRemovedExistingConfig(false);

      const archivedCount = res.archivedConfigIds?.length ?? 0;
      const archivedNote =
        archivedCount > 0
          ? ` (${archivedCount} configuration${archivedCount === 1 ? ' was' : 's were'} archived instead of deleted because of linked enquiries/saved rows.)`
          : '';

      toast({
        title: nextPublished ? 'Project published' : 'Draft saved',
        description: `${name} saved at Step ${options.targetStep}.${archivedNote}`,
        type: archivedCount > 0 || res.warning ? 'warning' : 'success',
      });

      if (options.advanceToStep) {
        setCurrentStep(options.advanceToStep);
      }

      if (mode === 'create' && res.projectId) {
        router.replace(`/admin/projects/${res.projectId}`);
      } else {
        router.refresh();
      }
    } finally {
      setIsSaving(false);
    }
  };

  const configPriceSummary = useMemo(() => {
    const validPrices = configs
      .filter((c) => c.status === 'published')
      .map((c) => Number(c.price))
      .filter((n) => Number.isFinite(n) && n > 0);
    if (validPrices.length === 0) return 'No active priced configurations';
    return formatIndianPriceRange(Math.min(...validPrices), Math.max(...validPrices));
  }, [configs]);

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link href="/admin/projects">
            <Button variant="icon" type="button">
              <ArrowLeft className="w-5 h-5" />
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-ink">
              {projectId ? name || 'Edit Project' : 'New Residential Project'}
            </h1>
            <p className="text-xs text-muted mt-0.5">
              4-Step Project Wizard · {isPublished ? 'Published' : `Draft (Step ${currentStep}/4)`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <Button
            type="button"
            variant="outline"
            isLoading={isSaving}
            onClick={() => saveWizard({ targetStep: currentStep })}
          >
            <Save className="w-4 h-4 mr-1.5" />
            Save Draft
          </Button>
          {projectId && (
            <Link href={`/projects/${effectiveSlug}`} target="_blank">
              <Button type="button" variant="outline">
                <ExternalLink className="w-4 h-4 mr-1.5" />
                Preview
              </Button>
            </Link>
          )}
        </div>
      </div>

      {/* Stepper */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
        {STEPS.map(({ step, title, icon: Icon }) => {
          const active = currentStep === step;
          const completed = currentStep > step;
          return (
            <button
              key={step}
              type="button"
              onClick={() => setCurrentStep(step)}
              className={`flex items-center gap-2.5 px-4 py-3 rounded-xl border text-left transition-all ${
                active
                  ? 'border-brand-orange bg-brand-orange/5 text-ink shadow-sm'
                  : completed
                  ? 'border-emerald-200 bg-emerald-50/50 text-emerald-900'
                  : 'border-border bg-white text-body hover:text-ink'
              }`}
            >
              <span
                className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                  active
                    ? 'bg-brand-orange text-white'
                    : completed
                    ? 'bg-emerald-600 text-white'
                    : 'bg-surface text-muted'
                }`}
              >
                {step}
              </span>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-xs font-semibold truncate">
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{title}</span>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {dedupeNotice && (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs text-emerald-800">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
            <span>{dedupeNotice}</span>
          </div>
          <button
            type="button"
            onClick={() => setDedupeNotice(null)}
            className="font-semibold hover:underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* STEP 1: DETAILS */}
      {currentStep === 1 && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <Card hoverEffect={false} className="p-6 space-y-4">
              <h2 className="text-lg font-bold text-ink">Project Identity &amp; Overview</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input
                  label="Project Name *"
                  placeholder="e.g. Sunteck West World"
                  value={name}
                  onChange={(e) => {
                    const val = e.target.value;
                    setName(val);
                    if (!projectId) setSlug(slugify(val));
                  }}
                  required
                />
                <Input
                  label="URL Slug"
                  placeholder="sunteck-west-world"
                  value={slug}
                  onChange={(e) => setSlug(slugify(e.target.value))}
                />
                <Select
                  label="Developer *"
                  value={developerId}
                  onChange={(e) => setDeveloperId(e.target.value)}
                  options={developers.map((d) => ({ label: d.name, value: d.id }))}
                />
                <Select
                  label="Property Category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as PropertyCategory)}
                  options={[...PROPERTY_CATEGORY_OPTIONS]}
                />
                <Select
                  label="Listing Type"
                  value={listingType}
                  onChange={(e) => setListingType(e.target.value as any)}
                  options={[
                    { label: 'For Sale', value: 'sale' },
                    { label: 'For Rent', value: 'rent' },
                  ]}
                />
                <Select
                  label="Construction Status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as any)}
                  options={[
                    { label: 'New Launch', value: 'new_launch' },
                    { label: 'Under Construction', value: 'under_construction' },
                    { label: 'Ready to Move', value: 'ready_to_move' },
                  ]}
                />
                <Input
                  label="MahaRERA Number"
                  placeholder="e.g. P99000048120"
                  value={reraNo}
                  onChange={(e) => setReraNo(e.target.value)}
                />
                <Input
                  label="Possession Date"
                  type="date"
                  value={possessionDate}
                  onChange={(e) => setPossessionDate(e.target.value)}
                />
                <Input
                  label="Total Floors"
                  type="number"
                  min={0}
                  max={200}
                  value={totalFloors}
                  onChange={(e) => setTotalFloors(e.target.value)}
                />
                <Input
                  label="Sort Order"
                  type="number"
                  min={0}
                  max={9999}
                  value={sortOrder}
                  onChange={(e) => setSortOrder(e.target.value)}
                />
              </div>

              {liveReraWarning && (
                <div className="flex items-start gap-2 rounded-lg bg-warning-light border border-warning/30 px-3 py-2 text-xs text-warning font-medium">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{liveReraWarning}</span>
                </div>
              )}

              <Textarea
                label="Project Description"
                rows={4}
                placeholder="Highlights, connectivity, clubhouse, developer legacy..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </Card>

            <Card hoverEffect={false} className="p-6 space-y-4">
              <h2 className="text-lg font-bold text-ink">Location &amp; Map</h2>
              <Textarea
                label="Full Address"
                rows={2}
                placeholder="e.g. Tivri Road, Naigaon East"
                value={fullAddress}
                onChange={(e) => setFullAddress(e.target.value)}
              />
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <Input label="City" value={city} onChange={(e) => setCity(e.target.value)} />
                <Input label="State" value={state} onChange={(e) => setState(e.target.value)} />
                <Input label="Pincode" value={pincode} onChange={(e) => setPincode(e.target.value)} />
              </div>
              <Input
                label="Google Maps Link (Optional)"
                placeholder="https://www.google.com/maps/... or https://maps.app.goo.gl/..."
                value={googleMapsLink}
                onChange={(e) => handleGoogleMapsLinkChange(e.target.value)}
              />
              {!mapsValidation.valid && googleMapsLink.trim() !== '' && (
                <p className="text-xs text-error">{mapsValidation.error}</p>
              )}
              {mapsValidation.valid && mapsValidation.isShortLink && (
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                  <span>Short Google Maps link detected. Extract coordinates for the map pin:</span>
                  <button
                    type="button"
                    disabled={resolvingMapLink}
                    onClick={() => void resolveShortMapLink(googleMapsLink)}
                    className="inline-flex items-center gap-1 font-semibold text-brand-orange hover:underline disabled:opacity-60"
                  >
                    {resolvingMapLink ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <MapPin className="w-3.5 h-3.5" />
                    )}
                    <span>{resolvingMapLink ? 'Extracting...' : 'Extract Coordinates'}</span>
                  </button>
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Latitude"
                  type="number"
                  step="any"
                  value={mapLat}
                  onChange={(e) => setMapLat(e.target.value)}
                />
                <Input
                  label="Longitude"
                  type="number"
                  step="any"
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
                  Use coordinates from URL ({mapsValidation.coords.lat}, {mapsValidation.coords.lng})
                </button>
              )}
            </Card>
          </div>

          <div className="space-y-6">
            <Card hoverEffect={false} className="p-6 space-y-4 overflow-visible">
              <h2 className="text-lg font-bold text-ink">Locality &amp; Spotlight</h2>
              <LocalityCombobox
                localities={localities}
                selectedLocalityId={localityId}
                newLocality={newLocality}
                onSelectExisting={(id) => setLocalityId(id)}
                onChangeNewLocality={(val) => setNewLocality(val)}
              />
              <label className="flex items-center gap-2 text-sm font-medium text-ink cursor-pointer pt-2">
                <input
                  type="checkbox"
                  checked={isFeatured}
                  onChange={(e) => setIsFeatured(e.target.checked)}
                  className="w-4 h-4 rounded border-border text-brand-orange"
                />
                <span>Featured Project on Homepage</span>
              </label>
            </Card>

            <Card hoverEffect={false} className="p-6 space-y-3">
              <h2 className="text-lg font-bold text-ink">Amenities</h2>
              <AmenitiesSelector selected={amenities} onChange={setAmenities} />
            </Card>
          </div>
        </div>
      )}

      {/* STEP 2: SHARED MEDIA */}
      {currentStep === 2 && (
        <div className="space-y-6">
          <Card hoverEffect={false} className="p-6 space-y-6">
            <div>
              <h2 className="text-lg font-bold text-ink">Shared Project Media</h2>
              <p className="text-xs text-muted mt-1">
                All configurations inherit these photos, brochure, and video by default (unless a configuration toggles custom photos). Images are automatically converted to WebP with 480px thumbnails and SHA-256 deduplicated.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {PHOTO_CATEGORY_LABELS.map(({ key, label, hint }) => {
                const items = projectMedia.filter((m) => m.category === key);
                const isUploading = uploadingKey === `proj-${key}`;
                return (
                  <div key={key} className="border border-border rounded-xl p-4 space-y-3 bg-surface/40">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-ink">{label}</p>
                        <p className="text-[11px] text-muted">{hint}</p>
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        isLoading={isUploading}
                        onClick={() => fileInputRefs.current[key]?.click()}
                      >
                        <Upload className="w-3.5 h-3.5 mr-1.5" />
                        Upload
                      </Button>
                      <input
                        ref={(el) => {
                          fileInputRefs.current[key] = el;
                        }}
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/avif"
                        multiple={key !== 'cover'}
                        className="hidden"
                        onChange={(e) => {
                          handleProjectMediaUpload(key, e.target.files);
                          e.target.value = '';
                        }}
                      />
                    </div>

                    {items.length > 0 ? (
                      <div className="grid grid-cols-3 gap-2">
                        {items.map((item) => (
                          <div
                            key={`${item.asset_id}-${item.category}`}
                            className="relative group aspect-square rounded-lg overflow-hidden border border-border bg-white"
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={item.thumbnail_url || item.url}
                              alt={key}
                              className="w-full h-full object-cover"
                            />
                            <button
                              type="button"
                              onClick={() => removeProjectMediaItem(item.asset_id, key)}
                              className="absolute top-1 right-1 p-1 rounded bg-red-500 text-white opacity-0 group-hover:opacity-100 transition-opacity"
                              aria-label="Remove photo"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-muted italic">No {key} photos added yet.</p>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Brochure & Video */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-border">
              <div className="border border-border rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold text-ink">Project Brochure (PDF)</p>
                    <p className="text-[11px] text-muted">Shared across all configurations</p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    isLoading={uploadingKey === 'proj-brochure'}
                    onClick={() => fileInputRefs.current['brochure']?.click()}
                  >
                    <FileText className="w-3.5 h-3.5 mr-1.5" />
                    {brochureItem ? 'Replace PDF' : 'Upload PDF'}
                  </Button>
                  <input
                    ref={(el) => {
                      fileInputRefs.current['brochure'] = el;
                    }}
                    type="file"
                    accept="application/pdf"
                    className="hidden"
                    onChange={(e) => {
                      handleProjectMediaUpload('brochure', e.target.files);
                      e.target.value = '';
                    }}
                  />
                </div>
                {brochureItem ? (
                  <div className="flex items-center justify-between gap-2 bg-surface rounded-lg px-3 py-2 text-xs">
                    <a
                      href={brochureItem.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-brand-orange underline truncate"
                    >
                      {brochureItem.filename || 'View Brochure PDF'}
                    </a>
                    <button
                      type="button"
                      onClick={() => removeProjectMediaItem(brochureItem.asset_id, 'brochure')}
                      className="text-error font-semibold"
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <p className="text-xs text-muted italic">No brochure uploaded.</p>
                )}
              </div>

              <div className="border border-border rounded-xl p-4 space-y-3">
                <Input
                  label="Video link (Instagram, YouTube, Facebook, Vimeo)"
                  placeholder="https://www.instagram.com/reel/... or https://www.youtube.com/watch?v=..."
                  value={videoUrl}
                  onChange={(e) => setVideoUrl(e.target.value)}
                />
                {videoUrl.trim() !== '' && !videoValidation.valid && (
                  <p className="text-xs text-error">{videoValidation.error}</p>
                )}
                {videoValidation.valid && parsedVideo?.embedUrl && (
                  <div className="rounded-lg overflow-hidden border border-border aspect-video bg-black">
                    <iframe src={parsedVideo.embedUrl} className="w-full h-full" allowFullScreen />
                  </div>
                )}
                {videoValidation.valid && parsedVideo && !parsedVideo.embedUrl && (
                  <a
                    href={parsedVideo.canonicalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-orange hover:underline"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Watch video
                  </a>
                )}

                <div className="pt-2 border-t border-border/60 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold text-ink">Or Upload Direct Video</p>
                    <p className="text-[11px] text-muted">MP4, WebM, MOV — max 100 MB</p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    isLoading={uploadingKey === 'proj-video'}
                    onClick={() => fileInputRefs.current['video']?.click()}
                  >
                    <Video className="w-3.5 h-3.5 mr-1.5" />
                    {uploadedVideoItem ? 'Replace' : 'Upload Video'}
                  </Button>
                  <input
                    ref={(el) => {
                      fileInputRefs.current['video'] = el;
                    }}
                    type="file"
                    accept="video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov"
                    className="hidden"
                    onChange={(e) => {
                      handleProjectMediaUpload('video', e.target.files);
                      e.target.value = '';
                    }}
                  />
                </div>
                {uploadedVideoItem && (
                  <div className="flex items-center justify-between text-xs bg-surface rounded-lg px-3 py-2">
                    <a
                      href={uploadedVideoItem.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-brand-orange underline truncate"
                    >
                      Uploaded Video Attached
                    </a>
                    <button
                      type="button"
                      onClick={() => removeProjectMediaItem(uploadedVideoItem.asset_id, 'video')}
                      className="text-error font-semibold"
                    >
                      Remove
                    </button>
                  </div>
                )}
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* STEP 3: CONFIGURATIONS */}
      {currentStep === 3 && (
        <Card hoverEffect={false} className="p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-ink">Configurations (BHK Types)</h2>
              <p className="text-xs text-muted mt-0.5">
                Track configuration types (e.g. 1 BHK, 2 BHK, 3 BHK). Floor plans belong per configuration; photos inherit from Step 2 unless overridden.
              </p>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setConfigs((prev) => buildQuickGenerateConfigs(prev, reraNo));
                  setConfigsDirty(true);
                }}
              >
                <Sparkles className="w-3.5 h-3.5 mr-1.5" />
                Quick-generate 1/2/3 BHK
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setConfigs((prev) => [
                    ...prev,
                    {
                      ...createEmptyConfigRow('Shop', prev.length, 'Shop'),
                      rera_number: reraNo.trim(),
                    },
                  ]);
                  setConfigsDirty(true);
                }}
              >
                <Plus className="w-3.5 h-3.5 mr-1.5" />
                Add Ground-Floor Shop
              </Button>
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={() => {
                  setConfigs((prev) => [
                    ...prev,
                    {
                      ...createEmptyConfigRow('2 BHK', prev.length),
                      rera_number: reraNo.trim(),
                    },
                  ]);
                  setConfigsDirty(true);
                }}
              >
                <Plus className="w-3.5 h-3.5 mr-1.5" />
                Add row
              </Button>
            </div>
          </div>

          {configs.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted">
              No configurations added yet. Click <strong>Quick-generate 1/2/3 BHK</strong> or <strong>Add row</strong>.
            </div>
          ) : (
            <div className="space-y-4">
              {configs.map((cfg, index) => {
                const floorPlan = cfg.media.find((m) => m.category === 'floor_plan') || null;
                const customVideo = cfg.media.find((m) => m.category === 'video') || null;
                const customPhotos = cfg.media.filter(
                  (m) => m.category !== 'floor_plan' && m.category !== 'video'
                );
                const priceNum = Number(cfg.price);
                const isArchived = cfg.status !== 'published';

                return (
                  <div
                    key={cfg.localKey}
                    className={`rounded-xl border p-4 space-y-4 ${
                      isArchived ? 'border-amber-200 bg-amber-50/40' : 'border-border bg-white'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-muted">#{index + 1}</span>
                        <span className="text-sm font-bold text-ink">{cfg.configuration}</span>
                        {cfg.unit_label && (
                          <span className="text-xs text-muted">({cfg.unit_label})</span>
                        )}
                        {isArchived && (
                          <span className="inline-flex items-center rounded-full bg-amber-100 text-amber-800 px-2 py-0.5 text-[10px] font-bold uppercase">
                            {cfg.status === 'unpublished' ? 'Archived' : cfg.status}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setConfigs((prev) => [
                              ...prev,
                              duplicateConfigRow(cfg, prev.length),
                            ]);
                            setConfigsDirty(true);
                          }}
                        >
                          <Copy className="w-3.5 h-3.5 mr-1" />
                          Duplicate
                        </Button>
                        <button
                          type="button"
                          onClick={() => {
                            if (cfg.id) setRemovedExistingConfig(true);
                            setConfigs((prev) =>
                              prev.filter((r) => r.localKey !== cfg.localKey)
                            );
                            setConfigsDirty(true);
                          }}
                          className="p-2 text-error hover:bg-error-light/60 rounded-lg"
                          aria-label="Remove configuration"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
                      <Select
                        label="Configuration *"
                        value={cfg.configuration}
                        onChange={(e) => {
                          const nextConfig = e.target.value as WizardConfigRow['configuration'];
                          const nextCat = inferCategoryForConfiguration(nextConfig, category);
                          updateConfigRow(cfg.localKey, {
                            configuration: nextConfig,
                            category: nextCat,
                            ...(nextConfig === 'Shop' && cfg.floor === '1' ? { floor: '0' } : {}),
                          });
                        }}
                        options={[...CONFIGURATION_FILTER_OPTIONS]}
                      />
                      <Select
                        label="Unit Type"
                        value={cfg.category || category}
                        onChange={(e) =>
                          updateConfigRow(cfg.localKey, {
                            category: e.target.value as PropertyCategory,
                          })
                        }
                        options={[...PROPERTY_CATEGORY_OPTIONS]}
                      />
                      <Input
                        label="Unit Label"
                        placeholder="e.g. Type A"
                        value={cfg.unit_label}
                        onChange={(e) =>
                          updateConfigRow(cfg.localKey, { unit_label: e.target.value })
                        }
                      />
                      <Input
                        label="Carpet Area (sqft) *"
                        type="number"
                        min={1}
                        value={cfg.carpet_area_sqft}
                        onChange={(e) =>
                          updateConfigRow(cfg.localKey, { carpet_area_sqft: e.target.value })
                        }
                      />
                      <div>
                        <Input
                          label="Price (INR) *"
                          type="number"
                          min={1}
                          value={cfg.price}
                          onChange={(e) =>
                            updateConfigRow(cfg.localKey, { price: e.target.value })
                          }
                        />
                        {Number.isFinite(priceNum) && priceNum > 0 && (
                          <p className="text-[11px] text-brand-orange font-semibold mt-0.5">
                            {formatIndianPrice(priceNum, listingType)}
                          </p>
                        )}
                      </div>
                      <Input
                        label="RERA Override"
                        placeholder="Inherits project"
                        value={cfg.rera_number}
                        onChange={(e) =>
                          updateConfigRow(cfg.localKey, { rera_number: e.target.value })
                        }
                      />
                      <Select
                        label="Status"
                        value={cfg.status}
                        onChange={(e) =>
                          updateConfigRow(cfg.localKey, {
                            status: e.target.value as WizardConfigStatus,
                          })
                        }
                        options={[
                          { label: 'Active (Published)', value: 'published' },
                          { label: 'Sold Out', value: 'sold' },
                          { label: 'Rented', value: 'rented' },
                          { label: 'Archived / Hidden', value: 'unpublished' },
                          { label: 'Draft', value: 'draft' },
                        ]}
                      />
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                      <Input
                        label="Typical Floor"
                        type="number"
                        min={0}
                        value={cfg.floor}
                        onChange={(e) =>
                          updateConfigRow(cfg.localKey, { floor: e.target.value })
                        }
                      />
                      <Select
                        label="Furnishing"
                        value={cfg.furnishing}
                        onChange={(e) =>
                          updateConfigRow(cfg.localKey, {
                            furnishing: e.target.value as WizardConfigRow['furnishing'],
                          })
                        }
                        options={[
                          { label: 'Unfurnished', value: 'Unfurnished' },
                          { label: 'Semi-Furnished', value: 'Semi-Furnished' },
                          { label: 'Fully Furnished', value: 'Fully Furnished' },
                        ]}
                      />
                      <Select
                        label="Parking"
                        value={cfg.parking}
                        onChange={(e) =>
                          updateConfigRow(cfg.localKey, {
                            parking: e.target.value as WizardConfigRow['parking'],
                          })
                        }
                        options={[
                          { label: 'No Parking', value: 'No Parking' },
                          { label: '2 Wheeler', value: '2 Wheeler' },
                          { label: '4 Wheeler', value: '4 Wheeler' },
                          { label: '2W + 4W', value: '2 Wheeler + 4 Wheeler' },
                        ]}
                      />
                      <Input
                        label="Bathrooms"
                        type="number"
                        min={0}
                        value={cfg.bathrooms}
                        onChange={(e) =>
                          updateConfigRow(cfg.localKey, { bathrooms: e.target.value })
                        }
                      />
                      <Select
                        label="Sale Type"
                        value={cfg.sale_type}
                        onChange={(e) =>
                          updateConfigRow(cfg.localKey, {
                            sale_type: e.target.value as WizardConfigRow['sale_type'],
                          })
                        }
                        options={[
                          { label: 'New Sale', value: 'New Sale' },
                          { label: 'Resale', value: 'Resale' },
                        ]}
                      />
                    </div>

                    {/* Floor plan & custom media toggle */}
                    <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-border/60">
                      <div className="flex items-center gap-3">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          isLoading={uploadingKey === `cfg-${cfg.localKey}-floor_plan`}
                          onClick={() =>
                            fileInputRefs.current[`fp-${cfg.localKey}`]?.click()
                          }
                        >
                          <Upload className="w-3.5 h-3.5 mr-1.5" />
                          {floorPlan ? 'Replace Floor Plan' : 'Upload Floor Plan'}
                        </Button>
                        <input
                          ref={(el) => {
                            fileInputRefs.current[`fp-${cfg.localKey}`] = el;
                          }}
                          type="file"
                          accept="image/jpeg,image/png,image/webp,application/pdf"
                          className="hidden"
                          onChange={(e) => {
                            handleConfigMediaUpload(
                              cfg.localKey,
                              'floor_plan',
                              e.target.files
                            );
                            e.target.value = '';
                          }}
                        />
                        {floorPlan && (
                          <div className="flex items-center gap-2 text-xs">
                            <a
                              href={floorPlan.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-brand-orange underline"
                            >
                              View Floor Plan
                            </a>
                            <button
                              type="button"
                              onClick={() =>
                                removeConfigMediaItem(
                                  cfg.localKey,
                                  floorPlan.asset_id,
                                  'floor_plan'
                                )
                              }
                              className="text-error font-semibold"
                            >
                              Remove
                            </button>
                          </div>
                        )}
                      </div>

                      <label className="flex items-center gap-2 text-xs font-semibold text-ink cursor-pointer">
                        <input
                          type="checkbox"
                          checked={cfg.use_custom_media}
                          onChange={(e) =>
                            updateConfigRow(cfg.localKey, {
                              use_custom_media: e.target.checked,
                            })
                          }
                          className="w-4 h-4 rounded border-border text-brand-orange"
                        />
                        <span>Use different photos / video for this configuration</span>
                      </label>
                    </div>

                    {cfg.use_custom_media && (
                      <div className="rounded-lg border border-border bg-surface/50 p-3 space-y-4">
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold text-ink">
                              Custom Cover / Gallery Photos (overrides shared cover/gallery)
                            </span>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              isLoading={uploadingKey === `cfg-${cfg.localKey}-gallery`}
                              onClick={() =>
                                fileInputRefs.current[`custom-${cfg.localKey}`]?.click()
                              }
                            >
                              <Upload className="w-3.5 h-3.5 mr-1.5" />
                              Add Custom Photos
                            </Button>
                            <input
                              ref={(el) => {
                                fileInputRefs.current[`custom-${cfg.localKey}`] = el;
                              }}
                              type="file"
                              accept="image/jpeg,image/png,image/webp,image/avif"
                              multiple
                              className="hidden"
                              onChange={(e) => {
                                handleConfigMediaUpload(
                                  cfg.localKey,
                                  customPhotos.length === 0 ? 'cover' : 'gallery',
                                  e.target.files
                                );
                                e.target.value = '';
                              }}
                            />
                          </div>
                          {customPhotos.length > 0 ? (
                            <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                              {customPhotos.map((m) => (
                                <div
                                  key={`${m.asset_id}-${m.category}`}
                                  className="relative group aspect-square rounded-lg overflow-hidden border border-border bg-white"
                                >
                                  {/* eslint-disable-next-line @next/next/no-img-element */}
                                  <img
                                    src={m.thumbnail_url || m.url}
                                    alt="Custom config"
                                    className="w-full h-full object-cover"
                                  />
                                  <button
                                    type="button"
                                    onClick={() =>
                                      removeConfigMediaItem(cfg.localKey, m.asset_id, m.category)
                                    }
                                    className="absolute top-1 right-1 p-1 rounded bg-red-500 text-white opacity-0 group-hover:opacity-100"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                  </button>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <p className="text-[11px] text-muted">
                              No custom photos uploaded yet (first photo becomes custom cover).
                            </p>
                          )}
                        </div>

                        <div className="pt-3 border-t border-border/60 space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <div>
                              <span className="text-xs font-semibold text-ink block">
                                Custom Video Upload (Optional — overrides shared video)
                              </span>
                              <span className="text-[11px] text-muted">
                                MP4, WebM, MOV — max 100 MB
                              </span>
                            </div>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              isLoading={uploadingKey === `cfg-${cfg.localKey}-video`}
                              onClick={() =>
                                fileInputRefs.current[`custom-video-${cfg.localKey}`]?.click()
                              }
                            >
                              <Video className="w-3.5 h-3.5 mr-1.5" />
                              {customVideo ? 'Replace Video' : 'Upload Video'}
                            </Button>
                            <input
                              ref={(el) => {
                                fileInputRefs.current[`custom-video-${cfg.localKey}`] = el;
                              }}
                              type="file"
                              accept="video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov"
                              className="hidden"
                              onChange={(e) => {
                                handleConfigMediaUpload(
                                  cfg.localKey,
                                  'video',
                                  e.target.files
                                );
                                e.target.value = '';
                              }}
                            />
                          </div>
                          {customVideo ? (
                            <div className="space-y-2">
                              <div className="rounded-lg overflow-hidden border border-border bg-black">
                                <video
                                  src={customVideo.url}
                                  controls
                                  playsInline
                                  preload="metadata"
                                  className="w-full max-h-48 object-contain"
                                />
                              </div>
                              <div className="flex items-center justify-between text-xs">
                                <span className="text-muted truncate">
                                  {customVideo.filename || 'Custom configuration video attached'}
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    removeConfigMediaItem(
                                      cfg.localKey,
                                      customVideo.asset_id,
                                      'video'
                                    )
                                  }
                                  className="text-error font-semibold"
                                >
                                  Remove Video
                                </button>
                              </div>
                            </div>
                          ) : (
                            <p className="text-[11px] text-muted">
                              No custom video uploaded (inherits project video if any).
                            </p>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      )}

      {/* STEP 4: REVIEW & PUBLISH */}
      {currentStep === 4 && (
        <Card hoverEffect={false} className="p-6 space-y-6">
          <div>
            <h2 className="text-lg font-bold text-ink">Review &amp; Publish</h2>
            <p className="text-xs text-muted mt-1">
              Verify project details, media, and configurations before publishing to public pages.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="rounded-xl border border-border p-4 bg-surface/40 space-y-1">
              <p className="text-xs font-semibold uppercase text-muted">Project</p>
              <p className="text-base font-bold text-ink">{name || 'Untitled'}</p>
              <p className="text-xs text-body">
                {developers.find((d) => d.id === developerId)?.name || 'Developer'} ·{' '}
                {newLocality?.name ||
                  localities.find((l) => l.id === localityId)?.name ||
                  'Locality'}
              </p>
              <p className="text-xs text-muted">
                RERA: {reraNo.trim() || 'Not specified'} · {status.replace(/_/g, ' ')}
              </p>
            </div>

            <div className="rounded-xl border border-border p-4 bg-surface/40 space-y-1">
              <p className="text-xs font-semibold uppercase text-muted">Shared Media</p>
              <p className="text-base font-bold text-ink">
                {projectMedia.filter((m) => m.category !== 'brochure' && m.category !== 'video').length}{' '}
                photo(s)
              </p>
              <p className="text-xs text-body">
                Brochure: {brochureItem ? 'Attached' : 'None'} · Video:{' '}
                {videoUrl.trim() || uploadedVideoItem ? 'Attached' : 'None'}
              </p>
            </div>

            <div className="rounded-xl border border-border p-4 bg-surface/40 space-y-1">
              <p className="text-xs font-semibold uppercase text-muted">Configurations</p>
              <p className="text-base font-bold text-ink">{configs.length} configuration(s)</p>
              <p className="text-xs text-body">{configPriceSummary}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-border">
            <label className="flex items-center gap-2.5 text-sm font-semibold text-ink cursor-pointer">
              <input
                type="checkbox"
                checked={isPublished}
                onChange={(e) => setIsPublished(e.target.checked)}
                className="w-4 h-4 rounded border-border text-brand-orange"
              />
              <span>Publish project immediately on public pages</span>
            </label>

            <div className="flex items-center gap-3">
              <Button
                type="button"
                variant="outline"
                isLoading={isSaving}
                onClick={() => saveWizard({ targetStep: 4, publishOverride: false })}
              >
                Save as Draft
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setConfigs((prev) => [
                    ...prev,
                    {
                      ...createEmptyConfigRow('Shop', prev.length, 'Shop'),
                      rera_number: reraNo.trim(),
                    },
                  ]);
                  setConfigsDirty(true);
                }}
              >
                <Plus className="w-3.5 h-3.5 mr-1.5" />
                Add Ground-Floor Shop
              </Button>
              <Button
                type="button"
                variant="primary"
                isLoading={isSaving}
                onClick={() => saveWizard({ targetStep: 4, publishOverride: true })}
              >
                {isSaving ? <Loader2 className="w-4 h-4 mr-1.5 animate-spin" /> : null}
                Publish Project
              </Button>
            </div>
          </div>
        </Card>
      )}

      {/* Bottom Step Navigation */}
      <div className="flex items-center justify-between pt-2">
        <Button
          type="button"
          variant="outline"
          disabled={currentStep === 1 || isSaving}
          onClick={() => setCurrentStep((s) => Math.max(1, s - 1))}
        >
          <ArrowLeft className="w-4 h-4 mr-1.5" />
          Back
        </Button>

        {currentStep < 4 ? (
          <Button
            type="button"
            variant="primary"
            isLoading={isSaving}
            onClick={() =>
              saveWizard({
                targetStep: currentStep + 1,
                advanceToStep: currentStep + 1,
              })
            }
          >
            Save &amp; Continue
            <ArrowRight className="w-4 h-4 ml-1.5" />
          </Button>
        ) : null}
      </div>
    </div>
  );
}
