'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  HelpCircle,
  LifeBuoy,
  Phone,
  Mail,
  MessageCircle,
  MapPin,
  Search,
  ChevronRight,
  Clock,
  CheckCircle2,
  AlertCircle,
  XCircle,
  Send,
  ExternalLink,
} from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button, buttonVariants } from '@/components/ui/Button';
import { Input, Textarea } from '@/components/ui/Input';
import { useToast } from '@/components/ui/Toast';
import {
  createSupportTicket,
  getUserSupportTickets,
  type SupportTicket,
  type TicketStatus,
} from '@/lib/api/support-tickets';
import { getVisibleFaqs, type FaqItem } from '@/lib/api/faqs';
import { getGlobalSettings } from '@/lib/api/global-settings';
import {
  OFFICIAL_OFFICE_ADDRESS,
  OFFICIAL_RERA_NUMBER,
  OFFICIAL_SUPPORT_EMAIL,
  OFFICIAL_SUPPORT_PHONE,
} from '@/lib/constants/company';

interface UserHelpAndSupportTabProps {
  userName: string;
  userEmail: string;
  initialTickets: SupportTicket[];
  onTicketCreated: (ticket: SupportTicket) => void;
}

const TICKET_STATUS_META: Record<
  TicketStatus,
  { label: string; classes: string; icon: React.ReactNode }
> = {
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
    icon: <CheckCircle2 className="w-3 h-3" />,
  },
  closed: {
    label: 'Closed',
    classes: 'bg-gray-100 text-gray-700 border-gray-200',
    icon: <XCircle className="w-3 h-3" />,
  },
};

export function UserHelpAndSupportTab({
  userName,
  userEmail,
  initialTickets,
  onTicketCreated,
}: UserHelpAndSupportTabProps) {
  const { toast } = useToast();
  const [tickets, setTickets] = useState<SupportTicket[]>(initialTickets);
  const [faqs, setFaqs] = useState<FaqItem[]>([]);
  const [faqQuery, setFaqQuery] = useState('');
  const [expandedFaqId, setExpandedFaqId] = useState<string | null>(null);

  const [contactPhone, setContactPhone] = useState(OFFICIAL_SUPPORT_PHONE);
  const [contactEmail, setContactEmail] = useState(OFFICIAL_SUPPORT_EMAIL);
  const [officeAddress, setOfficeAddress] = useState(OFFICIAL_OFFICE_ADDRESS);

  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    setTickets(initialTickets);
  }, [initialTickets]);

  useEffect(() => {
    let mounted = true;
    Promise.all([getVisibleFaqs(), getGlobalSettings()])
      .then(([faqRows, settings]) => {
        if (!mounted) return;
        setFaqs(faqRows.slice(0, 12));
        if (settings.contact_phone?.trim()) setContactPhone(settings.contact_phone.trim());
        if (settings.support_email?.trim()) setContactEmail(settings.support_email.trim());
        if (settings.office_address?.trim()) setOfficeAddress(settings.office_address.trim());
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  const filteredFaqs = faqs.filter((faq) => {
    const q = faqQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      faq.question.toLowerCase().includes(q) ||
      faq.answer.toLowerCase().includes(q) ||
      (faq.category ?? '').toLowerCase().includes(q)
    );
  });

  const handleSubmitTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userEmail) {
      toast({
        title: 'Account Email Missing',
        description: 'Please contact support directly by phone or WhatsApp.',
        type: 'error',
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await createSupportTicket({
        name: userName || userEmail.split('@')[0] || 'Customer',
        email: userEmail,
        subject: subject.trim(),
        message: message.trim(),
      });

      if (!res.success || !res.data) {
        toast({
          title: 'Could Not Submit Ticket',
          description: res.error || 'Please verify the details and try again.',
          type: 'error',
        });
        return;
      }

      const freshTickets = await getUserSupportTickets();
      setTickets(freshTickets.length > 0 ? freshTickets : [res.data, ...tickets]);
      onTicketCreated(res.data);
      setSubject('');
      setMessage('');
      toast({
        title: 'Support Request Submitted',
        description: 'Our team has received your request and will respond shortly.',
        type: 'success',
      });
    } catch (err: any) {
      toast({
        title: 'Submission Error',
        description: err?.message || 'Unexpected error submitting support request.',
        type: 'error',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const whatsappDigits = contactPhone.replace(/[^0-9]/g, '');

  return (
    <div className="space-y-6">
      {/* Direct Support Channels */}
      <Card hoverEffect={false} className="p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
          <div>
            <h2 className="text-lg font-bold text-ink flex items-center gap-2">
              <LifeBuoy className="w-5 h-5 text-brand-orange" />
              Contact Support
            </h2>
            <p className="text-xs text-muted mt-0.5">
              Speak directly with our advisory team or raise a tracked support request below.
            </p>
          </div>
          <Link
            href="/help"
            className={buttonVariants({ variant: 'outline', size: 'sm' })}
          >
            <HelpCircle className="w-4 h-4 mr-1.5" />
            Full Help Center
            <ExternalLink className="w-3.5 h-3.5 ml-1.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <a
            href={`tel:${contactPhone.replace(/\s+/g, '')}`}
            className="flex items-center gap-3 p-4 rounded-xl border border-border bg-surface/60 hover:border-brand-orange/40 hover:bg-white transition-colors"
          >
            <div className="w-10 h-10 rounded-full bg-brand-orange/10 text-brand-orange flex items-center justify-center shrink-0">
              <Phone className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-muted uppercase">Call Support</p>
              <p className="text-sm font-bold text-ink truncate">{contactPhone}</p>
            </div>
          </a>

          <a
            href={`https://wa.me/${whatsappDigits}`}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-3 p-4 rounded-xl border border-border bg-emerald-50/40 hover:border-emerald-300 hover:bg-emerald-50/70 transition-colors"
          >
            <div className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
              <MessageCircle className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-emerald-700 uppercase">WhatsApp</p>
              <p className="text-sm font-bold text-ink truncate">Chat with Support</p>
            </div>
          </a>

          <a
            href={`mailto:${contactEmail}`}
            className="flex items-center gap-3 p-4 rounded-xl border border-border bg-surface/60 hover:border-brand-purple/40 hover:bg-white transition-colors"
          >
            <div className="w-10 h-10 rounded-full bg-brand-purple/10 text-brand-purple flex items-center justify-center shrink-0">
              <Mail className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-muted uppercase">Email Desk</p>
              <p className="text-sm font-bold text-ink truncate">{contactEmail}</p>
            </div>
          </a>
        </div>

        <div className="mt-4 flex items-start gap-2.5 text-xs text-body bg-surface px-4 py-3 rounded-xl border border-border/60">
          <MapPin className="w-4 h-4 text-brand-orange shrink-0 mt-0.5" />
          <div>
            <span className="font-semibold text-ink">Midtown Office:</span> {officeAddress}{' '}
            <span className="text-muted">· MahaRERA: {OFFICIAL_RERA_NUMBER}</span>
          </div>
        </div>
      </Card>

      {/* Support Ticket Form + My Tickets */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <Card hoverEffect={false} className="p-6">
          <h3 className="text-base font-bold text-ink mb-1">Raise a Support Ticket</h3>
          <p className="text-xs text-muted mb-5">
            Need help with a site visit, saved listing, documentation, or your account?
          </p>

          <form onSubmit={handleSubmitTicket} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-surface px-3.5 py-2.5 rounded-lg border border-border/60">
              <div>
                <span className="text-muted block">Name</span>
                <span className="font-semibold text-ink">{userName || 'User'}</span>
              </div>
              <div className="min-w-0">
                <span className="text-muted block">Email</span>
                <span className="font-semibold text-ink truncate block">{userEmail}</span>
              </div>
            </div>

            <Input
              label="Subject"
              placeholder="e.g., Need RERA documents or site visit reschedule"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              required
            />

            <Textarea
              label="How can we help?"
              placeholder="Share the property name, enquiry details, or issue you are facing..."
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              required
            />

            <Button type="submit" variant="primary" isLoading={isSubmitting} className="w-full">
              <Send className="w-4 h-4 mr-2" />
              Submit Support Request
            </Button>
          </form>
        </Card>

        <Card hoverEffect={false} className="p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-ink">My Support Tickets</h3>
              <p className="text-xs text-muted">Track replies and status updates</p>
            </div>
            <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-surface border border-border text-ink">
              {tickets.length}
            </span>
          </div>

          {tickets.length === 0 ? (
            <div className="py-10 px-4 text-center rounded-xl border border-dashed border-border bg-surface/60">
              <LifeBuoy className="w-10 h-10 text-muted/60 mx-auto mb-2" />
              <p className="text-sm font-semibold text-ink">No support tickets yet</p>
              <p className="text-xs text-muted mt-1">
                Submit a request using the form and track its progress right here.
              </p>
            </div>
          ) : (
            <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
              {tickets.map((ticket) => {
                const statusMeta = TICKET_STATUS_META[ticket.status];
                return (
                  <div
                    key={ticket.id}
                    className="p-4 rounded-xl border border-border bg-surface/40 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="font-semibold text-sm text-ink">{ticket.subject}</h4>
                      <span
                        className={`inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full border shrink-0 ${statusMeta.classes}`}
                      >
                        {statusMeta.icon}
                        {statusMeta.label}
                      </span>
                    </div>
                    <p className="text-xs text-body whitespace-pre-wrap leading-relaxed">
                      {ticket.message}
                    </p>
                    <p className="text-[11px] text-muted">
                      Submitted{' '}
                      {new Date(ticket.created_at).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>

      {/* Help Center Quick Answers */}
      <Card hoverEffect={false} className="p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="text-base font-bold text-ink flex items-center gap-2">
              <HelpCircle className="w-5 h-5 text-brand-purple" />
              Help Center & Frequently Asked Questions
            </h3>
            <p className="text-xs text-muted mt-0.5">
              Quick answers on MahaRERA verification, site visits, home loans, and buying guidance.
            </p>
          </div>
          <Link href="/help" className="text-xs font-semibold text-brand-orange hover:underline inline-flex items-center gap-1 shrink-0">
            Browse all FAQs <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="relative mb-4">
          <Search className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search buyer questions (e.g. RERA, loan, site visit, brokerage)..."
            value={faqQuery}
            onChange={(e) => setFaqQuery(e.target.value)}
            className="w-full h-10 pl-10 pr-4 rounded-xl border border-border bg-surface text-sm text-ink focus:outline-none focus:border-brand-orange focus:bg-white transition-colors"
          />
        </div>

        <div className="divide-y divide-border rounded-xl border border-border overflow-hidden">
          {filteredFaqs.slice(0, 6).map((faq) => {
            const isOpen = expandedFaqId === faq.id;
            return (
              <div key={faq.id} className="bg-white">
                <button
                  type="button"
                  onClick={() => setExpandedFaqId(isOpen ? null : faq.id)}
                  className="w-full px-4 py-3 text-left flex items-center justify-between gap-3 hover:bg-surface/60 transition-colors"
                >
                  <span className="text-sm font-semibold text-ink">{faq.question}</span>
                  <ChevronRight
                    className={`w-4 h-4 text-muted shrink-0 transition-transform ${
                      isOpen ? 'rotate-90 text-brand-orange' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-4 pb-4 pt-1 text-xs text-body leading-relaxed border-t border-border/50 bg-surface/30">
                    {faq.answer}
                  </div>
                )}
              </div>
            );
          })}
          {filteredFaqs.length === 0 && (
            <div className="p-6 text-center text-xs text-muted bg-white">
              No matching FAQs found. Submit a support ticket above or visit the{' '}
              <Link href="/help" className="text-brand-orange font-semibold hover:underline">
                full Help Center
              </Link>
              .
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}
