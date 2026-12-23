export type Language = 'es' | 'en';

export interface Integration {
  id: string;
  name: string;
  category: 'ecommerce' | 'marketplace' | 'social' | 'erp';
  description: Record<Language, string>;
  label: Record<Language, string>;
  timeToSetup: Record<Language, string>;
  popular?: boolean;
}

export interface LiveActivity {
  id: string;
  channel: string;
  orderNumber: string;
  itemCount: number;
  statusKey: 'packed' | 'shipped' | 'outForDelivery' | 'synced';
  carrier: string;
  minutesAgo: number;
}

export interface CaseStudy {
  brand: string;
  category: Record<Language, string>;
  metric: string;
  metricLabel: Record<Language, string>;
  quote: Record<Language, string>;
  author: string;
  role: Record<Language, string>;
  growth: Record<Language, string>;
}

export interface QuoteInitialData {
  orders?: number;
  storage?: string;
  dest?: string;
  routeNote?: string;
}

export interface OriginHub {
  id: 'madrid' | 'barcelona' | 'bristol';
  name: string;
  city: string;
  countryCode: string;
  coords: [number, number];
  address: string;
  cutoff: string;
  osmEmbedUrl: string;
}

export interface ShippingDestination {
  id: string;
  city: string;
  country: Record<Language, string>;
  region: 'europe' | 'americas' | 'apac' | 'mena';
  coords: [number, number];
  baseRateEur: number; // Fictional demo base rate for 0.5 kg
  perKgRateEur: number; // Fictional incremental rate per kg
  standardDays: string;
  expressDays: string;
  priorityDays: string;
  carrierLabel: string;
  customsNote: Record<Language, string>;
}

export interface GroundedSource {
  url: string;
  title: string;
}

export type NewsCategory = 'all' | 'ecommerce' | 'supply-chain' | 'automation' | 'last-mile' | 'sustainability';

export interface NewsArticleItem {
  id: string;
  headline: string;
  summary: string;
  ecommerceImpact: string;
  category: Exclude<NewsCategory, 'all'>;
  sourceName: string;
  sourceUrl?: string;
  publishedTimeframe: string;
  region: string;
}

export interface LogisticsNewsResponse {
  timestamp: number;
  briefing: string;
  articles: NewsArticleItem[];
  sources: GroundedSource[];
  queryUsed: string;
  cached?: boolean;
  provider?: 'gemini' | 'openrouter' | 'gnews' | 'rss';
  fallbackUsed?: boolean;
}
