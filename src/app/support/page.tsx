'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  LifeBuoy,
  Mail,
  Phone,
  MessageSquare,
  Clock,
  CheckCircle,
  AlertCircle,
  XCircle,
  HelpCircle,
  MapPin,
  ArrowLeft,
  Send,
  Lock,
} from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button, buttonVariants } from '@/components/ui/Button';
import { Input, Textarea } from '@/components/ui/Input';
import { useToast } from '@/components/ui/Toast';
import { createClient } from '@/utils/supabase/client';
import { getGlobalSettings } from '@/lib/api/global-settings';
import {
  createSupportTicket,
  getUserSupportTickets,
  type SupportTicket,
  type TicketStatus,
} from '@/lib/api/support-tickets';
import {
  OFFICIAL_BUSINESS_HOURS,
  OFFICIAL_OFFICE_ADDRESS,
  OFFICIAL_RERA_NUMBER,
  OFFICIAL_SUPPORT_EMAIL,
  OFFICIAL_SUPPORT_PHONE,
  OFFICIAL_WHATSAPP_NUMBER,
} from '@/lib/constants/company';

const STATUS_BADGE_MAP: Record<TicketStatus, { label: string; classes: string; icon: React.ReactNode }> = {
  open: {
    label: 'Open',
    classes: 'bg-amber-100 text-amber-800 border-amber-200',
    icon: <Clock className="w-3 h-3" />,
  },
  in_progress: {
    label: 'In Progress',
    classes: 'bg-blue-100 text-blue-800 border-blue-200',
    icon: <AlertCircle className="w-3 h-3" />,
  },
  resolved: {
    label: 'Resolved',
    classes: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    icon: <CheckCircle className="w-3 h-3" />,
  },
  closed: {
    label: 'Closed',
    classes: 'bg-gray-100 text-gray-700 border-gray-200',
    icon: <XCircle className="w-3 h-3" />,
  },
};

export default function UserSupportPage() {
  const { toast } = useToast();
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  const [contactInfo, setContactInfo] = useState({
    phone: OFFICIAL_SUPPORT_PHONE,
    whatsapp: OFFICIAL_WHATSAPP_NUMBER,
    email: OFFICIAL_SUPPORT_EMAIL,
    hours: OFFICIAL_BUSINESS_HOURS,
    address: OFFICIAL_OFFICE_ADDRESS,
  });

  const [form, setForm] = useState({
    name: '',
    email: '',
    subject: '',
    message: '',
  });

  useEffect(() => {
    let active = true;

    async function loadSupportData() {
      setIsLoading(true);
      try {
        const supabase = createClient();
        const [{ data: authData }, settings] = await Promise.all([
          supabase.auth.getUser(),
          getGlobalSettings(),
        ]);

        if (!active) return;

        if (settings && Object.keys(settings).length > 0) {
          setContactInfo({
            phone: settings.contact_phone?.trim() || OFFICIAL_SUPPORT_PHONE,
            whatsapp: settings.whatsapp_number?.trim() || OFFICIAL_WHATSAPP_NUMBER,
            email: settings.support_email?.trim() || OFFICIAL_SUPPORT_EMAIL,
            hours: settings.business_hours?.trim() || OFFICIAL_BUSINESS_HOURS,
            address: settings.office_address?.trim() || OFFICIAL_OFFICE_ADDRESS,
          });
        }

        if (authData?.user) {
          setIsLoggedIn(true);
          setForm((prev) => ({
            ...prev,
            name:
              prev.name ||
              (authData.user.user_metadata?.full_name as string) ||
              authData.user.email?.split('@')[0] ||
              '',
            email: prev.email || authData.user.email || '',
          }));

          const userTickets = await getUserSupportTickets();
          if (active) {
            setTickets(userTickets);
          }
        }
      } catch (err) {
        console.error('Failed to load support page data:', err);
      } finally {
        if (active) setIsLoading(false);
      }
    }

    loadSupportData();

    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const res = await createSupportTicket({
        name: form.name,
        email: form.email,
        subject: form.subject,
        message: form.message,
      });

      if (res.success && res.data) {
        setTickets((prev) => [res.data!, ...prev]);
        setForm((prev) => ({
          ...prev,
          subject: '',
          message: '',
        }));
        toast({
          title: 'Support Ticket Submitted',
          description: 'Our team has received your ticket and will respond shortly.',
          type: 'success',
        });
      } else {
        toast({
          title: 'Submission Failed',
          description: res.error || 'Could not submit support ticket.',
          type: 'error',
        });
      }
    } catch (err: any) {
      toast({
        title: 'Submission Error',
        description: err?.message || 'Unexpected error submitting support ticket.',
        type: 'error',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const cleanWhatsapp = contactInfo.whatsapp.replace(/[^0-9]/g, '');

  return (
    <div className="bg-surface min-h-screen pt-24 pb-16 sm:pt-28">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold font-heading text-ink">
              Contact Support &amp; Tickets
            </h1>
            <p className="text-body text-sm mt-1">
              Get direct help from Property Spot Homes or submit a tracked support ticket.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Link
              href="/help"
              className={buttonVariants({ variant: 'outline', size: 'sm' })}
            >
              <HelpCircle className="w-4 h-4 mr-1.5" />
              Help Center FAQs
            </Link>
            {isLoggedIn && (
              <Link
                href="/profile"
                className={buttonVariants({ variant: 'outline', size: 'sm' })}
              >
                <ArrowLeft className="w-4 h-4 mr-1.5" />
                My Profile
              </Link>
            )}
          </div>
        </div>

        {/* Contact Options */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <a href={`tel:${contactInfo.phone.replace(/\s+/g, '')}`} className="block">
            <Card hoverEffect={true} className="p-5 text-center cursor-pointer border-2 border-transparent hover:border-brand-orange h-full">
              <div className="w-12 h-12 bg-brand-orange/10 rounded-full flex items-center justify-center mx-auto mb-3">
                <Phone className="w-6 h-6 text-brand-orange" />
              </div>
              <h2 className="font-bold text-ink text-sm">Call Helpline</h2>
              <p className="text-xs text-body mt-1">{contactInfo.phone}</p>
              <p className="text-[11px] text-muted mt-2">{contactInfo.hours}</p>
            </Card>
          </a>

          <a
            href={`https://wa.me/${cleanWhatsapp}?text=Hi%20Property%20Spot%20Homes%20Support,%20I%20need%20assistance.`}
            target="_blank"
            rel="noopener noreferrer"
            className="block"
          >
            <Card hoverEffect={true} className="p-5 text-center cursor-pointer border-2 border-transparent hover:border-brand-orange h-full">
              <div className="w-12 h-12 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-3">
                <MessageSquare className="w-6 h-6 text-emerald-600" />
              </div>
              <h2 className="font-bold text-ink text-sm">WhatsApp Support</h2>
              <p className="text-xs text-body mt-1">Chat with us instantly</p>
              <p className="text-[11px] text-muted mt-2">Fast advisory desk response</p>
            </Card>
          </a>

          <a href={`mailto:${contactInfo.email}`} className="block">
            <Card hoverEffect={true} className="p-5 text-center cursor-pointer border-2 border-transparent hover:border-brand-orange h-full">
              <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-3">
                <Mail className="w-6 h-6 text-blue-600" />
              </div>
              <h2 className="font-bold text-ink text-sm">Email Support</h2>
              <p className="text-xs text-body mt-1 break-all">{contactInfo.email}</p>
              <p className="text-[11px] text-muted mt-2">Response within 24h</p>
            </Card>
          </a>
        </div>

        <Card hoverEffect={false} className="p-4 flex items-start gap-3 text-xs text-body">
          <MapPin className="w-4 h-4 text-brand-orange shrink-0 mt-0.5" />
          <div>
            <span className="font-semibold text-ink">Midtown Office:</span> {contactInfo.address}{' '}
            <span className="text-muted">· MahaRERA: {OFFICIAL_RERA_NUMBER}</span>
          </div>
        </Card>

        {/* Submit Support Ticket Form */}
        <Card hoverEffect={false} className="p-6 sm:p-8">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2 bg-brand-orange/10 rounded-lg">
              <LifeBuoy className="w-5 h-5 text-brand-orange" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-ink">Submit a Support Ticket</h2>
              <p className="text-xs text-body">
                Describe your question or issue and our team will review it promptly.
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Your Name"
                placeholder="Full Name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
              />
              <Input
                label="Your Email"
                type="email"
                placeholder="you@example.com"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                required
              />
            </div>

            <Input
              label="Subject"
              placeholder="e.g., Need RERA documents, site visit assistance, or account help"
              value={form.subject}
              onChange={(e) => setForm({ ...form, subject: e.target.value })}
              required
            />

            <Textarea
              label="Description"
              placeholder="Please describe your question or issue in detail..."
              rows={4}
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
              required
            />

            <div className="pt-2 flex justify-end">
              <Button variant="primary" type="submit" isLoading={isSubmitting}>
                <Send className="w-4 h-4 mr-2" />
                Submit Ticket
              </Button>
            </div>
          </form>
        </Card>

        {/* User's Tracked Tickets */}
        <Card hoverEffect={false} className="p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-lg font-bold text-ink">My Support Tickets</h2>
              <p className="text-xs text-muted">Track status updates on your submitted tickets</p>
            </div>
            {isLoggedIn && (
              <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-surface border border-border text-ink">
                {tickets.length} Total
              </span>
            )}
          </div>

          {isLoading ? (
            <div className="p-10 text-center text-muted text-sm">Loading support tickets...</div>
          ) : !isLoggedIn ? (
            <div className="p-8 text-center bg-surface rounded-xl border border-dashed border-border space-y-3">
              <Lock className="w-8 h-8 text-muted/60 mx-auto" />
              <p className="text-sm font-semibold text-ink">Sign in to view your past ticket statuses</p>
              <p className="text-xs text-muted max-w-md mx-auto">
                Guests can submit tickets or reach our support desk directly above at{' '}
                <span className="font-medium text-ink">{contactInfo.email}</span>.
              </p>
              <div className="pt-1">
                <Link
                  href="/?auth=login&redirect=/support"
                  className={buttonVariants({ variant: 'primary', size: 'sm' })}
                >
                  Sign In to Track Tickets
                </Link>
              </div>
            </div>
          ) : tickets.length === 0 ? (
            <div className="p-10 text-center bg-surface rounded-xl border border-dashed border-border text-sm text-muted">
              No support tickets submitted yet.
            </div>
          ) : (
            <div className="space-y-4">
              {tickets.map((ticket) => {
                const badge = STATUS_BADGE_MAP[ticket.status] || STATUS_BADGE_MAP.open;
                return (
                  <div key={ticket.id} className="p-4 rounded-xl border border-border bg-surface/50 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="font-bold text-ink text-base">{ticket.subject}</h3>
                      <span
                        className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${badge.classes}`}
                      >
                        {badge.icon}
                        {badge.label}
                      </span>
                    </div>
                    <p className="text-sm text-body bg-white p-3 rounded-lg border border-border/70 whitespace-pre-line">
                      {ticket.message}
                    </p>
                    <p className="text-xs text-muted">
                      Submitted on{' '}
                      {new Date(ticket.created_at).toLocaleString('en-IN', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
