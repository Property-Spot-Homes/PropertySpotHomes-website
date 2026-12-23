import type { PropertyMediaCategory } from './effective-media.ts';
import type { Configuration, PropertyCategory } from '../types.ts';

export type WizardConfigStatus = 'published' | 'sold' | 'rented' | 'draft' | 'unpublished';

export interface WizardMediaItem {
  asset_id: string;
  url: string;
  thumbnail_url?: string | null;
  category: PropertyMediaCategory;
  sort_order: number;
  filename?: string;
}

export interface WizardConfigRow {
  localKey: string;
  id?: string | null;
  slug?: string | null;
  title?: string | null;
  configuration: Configuration;
  category?: PropertyCategory | '';
  unit_label: string;
  carpet_area_sqft: string;
  price: string;
  floor: string;
  furnishing: 'Unfurnished' | 'Semi-Furnished' | 'Fully Furnished';
  parking: 'No Parking' | '2 Wheeler' | '4 Wheeler' | '2 Wheeler + 4 Wheeler';
  bathrooms: string;
  sale_type: 'New Sale' | 'Resale';
  rera_number: string;
  status: WizardConfigStatus;
  use_custom_media: boolean;
  sort_order: number;
  media: WizardMediaItem[];
  mediaDirty?: boolean;
}

const QUICK_GENERATE_PRESETS: Array<{
  configuration: '1 BHK' | '2 BHK' | '3 BHK';
  carpet_area_sqft: string;
  price: string;
  bathrooms: string;
}> = [
  { configuration: '1 BHK', carpet_area_sqft: '425', price: '3200000', bathrooms: '1' },
  { configuration: '2 BHK', carpet_area_sqft: '640', price: '4800000', bathrooms: '2' },
  { configuration: '3 BHK', carpet_area_sqft: '910', price: '7200000', bathrooms: '3' },
];

export function createEmptyConfigRow(
  configuration: WizardConfigRow['configuration'] = '2 BHK',
  sortOrder = 0,
  category?: PropertyCategory | ''
): WizardConfigRow {
  const inferredCategory: PropertyCategory | '' =
    category !== undefined
      ? category
      : configuration === 'Shop'
      ? 'Shop'
      : configuration === 'Commercial' || configuration === 'Office Space'
      ? 'Commercial'
      : configuration === 'Plot'
      ? 'Plot'
      : '';
  const defaultFloor =
    configuration === 'Shop' || configuration === 'Plot' ? '0' : '1';
  const defaultBathrooms =
    configuration === 'Shop' || configuration === 'Plot'
      ? '0'
      : configuration === 'Commercial' || configuration === 'Office Space' || configuration === '1 BHK' || configuration === '1 RK' || configuration === 'Studio'
      ? '1'
      : '2';

  return {
    localKey: `cfg-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    id: null,
    slug: null,
    title: null,
    configuration,
    category: inferredCategory,
    unit_label: configuration === 'Shop' ? 'Ground Floor Shop' : '',
    carpet_area_sqft: '',
    price: '',
    floor: defaultFloor,
    furnishing: 'Unfurnished',
    parking: 'No Parking',
    bathrooms: defaultBathrooms,
    sale_type: 'New Sale',
    rera_number: '',
    status: 'published',
    use_custom_media: false,
    sort_order: sortOrder,
    media: [],
    mediaDirty: false,
  };
}

export function duplicateConfigRow(
  source: WizardConfigRow,
  nextSortOrder: number
): WizardConfigRow {
  return {
    ...source,
    localKey: `cfg-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    id: null,
    slug: null,
    title: null,
    unit_label: source.unit_label ? `${source.unit_label} Copy` : '',
    status: 'published',
    sort_order: nextSortOrder,
    media: source.media.map((m) => ({ ...m })),
    mediaDirty: source.media.length > 0,
  };
}

export function buildQuickGenerateConfigs(
  existingRows: WizardConfigRow[],
  projectReraNo?: string | null
): WizardConfigRow[] {
  const existingTypes = new Set(existingRows.map((r) => r.configuration));
  const nextRows = [...existingRows];
  let nextSort = existingRows.length;

  for (const preset of QUICK_GENERATE_PRESETS) {
    if (existingTypes.has(preset.configuration)) continue;
    nextRows.push({
      ...createEmptyConfigRow(preset.configuration, nextSort++),
      carpet_area_sqft: preset.carpet_area_sqft,
      price: preset.price,
      bathrooms: preset.bathrooms,
      rera_number: projectReraNo?.trim() || '',
    });
  }

  return nextRows;
}

export interface BuildWizardSaveInputArgs {
  projectId?: string | null;
  name: string;
  slug?: string;
  developerId: string;
  localityId: string;
  newLocality?: {
    name: string;
    parent_area: string;
    side: 'East' | 'West' | 'none';
    region: 'Palghar' | 'Vasai-Virar' | 'Western Suburbs';
  } | null;
  category: PropertyCategory;
  listingType: 'sale' | 'rent';
  status: 'new_launch' | 'under_construction' | 'ready_to_move';
  reraNo: string;
  possessionDate: string;
  description: string;
  amenities: string[];
  totalFloors: string;
  city: string;
  state: string;
  pincode: string;
  fullAddress: string;
  googleMapsLink: string;
  mapLat: string;
  mapLng: string;
  videoUrl: string;
  isFeatured: boolean;
  sortOrder: string;
  isPublished: boolean;
  wizardStep: number;
  projectMedia: WizardMediaItem[];
  configs: WizardConfigRow[];
  mediaDirty: boolean;
  configsDirty: boolean;
  syncRemovedConfigs: boolean;
}

/**
 * Builds the exact payload for `saveProjectWithConfigsAction`.
 * Guarantees:
 * - Always sends `id` (when editing), `name`, `developer_id`, `locality_id`
 * - Sends `project_media` ONLY when `mediaDirty` is true
 * - Sends `configs` ONLY when `configsDirty` is true
 */
export function buildWizardSavePayload(args: BuildWizardSaveInputArgs): Record<string, unknown> {
  const payload: Record<string, unknown> = {
    name: args.name.trim(),
    developer_id: args.developerId,
    locality_id: args.newLocality ? '' : args.localityId,
    new_locality: args.newLocality ?? null,
    category: args.category,
    listing_type: args.listingType,
    status: args.status,
    rera_no: args.reraNo.trim() || null,
    possession_date: args.possessionDate.trim() || null,
    description: args.description.trim() || null,
    amenities: args.amenities,
    total_floors: args.totalFloors.trim() === '' ? null : Number(args.totalFloors),
    city: args.city.trim() || 'Mumbai',
    state: args.state.trim() || 'Maharashtra',
    pincode: args.pincode.trim() || null,
    full_address: args.fullAddress.trim() || null,
    google_maps_link: args.googleMapsLink.trim() || null,
    map_lat: args.mapLat.trim() === '' ? null : Number(args.mapLat),
    map_lng: args.mapLng.trim() === '' ? null : Number(args.mapLng),
    video_url: args.videoUrl.trim() || null,
    is_featured: args.isFeatured,
    sort_order: args.sortOrder.trim() === '' ? 100 : Number(args.sortOrder),
    is_published: args.isPublished,
    wizard_step: args.wizardStep,
    sync_removed_configs: args.configsDirty && args.syncRemovedConfigs && args.configs.length > 0,
  };

  if (args.projectId) {
    payload.id = args.projectId;
  }
  if (args.slug && args.slug.trim()) {
    payload.slug = args.slug.trim();
  }

  if (args.mediaDirty) {
    payload.project_media = args.projectMedia.map((m, idx) => ({
      asset_id: m.asset_id,
      category: m.category,
      sort_order: Number.isFinite(m.sort_order) ? m.sort_order : idx,
    }));
  }

  if (args.configsDirty) {
    payload.configs = args.configs.map((cfg, idx) => {
      const item: Record<string, unknown> = {
        configuration: cfg.configuration,
        category: cfg.category || args.category,
        unit_label: cfg.unit_label.trim() || null,
        carpet_area_sqft: Number(cfg.carpet_area_sqft),
        price: Number(cfg.price),
        floor: cfg.floor.trim() === '' ? 0 : Number(cfg.floor),
        furnishing: cfg.furnishing,
        parking: cfg.parking,
        bathrooms: cfg.bathrooms.trim() === '' ? 1 : Number(cfg.bathrooms),
        sale_type: cfg.sale_type,
        rera_number: cfg.rera_number.trim() || null,
        status: cfg.status,
        use_custom_media: cfg.use_custom_media,
        sort_order: idx,
      };
      if (cfg.id) {
        item.id = cfg.id;
      }
      if (cfg.slug) {
        item.slug = cfg.slug;
      }
      if (cfg.title) {
        item.title = cfg.title;
      }
      if (cfg.mediaDirty || !cfg.id) {
        item.media = cfg.media.map((m, mIdx) => ({
          asset_id: m.asset_id,
          category: m.category,
          sort_order: Number.isFinite(m.sort_order) ? m.sort_order : mIdx,
        }));
      }
      return item;
    });
  }

  return payload;
}
