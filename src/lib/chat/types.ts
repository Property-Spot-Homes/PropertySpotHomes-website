import type { Configuration, ListingType, PossessionStatus, PropertyCategory, PropertyStatus } from '../types.ts';

export interface ChatLocalityRecord {
  id: string;
  name: string;
  slug: string;
  parent_area?: string | null;
  region?: string | null;
}

export interface ChatInventoryItem {
  id: string;
  title: string;
  slug: string;
  listingType: ListingType;
  category: PropertyCategory;
  configuration: string;
  price: number;
  priceDisplay: string;
  carpetAreaSqft: number;
  floor: number;
  totalFloors: number;
  possessionStatus: string;
  status: PropertyStatus | string;
  isFeatured: boolean;
  reraNumber: string | null;
  localityId: string;
  localityName: string;
  localitySlug: string;
  parentArea: string | null;
  region: string | null;
  projectId: string | null;
  projectName: string | null;
  projectSlug: string | null;
  developerName: string | null;
  projectPublished: boolean;
  amenities: string[];
  description: string;
}

export interface ChatBlogKnowledgeItem {
  id: string;
  title: string;
  slug: string;
  category: string;
  excerpt: string;
  plainContent: string;
  tags: string[];
  published: boolean;
}

export interface ChatFaqKnowledgeItem {
  id: string;
  question: string;
  answer: string;
  category: string;
}

export interface ChatBusinessInfo {
  officeAddress: string;
  contactPhone: string;
  contactEmail: string;
  businessHours: string;
}

export type ChatIntent =
  | 'greeting'
  | 'emi'
  | 'inventory_search'
  | 'knowledge'
  | 'admin_leads'
  | 'admin_inventory'
  | 'admin_blog'
  | 'general';

export interface ParsedInventoryQuery {
  rawMessage: string;
  localitySlugs: string[];
  localityLabel?: string;
  configurations: Configuration[];
  categories: PropertyCategory[];
  propertyTypeLabel?: string;
  listingType?: ListingType;
  minPrice?: number;
  maxPrice?: number;
  possessionStatus?: PossessionStatus;
  isFeatured?: boolean;
  includeDrafts?: boolean;
  statusFilter?: PropertyStatus;
  minAreaSqft?: number;
  searchTerms: string[];
  intent: ChatIntent;
  hasExplicitPropertyCriteria: boolean;
}

export interface ChatProjectSummary {
  projectName: string;
  projectSlug: string | null;
  localityName: string;
  developerName: string | null;
  reraNumber: string | null;
  isFeatured: boolean;
  unitCount: number;
  minPrice: number;
  maxPrice: number;
  configurations: string[];
}

export interface InventorySearchResult {
  matches: ChatInventoryItem[];
  totalMatches: number;
  featuredCount: number;
  nonFeaturedCount: number;
  projects: ChatProjectSummary[];
  minPrice: number | null;
  maxPrice: number | null;
  appliedFilterLabels: string[];
}
