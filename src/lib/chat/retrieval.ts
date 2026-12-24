import type { SupabaseClient } from '@supabase/supabase-js';
import type { ListingType } from '../types.ts';
import { formatIndianMoney } from '../utils/format-indian.ts';
import { calculateMonthlyEmi, formatInrCurrency } from '../utils/emi.ts';
import { resolveFaqCategory } from '../utils/faq-categories.ts';
import { BLOG_POSTS } from '../data/blog.ts';

function formatListingPriceDisplay(price: number, listingType: ListingType): string {
  if (!Number.isFinite(price) || price <= 0) return 'Price on Request';
  const base = formatIndianMoney(price);
  return listingType === 'rent' ? `${base} / mo` : base;
}
import type {
  ChatBlogKnowledgeItem,
  ChatBusinessInfo,
  ChatFaqKnowledgeItem,
  ChatInventoryItem,
  ChatLocalityRecord,
  ChatProjectSummary,
  InventorySearchResult,
  ParsedInventoryQuery,
} from './types.ts';

export interface ChatProjectRecord {
  id: string;
  name: string;
  slug: string;
  localityName: string;
  localitySlug: string;
  category: string;
  status: string;
  reraNo: string | null;
  isFeatured: boolean;
  isPublished: boolean;
  developerName: string | null;
}

export interface LiveChatDataset {
  localities: ChatLocalityRecord[];
  projects: ChatProjectRecord[];
  inventory: ChatInventoryItem[];
  blogs: ChatBlogKnowledgeItem[];
  faqs: ChatFaqKnowledgeItem[];
  businessInfo: ChatBusinessInfo;
  knownEntityNames: string[];
}

export interface LiveAdminOperationalSummary {
  enquiries: {
    total: number;
    newLeads: number;
    siteVisits: number;
    contacted: number;
    closed: number;
    recent: Array<{
      name: string;
      mobile: string;
      email: string | null;
      status: string;
      propertyTitle: string | null;
    }>;
  };
  inventory: {
    totalProperties: number;
    publishedProperties: number;
    draftProperties: number;
    featuredProperties: number;
    nonFeaturedProperties: number;
    totalProjects: number;
    publishedProjects: number;
    draftProjects: number;
    featuredProjects: number;
    nonFeaturedProjects: number;
    localityBreakdown: Array<{ name: string; count: number }>;
    categoryBreakdown: Array<{ category: string; count: number }>;
    configurationBreakdown: Array<{ config: string; count: number }>;
  };
  blogs: {
    total: number;
    published: number;
    draft: number;
    titles: Array<{ title: string; slug: string; category: string; published: boolean }>;
  };
  supportTickets?: {
    total: number;
    open: number;
    inProgress: number;
    resolved: number;
    recent: Array<{
      id: string;
      subject: string;
      name: string;
      email: string;
      status: string;
      priority: string;
    }>;
  };
  siteSettings?: {
    aiChatbotEnabled: boolean;
    insightsEnabled: boolean;
    contactPhone: string;
    contactEmail: string;
    supportEmail: string;
    businessHours: string;
  };
}

export function stripHtmlToText(html: string): string {
  return html
    .replace(/<\/(h[1-6]|p|li|tr|div)>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

export function formatPossessionLabel(status: string): string {
  if (status === 'ready_to_move') return 'Ready to Move';
  if (status === 'new_launch') return 'New Launch';
  if (status === 'under_construction') return 'Under Construction';
  return status.replace(/_/g, ' ');
}

function parseStringArray(raw: unknown): string[] {
  if (Array.isArray(raw)) {
    return raw.map((x) => String(x)).filter(Boolean);
  }
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.map((x) => String(x)).filter(Boolean) : [];
    } catch {
      return [];
    }
  }
  return [];
}

/**
 * Pure, deterministic inventory filter over the full result set.
 * Reused identically by public chat, admin chat, and unit tests.
 */
export function filterInventoryRecords(
  items: ChatInventoryItem[],
  query: ParsedInventoryQuery,
  options: { isAdmin?: boolean } = {}
): InventorySearchResult {
  const isAdmin = Boolean(options.isAdmin);
  const allowUnpublished =
    isAdmin &&
    (Boolean(query.includeDrafts) || query.statusFilter === 'draft' || query.intent === 'admin_inventory');

  let filtered = items.filter((item) => {
    const isLiveStatus = item.status === 'published' || item.status === 'available';
    if (!allowUnpublished) {
      if (!isLiveStatus) return false;
      if (!item.projectPublished) return false;
    }

    if (query.statusFilter) {
      if (query.statusFilter === 'published') {
        if (!isLiveStatus) return false;
      } else if (item.status !== query.statusFilter) {
        return false;
      }
    }

    if (query.listingType && item.listingType !== query.listingType) {
      return false;
    }

    if (query.localitySlugs.length > 0) {
      const targetSlugs = new Set(query.localitySlugs.map((s) => s.toLowerCase()));
      if (!targetSlugs.has(item.localitySlug.toLowerCase())) {
        return false;
      }
    }

    if (query.configurations.length > 0) {
      const targetConfigs = new Set(query.configurations.map((c) => c.toLowerCase()));
      if (!targetConfigs.has(item.configuration.toLowerCase())) {
        return false;
      }
    }

    if (query.categories.length > 0) {
      const targetCats = new Set(query.categories.map((c) => c.toLowerCase()));
      if (!targetCats.has(item.category.toLowerCase())) {
        return false;
      }
    }

    if (query.possessionStatus && item.possessionStatus !== query.possessionStatus) {
      return false;
    }

    if (query.isFeatured !== undefined && item.isFeatured !== query.isFeatured) {
      return false;
    }

    if (query.minPrice !== undefined) {
      if (!Number.isFinite(item.price) || item.price <= 0 || item.price < query.minPrice) {
        return false;
      }
    }

    if (query.maxPrice !== undefined) {
      if (!Number.isFinite(item.price) || item.price <= 0 || item.price > query.maxPrice) {
        return false;
      }
    }

    if (query.minAreaSqft !== undefined && item.carpetAreaSqft < query.minAreaSqft) {
      return false;
    }

    if (query.searchTerms.length > 0) {
      const searchable = [
        item.title,
        item.slug,
        item.projectName || '',
        item.projectSlug || '',
        item.developerName || '',
        item.localityName,
        item.localitySlug,
        item.reraNumber || '',
        item.category,
        item.configuration,
        item.amenities.join(' '),
        item.description,
      ]
        .join(' ')
        .toLowerCase();

      for (const term of query.searchTerms) {
        if (!searchable.includes(term.toLowerCase())) {
          return false;
        }
      }
    }

    return true;
  });

  // Sort ascending by price cleanly (so cheapest & mid-range & premium featured/non-featured appear deterministically)
  filtered = [...filtered].sort((a, b) => {
    const pA = a.price > 0 ? a.price : Number.MAX_SAFE_INTEGER;
    const pB = b.price > 0 ? b.price : Number.MAX_SAFE_INTEGER;
    if (pA !== pB) return pA - pB;
    return a.title.localeCompare(b.title);
  });

  const projectMap = new Map<string, ChatProjectSummary>();
  let featuredCount = 0;
  let nonFeaturedCount = 0;
  let minPrice: number | null = null;
  let maxPrice: number | null = null;

  for (const item of filtered) {
    if (item.isFeatured) featuredCount += 1;
    else nonFeaturedCount += 1;

    if (item.price > 0) {
      minPrice = minPrice === null ? item.price : Math.min(minPrice, item.price);
      maxPrice = maxPrice === null ? item.price : Math.max(maxPrice, item.price);
    }

    const projKey = item.projectSlug || item.projectName || item.title;
    const existing = projectMap.get(projKey);
    if (!existing) {
      projectMap.set(projKey, {
        projectName: item.projectName || item.title,
        projectSlug: item.projectSlug,
        localityName: item.localityName,
        developerName: item.developerName,
        reraNumber: item.reraNumber,
        isFeatured: item.isFeatured,
        unitCount: 1,
        minPrice: item.price > 0 ? item.price : 0,
        maxPrice: item.price > 0 ? item.price : 0,
        configurations: [item.configuration],
      });
    } else {
      existing.unitCount += 1;
      if (item.price > 0) {
        existing.minPrice = existing.minPrice > 0 ? Math.min(existing.minPrice, item.price) : item.price;
        existing.maxPrice = Math.max(existing.maxPrice, item.price);
      }
      if (!existing.configurations.includes(item.configuration)) {
        existing.configurations.push(item.configuration);
      }
    }
  }

  const appliedFilterLabels: string[] = [];
  if (query.listingType) appliedFilterLabels.push(`Listing: ${query.listingType === 'rent' ? 'Rent' : 'Sale'}`);
  if (query.localityLabel) appliedFilterLabels.push(`Locality: ${query.localityLabel}`);
  if (query.configurations.length > 0) appliedFilterLabels.push(`Config: ${query.configurations.join(' / ')}`);
  if (query.propertyTypeLabel) appliedFilterLabels.push(`Type: ${query.propertyTypeLabel}`);
  if (query.minPrice !== undefined && query.maxPrice !== undefined) {
    appliedFilterLabels.push(`Budget: ${formatIndianMoney(query.minPrice)} – ${formatIndianMoney(query.maxPrice)}`);
  } else if (query.maxPrice !== undefined) {
    appliedFilterLabels.push(`Budget: Under ${formatIndianMoney(query.maxPrice)}`);
  } else if (query.minPrice !== undefined) {
    appliedFilterLabels.push(`Budget: Above ${formatIndianMoney(query.minPrice)}`);
  }
  if (query.possessionStatus) appliedFilterLabels.push(`Status: ${formatPossessionLabel(query.possessionStatus)}`);
  if (query.isFeatured !== undefined) {
    appliedFilterLabels.push(query.isFeatured ? 'Visibility: Featured Only' : 'Visibility: Non-Featured Only');
  }
  if (query.statusFilter) appliedFilterLabels.push(`Publish Status: ${query.statusFilter}`);
  if (query.searchTerms.length > 0) appliedFilterLabels.push(`Keywords: ${query.searchTerms.join(', ')}`);

  return {
    matches: filtered,
    totalMatches: filtered.length,
    featuredCount,
    nonFeaturedCount,
    projects: Array.from(projectMap.values()),
    minPrice,
    maxPrice,
    appliedFilterLabels,
  };
}

const KNOWLEDGE_SYNONYMS: Record<string, string[]> = {
  loan: ['loan', 'emi', 'cibil', 'ltv', 'bank', 'sbi', 'hdfc', 'icici', 'mortgage', 'sanction'],
  nri: ['nri', 'oci', 'fema', 'nro', 'nre', 'fcnr', 'poa', 'overseas', 'abroad', 'repatriation'],
  rera: ['rera', 'maharera', 'carpet', 'escrow', 'oc', 'cc', 'occupancy', 'commencement', 'defect'],
  buying: ['process', 'steps', 'step', 'token', 'allotment', 'agreement', 'stamp', 'registration', 'index'],
  checklist: ['documents', 'checklist', 'title', 'search', 'noc', 'verification', '7/12'],
  commercial: ['commercial', 'shop', 'shops', 'retail', 'office', 'footfall', 'mixed-use'],
  naigaon: ['naigaon', 'sunteck'],
  vasai: ['vasai', 'virar', 'junction'],
  palghar: ['palghar', 'boisar', 'township', 'midc', 'kelve', 'saphale', 'vaitarna'],
  nalasopara: ['nalasopara', 'nallasopara'],
  contact: ['address', 'office', 'hours', 'timing', 'open', 'sunday', 'phone', 'call', 'whatsapp', 'email'],
};

function expandQueryTokens(text: string): string[] {
  const rawTokens = text
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length >= 2);

  const expanded = new Set<string>(rawTokens);
  for (const [, words] of Object.entries(KNOWLEDGE_SYNONYMS)) {
    if (words.some((w) => expanded.has(w))) {
      words.forEach((w) => expanded.add(w));
    }
  }
  return Array.from(expanded);
}

export function searchKnowledgeRecords(params: {
  message: string;
  blogs: ChatBlogKnowledgeItem[];
  faqs: ChatFaqKnowledgeItem[];
}): {
  matchedBlogs: Array<ChatBlogKnowledgeItem & { score: number; snippet: string }>;
  matchedFaqs: Array<ChatFaqKnowledgeItem & { score: number }>;
} {
  const tokens = expandQueryTokens(params.message);
  if (tokens.length === 0) {
    return { matchedBlogs: [], matchedFaqs: [] };
  }

  const scoredBlogs = params.blogs
    .filter((b) => b.published)
    .map((b) => {
      const titleLower = b.title.toLowerCase();
      const catLower = `${b.category} ${b.tags.join(' ')}`.toLowerCase();
      const bodyLower = `${b.excerpt} ${b.plainContent}`.toLowerCase();
      let score = 0;

      for (const tok of tokens) {
        if (titleLower.includes(tok)) score += 6;
        if (catLower.includes(tok)) score += 4;
        if (bodyLower.includes(tok)) score += 1;
      }

      const snippet = b.plainContent.slice(0, 420) + (b.plainContent.length > 420 ? '...' : '');
      return { ...b, score, snippet };
    })
    .filter((b) => b.score >= 3)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);

  const scoredFaqs = params.faqs
    .map((f) => {
      const qLower = f.question.toLowerCase();
      const aLower = f.answer.toLowerCase();
      const cLower = f.category.toLowerCase();
      let score = 0;

      for (const tok of tokens) {
        if (qLower.includes(tok)) score += 5;
        if (cLower.includes(tok)) score += 3;
        if (aLower.includes(tok)) score += 2;
      }

      return { ...f, score };
    })
    .filter((f) => f.score >= 4)
    .sort((a, b) => b.score - a.score)
    .slice(0, 4);

  return { matchedBlogs: scoredBlogs, matchedFaqs: scoredFaqs };
}

export function formatInventoryContextForLlm(
  result: InventorySearchResult,
  query: ParsedInventoryQuery
): string {
  const filtersDesc =
    result.appliedFilterLabels.length > 0 ? result.appliedFilterLabels.join(' | ') : 'All published listings';

  if (result.totalMatches === 0) {
    return (
      `[EXACT DATABASE QUERY SUMMARY]\n` +
      `Applied Filters: ${filtersDesc}\n` +
      `Exact Total Matching Units: 0\n` +
      `RESULT: ZERO (0) matching properties or units currently exist in the Supabase database for this query.\n` +
      `STRICT INSTRUCTION: Explicitly tell the user that 0 matching properties were found right now for (${filtersDesc}). NEVER fabricate any property, price, RERA number, or link, and NEVER pretend another property matches these filters.`
    );
  }

  const priceSpan =
    result.minPrice !== null && result.maxPrice !== null
      ? result.minPrice === result.maxPrice
        ? formatIndianMoney(result.minPrice)
        : `${formatIndianMoney(result.minPrice)} to ${formatIndianMoney(result.maxPrice)}`
      : 'Price on Request';

  const header =
    `[EXACT DATABASE QUERY SUMMARY]\n` +
    `Applied Filters: ${filtersDesc}\n` +
    `Exact Total Matching Units: ${result.totalMatches} across ${result.projects.length} project(s) ` +
    `(Featured units: ${result.featuredCount}, Non-Featured units: ${result.nonFeaturedCount})\n` +
    `Price Range Across Matches: ${priceSpan}\n`;

  // Always serialize full matching rows (up to 45 compact unit entries; fallback to full project summaries if massive)
  if (result.matches.length <= 45) {
    const unitLines = result.matches
      .map((item, idx) => {
        const projPart = item.projectName ? ` | Project: [${item.projectName}](/projects/${item.projectSlug})` : '';
        const devPart = item.developerName ? ` | Builder: ${item.developerName}` : '';
        const sqftPart = item.carpetAreaSqft > 0 ? ` | ${item.carpetAreaSqft} sq.ft carpet` : '';
        const reraPart = item.reraNumber ? ` | RERA: ${item.reraNumber}` : '';
        const featTag = item.isFeatured ? 'Featured' : 'Non-Featured';
        return `${idx + 1}. [${item.title}](/property/${item.slug}) — ${item.configuration} (${item.category}) in ${item.localityName} | ${item.priceDisplay}${sqftPart} | ${formatPossessionLabel(item.possessionStatus)}${projPart}${devPart}${reraPart} | ${featTag}`;
      })
      .join('\n');

    return `${header}\n[FULL MATCHING UNITS (${result.totalMatches})]:\n${unitLines}`;
  }

  const projLines = result.projects
    .map((proj, idx) => {
      const range =
        proj.minPrice > 0
          ? proj.minPrice === proj.maxPrice
            ? formatIndianMoney(proj.minPrice)
            : `${formatIndianMoney(proj.minPrice)}–${formatIndianMoney(proj.maxPrice)}`
          : 'On Request';
      const linkPart = proj.projectSlug ? `[${proj.projectName}](/projects/${proj.projectSlug})` : proj.projectName;
      return `${idx + 1}. ${linkPart} (${proj.localityName}) — ${proj.unitCount} units (${proj.configurations.join(', ')}) | ${range} | ${proj.isFeatured ? 'Featured' : 'Non-Featured'}`;
    })
    .join('\n');

  return `${header}\n[ALL MATCHING PROJECTS (${result.projects.length})]:\n${projLines}`;
}

export function buildEmiBreakdownReply(rawMessage: string): string {
  const lower = rawMessage.toLowerCase();
  let loanAmount = 3500000;
  const crMatch = lower.match(/(\d+(?:\.\d+)?)\s*(?:crores?|cr)\b/i);
  const lakhMatch = lower.match(/(\d+(?:\.\d+)?)\s*(?:lakhs?|lacs?|l)\b/i);
  if (crMatch) loanAmount = parseFloat(crMatch[1]) * 10_000_000;
  else if (lakhMatch) loanAmount = parseFloat(lakhMatch[1]) * 100_000;

  let tenureMonths = 240;
  const yrMatch = lower.match(/(\d+)\s*(?:years?|yrs?)\b/i);
  const moMatch = lower.match(/(\d+)\s*(?:months?|mos?)\b/i);
  if (yrMatch) {
    const yrs = Math.min(35, Math.max(1, parseInt(yrMatch[1], 10)));
    tenureMonths = yrs * 12;
  } else if (moMatch) {
    tenureMonths = Math.min(420, Math.max(6, parseInt(moMatch[1], 10)));
  }

  let annualRate = 8.5;
  const rateMatch = lower.match(/(\d+(?:\.\d+)?)\s*%/);
  if (rateMatch) annualRate = Math.min(20, Math.max(5, parseFloat(rateMatch[1])));

  const emi = calculateMonthlyEmi({
    principal: loanAmount,
    annualRatePct: annualRate,
    tenureMonths,
  });

  const tenureLabel =
    tenureMonths % 12 === 0
      ? `${tenureMonths / 12} Years (${tenureMonths} months)`
      : `${tenureMonths} months`;

  return [
    `📊 **Estimated Home Loan EMI Breakdown:**`,
    `• **Loan Amount:** ${formatIndianMoney(loanAmount)}`,
    `• **Monthly EMI:** ${formatInrCurrency(emi.emi)} / month`,
    `• **Interest Rate:** ${annualRate}% p.a.`,
    `• **Tenure:** ${tenureLabel}`,
    `• **Total Interest Payable:** ${formatIndianMoney(emi.totalInterest)}`,
    `• **Total Repayment:** ${formatIndianMoney(emi.totalPayment)}`,
    ``,
    `Use our [Home Loan EMI Calculator](/#emi-calculator) to adjust down payment and compare bank options.`,
  ].join('\n');
}

export function buildDeterministicPublicReply(params: {
  query: ParsedInventoryQuery;
  inventoryResult: InventorySearchResult;
  knowledge: ReturnType<typeof searchKnowledgeRecords>;
  businessInfo: ChatBusinessInfo;
  userName?: string;
}): string {
  const { query, inventoryResult, knowledge, businessInfo, userName = 'there' } = params;
  const lower = query.rawMessage.toLowerCase();

  if (query.intent === 'greeting') {
    return (
      `Hello ${userName}! Welcome to Property Spot Homes. I can search our live property database across Naigaon, Vasai, Virar, Nalasopara, Palghar, Boisar, and Mumbai Western Suburbs, calculate EMIs, or answer RERA, Home Loan, and NRI buyer questions.\n\n` +
      `Try asking:\n` +
      `• "Show all 1 BHK flats in Virar under 45 Lakhs"\n` +
      `• "What is the EMI for a 40 Lakh loan for 20 years?"\n` +
      `• "What documents do first-time or NRI buyers need in Maharashtra?"`
    );
  }

  if (query.intent === 'emi') {
    return buildEmiBreakdownReply(query.rawMessage);
  }

  if (query.intent === 'knowledge' || (!query.hasExplicitPropertyCriteria && (knowledge.matchedBlogs.length > 0 || knowledge.matchedFaqs.length > 0))) {
    const parts: string[] = [];

    if (/\b(?:address|office|hours|timing|open|sunday|phone|whatsapp|contact)\b/i.test(lower)) {
      parts.push(
        `📍 **Property Spot Homes Office & Support:**\n` +
          `• **Address:** ${businessInfo.officeAddress}\n` +
          `• **Hours:** ${businessInfo.businessHours}\n` +
          `• **Phone / WhatsApp:** ${businessInfo.contactPhone}\n` +
          `• **Email:** ${businessInfo.contactEmail}`
      );
    }

    if (knowledge.matchedFaqs.length > 0) {
      parts.push(
        `**From Our Help Center FAQs:**\n` +
          knowledge.matchedFaqs
            .slice(0, 2)
            .map((f) => `• **${f.question}**\n  ${f.answer}`)
            .join('\n')
      );
    }

    if (knowledge.matchedBlogs.length > 0) {
      parts.push(
        `**Detailed Guides From Property Spot Blog:**\n` +
          knowledge.matchedBlogs
            .slice(0, 2)
            .map((b) => `• [${b.title}](/blog/${b.slug}) (*${b.category}*)\n  ${b.excerpt}`)
            .join('\n')
      );
    }

    if (parts.length > 0) {
      return parts.join('\n\n');
    }
  }

  // Exact full inventory response
  if (query.hasExplicitPropertyCriteria || query.intent === 'inventory_search') {
    const filterSummary = inventoryResult.appliedFilterLabels.join(' • ') || 'All live listings';

    if (inventoryResult.totalMatches === 0) {
      return (
        `No matching properties were found in our live database right now for **${filterSummary}** (Total matches: **0**).\n\n` +
        `Please try broadening your locality, budget, or configuration filter on our [Buy Listings](/buy) page, or reach out on WhatsApp (${businessInfo.contactPhone}) if you would like off-portal builder updates.`
      );
    }

    const lines = inventoryResult.matches.map((item, idx) => {
      const rera = item.reraNumber ? ` • RERA: ${item.reraNumber}` : '';
      const area = item.carpetAreaSqft > 0 ? ` • ${item.carpetAreaSqft} sq.ft` : '';
      return `${idx + 1}. **${item.title}** (${item.configuration} · ${item.category}) — ${item.localityName} · **${item.priceDisplay}**${area} · ${formatPossessionLabel(item.possessionStatus)}${rera}\n   [View Unit](/property/${item.slug})${item.projectSlug ? ` | [View Project](/projects/${item.projectSlug})` : ''}`;
    });

    const blogHint =
      knowledge.matchedBlogs.length > 0
        ? `\n\n**Related Guide:** [${knowledge.matchedBlogs[0].title}](/blog/${knowledge.matchedBlogs[0].slug})`
        : '';

    return (
      `Found **${inventoryResult.totalMatches} matching properties** across **${inventoryResult.projects.length} project(s)** (${filterSummary}):\n\n` +
      lines.join('\n\n') +
      blogHint +
      `\n\nTo book a site visit or request floor plans, call or WhatsApp **${businessInfo.contactPhone}** (${businessInfo.businessHours}).`
    );
  }

  return (
    `I can help you search verified properties across Naigaon, Vasai, Virar, Nalasopara, Palghar, Boisar, and Mumbai Western Suburbs, calculate EMIs, or answer RERA, Home Loan, and NRI buyer questions.\n\n` +
    `Contact Desk: **${businessInfo.contactPhone}** (${businessInfo.businessHours}) | [Explore All Properties](/buy) | [FAQs](/help)`
  );
}

/**
 * Loads the complete public/admin dataset directly from Supabase (no arbitrary 5-item cap).
 */
export async function loadLiveChatDataset(supabaseAdmin: SupabaseClient): Promise<LiveChatDataset> {
  const [locRes, projRes, devRes, propRes, blogRes, faqRes, settingsRes] = await Promise.all([
    supabaseAdmin.from('localities').select('id, name, slug, parent_area, region').order('name', { ascending: true }),
    supabaseAdmin
      .from('projects')
      .select('id, developer_id, locality_id, name, slug, category, status, rera_no, is_featured, is_published')
      .order('name', { ascending: true })
      .limit(500),
    supabaseAdmin.from('developers').select('id, name').limit(500),
    supabaseAdmin
      .from('properties')
      .select(
        'id, title, slug, listing_type, category, configuration, price, carpet_area_sqft, floor, total_floors, possession_status, status, is_featured, rera_number, locality_id, project_id, amenities, description'
      )
      .order('price', { ascending: true })
      .limit(1000),
    supabaseAdmin
      .from('blog_posts')
      .select('id, title, slug, category, excerpt, content, tags, published')
      .order('created_at', { ascending: false })
      .limit(200),
    supabaseAdmin
      .from('faqs')
      .select('*')
      .eq('is_visible', true)
      .order('sort_order', { ascending: true })
      .limit(200),
    supabaseAdmin.from('global_settings').select('key, value').limit(200),
  ]);

  const localities: ChatLocalityRecord[] = Array.isArray(locRes.data) ? (locRes.data as ChatLocalityRecord[]) : [];
  const locMap = new Map(localities.map((l) => [l.id, l]));

  const devs: Array<{ id: string; name: string }> = Array.isArray(devRes.data) ? devRes.data : [];
  const devMap = new Map(devs.map((d) => [d.id, d.name]));

  const projs: Array<any> = Array.isArray(projRes.data) ? projRes.data : [];
  const projMap = new Map(projs.map((p) => [p.id, p]));

  const props: Array<any> = Array.isArray(propRes.data) ? propRes.data : [];
  const inventory: ChatInventoryItem[] = props.map((row) => {
    const loc = locMap.get(row.locality_id);
    const proj = row.project_id ? projMap.get(row.project_id) : null;
    const developerName = proj?.developer_id ? devMap.get(proj.developer_id) ?? null : null;
    const listingType = (row.listing_type || 'sale') as ListingType;
    const price = Number(row.price || 0);

    return {
      id: row.id,
      title: row.title,
      slug: row.slug,
      listingType,
      category: row.category || proj?.category || 'Apartment',
      configuration: row.configuration || '2 BHK',
      price,
      priceDisplay: formatListingPriceDisplay(price, listingType),
      carpetAreaSqft: Number(row.carpet_area_sqft || 0),
      floor: Number(row.floor || 0),
      totalFloors: Number(row.total_floors || 1),
      possessionStatus: row.possession_status || proj?.status || 'under_construction',
      status: row.status || 'published',
      isFeatured: Boolean(row.is_featured),
      reraNumber: row.rera_number || proj?.rera_no || null,
      localityId: row.locality_id,
      localityName: loc?.name || 'Mumbai Corridor',
      localitySlug: loc?.slug || 'mumbai',
      parentArea: loc?.parent_area ?? null,
      region: loc?.region ?? null,
      projectId: row.project_id ?? null,
      projectName: proj?.name ?? null,
      projectSlug: proj?.slug ?? null,
      developerName,
      projectPublished: proj ? proj.is_published !== false : true,
      amenities: parseStringArray(row.amenities),
      description: String(row.description || ''),
    };
  });

  const dbBlogs = Array.isArray(blogRes.data) ? blogRes.data : [];
  const blogs: ChatBlogKnowledgeItem[] =
    dbBlogs.length > 0
      ? dbBlogs.map((b: any) => ({
          id: b.id,
          title: b.title,
          slug: b.slug,
          category: b.category || 'Real Estate Guide',
          excerpt: b.excerpt || '',
          plainContent: stripHtmlToText(b.content || ''),
          tags: Array.isArray(b.tags) ? b.tags : [],
          published: Boolean(b.published),
        }))
      : BLOG_POSTS.map((p) => ({
          id: p.id,
          title: p.title,
          slug: p.slug,
          category: p.category,
          excerpt: p.excerpt,
          plainContent: stripHtmlToText(p.content),
          tags: p.tags || [p.category],
          published: true,
        }));

  const faqs: ChatFaqKnowledgeItem[] = (Array.isArray(faqRes.data) ? faqRes.data : []).map((f: any) => ({
    id: f.id,
    question: f.question,
    answer: f.answer,
    category: resolveFaqCategory(f),
  }));

  const settingsRows: Array<{ key: string; value: string | null }> = Array.isArray(settingsRes.data)
    ? settingsRes.data
    : [];
  const sMap = new Map(settingsRows.map((r) => [r.key, r.value || '']));

  const businessInfo: ChatBusinessInfo = {
    officeAddress:
      sMap.get('office_address') ||
      "Property Spot Homes Private Limited, Shop 12/13, 2nd Floor, The Midtown, Virar Nalasopara Link Road, Near St. Anne's High School, Sri Prastha Complex, Nalasopara West, Palghar - 401203",
    contactPhone: sMap.get('contact_phone') || '+91 72197 65947',
    contactEmail: sMap.get('contact_email') || 'official@propertyspothomes.com',
    businessHours: sMap.get('business_hours') || 'Mon–Sun: 10:30 AM – 7:30 PM',
  };

  const entitySet = new Set<string>();
  for (const p of projs) {
    if (p.name) entitySet.add(String(p.name).trim());
    // Also add concise first two words if project has long hyphenated subtitle e.g. "Navkar City" / "Gokul Nakshatra"
    const cleanHead = String(p.name || '').split(/[-–]/)[0].trim();
    if (cleanHead.length >= 4) entitySet.add(cleanHead);
  }
  for (const d of devs) {
    if (d.name) entitySet.add(String(d.name).trim());
  }
  // Sort longest first so multi-word entity names match cleanly
  const knownEntityNames = Array.from(entitySet).sort((a, b) => b.length - a.length);

  const projects: ChatProjectRecord[] = projs.map((p) => {
    const loc = p.locality_id ? locMap.get(p.locality_id) : null;
    return {
      id: p.id,
      name: p.name,
      slug: p.slug,
      localityName: loc?.name || 'Mumbai Corridor',
      localitySlug: loc?.slug || 'mumbai',
      category: p.category || 'Apartment',
      status: p.status || 'under_construction',
      reraNo: p.rera_no || null,
      isFeatured: Boolean(p.is_featured),
      isPublished: Boolean(p.is_published),
      developerName: p.developer_id ? devMap.get(p.developer_id) ?? null : null,
    };
  });

  return {
    localities,
    projects,
    inventory,
    blogs,
    faqs,
    businessInfo,
    knownEntityNames,
  };
}

export async function loadLiveAdminOperationalSummary(
  supabaseAdmin: SupabaseClient,
  dataset: LiveChatDataset
): Promise<LiveAdminOperationalSummary> {
  const [enqRes, ticketRes, settingsRes, insightsRes] = await Promise.all([
    supabaseAdmin
      .from('enquiries')
      .select('id, name, mobile, email, status, property_id, created_at')
      .order('created_at', { ascending: false })
      .limit(200),
    (supabaseAdmin as any)
      .from('support_tickets')
      .select('id, subject, name, email, status, priority, created_at')
      .order('created_at', { ascending: false })
      .limit(100),
    supabaseAdmin.from('global_settings').select('key, value'),
    supabaseAdmin
      .from('insights_settings')
      .select('is_section_enabled')
      .eq('id', 'default')
      .maybeSingle(),
  ]);

  const enquiriesList: Array<any> = Array.isArray(enqRes.data) ? enqRes.data : [];
  const ticketsList: Array<any> = Array.isArray(ticketRes.data) ? ticketRes.data : [];
  const settingsMap = new Map<string, string>(
    (Array.isArray(settingsRes.data) ? settingsRes.data : []).map((r: any) => [
      String(r.key),
      String(r.value ?? ''),
    ])
  );
  const propTitleMap = new Map(dataset.inventory.map((i) => [i.id, i.title]));

  const enqSummary = {
    total: enquiriesList.length,
    newLeads: enquiriesList.filter((e) => e.status === 'new').length,
    siteVisits: enquiriesList.filter((e) => e.status === 'site_visit_scheduled').length,
    contacted: enquiriesList.filter((e) => e.status === 'contacted' || e.status === 'contracted').length,
    closed: enquiriesList.filter((e) => e.status === 'closed').length,
    recent: enquiriesList.slice(0, 6).map((e) => ({
      name: e.name,
      mobile: e.mobile || '',
      email: e.email || null,
      status: e.status,
      propertyTitle: e.property_id ? propTitleMap.get(e.property_id) || null : null,
    })),
  };

  const localityCounts = new Map<string, number>();
  const categoryCounts = new Map<string, number>();
  const configCounts = new Map<string, number>();
  const projSetPublished = dataset.projects.filter((p) => p.isPublished).length;
  const projSetDraft = dataset.projects.length - projSetPublished;
  const projSetFeatured = dataset.projects.filter((p) => p.isFeatured).length;
  const projSetNonFeatured = dataset.projects.filter((p) => !p.isFeatured).length;

  for (const item of dataset.inventory) {
    localityCounts.set(item.localityName, (localityCounts.get(item.localityName) || 0) + 1);
    categoryCounts.set(item.category, (categoryCounts.get(item.category) || 0) + 1);
    configCounts.set(item.configuration, (configCounts.get(item.configuration) || 0) + 1);
  }

  const publishedProps = dataset.inventory.filter((i) => i.status === 'published' || i.status === 'available').length;
  const draftProps = dataset.inventory.filter((i) => i.status === 'draft').length;
  const featuredProps = dataset.inventory.filter((i) => i.isFeatured).length;
  const nonFeaturedProps = dataset.inventory.filter((i) => !i.isFeatured).length;

  return {
    enquiries: enqSummary,
    inventory: {
      totalProperties: dataset.inventory.length,
      publishedProperties: publishedProps,
      draftProperties: draftProps,
      featuredProperties: featuredProps,
      nonFeaturedProperties: nonFeaturedProps,
      totalProjects: dataset.projects.length,
      publishedProjects: projSetPublished,
      draftProjects: projSetDraft,
      featuredProjects: projSetFeatured,
      nonFeaturedProjects: projSetNonFeatured,
      localityBreakdown: Array.from(localityCounts.entries())
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => b.count - a.count),
      categoryBreakdown: Array.from(categoryCounts.entries())
        .map(([category, count]) => ({ category, count }))
        .sort((a, b) => b.count - a.count),
      configurationBreakdown: Array.from(configCounts.entries())
        .map(([config, count]) => ({ config, count }))
        .sort((a, b) => b.count - a.count),
    },
    blogs: {
      total: dataset.blogs.length,
      published: dataset.blogs.filter((b) => b.published).length,
      draft: dataset.blogs.filter((b) => !b.published).length,
      titles: dataset.blogs.map((b) => ({
        title: b.title,
        slug: b.slug,
        category: b.category,
        published: b.published,
      })),
    },
    supportTickets: {
      total: ticketsList.length,
      open: ticketsList.filter((t) => t.status === 'open').length,
      inProgress: ticketsList.filter((t) => t.status === 'in_progress').length,
      resolved: ticketsList.filter((t) => t.status === 'resolved' || t.status === 'closed').length,
      recent: ticketsList.slice(0, 6).map((t) => ({
        id: String(t.id),
        subject: String(t.subject),
        name: String(t.name),
        email: String(t.email),
        status: String(t.status),
        priority: String(t.priority || 'normal'),
      })),
    },
    siteSettings: {
      aiChatbotEnabled: settingsMap.get('ai_chatbot_enabled')?.toLowerCase() === 'true',
      insightsEnabled: Boolean((insightsRes.data as any)?.is_section_enabled),
      contactPhone: settingsMap.get('contact_phone') || dataset.businessInfo.contactPhone,
      contactEmail: settingsMap.get('contact_email') || dataset.businessInfo.contactEmail,
      supportEmail: settingsMap.get('support_email') || 'support@propertyspothomes.com',
      businessHours: settingsMap.get('business_hours') || dataset.businessInfo.businessHours,
    },
  };
}
