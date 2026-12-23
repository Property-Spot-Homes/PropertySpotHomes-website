import type { AskingPriceBucketResult } from '@/lib/utils/price-stats';
import type { RankedDeveloper, RankedProject } from '@/lib/utils/insights-ranking';
import type { PriceByPropertyTypeRow } from '@/lib/utils/price-guide-stats';
import type {
  HeatmapColorBucket,
  HeatmapMarkerItem,
  HeatmapRateSource,
} from '@/lib/utils/heatmap-stats';

export interface InsightLocalityTab {
  slug: string;
  name: string;
  region: string;
}

export interface PriceTrendPoint {
  quarter: string;
  quarterLabel: string;
  quarterStart: string;
  avgPricePsf: number;
  medianPricePsf: number;
  listingCount: number;
}

export interface ReadyReckonerFallback {
  year: number;
  ratePsf: number;
  zoneCode: string | null;
  source: string;
  isSample: boolean;
}

export interface RegistrationFallback {
  periodLabel: string;
  avgRatePsf: number;
  transactions: number;
  source: string;
  isSample: boolean;
}

export interface PriceTrendResponse {
  localitySlug: string;
  localityName: string;
  hasEnoughData: boolean;
  isSample: boolean;
  points: PriceTrendPoint[];
  latestAvgPsf: number | null;
  qoqChangePct: number | null;
  direction: 'up' | 'down' | 'flat' | 'insufficient';
  insight: string;
  sourceLabel: string;
  periodLabel: string;
  fallback?: {
    readyReckoner?: ReadyReckonerFallback | null;
    registration?: RegistrationFallback | null;
  };
}

export interface GovtRegistrationsResponse {
  localitySlug: string;
  localityName: string;
  hasEnoughData: boolean;
  isSample: boolean;
  transactions: number;
  grossValue: number;
  avgRatePsf: number;
  childLocalitiesCount: number;
  insight: string;
  sourceLabel: string;
  periodLabel: string;
}

export interface MicromarketComparisonItem {
  slug: string;
  name: string;
  avgRatePsf: number;
  progressPct: number;
  source: 'IGR Registered' | 'Ready Reckoner';
  periodLabel: string;
  isSample: boolean;
}

export interface MicromarketComparisonResponse {
  localitySlug: string;
  localityName: string;
  hasEnoughData: boolean;
  isSample: boolean;
  items: MicromarketComparisonItem[];
  maxRatePsf: number;
  insight: string;
  sourceLabel: string;
  periodLabel: string;
}

export interface AskingPriceHistogramResponse {
  localitySlug: string;
  localityName: string;
  hasEnoughData: boolean;
  isSample: boolean;
  totalListings: number;
  medianPricePsf: number | null;
  avgPricePsf: number | null;
  buckets: AskingPriceBucketResult[];
  insight: string;
  sourceLabel: string;
  periodLabel: string;
}

export interface RentalSupplyRow {
  configuration: string;
  listingCount: number;
  medianMonthlyRent: number;
  minRent: number;
  maxRent: number;
}

export interface RentalSupplyResponse {
  localitySlug: string;
  localityName: string;
  hasEnoughData: boolean;
  isSample: boolean;
  totalListings: number;
  rows: RentalSupplyRow[];
  viewMoreHref: string;
  insight: string;
  sourceLabel: string;
  periodLabel: string;
}

export interface TopDevelopersResponse {
  localitySlug: string;
  localityName: string;
  hasEnoughData: boolean;
  isSample: boolean;
  developers: RankedDeveloper[];
  viewMoreHref: string;
  insight: string;
  sourceLabel: string;
  periodLabel: string;
}

export interface TopProjectsResponse {
  localitySlug: string;
  localityName: string;
  hasEnoughData: boolean;
  isSample: boolean;
  projects: RankedProject[];
  viewMoreHref: string;
  insight: string;
  sourceLabel: string;
  periodLabel: string;
}

export interface PriceByPropertyTypeResponse {
  localitySlug: string;
  localityName: string;
  hasEnoughData: boolean;
  isSample: boolean;
  totalListings: number;
  rows: PriceByPropertyTypeRow[];
  insight: string;
  sourceLabel: string;
  periodLabel: string;
}

export interface HeatmapResponse {
  localitySlug: string;
  localityName: string;
  hasEnoughData: boolean;
  isSample: boolean;
  markers: HeatmapMarkerItem[];
  legendBuckets: HeatmapColorBucket[];
  sourcesUsed: HeatmapRateSource[];
  exploreHref: string;
  insight: string;
  sourceLabel: string;
  periodLabel: string;
}

export interface LocalityInsightsBundle {
  heatmap: HeatmapResponse;
  priceTrend: PriceTrendResponse;
  askingPrice: AskingPriceHistogramResponse;
  priceGuide: PriceByPropertyTypeResponse;
  registrations: GovtRegistrationsResponse;
  micromarkets: MicromarketComparisonResponse;
  rentalSupply: RentalSupplyResponse;
  developers: TopDevelopersResponse;
  projects: TopProjectsResponse;
}
