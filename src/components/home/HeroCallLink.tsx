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
    <div className="mt-5 flex justify-center">
      <a
        href={cleanHref}
        onClick={() => trackEvent(GA_EVENTS.CALL_CLICK, { source: 'hero' })}
        className="inline-flex min-h-[44px] items-center gap-2.5 rounded-full border border-white/25 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white backdrop-blur-md shadow-sm transition-all hover:bg-brand-orange hover:border-brand-orange focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-orange focus-visible:ring-offset-2 focus-visible:ring-offset-ink"
      >
        <Phone className="h-4 w-4 text-brand-orange shrink-0 group-hover:text-white" aria-hidden="true" />
        <span>Call Now: {phone}</span>
      </a>
    </div>
  );
}
