'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { Lock, MessageSquare, Phone } from 'lucide-react';
import { useAuthSession } from '@/components/auth/AuthModalProvider';

interface PropertyMobileStickyBarProps {
  propertyTitle: string;
  priceDisplay: string;
}

export function PropertyMobileStickyBar({
  propertyTitle,
  priceDisplay,
}: PropertyMobileStickyBarProps) {
  const { isLoggedIn } = useAuthSession();
  const router = useRouter();
  const isMember = isLoggedIn === true;

  return (
    <div className="lg:hidden fixed bottom-0 inset-x-0 z-50 bg-white/95 backdrop-blur-md border-t border-border px-4 py-3 shadow-[0_-4px_16px_rgba(0,0,0,0.08)] flex items-center justify-between gap-3">
      {isMember ? (
        <>
          <div>
            <span className="text-[10px] uppercase tracking-wider text-muted font-bold block">
              Price
            </span>
            <span className="text-lg font-extrabold text-brand-orange">{priceDisplay}</span>
          </div>

          <div className="flex items-center gap-2">
            <a
              href={`https://wa.me/917219765947?text=${encodeURIComponent(`Hi, I am interested in ${propertyTitle} listed on Property Spot Homes.`)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] h-11 px-3.5 rounded-lg bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm hover:bg-emerald-800 transition-colors"
            >
              <MessageSquare className="h-4 w-4" aria-hidden="true" />
              <span>WhatsApp</span>
            </a>

            <a
              href="tel:+917219765947"
              className="min-h-[44px] h-11 px-4 rounded-lg bg-brand-orange text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm"
            >
              <Phone className="h-4 w-4" aria-hidden="true" />
              <span>Call Now</span>
            </a>
          </div>
        </>
      ) : (
        <>
          <div>
            <span className="text-[10px] uppercase tracking-wider text-muted font-bold block">
              Member Pricing
            </span>
            <span className="text-xs font-bold text-ink">Sign in to view price &amp; call</span>
          </div>

          <button
            type="button"
            onClick={() => router.push('?auth=login', { scroll: false })}
            className="min-h-[44px] h-11 px-4 rounded-full bg-gradient-brand text-white text-xs font-bold flex items-center gap-1.5 shadow-brand hover:opacity-95 transition-opacity shrink-0"
          >
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Login / Register</span>
          </button>
        </>
      )}
    </div>
  );
}
