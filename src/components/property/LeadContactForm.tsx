'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';
import { MessageSquare, Phone, Send, CheckCircle2, ShieldCheck, Mail, CheckSquare, Square } from 'lucide-react';
import { createEnquiry } from '@/lib/api/enquiries';
import { createClient } from '@/utils/supabase/client';
import { toIndianMobile10 } from '@/lib/utils/phone';
import { formatEnquiryMessageWithPrefix } from '@/lib/utils/enquiry-gate';
import { trackEvent, GA_EVENTS } from '@/lib/analytics';

interface LeadContactFormProps {
  propertyTitle?: string;
  propertyPrice?: string;
  propertyId?: string;
  projectId?: string | null;
  initialConfiguration?: string | null;
  configurationOptions?: string[];
  compact?: boolean;
  messagePrefix?: string;
  hideQuickContact?: boolean;
  submitLabel?: string;
  onSuccess?: () => void;
  redirectToThankYou?: boolean;
}

export function LeadContactForm({
  propertyTitle,
  propertyPrice,
  propertyId,
  projectId,
  initialConfiguration,
  configurationOptions,
  compact = false,
  messagePrefix,
  hideQuickContact = false,
  submitLabel = 'Schedule Site Visit / Callback',
  onSuccess,
  redirectToThankYou = false,
}: LeadContactFormProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [name, setName] = React.useState('');
  const [mobile, setMobile] = React.useState('');
  const [email, setEmail] = React.useState('');
  const [selectedConfig, setSelectedConfig] = React.useState(
    initialConfiguration || configurationOptions?.[0] || ''
  );
  const [message, setMessage] = React.useState(
    propertyTitle ? `Hi, I am interested in ${propertyTitle}. Please share details.` : ''
  );

  React.useEffect(() => {
    if (initialConfiguration) {
      setSelectedConfig(initialConfiguration);
    }
  }, [initialConfiguration]);
  const [websiteHp, setWebsiteHp] = React.useState(''); // Honeypot trap
  const [consent, setConsent] = React.useState(true); // Mandatory consent
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [isSubmitted, setIsSubmitted] = React.useState(false);

  // Auto-populate user info if logged in
  React.useEffect(() => {
    async function loadUserData() {
      try {
        const supabase = createClient();
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          if (user.user_metadata?.full_name) {
            setName((prev) => prev || user.user_metadata.full_name);
          }
          if (user.email) {
            setEmail((prev) => prev || user.email!);
          }
          const userPhone = toIndianMobile10(user.phone || (user.user_metadata?.phone as string | undefined));
          if (userPhone) {
            setMobile((prev) => prev || userPhone);
          }
        }
      } catch {
        // Guest mode, ignore
      }
    }
    loadUserData();
  }, []);

  // Validate that a string is a proper UUID before sending to Supabase
  const isValidUUID = (val?: string | null): boolean => {
    if (!val) return false;
    return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(val);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!consent) {
      toast({
        title: 'Consent Required',
        description: 'Please agree to be contacted via WhatsApp/Phone to submit your request.',
        type: 'error',
      });
      return;
    }

    if (!name.trim()) {
      toast({
        title: 'Name Required',
        description: 'Please enter your full name.',
        type: 'error',
      });
      return;
    }

    const cleanMobile = toIndianMobile10(mobile);
    if (!/^[6-9]\d{9}$/.test(cleanMobile)) {
      toast({
        title: 'Invalid Mobile Number',
        description: 'Please enter a valid 10-digit Indian mobile number (starts with 6-9).',
        type: 'error',
      });
      return;
    }

    setIsSubmitting(true);

    try {
      const formattedMessage = formatEnquiryMessageWithPrefix(messagePrefix, message);

      const result = await createEnquiry({
        name: name.trim(),
        mobile: cleanMobile,
        email: email.trim() || undefined,
        message: formattedMessage,
        property_id: isValidUUID(propertyId) ? propertyId : null,
        project_id: isValidUUID(projectId) ? projectId : null,
        configuration: selectedConfig.trim() || null,
        website_hp: websiteHp, // Honeypot
      });

      setIsSubmitting(false);

      if (result.success) {
        setIsSubmitted(true);
        // Track GA4 conversion events
        trackEvent(GA_EVENTS.FORM_SUBMIT_PRICE, {
          source: 'lead_contact_form',
          property_id: propertyId || 'general',
          property_title: propertyTitle || 'General Enquiry',
        });
        trackEvent(GA_EVENTS.FORM_SUBMIT_VISIT, {
          source: 'lead_contact_form',
          property_id: propertyId || 'general',
        });

        toast({
          title: 'Enquiry Received!',
          description: 'Our property advisor will get in touch with you shortly.',
          type: 'success',
        });
        if (onSuccess) onSuccess();
        if (redirectToThankYou) {
          router.push('/thank-you?type=lead');
        }
      } else {
        toast({
          title: 'Submission Failed',
          description: result.error || 'Could not submit your enquiry. Please try again.',
          type: 'error',
        });
      }
    } catch (err: any) {
      setIsSubmitting(false);
      toast({
        title: 'Submission Error',
        description: err.message || 'Network error. Please try again or connect via WhatsApp.',
        type: 'error',
      });
    }
  };

  const handleWhatsApp = () => {
    trackEvent(GA_EVENTS.WHATSAPP_CLICK, {
      source: 'lead_contact_form',
      property_title: propertyTitle || 'General Enquiry',
    });
    const text = encodeURIComponent(
      `Hello Property Spot Homes, I would like more information about: ${propertyTitle || 'properties in Mumbai Western Suburbs'}`
    );
    window.open(`https://wa.me/917219765947?text=${text}`, '_blank');
    toast({
      title: 'Connecting to WhatsApp',
      description: 'Opening WhatsApp chat with our verified representative.',
      type: 'info',
    });
  };

  const handleCall = () => {
    trackEvent(GA_EVENTS.CALL_CLICK, {
      source: 'lead_contact_form',
      property_title: propertyTitle || 'General Enquiry',
    });
    window.location.href = 'tel:+917219765947';
  };

  if (isSubmitted) {
    return (
      <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-6 text-center space-y-3 animate-fade-in">
        <CheckCircle2 className="h-10 w-10 text-emerald-600 mx-auto" />
        <h4 className="text-lg font-bold text-ink">Thank you, {name}!</h4>
        <p className="text-xs text-body">
          We have received your enquiry for <strong className="text-ink">{propertyTitle || 'this listing'}</strong>. One of our dedicated sales experts in Virar/Naigaon will call you shortly on <strong>+91 {mobile}</strong>.
        </p>
        <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setIsSubmitted(false);
              setMobile('');
            }}
            className="text-xs"
          >
            Send Another Enquiry
          </Button>
          <Link
            href="/thank-you?type=lead"
            className="text-xs text-brand-orange font-semibold hover:underline inline-flex items-center"
          >
            Receipt page &rarr;
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className={`bg-white rounded-2xl ${compact ? 'p-4' : 'p-6 border border-border shadow-card'} space-y-5`}>
      <div>
        <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-brand-orange mb-1">
          <ShieldCheck className="h-3.5 w-3.5" />
          <span>Verified Direct Builder Connect</span>
        </div>
        <h3 className="text-lg font-bold font-heading text-ink">
          {propertyTitle ? 'Interested in this property?' : 'Get In Touch With Us'}
        </h3>
        {propertyPrice && (
          <p className="text-xs text-body mt-0.5">
            Expected Price: <span className="font-bold text-brand-orange">{propertyPrice}</span>
          </p>
        )}
      </div>

      <form onSubmit={handleSubmit} className="space-y-3.5">
        {/* Invisible Honeypot Anti-Spam Field */}
        <div className="hidden" aria-hidden="true" style={{ display: 'none' }}>
          <input
            type="text"
            name="website_hp"
            tabIndex={-1}
            autoComplete="off"
            value={websiteHp}
            onChange={(e) => setWebsiteHp(e.target.value)}
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-ink uppercase tracking-wider mb-1">
            Your Full Name *
          </label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Rahul Sharma"
            className="w-full h-11 px-3.5 text-sm rounded-lg border border-border focus:outline-none focus:border-brand-orange focus:ring-2 focus:ring-brand-orange/20"
          />
        </div>

        {configurationOptions && configurationOptions.length > 0 && (
          <div>
            <label className="block text-xs font-semibold text-ink uppercase tracking-wider mb-1">
              Preferred Configuration
            </label>
            <select
              value={selectedConfig}
              onChange={(e) => setSelectedConfig(e.target.value)}
              className="w-full h-11 px-3.5 text-sm rounded-lg border border-border bg-white focus:outline-none focus:border-brand-orange focus:ring-2 focus:ring-brand-orange/20"
            >
              {configurationOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-ink uppercase tracking-wider mb-1">
            Mobile Number *
          </label>
          <div className="flex">
            <span className="inline-flex items-center px-3 rounded-l-lg border border-r-0 border-border bg-surface text-xs font-semibold text-body">
              +91
            </span>
            <input
              type="tel"
              inputMode="numeric"
              required
              maxLength={10}
              value={mobile}
              onChange={(e) => setMobile(e.target.value.replace(/\D/g, ''))}
              placeholder="98765 43210"
              className="w-full h-11 px-3.5 text-sm rounded-r-lg border border-border focus:outline-none focus:border-brand-orange focus:ring-2 focus:ring-brand-orange/20"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-ink uppercase tracking-wider mb-1">
            Email Address (Optional)
          </label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="rahul@example.com"
            className="w-full h-11 px-3.5 text-sm rounded-lg border border-border focus:outline-none focus:border-brand-orange focus:ring-2 focus:ring-brand-orange/20"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-ink uppercase tracking-wider mb-1">
            Custom Message (Optional)
          </label>
          <textarea
            rows={2}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Ask about floor plan, site visits, or home loan options..."
            className="w-full p-2.5 text-xs rounded-lg border border-border focus:outline-none focus:border-brand-orange focus:ring-2 focus:ring-brand-orange/20 resize-none text-ink"
          />
        </div>

        {/* Consent Checkbox */}
        <label className="flex items-start gap-2 cursor-pointer pt-1 group">
          <input
            type="checkbox"
            checked={consent}
            onChange={(e) => setConsent(e.target.checked)}
            className="mt-0.5 rounded border-border text-brand-orange focus:ring-brand-orange/20 accent-brand-orange"
          />
          <span className="text-[11px] text-body leading-tight group-hover:text-ink transition-colors">
            I agree to be contacted by Property Spot Homes via WhatsApp, SMS, or Phone call regarding this property.
          </span>
        </label>

        <Button
          type="submit"
          variant="gradient"
          size="md"
          className="w-full justify-center"
          disabled={isSubmitting}
        >
          <Send className="mr-1.5 h-4 w-4" />
          {isSubmitting ? 'Sending Request...' : submitLabel}
        </Button>
      </form>

      {!hideQuickContact && (
        <>
          {/* Quick instant action buttons */}
          <div className="pt-2 border-t border-border flex items-center gap-2">
            <button
              type="button"
              onClick={handleWhatsApp}
              className="flex-1 h-10 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors shadow-sm"
            >
              <MessageSquare className="h-4 w-4" />
              <span>WhatsApp</span>
            </button>

            <button
              type="button"
              onClick={handleCall}
              className="flex-1 h-10 px-3 rounded-lg border border-border hover:bg-surface text-ink text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
            >
              <Phone className="h-4 w-4 text-brand-orange" />
              <span>Call Us</span>
            </button>
          </div>

          <p className="text-[10px] text-muted text-center leading-tight">
            Zero brokerage on selected new developments. Your data is kept strictly confidential.
          </p>
        </>
      )}
    </div>
  );
}
