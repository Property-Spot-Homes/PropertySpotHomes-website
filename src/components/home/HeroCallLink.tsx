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
    <a
      href={cleanHref}
      onClick={() => trackEvent(GA_EVENTS.CALL_CLICK, { source: 'hero' })}
      className="group inline-flex min-h-[36px] sm:min-h-[40px] items-center gap-1.5 sm:gap-2 rounded-full border border-white/25 bg-white/15 px-3 sm:px-4 py-1.5 text-[11px] sm:text-xs font-semibold text-white backdrop-blur-md shadow-md transition-all hover:bg-brand-orange hover:border-brand-orange whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-orange focus-visible:ring-offset-2 focus-visible:ring-offset-ink"
      aria-label={`Call Now: ${phone}`}
    >
      <Phone className="h-3.5 w-3.5 text-brand-orange shrink-0 transition-colors group-hover:text-white" aria-hidden="true" />
      <span className="sm:hidden">{phone}</span>
      <span className="hidden sm:inline">Call Now: {phone}</span>
    </a>
  );
}
