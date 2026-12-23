import type { Configuration, ListingType, PossessionStatus, PropertyCategory } from '../types.ts';
import { expandCategoryFilterValues } from '../utils/property-types.ts';
import type { ChatIntent, ChatLocalityRecord, ParsedInventoryQuery } from './types.ts';

const PARENT_LOCALITY_CORRIDORS = [
  'virar',
  'vasai',
  'nalasopara',
  'naigaon',
  'palghar',
  'boisar',
  'kelve road',
  'saphale',
  'vaitarna',
  'bhayandar',
  'mira road',
  'dahisar',
  'borivali',
  'kandivali',
  'malad',
  'goregaon',
  'jogeshwari',
  'andheri',
];

const LOCALITY_TYPO_ALIASES: Array<[RegExp, string]> = [
  [/\bbhayander\b/gi, 'bhayandar'],
  [/\bboiser\b/gi, 'boisar'],
  [/\bmira\s*rd\b/gi, 'mira road'],
  [/\bmirar\s*road\b/gi, 'mira road'],
  [/\bnallasopara\b|\bnalasopra\b/gi, 'nalasopara'],
  [/\bkelve\b(?!\s*road)/gi, 'kelve road'],
  [/\b(virar|vasai|nalasopara|naigaon|dahisar|borivali|kandivali|malad|goregaon|jogeshwari|andheri)\s+e\b/gi, '$1 east'],
  [/\b(virar|vasai|nalasopara|naigaon|dahisar|borivali|kandivali|malad|goregaon|jogeshwari|andheri)\s+w\b/gi, '$1 west'],
];

const STOP_WORDS = new Set([
  'a', 'an', 'the', 'is', 'are', 'am', 'be', 'do', 'does', 'can', 'could', 'would', 'should',
  'what', 'which', 'where', 'when', 'how', 'many', 'much', 'any', 'all', 'some', 'few', 'with',
  'show', 'find', 'list', 'give', 'tell', 'me', 'about', 'looking', 'search', 'want', 'need',
  'get', 'have', 'has', 'please', 'for', 'of', 'in', 'at', 'on', 'to', 'from', 'by', 'or', 'and',
  'between', 'under', 'below', 'upto', 'within', 'above', 'over', 'min', 'max', 'around', 'near',
  'property', 'properties', 'home', 'homes', 'house', 'houses', 'flat', 'flats', 'apartment',
  'apartments', 'unit', 'units', 'listing', 'listings', 'project', 'projects', 'real', 'estate',
  'available', 'live', 'published', 'featured', 'non', 'unfeatured', 'budget', 'price', 'cost',
  'rate', 'rates', 'lakh', 'lakhs', 'lac', 'lacs', 'cr', 'crore', 'crores', 'rs', 'inr', 'bhk', 'rk',
  'sale', 'buy', 'purchase', 'rent', 'rental', 'lease', 'ready', 'move', 'construction', 'new',
  'launch', 'mumbai', 'western', 'suburbs', 'corridor', 'sqft', 'sq', 'ft', 'area', 'carpet',
  'cheapest', 'lowest', 'highest', 'most', 'expensive', 'compare', 'options', 'count', 'total',
  'only', 'check', 'status', 'info', 'details', 'there', 'they', 'their', 'this', 'that', 'these',
  'those', 'both', 'either', 'maharera', 'rera', 'verified', 'number', 'family', 'families',
  'station', 'railway', 'highway', 'good', 'best', 'better', 'nice', 'great', 'top', 'popular',
  'recommended', 'safe', 'secure', 'commute', 'commuting', 'schools', 'school', 'hospitals',
  'hospital', 'water', 'electricity', 'month', 'monthly', 'year', 'years', 'yr', 'yrs', 'day',
  'today', 'now', 'soon', 'emi', 'loan', 'loans', 'bank', 'banks', 'interest', 'tenure',
  'down', 'payment', 'documents', 'document', 'checklist', 'process', 'step', 'steps', 'guide',
  'blog', 'blogs', 'article', 'articles', 'read', 'topic', 'topics', 'nri', 'fema', 'nro', 'nre',
  'poa', 'power', 'attorney', 'stamp', 'duty', 'registration', 'tds', 'index', 'allotment',
  'possession', 'handover', 'agreement', 'builder', 'developers', 'developer', 'inventory',
  'leads', 'lead', 'enquiry', 'enquiries', 'review', 'reviews', 'pending', 'approved', 'draft',
  'drafts', 'address', 'office', 'hours', 'timing', 'timings', 'phone', 'contact', 'call',
  'whatsapp', 'summary', 'breakdown', 'active', 'total', 'compare', 'difference', 'versus',
  'mumbai', 'suburbs', 'northern', 'mmr', 'carpet', 'built', 'super', 'society', 'resale',
  'booking', 'token', 'new', 'upcoming', 'worth', 'buying', 'selling', 'investing', 'invest',
  'including', 'include', 'excluding', 'exclude', 'except', 'besides', 'such', 'like',
  'having', 'containing', 'related', 'matching', 'match', 'matches', 'called', 'named',
  'specifically', 'particular', 'currently', 'right', 'existing', 'actual', 'real',
  'database', 'website', 'portal', 'site', 'name', 'names', 'does', 'cost', 'pricewise',
  'approx', 'approximately', 'starting', 'start', 'ending', 'minimum', 'maximum', 'less',
  'more', 'than', 'per', 'square', 'feet', 'ground', 'floors', 'bedroom', 'bedrooms',
  'washroom', 'bathroom', 'bathrooms', 'balcony', 'parking', 'room', 'rooms', 'category',
  'categories', 'type', 'types', 'configuration', 'configurations', 'config', 'configs',
  'underconstruction', 'readytomove', 'possessionstatus', 'nonfeatured',
  'across', 'along', 'around', 'near', 'nearby', 'close', 'inside', 'outside', 'within',
  'through', 'via', 'among', 'throughout', 'luxury', 'luxurious', 'spacious', 'modern',
  'affordable', 'cheap', 'budgeted', 'midrange', 'executive', 'upscale', 'premium', 'economical',
]);

function normalizeTextForMatching(text: string): string {
  let out = text.toLowerCase().trim();
  for (const [pattern, replacement] of LOCALITY_TYPO_ALIASES) {
    out = out.replace(pattern, replacement);
  }
  return out.replace(/\s+/g, ' ');
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function hasWholePhrase(haystack: string, phrase: string): boolean {
  const clean = phrase.trim().toLowerCase();
  if (!clean) return false;
  const rx = new RegExp(`(?:^|[^a-z0-9])${escapeRegExp(clean)}(?:$|[^a-z0-9])`, 'i');
  return rx.test(haystack);
}

function scaleAmount(numText: string, unitText?: string): number | undefined {
  const num = Number.parseFloat(numText);
  if (!Number.isFinite(num) || num <= 0) return undefined;
  const u = (unitText || '').toLowerCase();
  if (u === 'cr' || u === 'crore' || u === 'crores' || u === 'c') {
    return Math.round(num * 10_000_000);
  }
  if (u === 'lakh' || u === 'lakhs' || u === 'lac' || u === 'lacs' || u === 'l') {
    return Math.round(num * 100_000);
  }
  if (u === 'k' || u === 'thousand') {
    return Math.round(num * 1_000);
  }
  return num >= 100_000 ? Math.round(num) : undefined;
}

export function extractLocalitiesFromQuery(
  normalizedMsg: string,
  localities: ChatLocalityRecord[]
): { slugs: string[]; labels: string[]; matchedPhrases: string[] } {
  const matchedSlugs = new Set<string>();
  const labels: string[] = [];
  const matchedPhrases: string[] = [];

  // 1. Match specific sub-localities first (longest name first so "Virar West" wins over "Virar")
  const sortedLocs = [...localities].sort((a, b) => b.name.length - a.name.length);
  const specificParentsMatched = new Set<string>();

  for (const loc of sortedLocs) {
    const locLower = loc.name.toLowerCase();
    const slugWords = loc.slug.replace(/-/g, ' ');
    if (hasWholePhrase(normalizedMsg, locLower) || hasWholePhrase(normalizedMsg, slugWords)) {
      matchedSlugs.add(loc.slug);
      labels.push(loc.name);
      matchedPhrases.push(locLower);
      const base = locLower.replace(/\s+(east|west|north|south)$/i, '').trim();
      specificParentsMatched.add(base);
    }
  }

  // 2. Match corridor parent names (e.g. "Virar" -> both virar-east & virar-west) unless already matched specifically
  for (const parent of PARENT_LOCALITY_CORRIDORS) {
    if (specificParentsMatched.has(parent)) continue;
    if (!hasWholePhrase(normalizedMsg, parent)) continue;

    const parentSlugPrefix = parent.replace(/\s+/g, '-');
    const matchingChildSlugs = localities
      .filter((loc) => {
        const slugLower = loc.slug.toLowerCase();
        const nameLower = loc.name.toLowerCase();
        const parentAreaLower = (loc.parent_area || '').toLowerCase();
        return (
          slugLower === parentSlugPrefix ||
          slugLower.startsWith(`${parentSlugPrefix}-`) ||
          parentAreaLower === parent ||
          nameLower === parent
        );
      })
      .map((l) => l.slug);

    if (matchingChildSlugs.length > 0) {
      matchingChildSlugs.forEach((s) => matchedSlugs.add(s));
      const prettyParent = parent.replace(/\b\w/g, (c) => c.toUpperCase());
      labels.push(prettyParent);
      matchedPhrases.push(parent);
    }
  }

  return {
    slugs: Array.from(matchedSlugs),
    labels: Array.from(new Set(labels)),
    matchedPhrases,
  };
}

export function extractBudgetRange(normalizedMsg: string): {
  minPrice?: number;
  maxPrice?: number;
} {
  // Range: "between 40 and 70 lakhs", "from 40L to 65L", "40 to 70 lakhs"
  const rangeRx =
    /(?:between|from)?\s*(?:rs\.?|inr|₹)?\s*(\d+(?:\.\d+)?)\s*(lakh|lakhs|lac|lacs|l|cr|crore|crores|k)?\s*(?:and|to|-|–)\s*(?:rs\.?|inr|₹)?\s*(\d+(?:\.\d+)?)\s*(lakh|lakhs|lac|lacs|l|cr|crore|crores|k)\b/i;
  const rangeMatch = normalizedMsg.match(rangeRx);
  if (rangeMatch) {
    const unit2 = rangeMatch[4];
    const unit1 = rangeMatch[2] || unit2;
    const v1 = scaleAmount(rangeMatch[1], unit1);
    const v2 = scaleAmount(rangeMatch[3], unit2);
    if (v1 && v2) {
      return {
        minPrice: Math.min(v1, v2),
        maxPrice: Math.max(v1, v2),
      };
    }
  }

  let minPrice: number | undefined;
  let maxPrice: number | undefined;

  const maxRx =
    /(?:under|below|upto|up to|max(?:imum)?|less than|within|budget(?:\s*(?:is|of|under|below))?)\s*(?:rs\.?|inr|₹)?\s*(\d+(?:\.\d+)?)\s*(lakh|lakhs|lac|lacs|l|cr|crore|crores|k)\b/i;
  const maxMatch = normalizedMsg.match(maxRx);
  if (maxMatch) {
    maxPrice = scaleAmount(maxMatch[1], maxMatch[2]);
  }

  const minRx =
    /(?:above|over|min(?:imum)?|starting(?:\s*(?:from|at))?|more than|at least)\s*(?:rs\.?|inr|₹)?\s*(\d+(?:\.\d+)?)\s*(lakh|lakhs|lac|lacs|l|cr|crore|crores|k)\b/i;
  const minMatch = normalizedMsg.match(minRx);
  if (minMatch) {
    minPrice = scaleAmount(minMatch[1], minMatch[2]);
  }

  if (maxPrice === undefined && minPrice === undefined) {
    const aroundRx =
      /(?:around|approx(?:imately)?|near|about)\s*(?:rs\.?|inr|₹)?\s*(\d+(?:\.\d+)?)\s*(lakh|lakhs|lac|lacs|l|cr|crore|crores|k)\b/i;
    const aroundMatch = normalizedMsg.match(aroundRx);
    if (aroundMatch) {
      const center = scaleAmount(aroundMatch[1], aroundMatch[2]);
      if (center) {
        minPrice = Math.round(center * 0.85);
        maxPrice = Math.round(center * 1.15);
      }
    }
  }

  return { minPrice, maxPrice };
}

export function extractConfigurations(normalizedMsg: string): Configuration[] {
  const configs = new Set<Configuration>();

  if (/\b4\s*\+\s*bhk\b|\b4\s*plus\s*bhk\b|\b5\s*bhk\b/i.test(normalizedMsg)) {
    configs.add('4+ BHK');
  }

  // Matches "1 bhk", "1 & 2 bhk", "1, 2, or 3 bhk"
  const bhkGroupMatch = normalizedMsg.match(/((?:\b[1-4]\s*(?:,|&|and|or|\/)\s*)*\b[1-4])\s*[-]?\s*bhk\b/i);
  if (bhkGroupMatch) {
    const digits = bhkGroupMatch[1].match(/[1-4]/g) || [];
    for (const d of digits) {
      if (d === '1') configs.add('1 BHK');
      if (d === '2') configs.add('2 BHK');
      if (d === '3') configs.add('3 BHK');
      if (d === '4') configs.add('4 BHK');
    }
  }

  const singleBhkRx = /\b([1-4])\s*[-]?\s*bhk\b/gi;
  let m: RegExpExecArray | null;
  while ((m = singleBhkRx.exec(normalizedMsg)) !== null) {
    const digit = m[1];
    // Avoid overwriting explicit "4+ BHK" when regex hits "4 bhk" inside "4+ bhk"
    const ahead = normalizedMsg.slice(m.index, m.index + 8);
    if (digit === '4' && ahead.includes('+')) continue;
    configs.add(`${digit} BHK` as Configuration);
  }

  if (/\b1\s*[-]?\s*rk\b/i.test(normalizedMsg)) configs.add('1 RK');
  if (/\bstudio\b/i.test(normalizedMsg)) configs.add('Studio');
  if (/\bjodi\b/i.test(normalizedMsg)) configs.add('Jodi');
  if (/\boffice\s*space\b/i.test(normalizedMsg)) configs.add('Office Space');

  return Array.from(configs);
}

export function extractPropertyCategory(normalizedMsg: string): {
  categories: PropertyCategory[];
  label?: string;
} {
  if (/\b(?:shops?|retail\s*shop|commercial\s*shop|ground[-\s]*floor\s*shop|showroom)\b/i.test(normalizedMsg)) {
    return { categories: expandCategoryFilterValues('Shop'), label: 'Shop' };
  }
  if (/\b(?:commercial|office\s*spaces?|offices?)\b/i.test(normalizedMsg)) {
    return { categories: expandCategoryFilterValues('Commercial'), label: 'Commercial' };
  }
  if (/\b(?:plots?|na\s*plot|open\s*land)\b/i.test(normalizedMsg)) {
    return { categories: expandCategoryFilterValues('Plot'), label: 'Plot' };
  }
  if (/\b(?:row\s*houses?|rowhouse)\b/i.test(normalizedMsg)) {
    return { categories: expandCategoryFilterValues('Row House'), label: 'Row House' };
  }
  if (/\b(?:bungalows?|villas?)\b/i.test(normalizedMsg)) {
    return { categories: expandCategoryFilterValues('Bungalow'), label: 'Bungalow' };
  }
  if (/\b(?:apartments?|flats?)\b/i.test(normalizedMsg)) {
    return { categories: expandCategoryFilterValues('Apartment'), label: 'Apartment' };
  }
  return { categories: [] };
}

function extractPossessionStatus(normalizedMsg: string): PossessionStatus | undefined {
  if (/\b(?:ready\s+to\s+move|ready-to-move|ready\s+possession|rtm|immediate\s+possession)\b/i.test(normalizedMsg)) {
    return 'ready_to_move';
  }
  if (/\b(?:under\s+construction|under-construction|ongoing)\b/i.test(normalizedMsg)) {
    return 'under_construction';
  }
  if (/\b(?:new\s+launch|new-launch|pre[-\s]?launch|upcoming)\b/i.test(normalizedMsg)) {
    return 'new_launch';
  }
  return undefined;
}

function extractListingType(normalizedMsg: string): ListingType | undefined {
  if (/\b(?:rent|rental|for\s+rent|on\s+rent|lease|pg|tenant|per\s+month)\b/i.test(normalizedMsg)) {
    return 'rent';
  }
  if (/\b(?:buy|purchase|for\s+sale|on\s+sale|resale)\b/i.test(normalizedMsg)) {
    return 'sale';
  }
  return undefined;
}

function extractFeaturedFilter(normalizedMsg: string): boolean | undefined {
  const mentionsBoth =
    /\b(?:featured\s+and\s+non[- ]?featured|both|all\s+featured)\b/i.test(normalizedMsg);
  if (mentionsBoth) return undefined;

  if (/\b(?:non[- ]?featured|not\s+featured|unfeatured)\b/i.test(normalizedMsg)) {
    return false;
  }
  if (/\bfeatured\b/i.test(normalizedMsg)) {
    return true;
  }
  return undefined;
}

function extractSearchTerms(
  normalizedMsg: string,
  matchedLocalityPhrases: string[],
  knownProjectAndDeveloperNames: string[]
): string[] {
  const matchedEntities: string[] = [];

  for (const name of knownProjectAndDeveloperNames) {
    const clean = name.trim().toLowerCase();
    const head = clean.split(/\s*[-–:]\s*/)[0]?.trim() || '';
    if (clean.length >= 3 && normalizedMsg.includes(clean)) {
      matchedEntities.push(clean);
    } else if (head.length >= 4 && hasWholePhrase(normalizedMsg, head)) {
      matchedEntities.push(head);
    }
  }
  if (matchedEntities.length > 0) {
    return Array.from(new Set(matchedEntities));
  }

  let stripped = normalizedMsg;
  for (const phrase of matchedLocalityPhrases) {
    stripped = stripped.replace(new RegExp(escapeRegExp(phrase), 'gi'), ' ');
  }
  stripped = stripped
    .replace(/\b\d+(?:\.\d+)?\s*(?:lakh|lakhs|lac|lacs|l|cr|crore|crores|k)\b/gi, ' ')
    .replace(/\b[1-4]\s*\+?\s*(?:bhk|rk)\b/gi, ' ');

  const tokens = stripped
    .split(/[^a-z0-9]+/i)
    .map((t) => t.trim())
    .filter((t) => t.length >= 3 && !STOP_WORDS.has(t) && !/^\d+$/.test(t));

  return Array.from(new Set(tokens));
}

function detectKnowledgeQuestion(normalizedMsg: string): boolean {
  return /\b(?:maharera|rera|stamp\s+duty|registration|carpet\s+area|super\s+built|nri|fema|nro|nre|poa|power\s+of\s+attorney|cibil|ltv|down\s+payment|documents?|checklist|oc\b|occupancy\s+certificate|cc\b|commencement\s+certificate|title\s+deed|index\s+ii|property\s+management|vs\b|versus|difference|guide|office\s+address|address|hours|timing|open\s+on|phone|contact\s+number|careers?|job|hiring)\b/i.test(
    normalizedMsg
  );
}

function detectEmiQuestion(normalizedMsg: string): boolean {
  return (
    /\b(?:emi|monthly\s+installment|amortization)\b/i.test(normalizedMsg) ||
    (/\b(?:home\s+loan|loan|mortgage)\b/i.test(normalizedMsg) &&
      /\b(?:\d+(?:\.\d+)?\s*(?:lakhs?|lacs?|l|cr|crores?)|calculate|monthly|tenure|interest\s+rate|\d+\s*years?)\b/i.test(
        normalizedMsg
      ))
  );
}

export function parseChatQuery(
  rawMessage: string,
  options: {
    mode?: 'public' | 'admin';
    localities?: ChatLocalityRecord[];
    knownEntityNames?: string[];
    previousUserMessages?: string[];
  } = {}
): ParsedInventoryQuery {
  const mode = options.mode ?? 'public';
  const localities = options.localities ?? [];
  const knownEntityNames = options.knownEntityNames ?? [];
  const normalizedMsg = normalizeTextForMatching(rawMessage);
  const words = normalizedMsg.split(/\s+/).filter(Boolean);

  // Greeting detection
  if (
    /^(hi|hello|hey|hola|good morning|good afternoon|good evening|namaste|start|help)\b/i.test(normalizedMsg) &&
    words.length <= 3
  ) {
    return {
      rawMessage,
      localitySlugs: [],
      configurations: [],
      categories: [],
      searchTerms: [],
      intent: 'greeting',
      hasExplicitPropertyCriteria: false,
    };
  }

  let { slugs: localitySlugs, labels: localityLabels, matchedPhrases } = extractLocalitiesFromQuery(
    normalizedMsg,
    localities
  );
  let configurations = extractConfigurations(normalizedMsg);
  const { categories, label: propertyTypeLabel } = extractPropertyCategory(normalizedMsg);
  const { minPrice, maxPrice } = extractBudgetRange(normalizedMsg);
  const possessionStatus = extractPossessionStatus(normalizedMsg);
  const listingType = extractListingType(normalizedMsg);
  const isFeatured = extractFeaturedFilter(normalizedMsg);
  const includeDrafts = mode === 'admin' && /\b(?:draft|drafts|unpublished|all)\b/i.test(normalizedMsg);
  const statusFilter =
    mode === 'admin' && /\bdrafts?\b/i.test(normalizedMsg)
      ? 'draft'
      : undefined;

  // Carry forward explicit follow-up filters only when query uses short follow-up phrasing
  const isShortFollowUp =
    words.length <= 8 &&
    /\b(?:what\s+about|how\s+about|instead|under\s+\d|only\s+|in\s+[a-z]+)\b/i.test(normalizedMsg) &&
    options.previousUserMessages &&
    options.previousUserMessages.length > 0;

  if (isShortFollowUp && localitySlugs.length === 0 && configurations.length === 0) {
    const prevNormalized = normalizeTextForMatching(
      options.previousUserMessages![options.previousUserMessages!.length - 1] || ''
    );
    const prevLoc = extractLocalitiesFromQuery(prevNormalized, localities);
    if (prevLoc.slugs.length > 0) {
      localitySlugs = prevLoc.slugs;
      localityLabels = prevLoc.labels;
      matchedPhrases = prevLoc.matchedPhrases;
    }
    const prevConfigs = extractConfigurations(prevNormalized);
    if (prevConfigs.length > 0 && (maxPrice !== undefined || minPrice !== undefined)) {
      configurations = prevConfigs;
    }
  }

  const rawSearchTerms = extractSearchTerms(normalizedMsg, matchedPhrases, knownEntityNames);
  const matchedKnownEntity = rawSearchTerms.some((term) =>
    knownEntityNames.some((entity) => {
      const clean = entity.trim().toLowerCase();
      const head = clean.split(/\s*[-–:]\s*/)[0]?.trim() || '';
      return clean === term || head === term;
    })
  );

  // Admin operational intents
  if (mode === 'admin') {
    if (/\b(?:lead|leads|enquir(?:y|ies)|crm|site\s+visit|followup|follow-up)\b/i.test(normalizedMsg)) {
      return {
        rawMessage,
        localitySlugs,
        localityLabel: localityLabels.join(', ') || undefined,
        configurations,
        categories,
        propertyTypeLabel,
        listingType,
        minPrice,
        maxPrice,
        possessionStatus,
        isFeatured,
        includeDrafts,
        statusFilter,
        searchTerms: rawSearchTerms,
        intent: 'admin_leads',
        hasExplicitPropertyCriteria: false,
      };
    }

    if (/\b(?:blog|blogs|article|articles|content\s+ideas?|seo\s+post)\b/i.test(normalizedMsg)) {
      return {
        rawMessage,
        localitySlugs,
        configurations,
        categories,
        searchTerms: rawSearchTerms,
        intent: 'admin_blog',
        hasExplicitPropertyCriteria: false,
      };
    }
  }

  const hasExplicitPropertyCriteria =
    localitySlugs.length > 0 ||
    configurations.length > 0 ||
    categories.length > 0 ||
    minPrice !== undefined ||
    maxPrice !== undefined ||
    possessionStatus !== undefined ||
    listingType !== undefined ||
    isFeatured !== undefined ||
    statusFilter !== undefined ||
    matchedKnownEntity;

  const isExplicitInventoryAsk =
    hasExplicitPropertyCriteria ||
    /\b(?:inventory|properties|property|flats?|apartments?|listings?|projects?|builders?|developers?|shops?|plots?|cheapest|most\s+expensive|price\s+range|how\s+many|count|which)\b/i.test(
      normalizedMsg
    );

  // Determine primary intent without letting generic knowledge keywords block clear inventory searches
  const emiAsked = detectEmiQuestion(normalizedMsg);
  const knowledgeAsked = detectKnowledgeQuestion(normalizedMsg);

  let intent: ChatIntent = 'general';
  if (emiAsked && !hasExplicitPropertyCriteria) {
    intent = 'emi';
  } else if (hasExplicitPropertyCriteria) {
    intent = 'inventory_search';
  } else if (knowledgeAsked) {
    intent = 'knowledge';
  } else if (isExplicitInventoryAsk) {
    intent = mode === 'admin' ? 'admin_inventory' : 'inventory_search';
  } else if (mode === 'admin') {
    intent = 'admin_inventory';
  }

  // If knowledge question was triggered ONLY because query mentioned blog/faq terms (and not a project name), preserve searchTerms for knowledge retrieval
  return {
    rawMessage,
    localitySlugs,
    localityLabel: localityLabels.join(', ') || undefined,
    configurations,
    categories,
    propertyTypeLabel,
    listingType,
    minPrice,
    maxPrice,
    possessionStatus,
    isFeatured,
    includeDrafts,
    statusFilter,
    searchTerms: rawSearchTerms,
    intent,
    hasExplicitPropertyCriteria,
  };
}
