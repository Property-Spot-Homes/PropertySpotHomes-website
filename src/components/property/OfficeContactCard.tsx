'use client';

import React from 'react';
import { Phone } from 'lucide-react';
import { OFFICIAL_OFFICE_ADDRESS, OFFICIAL_SUPPORT_PHONE } from '@/lib/constants/company';
import { useOptionalEnquiryGate } from '@/components/property/EnquiryGateModal';
import { GA_EVENTS, trackEvent } from '@/lib/analytics';

export function OfficeContactCard({ propertyTitle }: { propertyTitle?: string }) {
  const gate = useOptionalEnquiryGate();
  const isUnlocked = Boolean(gate?.isUnlocked);
  const telHref = `tel:${OFFICIAL_SUPPORT_PHONE.replace(/\s+/g, '')}`;

  return (
    <div className="bg-gradient-to-br from-brand-purple/5 via-white to-brand-orange/5 rounded-2xl p-5 border border-border text-center space-y-2.5">
      <h4 className="text-xs font-bold uppercase tracking-wider text-brand-purple">
        Property Spot Homes Midtown Office
      </h4>
      <p className="text-xs text-body leading-relaxed">{OFFICIAL_OFFICE_ADDRESS}</p>
      <div className="pt-1 flex flex-wrap items-center justify-center gap-2 text-xs font-semibold text-ink">
        <span>Helpline:</span>
        {isUnlocked || !gate ? (
          <a
            href={telHref}
            onClick={() =>
              trackEvent(GA_EVENTS.CALL_CLICK, {
                source: 'office_contact_card',
                property_title: propertyTitle,
              })
            }
            className="inline-flex items-center gap-1.5 text-brand-orange hover:underline"
          >
            <Phone className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{OFFICIAL_SUPPORT_PHONE}</span>
          </a>
        ) : (
          <button
            type="button"
            onClick={() => gate.openGate('view_number')}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-brand-orange/10 border border-brand-orange/30 px-3.5 py-1 text-xs font-bold text-brand-orange hover:bg-brand-orange hover:text-white transition-colors"
          >
            <Phone className="w-3.5 h-3.5" aria-hidden="true" />
            <span>View Number</span>
          </button>
        )}
      </div>
    </div>
  );
}
