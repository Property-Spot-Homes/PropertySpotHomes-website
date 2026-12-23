import { Property, ListingType, Configuration, PropertyCategory, PropertyStatus } from '@/lib/types';
import { formatIndianPrice } from '@/lib/validations/property';

/**
 * Maps raw Supabase record with joined localities to a typed Property object.
 * Pure utility function (safe to import from server or client).
 */
export function mapPropertyRow(row: any): Property {
  const locality = row.localities || {};
  const localityName = locality.name || row.locality_name || 'Mumbai';
  const localitySlug = locality.slug || row.locality_slug || 'mumbai';

  // Parse amenities safely
  let amenities: string[] = [];
  if (Array.isArray(row.amenities)) {
    amenities = row.amenities;
  } else if (typeof row.amenities === 'string') {
    try {
      amenities = JSON.parse(row.amenities);
    } catch {
      amenities = [];
    }
  }

  // Parse images safely
  let images: string[] = [];
  if (Array.isArray(row.images) && row.images.length > 0) {
    images = row.images;
  } else if (row.cover_image) {
    images = [row.cover_image];
  }

  return {
    id: row.id,
    title: row.title,
    slug: row.slug,
    category: row.category as PropertyCategory,
    listing_type: row.listing_type as ListingType,
    status: row.status as PropertyStatus,
    locality_id: row.locality_id,
    locality_name: localityName,
    locality_slug: localitySlug,
    project_id: row.project_id ?? null,
    city: row.city || 'Mumbai',
    state: row.state || 'Maharashtra',
    pincode: row.pincode || '',
    full_address: row.full_address || '',
    google_maps_link: row.google_maps_link || '',
    configuration: (row.configuration || '2 BHK') as Configuration,
    price: Number(row.price),
    price_display:
      row.price_display ||
      formatIndianPrice(Number(row.price), row.listing_type as ListingType),
    carpet_area_sqft: Number(row.carpet_area_sqft),
    floor: Number(row.floor || 0),
    total_floors: Number(row.total_floors || 1),
    possession_status: row.possession_status || 'ready_to_move',
    possession_date: row.possession_date || undefined,
    amenities,
    rera_number: row.rera_number || '',
    description: row.description || '',
    cover_image:
      row.cover_image ||
      images[0] ||
      '/placeholder-property.jpg',
    images,
    is_featured: Boolean(row.is_featured),
    created_at: row.created_at,
    updated_at: row.updated_at,
    map_lat: row.map_lat && Math.abs(Number(row.map_lat)) >= 0.0001 ? Number(row.map_lat) : null,
    map_lng: row.map_lng && Math.abs(Number(row.map_lng)) >= 0.0001 ? Number(row.map_lng) : null,
    locality_lat: locality.center_lat ? Number(locality.center_lat) : null,
    locality_lng: locality.center_lng ? Number(locality.center_lng) : null,
    furnishing: row.furnishing,
    parking: row.parking,
    bathrooms: row.bathrooms ? Number(row.bathrooms) : undefined,
    sale_type: row.sale_type,
    video_url: row.video_url || null,
    use_custom_media: Boolean(row.use_custom_media),
    unit_label: row.unit_label ?? null,
    sort_order: row.sort_order !== undefined && row.sort_order !== null ? Number(row.sort_order) : 100,
  };
}
