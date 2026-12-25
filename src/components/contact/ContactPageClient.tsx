'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { MapPin, Phone, Mail, Clock, Send, CheckCircle2 } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Input, Textarea } from '@/components/ui/Input';
import { Button, buttonVariants } from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';
import Logo from '@/components/ui/Logo';
import { createEnquiry } from '@/lib/api/enquiries';
import { GA_EVENTS, trackEvent } from '@/lib/analytics';
import { createClient } from '@/utils/supabase/client';
import { toIndianMobile10 } from '@/lib/utils/phone';
import type { ContactPageData } from '@/lib/types/cms-pages';

export function ContactPageClient({
  data,
}: {
  data: ContactPageData;
}) {
  const { toast } = useToast();
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState(data.roleOptions[0] || 'Buyer looking for a property');
  const [message, setMessage] = useState('');
  const [websiteHp, setWebsiteHp] = useState(''); // Honeypot trap
  const [consent, setConsent] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);

  // Auto-fill logged-in user info if available
  useEffect(() => {
    async function loadUser() {
      try {
        const supabase = createClient();
        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (user) {
          if (user.user_metadata?.full_name) {
            const parts = String(user.user_metadata.full_name).split(' ');
            setFirstName((prev) => prev || parts[0] || '');
            setLastName((prev) => prev || parts.slice(1).join(' ') || '');
          }
          if (user.email) {
            setEmail((prev) => prev || user.email || '');
          }
          const userPhone = toIndianMobile10(user.phone || (user.user_metadata?.phone as string | undefined));
          if (userPhone) {
            setPhone((prev) => prev || userPhone);
          }
        }
      } catch {
        // Guest mode fallback
      }
    }
    loadUser();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!consent) {
      toast({
        title: 'Consent Required',
        description: 'Please accept the consent terms to be contacted by our team.',
        type: 'error',
      });
      return;
    }

    const fullName = `${firstName.trim()} ${lastName.trim()}`.trim();
    if (!fullName) {
      toast({
        title: 'Name Required',
        description: 'Please provide your first and last name.',
        type: 'error',
      });
      return;
    }

    const cleanPhone = toIndianMobile10(phone);
    if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
      toast({
        title: 'Invalid Mobile Number',
        description: 'Please enter a valid 10-digit Indian mobile number (starting with 6-9).',
        type: 'error',
      });
      return;
    }

    setIsSubmitting(true);

    try {
      const fullMessage = `[Role: ${role}]\n${message.trim()}`;

      const result = await createEnquiry({
        name: fullName,
        mobile: cleanPhone,
        email: email.trim() || undefined,
        message: fullMessage,
        property_id: null,
        website_hp: websiteHp,
      });

      setIsSubmitting(false);

      if (result.success) {
        trackEvent(GA_EVENTS.FORM_SUBMIT_CONTACT, {
          source: 'contact_page',
          role,
        });
        setIsSubmitted(true);
        toast({
          title: data.successTitle || 'Message Sent!',
          description:
            data.successMessage ||
            'Thank you for reaching out. Our team will get back to you shortly.',
          type: 'success',
        });
      } else {
        toast({
          title: 'Submission Failed',
          description: result.error || 'Failed to send your message. Please try again.',
          type: 'error',
        });
      }
    } catch (err: any) {
      setIsSubmitting(false);
      toast({
        title: 'Submission Error',
        description:
          err.message || 'Something went wrong. Please connect with us on WhatsApp or call.',
        type: 'error',
      });
    }
  };

  return (
    <div className="min-h-screen bg-surface">
      {/* Header */}
      <section className="bg-ink text-white pt-32 pb-16 text-center px-4 flex flex-col items-center">
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-4">
          <Logo className="h-9 sm:h-16 w-auto grayscale brightness-200" />
          <span className="hidden sm:block text-4xl font-light text-gray-400">|</span>
          <h1 className="text-3xl sm:text-5xl font-extrabold font-heading text-white tracking-widest uppercase mt-2 sm:mt-0">
            {data.heroTitle}
          </h1>
        </div>
        <p className="text-gray-300 max-w-2xl mx-auto text-lg">{data.heroSubtitle}</p>
      </section>

      {/* Main Content */}
      <section className="py-16 sm:py-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-24 items-start">
          {/* Contact Information & Map */}
          <div className="space-y-12">
            <div>
              <h2 className="text-2xl font-bold font-heading text-ink mb-6">
                {data.infoHeading}
              </h2>
              <div className="space-y-6">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 bg-brand-orange/10 rounded-full flex items-center justify-center shrink-0">
                    <MapPin className="w-6 h-6 text-brand-orange" />
                  </div>
                  <div>
                    <h3 className="font-bold text-ink">Our Office</h3>
                    <p className="text-body mt-1 leading-relaxed whitespace-pre-line">
                      {data.officeAddress}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 bg-brand-orange/10 rounded-full flex items-center justify-center shrink-0">
                    <Phone className="w-6 h-6 text-brand-orange" />
                  </div>
                  <div>
                    <h3 className="font-bold text-ink">Phone / WhatsApp</h3>
                    <p className="text-body mt-1">
                      <a
                        href={`tel:${data.contactPhone.replace(/\s+/g, '')}`}
                        onClick={() => trackEvent(GA_EVENTS.CALL_CLICK, { source: 'contact_page' })}
                        className="hover:text-brand-orange transition-colors"
                      >
                        {data.contactPhone}
                      </a>
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 bg-brand-orange/10 rounded-full flex items-center justify-center shrink-0">
                    <Mail className="w-6 h-6 text-brand-orange" />
                  </div>
                  <div>
                    <h3 className="font-bold text-ink">Email</h3>
                    <p className="text-body mt-1">
                      <a
                        href={`mailto:${data.contactEmail}`}
                        className="hover:text-brand-orange transition-colors"
                      >
                        {data.contactEmail}
                      </a>
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 bg-brand-orange/10 rounded-full flex items-center justify-center shrink-0">
                    <Clock className="w-6 h-6 text-brand-orange" />
                  </div>
                  <div>
                    <h3 className="font-bold text-ink">Business Hours</h3>
                    <p className="text-body mt-1">{data.businessHours}</p>
                  </div>
                </div>
              </div>
            </div>

            {data.mapEmbedUrl && (
              <div className="aspect-video w-full rounded-2xl overflow-hidden shadow-lg border border-border bg-gray-200">
                <iframe
                  src={data.mapEmbedUrl}
                  width="100%"
                  height="100%"
                  style={{ border: 0 }}
                  allowFullScreen={false}
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  title="Office location map"
                />
              </div>
            )}
          </div>

          {/* Contact Form */}
          <div>
            <Card hoverEffect={false} className="p-6 sm:p-10 shadow-xl border-border">
              <h2 className="text-2xl font-bold font-heading text-ink mb-2">
                {data.formHeading}
              </h2>
              <p className="text-body mb-8">{data.formSubtitle}</p>

              {isSubmitted ? (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-8 text-center space-y-4 animate-fade-in">
                  <CheckCircle2 className="h-12 w-12 text-emerald-600 mx-auto" />
                  <h3 className="text-xl font-bold text-ink">Thank you, {firstName}!</h3>
                  <p className="text-sm text-body max-w-md mx-auto leading-relaxed">
                    {data.successMessage} We&apos;ll reach out shortly on{' '}
                    <strong>+91 {phone}</strong>.
                  </p>
                  <div className="pt-4 flex flex-wrap items-center justify-center gap-3">
                    <Button
                      variant="outline"
                      onClick={() => {
                        setIsSubmitted(false);
                        setMessage('');
                        setPhone('');
                      }}
                    >
                      Send Another Message
                    </Button>
                    <Link
                      href="/thank-you?type=lead"
                      className={buttonVariants({ variant: 'primary' })}
                    >
                      View Confirmation Page &rarr;
                    </Link>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-6">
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

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    <Input
                      label="First Name *"
                      placeholder="John"
                      required
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                    />
                    <Input
                      label="Last Name *"
                      placeholder="Doe"
                      required
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                    />
                  </div>

                  <Input
                    label="Email Address (Optional)"
                    type="email"
                    placeholder="john@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />

                  <div>
                    <label className="block text-xs font-semibold text-ink uppercase tracking-wider mb-2">
                      Mobile Number *
                    </label>
                    <div className="flex">
                      <span className="inline-flex items-center px-4 rounded-l-md border border-r-0 border-border bg-surface text-sm font-semibold text-body">
                        +91
                      </span>
                      <input
                        type="tel"
                        inputMode="numeric"
                        required
                        maxLength={10}
                        placeholder="98765 43210"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                        className="flex w-full rounded-r-md border border-border bg-white p-4 text-sm text-ink transition-colors focus:outline-none focus:border-brand-orange focus:ring-2 focus:ring-brand-orange/20"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="block text-xs font-semibold text-ink uppercase tracking-wider">
                      I am a...
                    </label>
                    <select
                      value={role}
                      onChange={(e) => setRole(e.target.value)}
                      className="flex w-full rounded-md border border-border bg-white p-4 text-sm text-ink transition-colors focus:outline-none focus:border-brand-orange focus:ring-2 focus:ring-brand-orange/20"
                    >
                      {(data.roleOptions.length > 0
                        ? data.roleOptions
                        : ['Buyer looking for a property']
                      ).map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>

                  <Textarea
                    label="Your Message *"
                    placeholder="How can we help you?"
                    rows={4}
                    required
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                  />

                  <label className="flex items-start gap-2.5 cursor-pointer pt-1 group">
                    <input
                      type="checkbox"
                      checked={consent}
                      onChange={(e) => setConsent(e.target.checked)}
                      className="mt-1 rounded border-border text-brand-orange focus:ring-brand-orange/20 accent-brand-orange"
                    />
                    <span className="text-xs text-body leading-relaxed group-hover:text-ink transition-colors">
                      I consent to Property Spot Homes contacting me via Phone, SMS, or WhatsApp
                      regarding my enquiry.
                    </span>
                  </label>

                  <Button
                    variant="primary"
                    type="submit"
                    className="w-full py-4 text-base"
                    isLoading={isSubmitting}
                  >
                    <Send className="w-5 h-5 mr-2" />
                    {isSubmitting ? 'Sending Message...' : data.submitButtonText}
                  </Button>
                </form>
              )}
            </Card>
          </div>
        </div>
      </section>
    </div>
  );
}
