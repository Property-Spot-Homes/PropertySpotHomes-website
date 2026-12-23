'use client';

import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/components/ui/Button';
import type { FaqItem } from '@/lib/api/faqs';
import { parseFaqAnswerSegments } from '@/lib/utils/faq-categories';

function renderAnswerWithLinks(text: string): React.ReactNode {
  const segments = parseFaqAnswerSegments(text);
  return segments.map((seg, i) =>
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
  );
}

export function FAQAccordion({ faqs }: { faqs: FaqItem[] }) {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const toggleFaq = (index: number) => {
    setOpenIndex(openIndex === index ? null : index);
  };

  const midpoint = Math.ceil(faqs.length / 2);
  const leftFaqs = faqs.slice(0, midpoint);
  const rightFaqs = faqs.slice(midpoint);

  const renderItem = (faq: FaqItem, index: number) => {
    const isOpen = openIndex === index;
    return (
      <div
        key={faq.id || index}
        className={cn(
          'border rounded-xl transition-all duration-200 overflow-hidden',
          isOpen
            ? 'border-brand-orange bg-brand-orange/5 shadow-sm'
            : 'border-border bg-white hover:border-brand-orange/50'
        )}
      >
        <button
          type="button"
          className="w-full px-6 py-5 flex items-center justify-between text-left focus:outline-none"
          onClick={() => toggleFaq(index)}
          aria-expanded={isOpen}
        >
          <span
            className={cn(
              'font-bold text-base sm:text-lg',
              isOpen ? 'text-brand-orange' : 'text-ink'
            )}
          >
            {faq.question}
          </span>
          <ChevronDown
            className={cn(
              'w-5 h-5 text-muted transition-transform duration-300 shrink-0 ml-4',
              isOpen && 'transform rotate-180 text-brand-orange'
            )}
          />
        </button>
        <div
          className={cn(
            'px-6 overflow-hidden transition-all duration-300 ease-in-out',
            isOpen ? 'max-h-[36rem] pb-5 opacity-100' : 'max-h-0 opacity-0'
          )}
        >
          <p className="text-body leading-relaxed whitespace-pre-line">
            {renderAnswerWithLinks(faq.answer)}
          </p>
        </div>
      </div>
    );
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
      <div className="space-y-4">
        {leftFaqs.map((faq, i) => renderItem(faq, i))}
      </div>
      {rightFaqs.length > 0 && (
        <div className="space-y-4">
          {rightFaqs.map((faq, i) => renderItem(faq, midpoint + i))}
        </div>
      )}
    </div>
  );
}
