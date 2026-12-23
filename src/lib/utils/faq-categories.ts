export const FAQ_CATEGORIES = [
  'About Property Spot',
  'Buying & Site Visits',
  'Home Loans & Process',
  'Investment & NRI',
  'Developers & MahaRERA',
  'Selling & Partnerships',
  'Contact & Customer Support',
] as const;

export type FaqCategoryName = (typeof FAQ_CATEGORIES)[number];

export interface FaqLikeItem {
  id: string;
  question: string;
  answer: string;
  sort_order: number;
  is_visible: boolean;
  category?: string | null;
}

export interface FaqCategorySection<T extends FaqLikeItem = FaqLikeItem> {
  slug: string;
  title: string;
  items: T[];
}

export function slugifyFaqCategory(category: string): string {
  return category
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function resolveFaqCategory(faq: Pick<FaqLikeItem, 'category' | 'question' | 'sort_order'>): string {
  const explicit = faq.category?.trim();
  if (explicit) return explicit;

  const q = faq.question.toLowerCase();
  if (q.includes('contact') || q.includes('respond') || q.includes('updates about new project')) {
    return 'Contact & Customer Support';
  }
  if (q.includes('sell my property') || q.includes('find buyers') || q.includes('developers associate')) {
    return 'Selling & Partnerships';
  }
  if (q.includes('home loan') || q.includes('documents') || q.includes('remotely')) {
    return 'Home Loans & Process';
  }
  if (q.includes('investment') || q.includes('nri')) {
    return 'Investment & NRI';
  }
  if (q.includes('reputed real-estate developers') || q.includes('complete project details') || q.includes('booking process') || q.includes('projects recommended')) {
    return 'Developers & MahaRERA';
  }
  if (q.includes('find the right property') || q.includes('within my budget') || q.includes('site visit') || q.includes('compare multiple')) {
    return 'Buying & Site Visits';
  }

  const order = Number(faq.sort_order) || 0;
  if (order >= 1 && order <= 6) return 'About Property Spot';
  if (order >= 7 && order <= 10) return 'Buying & Site Visits';
  if (order >= 11 && order <= 13) return 'Home Loans & Process';
  if (order >= 14 && order <= 17) return 'Investment & NRI';
  if (order >= 18 && order <= 21) return 'Developers & MahaRERA';
  if (order >= 22 && order <= 24) return 'Selling & Partnerships';
  return 'Contact & Customer Support';
}

export function groupFaqsByCategory<T extends FaqLikeItem>(faqs: T[]): FaqCategorySection<T>[] {
  const buckets = new Map<string, T[]>();

  for (const cat of FAQ_CATEGORIES) {
    buckets.set(cat, []);
  }

  for (const faq of faqs) {
    const title = resolveFaqCategory(faq);
    const list = buckets.get(title) ?? [];
    list.push(faq);
    buckets.set(title, list);
  }

  const sections: FaqCategorySection<T>[] = [];
  for (const [title, items] of buckets.entries()) {
    if (items.length === 0) continue;
    sections.push({
      slug: `faq-${slugifyFaqCategory(title)}`,
      title,
      items: items.slice().sort((a, b) => a.sort_order - b.sort_order),
    });
  }
  return sections;
}

export interface AnswerSegment {
  type: 'text' | 'link';
  text: string;
  href?: string;
}

/**
 * Parses inline markdown links `[label](https://...)` safely so UI components and
 * structured data share one parser without HTML injection risks.
 */
export function parseFaqAnswerSegments(answer: string): AnswerSegment[] {
  const linkRegex = /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g;
  const segments: AnswerSegment[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = linkRegex.exec(answer)) !== null) {
    if (match.index > lastIndex) {
      segments.push({ type: 'text', text: answer.slice(lastIndex, match.index) });
    }
    segments.push({ type: 'link', text: match[1], href: match[2] });
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < answer.length) {
    segments.push({ type: 'text', text: answer.slice(lastIndex) });
  }

  return segments.length > 0 ? segments : [{ type: 'text', text: answer }];
}

export function faqAnswerToPlainText(answer: string): string {
  return parseFaqAnswerSegments(answer)
    .map((seg) => (seg.type === 'link' ? `${seg.text} (${seg.href})` : seg.text))
    .join('')
    .trim();
}
