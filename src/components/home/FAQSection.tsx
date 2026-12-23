import React from 'react';
import Link from 'next/link';
import { HelpCircle, ArrowRight } from 'lucide-react';
import { getVisibleFaqs, type FaqItem } from '@/lib/api/faqs';
import { FAQAccordion } from '@/components/home/FAQAccordion';

interface FAQSectionProps {
  faqs?: FaqItem[];
  limit?: number;
}

const HOME_FAQ_LIMIT = 6;

export async function FAQSection({ faqs, limit = HOME_FAQ_LIMIT }: FAQSectionProps = {}) {
  const faqList = faqs ?? (await getVisibleFaqs());

  if (faqList.length === 0) {
    return null;
  }

  const displayedFaqs = limit > 0 ? faqList.slice(0, limit) : faqList;

  return (
    <section className="py-16 bg-white border-t border-border">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-10">
          <div className="inline-flex items-center justify-center p-3 bg-brand-orange/10 rounded-full mb-4">
            <HelpCircle className="w-6 h-6 text-brand-orange" />
          </div>
          <h2 className="text-3xl font-extrabold text-ink font-heading mb-4">
            Frequently Asked Questions
          </h2>
          <p className="text-body text-lg">
            Got questions? We&apos;ve got answers. If you need more help, feel free to contact us.
          </p>
        </div>

        <FAQAccordion faqs={displayedFaqs} />

        <div className="mt-10 text-center">
          <Link
            href="/help"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-brand-orange text-white font-semibold text-sm sm:text-base hover:bg-brand-orange/90 transition-colors shadow-sm"
          >
            View All FAQs
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}
