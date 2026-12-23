'use client';

import React, { useMemo, useState } from 'react';
import { ChevronDown, Search, HelpCircle } from 'lucide-react';
import { cn } from '@/components/ui/Button';
import type { FaqItem } from '@/lib/api/faqs';
import {
  parseFaqAnswerSegments,
  type FaqCategorySection,
} from '@/lib/utils/faq-categories';

interface HelpFaqDirectoryProps {
  sections: FaqCategorySection<FaqItem>[];
}

function FaqAnswerText({ text }: { text: string }) {
  const segments = parseFaqAnswerSegments(text);
  return (
    <>
      {segments.map((seg, i) =>
        seg.type === 'link' && seg.href ? (
          <a
            key={i}
            href={seg.href}
            target="_blank"
            rel="noopener noreferrer"
            className="text-brand-orange underline hover:text-brand-orange/80 font-medium"
          >
            {seg.text}
          </a>
        ) : (
          <React.Fragment key={i}>{seg.text}</React.Fragment>
        )
      )}
    </>
  );
}

export function HelpFaqDirectory({ sections }: HelpFaqDirectoryProps) {
  const [selectedSlug, setSelectedSlug] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [openId, setOpenId] = useState<string | null>(sections[0]?.items[0]?.id ?? null);

  const totalCount = useMemo(
    () => sections.reduce((sum, s) => sum + s.items.length, 0),
    [sections]
  );

  const filteredSections = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return sections
      .filter((sec) => selectedSlug === 'all' || sec.slug === selectedSlug)
      .map((sec) => ({
        ...sec,
        items: q
          ? sec.items.filter(
              (item) =>
                item.question.toLowerCase().includes(q) ||
                item.answer.toLowerCase().includes(q)
            )
          : sec.items,
      }))
      .filter((sec) => sec.items.length > 0);
  }, [sections, selectedSlug, searchQuery]);

  const handleDesktopCategoryClick = (slug: string) => {
    setSelectedSlug('all');
    const el = document.getElementById(slug);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Search & Mobile Category Selector */}
      <div className="bg-white rounded-2xl border border-border p-4 sm:p-5 shadow-sm flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search 27 FAQs (e.g. RERA, loan, site visit, NRI)..."
            aria-label="Search frequently asked questions"
            className="w-full h-11 pl-10 pr-4 rounded-xl border border-border bg-surface text-sm text-ink focus:outline-none focus:ring-2 focus:ring-brand-orange/30 focus:border-brand-orange"
          />
        </div>

        {/* Mobile Category Dropdown */}
        <div className="lg:hidden sm:w-64">
          <label htmlFor="faq-mobile-category" className="sr-only">
            Filter FAQ Category
          </label>
          <select
            id="faq-mobile-category"
            value={selectedSlug}
            onChange={(e) => setSelectedSlug(e.target.value)}
            className="w-full h-11 px-3 rounded-xl border border-border bg-surface text-sm font-semibold text-ink focus:outline-none focus:ring-2 focus:ring-brand-orange/30 focus:border-brand-orange"
          >
            <option value="all">All Topics ({totalCount})</option>
            {sections.map((sec) => (
              <option key={sec.slug} value={sec.slug}>
                {sec.title} ({sec.items.length})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Main Layout: Sidebar (Desktop) + Category Accordions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Sticky Category Sidebar on Desktop */}
        <aside className="hidden lg:block lg:col-span-4 lg:sticky lg:top-28 space-y-4">
          <nav
            aria-label="FAQ Categories"
            className="bg-white rounded-2xl border border-border p-4 shadow-sm space-y-1"
          >
            <p className="px-3 py-2 text-xs font-bold uppercase tracking-wider text-muted">
              Browse by Topic
            </p>
            {sections.map((sec) => (
              <a
                key={sec.slug}
                href={`#${sec.slug}`}
                onClick={(e) => {
                  if (selectedSlug !== 'all' || searchQuery) {
                    e.preventDefault();
                    setSearchQuery('');
                    setSelectedSlug('all');
                    setTimeout(() => handleDesktopCategoryClick(sec.slug), 40);
                  }
                }}
                className="flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-semibold text-ink hover:bg-brand-orange/5 hover:text-brand-orange transition-colors"
              >
                <span className="truncate pr-2">{sec.title}</span>
                <span className="shrink-0 text-xs font-bold px-2 py-0.5 rounded-full bg-surface text-body">
                  {sec.items.length}
                </span>
              </a>
            ))}
          </nav>
        </aside>

        {/* Categorized FAQ Accordions */}
        <div className="lg:col-span-8 space-y-8">
          {filteredSections.length === 0 ? (
            <div className="bg-white rounded-2xl border border-border p-10 text-center space-y-3">
              <HelpCircle className="w-8 h-8 text-muted mx-auto" />
              <p className="text-ink font-semibold">No matching questions found.</p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedSlug('all');
                }}
                className="min-h-[44px] px-4 py-2 rounded-lg text-sm font-semibold text-brand-orange hover:bg-brand-orange/5"
              >
                Show all questions
              </button>
            </div>
          ) : (
            filteredSections.map((sec) => (
              <section
                key={sec.slug}
                id={sec.slug}
                className="scroll-mt-28 space-y-3"
              >
                <div className="flex items-center justify-between border-b border-border pb-2.5">
                  <h2 className="text-xl font-bold font-heading text-ink">{sec.title}</h2>
                  <span className="text-xs font-semibold text-muted">
                    {sec.items.length} question{sec.items.length === 1 ? '' : 's'}
                  </span>
                </div>

                <div className="space-y-3">
                  {sec.items.map((faq) => {
                    const isOpen = openId === faq.id;
                    return (
                      <div
                        key={faq.id}
                        className={cn(
                          'border rounded-xl transition-all duration-200 overflow-hidden',
                          isOpen
                            ? 'border-brand-orange bg-brand-orange/5 shadow-sm'
                            : 'border-border bg-white hover:border-brand-orange/50'
                        )}
                      >
                        <button
                          type="button"
                          onClick={() => setOpenId(isOpen ? null : faq.id)}
                          aria-expanded={isOpen}
                          className="w-full px-5 py-4 flex items-center justify-between text-left gap-3 focus:outline-none min-h-[48px]"
                        >
                          <span
                            className={cn(
                              'font-bold text-base',
                              isOpen ? 'text-brand-orange' : 'text-ink'
                            )}
                          >
                            {faq.question}
                          </span>
                          <ChevronDown
                            className={cn(
                              'w-5 h-5 text-muted transition-transform duration-300 shrink-0',
                              isOpen && 'rotate-180 text-brand-orange'
                            )}
                          />
                        </button>
                        <div
                          className={cn(
                            'px-5 overflow-hidden transition-all duration-300 ease-in-out',
                            isOpen ? 'max-h-[36rem] pb-5 opacity-100' : 'max-h-0 opacity-0'
                          )}
                        >
                          <p className="text-sm sm:text-base text-body leading-relaxed whitespace-pre-line">
                            <FaqAnswerText text={faq.answer} />
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
