import type { EffectivePropertyMedia } from '@/lib/utils/effective-media';

export type ListingType = 'sale' | 'rent';
export type PropertyStatus = 'available' | 'published' | 'sold' | 'rented' | 'draft' | 'unpublished';
export type PossessionStatus = 'ready_to_move' | 'under_construction' | 'new_launch';
export type Configuration =
  | 'Studio'
  | '1 RK'
  | '1 BHK'
  | '2 BHK'
  | '3 BHK'
  | '4 BHK'
  | '4+ BHK'
  | 'Jodi'
  | 'Shop'
  | 'Commercial'
  | 'Office Space'
  | 'Plot';
export type Region = 'Palghar' | 'Vasai-Virar' | 'Western Suburbs';
export type PropertyCategory = 'Apartment' | 'Row House' | 'Bungalow' | 'Plot' | 'Commercial' | 'Shop';

export interface Locality {
  id: string;
  name: string;
  slug: string;
  parent_area?: string | null;
  region: Region;
  description: string;
  avg_price_sqft: number;
  cover_image: string;
  listing_count: number;
  published_property_count?: number;
  total_property_count?: number;
  is_featured_homepage?: boolean;
  center_lat?: number | null;
  center_lng?: number | null;
  show_in_insights?: boolean;
  insights_sort_order?: number;
  seo_title?: string | null;
  seo_description?: string | null;
  created_via?: string;
  needs_review?: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface Property {
  id: string;
  title: string;
  slug: string;
  category: PropertyCategory;
  listing_type: ListingType;
  status: PropertyStatus;
  locality_id: string;
  locality_name: string;
  locality_slug: string;
  project_id?: string | null;
  city: string;
  state: string;
  pincode: string;
  full_address: string;
  google_maps_link?: string;
  configuration: Configuration;
  price: number; // in INR (e.g. 4500000 = 45 Lakhs, 15000 = 15k rent)
  price_display: string; // e.g. "₹ 45 Lakhs" or "₹ 15,000 / mo"
  carpet_area_sqft: number;
  floor: number;
  total_floors: number;
  possession_status: PossessionStatus;
  possession_date?: string;
  amenities: string[];
  rera_number: string;
  description: string;
  cover_image: string;
  images: string[];
  is_featured: boolean;
  created_at: string;
  updated_at?: string;
  map_lat?: number | null;
  map_lng?: number | null;
  locality_lat?: number | null;
  locality_lng?: number | null;
  // Phase 2 planned fields (optional for now)
  furnishing?: 'Unfurnished' | 'Semi-Furnished' | 'Fully Furnished';
  parking?: 'No Parking' | '2 Wheeler' | '4 Wheeler' | '2 Wheeler + 4 Wheeler';
  bathrooms?: number;
  sale_type?: 'New Sale' | 'Resale';
  video_url?: string | null;
  uploaded_video_url?: string | null; // derived at read-time from property_media / media_assets
  brochure_url?: string | null; // derived at read-time from property_media / media_assets
  use_custom_media?: boolean;
  unit_label?: string | null;
  sort_order?: number;
  effective_media?: EffectivePropertyMedia;
  // Grouped project card & sibling configuration navigation metadata
  is_project_group?: boolean;
  project_slug?: string | null;
  project_name?: string | null;
  configurations?: string[];
  matching_config_count?: number;
  min_price?: number;
  max_price?: number;
  min_carpet_area?: number;
  max_carpet_area?: number;
  card_href?: string;
  configuration_label?: string;
  sibling_configs?: Array<{
    id: string;
    slug: string;
    configuration: string;
    price_display: string;
    carpet_area_sqft: number;
  }>;
}

export interface PropertyFilterState {
  listingType: ListingType;
  query: string;
  configuration: string;
  propertyType: string;
  possession: string;
  
  // Advanced
  minPrice: number | null;
  maxPrice: number | null;
  minArea: number | null;
  maxArea: number | null;
  minFloor: number | null;
  maxFloor: number | null;
  furnishing: string;
  parking: string;
  bathrooms: string;
  reraStatus: string;
  saleType: string;
  amenities: string[];
  
  nearMe: boolean;
  radius: number | null;
}

export interface Enquiry {
  id: string;
  name: string;
  mobile: string;
  email?: string | null;
  message?: string | null;
  property_id?: string | null;
  project_id?: string | null;
  configuration?: string | null;
  user_id?: string | null;
  // Note: DB enum uses 'contracted' (DB typo for 'contacted') — kept here for compatibility
  status: 'new' | 'contracted' | 'site_visit_scheduled' | 'closed' | 'spam';
  created_at: string;
  property?: Property | null;
  property_title?: string | null;
}

/** Input shape for creating a new enquiry (used with Zod validation) */
export interface EnquiryInput {
  name: string;
  mobile: string;
  email?: string;
  message?: string;
  property_id?: string | null;
  project_id?: string | null;
  configuration?: string | null;
  user_id?: string | null;
  website_hp?: string; // Honeypot — must always be empty
}

/** Saved property — a property bookmarked by a logged-in user */
export interface SavedProperty {
  id: string;
  user_id: string;
  property_id: string;
  created_at: string;
  property?: Property; // Optional joined property data
}

/** Saved search — matches the `saved_searches` table in Supabase */
export interface SavedSearch {
  id: string;
  user_id: string | null;
  filters: Record<string, unknown>; // JSON blob stored in DB
  created_at: string;
}

/** Notification preferences — matches the `notification_preferences` table in Supabase */
export interface NotificationPreference {
  user_id: string;
  email_alerts: boolean;
  updated_at: string;
}

/** @deprecated Use NotificationPreference (matches DB schema) */
export interface NotificationPreferences {
  email: boolean;
  whatsapp: boolean;
}

export interface BlogPost {
  id: string;
  title: string;
  slug: string;
  category: string;
  read_time: string;
  published_at: string;
  cover_image: string;
  excerpt: string;
  content: string;
  meta_description?: string;
  tags?: string[];
}

export interface SocialVideo {
  id: string;
  title: string;
  platform: 'youtube' | 'instagram' | 'facebook';
  thumbnail_url: string;
  video_url: string;
  published_at: string;
  is_active: boolean;
}
