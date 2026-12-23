'use client';

import * as React from 'react';
import { usePathname } from 'next/navigation';
import { Phone, MessageCircle, X } from 'lucide-react';
import { getGlobalSettings } from '@/lib/api/global-settings';
import { trackEvent, GA_EVENTS } from '@/lib/analytics';

const WhatsAppIcon = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} xmlns="http://www.w3.org/2000/svg">
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51a12.8 12.8 0 0 0-.57-.01c-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z" />
  </svg>
);

interface FloatingContactProps {
  initialPhone?: string;
  initialWhatsapp?: string;
}

export function FloatingContact({ initialPhone, initialWhatsapp }: FloatingContactProps = {}) {
  const pathname = usePathname();
  const isPropertyDetail = pathname?.startsWith('/property/');
  const [phone, setPhone] = React.useState(initialPhone || '+917219765947');
  const [whatsapp, setWhatsapp] = React.useState(initialWhatsapp || '+917219765947');
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);

  React.useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  React.useEffect(() => {
    if (initialPhone) setPhone(initialPhone);
    if (initialWhatsapp) setWhatsapp(initialWhatsapp);
  }, [initialPhone, initialWhatsapp]);

  React.useEffect(() => {
    if (initialPhone !== undefined || initialWhatsapp !== undefined) return;
    let isMounted = true;
    getGlobalSettings().then((settings) => {
      if (isMounted) {
        if (settings.contact_phone) setPhone(settings.contact_phone);
        if (settings.whatsapp_number) setWhatsapp(settings.whatsapp_number);
      }
    }).catch((err) => console.error('[FloatingContact] Failed to load settings:', err));

    return () => {
      isMounted = false;
    };
  }, [initialPhone, initialWhatsapp]);

  const cleanWhatsapp = whatsapp.replace(/[^0-9]/g, '');

  return (
    <>
      {/* Desktop: Stacked Call & WhatsApp FABs */}
      <div className="fixed bottom-6 right-6 z-[100] hidden sm:flex flex-col gap-3.5 animate-in fade-in slide-in-from-bottom-8 duration-500">
        <a
          href={`tel:${phone}`}
          onClick={() => trackEvent(GA_EVENTS.CALL_CLICK, { source: 'floating_contact' })}
          className="group relative flex items-center justify-center h-14 w-14 rounded-full bg-gradient-to-r from-brand-purple to-purple-800 text-white shadow-lg hover:shadow-[0_0_25px_rgba(143,77,150,0.7)] hover:-translate-y-1 hover:scale-105 transition-all duration-300 ring-2 ring-white/20 ring-offset-2 ring-offset-transparent"
          aria-label={`Call Us (${phone})`}
        >
          <Phone className="h-6 w-6 group-hover:animate-wiggle" />
          <span className="absolute right-full mr-4 top-1/2 -translate-y-1/2 px-4 py-2 bg-ink/90 backdrop-blur-md text-white text-sm font-semibold rounded-xl opacity-0 group-hover:opacity-100 transition-all duration-300 pointer-events-none whitespace-nowrap shadow-xl translate-x-2 group-hover:translate-x-0">
            Call Us Now
            <span className="absolute top-1/2 -right-1.5 -translate-y-1/2 border-y-4 border-y-transparent border-l-[6px] border-l-ink/90"></span>
          </span>
        </a>

        <a
          href={`https://wa.me/${cleanWhatsapp}?text=Hi%20Property%20Spot,%20I%20want%20to%20enquire%20about%20properties.`}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => trackEvent(GA_EVENTS.WHATSAPP_CLICK, { source: 'floating_contact' })}
          className="group relative flex items-center justify-center h-14 w-14 rounded-full bg-gradient-to-r from-emerald-500 to-emerald-600 text-white shadow-lg hover:shadow-[0_0_25px_rgba(16,185,129,0.7)] hover:-translate-y-1 hover:scale-105 transition-all duration-300 ring-2 ring-white/20 ring-offset-2 ring-offset-transparent"
          aria-label="Chat on WhatsApp"
        >
          <WhatsAppIcon className="h-7 w-7 drop-shadow-md" />
          <span className="absolute right-full mr-4 top-1/2 -translate-y-1/2 px-4 py-2 bg-ink/90 backdrop-blur-md text-white text-sm font-semibold rounded-xl opacity-0 group-hover:opacity-100 transition-all duration-300 pointer-events-none whitespace-nowrap shadow-xl translate-x-2 group-hover:translate-x-0">
            Chat on WhatsApp
            <span className="absolute top-1/2 -right-1.5 -translate-y-1/2 border-y-4 border-y-transparent border-l-[6px] border-l-ink/90"></span>
          </span>
        </a>
      </div>

      {/* Mobile: Single compact expandable Call/WhatsApp FAB (hidden on property pages that have sticky bar) */}
      {!isPropertyDetail && (
        <div className="fixed bottom-4 right-4 z-[90] flex flex-col items-end gap-2.5 sm:hidden">
          {mobileMenuOpen && (
            <div className="flex flex-col items-end gap-2 animate-in fade-in slide-in-from-bottom-3 duration-150">
              <a
                href={`tel:${phone}`}
                onClick={() => trackEvent(GA_EVENTS.CALL_CLICK, { source: 'floating_contact_mobile' })}
                className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-brand-purple to-purple-800 text-white px-4 py-2.5 text-xs font-bold shadow-lg ring-1 ring-white/25"
              >
                <Phone className="h-4 w-4 shrink-0" />
                <span>Call Now</span>
              </a>
              <a
                href={`https://wa.me/${cleanWhatsapp}?text=Hi%20Property%20Spot,%20I%20want%20to%20enquire%20about%20properties.`}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackEvent(GA_EVENTS.WHATSAPP_CLICK, { source: 'floating_contact_mobile' })}
                className="inline-flex items-center gap-2 rounded-full bg-emerald-600 text-white px-4 py-2.5 text-xs font-bold shadow-lg ring-1 ring-white/25"
              >
                <WhatsAppIcon className="h-4 w-4 shrink-0" />
                <span>WhatsApp</span>
              </a>
            </div>
          )}

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close quick contact options' : 'Open Call or WhatsApp options'}
            aria-expanded={mobileMenuOpen}
            className={`h-11 w-11 rounded-full flex items-center justify-center text-white shadow-lg ring-2 ring-white/30 transition-all ${
              mobileMenuOpen ? 'bg-ink' : 'bg-emerald-600'
            }`}
          >
            {mobileMenuOpen ? (
              <X className="h-5 w-5" />
            ) : (
              <MessageCircle className="h-5 w-5" />
            )}
          </button>
        </div>
      )}
    </>
  );
}
