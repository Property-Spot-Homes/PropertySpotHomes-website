'use client';

import React from 'react';
import { Calendar, MessageSquare } from 'lucide-react';
import { GA_EVENTS, trackEvent } from '@/lib/analytics';
import { useOptionalEnquiryGate } from '@/components/property/EnquiryGateModal';

interface PropertyMobileStickyBarProps {
  propertyTitle: string;
  priceDisplay: string;
}

export function PropertyMobileStickyBar({
  propertyTitle,
  priceDisplay,
}: PropertyMobileStickyBarProps) {
  const gate = useOptionalEnquiryGate();

  const handleSiteVisitClick = () => {
    if (gate) {
      gate.openGate('site_visit');
      return;
    }
    const contactEl = document.getElementById('contact');
    contactEl?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="lg:hidden fixed bottom-0 inset-x-0 z-50 bg-white/95 backdrop-blur-md border-t border-border px-3 py-2.5 shadow-[0_-4px_16px_rgba(0,0,0,0.08)] flex items-center justify-between gap-2">
      <div className="min-w-0">
        <span className="text-[10px] uppercase tracking-wider text-muted font-bold block leading-tight">
          Price
        </span>
        <span className="text-base font-extrabold text-brand-orange block truncate">
          {priceDisplay}
        </span>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <a
          href={`https://wa.me/917219765947?text=${encodeURIComponent(`Hi, I am interested in ${propertyTitle} listed on Property Spot Homes.`)}`}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="WhatsApp about this property"
          onClick={() =>
            trackEvent(GA_EVENTS.WHATSAPP_CLICK, {
              source: 'property_sticky_bar',
              property_title: propertyTitle,
            })
          }
          className="min-h-[44px] min-w-[44px] px-2.5 sm:px-3.5 rounded-lg bg-emerald-700 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 shadow-sm hover:bg-emerald-800 transition-colors"
        >
          <MessageSquare className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="hidden sm:inline">WhatsApp</span>
        </a>

        <button
          type="button"
          onClick={handleSiteVisitClick}
          className="min-h-[44px] h-11 px-3 sm:px-4 rounded-lg bg-brand-orange text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm hover:bg-[#CF5033] transition-colors whitespace-nowrap"
        >
          <Calendar className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Contact for Site Visit</span>
        </button>
      </div>
    </div>
  );
}
