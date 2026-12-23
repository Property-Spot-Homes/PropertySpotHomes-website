import React from 'react';
import Link from 'next/link';
import { HelpCircle, MessageCircle, Phone } from 'lucide-react';
import { getVisibleFaqs } from '@/lib/api/faqs';
import { getGlobalSettings } from '@/lib/api/global-settings';
import { HelpFaqDirectory } from '@/components/help/HelpFaqDirectory';
import { buildShareMetadata } from '@/lib/seo/metadata';
import {
  faqAnswerToPlainText,
  groupFaqsByCategory,
} from '@/lib/utils/faq-categories';

export const revalidate = 3600;

export const metadata = buildShareMetadata({
  title: 'Help & FAQs | Property Spot Homes',
  description:
    'Find answers to frequently asked questions about Property Spot Homes Private Limited, home buying, MahaRERA compliance, home loans, NRI buying, and customer support.',
  path: '/help',
});

export default async function HelpPage() {
  const [faqs, globalSettings] = await Promise.all([
    getVisibleFaqs(),
    getGlobalSettings(),
  ]);

  const sections = groupFaqsByCategory(faqs);
  const contactPhone = globalSettings.contact_phone || '+91 7219765947';
  const cleanPhoneHref = contactPhone.replace(/[^+\d]/g, '') || '+917219765947';

  const faqJsonLd =
    faqs.length > 0
      ? {
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: faqs.map((faq) => ({
            '@type': 'Question',
            name: faq.question,
            acceptedAnswer: {
              '@type': 'Answer',
              text: faqAnswerToPlainText(faq.answer),
            },
          })),
        }
      : null;

  return (
    <div className="min-h-screen bg-surface">
      {faqJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(faqJsonLd).replace(/</g, '\\u003c'),
          }}
        />
      )}

      {/* Hero Header */}
      <section className="bg-ink text-white py-16 sm:py-20 border-b border-gray-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="inline-flex items-center justify-center p-3 bg-brand-orange/20 rounded-full mb-4">
            <HelpCircle className="w-7 h-7 text-brand-orange" />
          </div>
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold font-heading text-white tracking-tight mb-4">
            Help Center &amp; FAQs
          </h1>
          <p className="text-base sm:text-lg text-gray-300 max-w-2xl mx-auto">
            Property Spot Homes Private Limited — Your Trusted Real Estate Partner. Browse structured answers across {sections.length || 7} topic areas.
          </p>
        </div>
      </section>

      {/* Categorized FAQs with Desktop Sidebar + Mobile Dropdown */}
      <section className="py-12 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {faqs.length === 0 ? (
            <div className="text-center py-12 bg-white rounded-2xl border border-border">
              <p className="text-body text-lg">
                No FAQs are currently available. Please contact our team for assistance.
              </p>
            </div>
          ) : (
            <HelpFaqDirectory sections={sections} />
          )}

          {/* Still Have Questions CTA */}
          <div className="mt-14 bg-white border border-border rounded-2xl p-8 sm:p-10 text-center shadow-sm">
            <h2 className="text-2xl font-extrabold font-heading text-ink mb-2">
              Still have questions?
            </h2>
            <p className="text-body max-w-xl mx-auto mb-6">
              Our real estate advisors are happy to help you with property shortlisting, site visits, home loans, and MahaRERA verification.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-4">
              <Link
                href="/contact"
                className="inline-flex items-center gap-2 min-h-[44px] px-6 py-3 rounded-xl bg-brand-orange text-white font-semibold hover:bg-brand-orange/90 transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                Contact Us
              </Link>
              <Link
                href="/profile?tab=support"
                className="inline-flex items-center gap-2 min-h-[44px] px-6 py-3 rounded-xl border border-border bg-white text-ink font-semibold hover:border-brand-purple hover:text-brand-purple transition-colors"
              >
                Raise a Support Ticket
              </Link>
              <a
                href={`tel:${cleanPhoneHref}`}
                className="inline-flex items-center gap-2 min-h-[44px] px-6 py-3 rounded-xl border border-border bg-surface text-ink font-semibold hover:border-brand-orange hover:text-brand-orange transition-colors"
              >
                <Phone className="w-4 h-4" />
                Call {contactPhone}
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
