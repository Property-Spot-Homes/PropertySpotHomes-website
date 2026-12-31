'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import {
  CheckCircle2,
  ExternalLink,
  FileText,
  MapPin,
  Navigation,
  Phone,
} from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { LeadContactForm } from '@/components/property/LeadContactForm';
import {
  getGateModalCopy,
  readEnquiryUnlockedFlag,
  writeEnquiryUnlockedFlag,
  type EnquiryGateIntent,
} from '@/lib/utils/enquiry-gate';
import { GA_EVENTS, trackEvent } from '@/lib/analytics';

interface EnquiryGateContextValue {
  isUnlocked: boolean;
  activeIntent: EnquiryGateIntent | null;
  openGate: (intent: EnquiryGateIntent) => void;
  closeGate: () => void;
}

const EnquiryGateContext = createContext<EnquiryGateContextValue | null>(null);

export function useOptionalEnquiryGate(): EnquiryGateContextValue | null {
  return useContext(EnquiryGateContext);
}

export interface EnquiryGateModalProps {
  isOpen: boolean;
  intent: EnquiryGateIntent;
  onClose: () => void;
  onSuccessUnlocked: () => void;
  propertyTitle: string;
  propertyPrice?: string;
  propertyId?: string;
  projectId?: string | null;
  initialConfiguration?: string | null;
  configurationOptions?: string[];
  brochureUrl?: string | null;
  googleMapsUrl?: string | null;
  directionsUrl?: string | null;
}

export function EnquiryGateModal({
  isOpen,
  intent,
  onClose,
  onSuccessUnlocked,
  propertyTitle,
  propertyPrice,
  propertyId,
  projectId,
  initialConfiguration,
  configurationOptions,
  brochureUrl,
  googleMapsUrl,
  directionsUrl,
}: EnquiryGateModalProps) {
  const [completedIntent, setCompletedIntent] = useState<EnquiryGateIntent | null>(null);

  useEffect(() => {
    if (isOpen) {
      setCompletedIntent(null);
    }
  }, [isOpen, intent]);

  const copy = getGateModalCopy(intent, propertyTitle);
  const externalMapHref = directionsUrl || googleMapsUrl || null;

  const handleSuccess = () => {
    onSuccessUnlocked();
    setCompletedIntent(intent);
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={copy.title}>
      {completedIntent ? (
        <div className="space-y-5 text-center py-2">
          <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-6 h-6" />
          </div>

          <div className="space-y-1.5">
            <h3 className="text-lg font-extrabold font-heading text-ink">
              {completedIntent === 'view_number'
                ? 'Advisor Number Unlocked'
                : completedIntent === 'brochure'
                ? 'Brochure Unlocked'
                : completedIntent === 'view_map'
                ? 'Interactive Map Unlocked'
                : 'Site Visit Request Received'}
            </h3>
            <p className="text-sm text-body leading-relaxed">
              {completedIntent === 'view_number'
                ? 'Thank you! Tap the number below to call our advisor directly.'
                : completedIntent === 'brochure'
                ? 'Thank you! Tap the button below to download the official PDF brochure.'
                : completedIntent === 'view_map'
                ? 'Thank you! The interactive map is now active, or tap below to open Google Maps.'
                : `Thank you! Our property advisor will contact you shortly regarding ${propertyTitle}.`}
            </p>
          </div>

          <div className="flex flex-col gap-2.5 pt-1">
            {completedIntent === 'view_number' && (
              <a
                href="tel:+917219765947"
                onClick={() =>
                  trackEvent(GA_EVENTS.CALL_CLICK, {
                    source: 'enquiry_gate_modal',
                    property_title: propertyTitle,
                  })
                }
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-brand-orange text-white px-5 py-2.5 text-sm font-bold hover:bg-[#CF5033] transition-colors"
              >
                <Phone className="w-4 h-4" />
                <span>Call +91 72197 65947</span>
              </a>
            )}

            {completedIntent === 'brochure' && brochureUrl && (
              <a
                href={brochureUrl}
                target="_blank"
                rel="noopener noreferrer"
                download
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-brand-orange text-white px-5 py-2.5 text-sm font-bold hover:bg-[#CF5033] transition-colors"
              >
                <FileText className="w-4 h-4" />
                <span>Download Brochure PDF</span>
              </a>
            )}

            {completedIntent === 'view_map' && externalMapHref && (
              <a
                href={externalMapHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-brand-orange text-white px-5 py-2.5 text-sm font-bold hover:bg-[#CF5033] transition-colors"
              >
                {directionsUrl ? (
                  <Navigation className="w-4 h-4" />
                ) : (
                  <MapPin className="w-4 h-4" />
                )}
                <span>Open in Google Maps</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}

            <Button
              type="button"
              variant={completedIntent === 'site_visit' ? 'primary' : 'outline'}
              onClick={onClose}
              className="w-full min-h-[44px]"
            >
              Done
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <p className="text-xs sm:text-sm text-body leading-relaxed">
            {copy.description}
          </p>

          <LeadContactForm
            compact
            hideQuickContact
            messagePrefix={copy.prefix}
            submitLabel={copy.submitLabel}
            propertyTitle={propertyTitle}
            propertyPrice={propertyPrice}
            propertyId={propertyId}
            projectId={projectId}
            initialConfiguration={initialConfiguration}
            configurationOptions={configurationOptions}
            onSuccess={handleSuccess}
          />

          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            className="w-full min-h-[44px]"
          >
            Cancel
          </Button>
        </div>
      )}
    </Modal>
  );
}

interface EnquiryGateProviderProps {
  children: React.ReactNode;
  propertyTitle: string;
  propertyPrice?: string;
  propertyId?: string;
  projectId?: string | null;
  initialConfiguration?: string | null;
  configurationOptions?: string[];
  brochureUrl?: string | null;
  googleMapsUrl?: string | null;
  directionsUrl?: string | null;
}

export function EnquiryGateProvider({
  children,
  propertyTitle,
  propertyPrice,
  propertyId,
  projectId,
  initialConfiguration,
  configurationOptions,
  brochureUrl,
  googleMapsUrl,
  directionsUrl,
}: EnquiryGateProviderProps) {
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [activeIntent, setActiveIntent] = useState<EnquiryGateIntent | null>(null);

  useEffect(() => {
    setIsUnlocked(readEnquiryUnlockedFlag());
  }, []);

  const openGate = useCallback((intent: EnquiryGateIntent) => {
    setActiveIntent(intent);
  }, []);

  const closeGate = useCallback(() => {
    setActiveIntent(null);
  }, []);

  const handleSuccessUnlocked = useCallback(() => {
    writeEnquiryUnlockedFlag();
    setIsUnlocked(true);
  }, []);

  return (
    <EnquiryGateContext.Provider
      value={{
        isUnlocked,
        activeIntent,
        openGate,
        closeGate,
      }}
    >
      {children}
      <EnquiryGateModal
        isOpen={activeIntent !== null}
        intent={activeIntent ?? 'site_visit'}
        onClose={closeGate}
        onSuccessUnlocked={handleSuccessUnlocked}
        propertyTitle={propertyTitle}
        propertyPrice={propertyPrice}
        propertyId={propertyId}
        projectId={projectId}
        initialConfiguration={initialConfiguration}
        configurationOptions={configurationOptions}
        brochureUrl={brochureUrl}
        googleMapsUrl={googleMapsUrl}
        directionsUrl={directionsUrl}
      />
    </EnquiryGateContext.Provider>
  );
}
