'use client';

import React from 'react';
import { Phone } from 'lucide-react';
import { GA_EVENTS, trackEvent } from '@/lib/analytics';

interface HeroCallLinkProps {
  phone: string;
}

export function HeroCallLink({ phone }: HeroCallLinkProps) {
  const cleanHref = `tel:${phone.replace(/\s+/g, '')}`;

  return (
    <div className="mt-4 sm:mt-5 flex justify-center">
      <a
        href={cleanHref}
        onClick={() => trackEvent(GA_EVENTS.CALL_CLICK, { source: 'hero' })}
        className="group inline-flex min-h-[42px] items-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 sm:px-5 py-2 text-xs sm:text-sm font-semibold text-white backdrop-blur-md shadow-md transition-all hover:bg-brand-orange hover:border-brand-orange focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-orange focus-visible:ring-offset-2 focus-visible:ring-offset-ink"
      >
        <Phone className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-brand-orange shrink-0 transition-colors group-hover:text-white" aria-hidden="true" />
        <span>Call Now: {phone}</span>
      </a>
    </div>
  );
}
