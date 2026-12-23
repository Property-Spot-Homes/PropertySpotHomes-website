'use client';

import React, { useState, useEffect } from 'react';
import {
  LifeBuoy,
  Mail,
  Phone,
  MessageSquare,
  Clock,
  CheckCircle,
  AlertCircle,
  Trash2,
  XCircle,
} from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input, Select, Textarea } from '@/components/ui/Input';
import { useToast } from '@/components/ui/Toast';
import { createClient } from '@/utils/supabase/client';
import { getGlobalSettings } from '@/lib/api/global-settings';
import {
  getSupportTickets,
  createSupportTicket,
  updateSupportTicket,
  deleteSupportTicket,
  type SupportTicket,
  type TicketStatus,
  type TicketPriority,
} from '@/lib/api/support-tickets';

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

export default function AdminSupportPage() {
  const { toast } = useToast();
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [contactInfo, setContactInfo] = useState({
    phone: '+91 7219765947',
    whatsapp: '+917219765947',
    email: 'support@propertyspothomes.com',
  });

  const [form, setForm] = useState({
    name: '',
    email: '',
    subject: '',
    priority: 'normal' as TicketPriority,
    message: '',
  });

  const loadData = async () => {
    setIsLoading(true);
    try {
      const supabase = createClient();
      const [ticketsData, { data: authData }, settings] = await Promise.all([
        getSupportTickets(),
        supabase.auth.getUser(),
        getGlobalSettings(),
      ]);

      setTickets(ticketsData);

      if (authData?.user) {
        setForm((prev) => ({
          ...prev,
          name:
            prev.name ||
            (authData.user.user_metadata?.full_name as string) ||
            authData.user.email?.split('@')[0] ||
            'Admin',
          email: prev.email || authData.user.email || '',
        }));
      }

      if (settings && Object.keys(settings).length > 0) {
        setContactInfo({
          phone: settings.contact_phone || '+91 7219765947',
          whatsapp: settings.whatsapp_number || '+917219765947',
          email: settings.contact_email || 'support@propertyspothomes.com',
        });
      }
    } catch (err) {
      console.error('Failed to load support data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    const res = await createSupportTicket({
      name: form.name,
      email: form.email,
      subject: form.subject,
      priority: form.priority,
      message: form.message,
    });

    setIsSubmitting(false);

    if (res.success && res.data) {
      setTickets((prev) => [res.data!, ...prev]);
      setForm((prev) => ({
        ...prev,
        subject: '',
        priority: 'normal',
        message: '',
      }));
      toast({
        title: 'Ticket Submitted',
        description: 'Your support ticket has been saved to Supabase.',
        type: 'success',
      });
    } else {
      toast({
        title: 'Submission Failed',
        description: res.error || 'Could not submit support ticket.',
        type: 'error',
      });
    }
  };

  const handleStatusChange = async (id: string, status: TicketStatus) => {
    setTickets((prev) => prev.map((t) => (t.id === id ? { ...t, status } : t)));
    const res = await updateSupportTicket(id, { status });
    if (res.success) {
      toast({ title: 'Status Updated', description: `Ticket marked as ${status.replace('_', ' ')}.`, type: 'success' });
    } else {
      await loadData();
      toast({ title: 'Update Failed', description: res.error || 'Could not update ticket.', type: 'error' });
    }
  };

  const handlePriorityChange = async (id: string, priority: TicketPriority) => {
    setTickets((prev) => prev.map((t) => (t.id === id ? { ...t, priority } : t)));
    const res = await updateSupportTicket(id, { priority });
    if (res.success) {
      toast({ title: 'Priority Updated', description: `Priority set to ${priority}.`, type: 'success' });
    } else {
      await loadData();
      toast({ title: 'Update Failed', description: res.error || 'Could not update priority.', type: 'error' });
    }
  };

  const handleDelete = async (id: string) => {
    const res = await deleteSupportTicket(id);
    if (res.success) {
      setTickets((prev) => prev.filter((t) => t.id !== id));
      toast({ title: 'Ticket Deleted', description: 'Support ticket removed.', type: 'success' });
    } else {
      toast({ title: 'Delete Failed', description: res.error || 'Could not delete ticket.', type: 'error' });
    }
  };

  const cleanWhatsapp = contactInfo.whatsapp.replace(/[^0-9]/g, '');

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-20">
      <div>
        <h1 className="text-2xl font-bold text-ink">Contact Support &amp; Tickets</h1>
        <p className="text-body text-sm mt-1">Submit technical requests and manage portal support tickets</p>
      </div>

      {/* Contact Options */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <a href={`tel:${contactInfo.phone.replace(/\s+/g, '')}`} className="block">
          <Card hoverEffect={true} className="p-5 text-center cursor-pointer border-2 border-transparent hover:border-brand-orange h-full">
            <div className="w-12 h-12 bg-brand-orange/10 rounded-full flex items-center justify-center mx-auto mb-3">
              <Phone className="w-6 h-6 text-brand-orange" />
            </div>
            <h3 className="font-bold text-ink text-sm">Call Helpline</h3>
            <p className="text-xs text-body mt-1">{contactInfo.phone}</p>
            <p className="text-[10px] text-muted mt-2">Mon-Sat 10am-7pm IST</p>
          </Card>
        </a>

        <a
          href={`https://wa.me/${cleanWhatsapp}?text=Hi%20Property%20Spot%20Support,%20I%20need%20assistance%20with%20the%20portal.`}
          target="_blank"
          rel="noopener noreferrer"
          className="block"
        >
          <Card hoverEffect={true} className="p-5 text-center cursor-pointer border-2 border-transparent hover:border-brand-orange h-full">
            <div className="w-12 h-12 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-3">
              <MessageSquare className="w-6 h-6 text-emerald-600" />
            </div>
            <h3 className="font-bold text-ink text-sm">WhatsApp Support</h3>
            <p className="text-xs text-body mt-1">Chat with us instantly</p>
            <p className="text-[10px] text-muted mt-2">Average reply: 15 min</p>
          </Card>
        </a>

        <a href={`mailto:${contactInfo.email}`} className="block">
          <Card hoverEffect={true} className="p-5 text-center cursor-pointer border-2 border-transparent hover:border-brand-orange h-full">
            <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-3">
              <Mail className="w-6 h-6 text-blue-600" />
            </div>
            <h3 className="font-bold text-ink text-sm">Email</h3>
            <p className="text-xs text-body mt-1">{contactInfo.email}</p>
            <p className="text-[10px] text-muted mt-2">Response within 24h</p>
          </Card>
        </a>
      </div>

      {/* Submit Ticket Form */}
      <Card hoverEffect={false} className="p-6 sm:p-8">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-2 bg-brand-orange/10 rounded-lg">
            <LifeBuoy className="w-5 h-5 text-brand-orange" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-ink">Submit a Ticket</h2>
            <p className="text-xs text-body">Describe your issue and track progress in the queue below</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Your Name"
              placeholder="Admin Name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
            />
            <Input
              label="Your Email"
              type="email"
              placeholder="admin@propertyspothomes.com"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <Input
                label="Subject"
                placeholder="Brief summary of your issue"
                value={form.subject}
                onChange={(e) => setForm({ ...form, subject: e.target.value })}
                required
              />
            </div>
            <Select
              label="Priority"
              value={form.priority}
              onChange={(e) => setForm({ ...form, priority: e.target.value as TicketPriority })}
              options={[
                { label: 'Low', value: 'low' },
                { label: 'Normal', value: 'normal' },
                { label: 'High', value: 'high' },
                { label: 'Urgent', value: 'urgent' },
              ]}
            />
          </div>

          <Textarea
            label="Description"
            placeholder="Please describe your issue in detail..."
            rows={4}
            value={form.message}
            onChange={(e) => setForm({ ...form, message: e.target.value })}
            required
          />

          <div className="pt-2 flex justify-end">
            <Button variant="primary" type="submit" isLoading={isSubmitting}>
              Submit Ticket
            </Button>
          </div>
        </form>
      </Card>

      {/* Support Tickets Management Queue */}
      <Card hoverEffect={false} className="p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-ink">Support Tickets Queue</h2>
          <span className="text-xs text-muted font-medium">
            {tickets.filter((t) => t.status === 'open' || t.status === 'in_progress').length} Active • {tickets.length} Total
          </span>
        </div>

        {isLoading ? (
          <div className="p-10 text-center text-muted text-sm">Loading tickets from Supabase...</div>
        ) : tickets.length === 0 ? (
          <div className="p-10 text-center bg-surface rounded-lg border border-border text-sm text-muted">
            No support tickets submitted yet.
          </div>
        ) : (
          <div className="space-y-4">
            {tickets.map((ticket) => {
              const badge = STATUS_BADGE_MAP[ticket.status] || STATUS_BADGE_MAP.open;
              return (
                <div key={ticket.id} className="p-4 rounded-xl border border-border bg-surface/50 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${badge.classes}`}>
                          {badge.icon}
                          {badge.label}
                        </span>
                        <h3 className="font-bold text-ink text-base">{ticket.subject}</h3>
                      </div>
                      <p className="text-xs text-muted mt-1">
                        Submitted by <span className="font-medium text-ink">{ticket.name}</span> ({ticket.email}) on{' '}
                        {new Date(ticket.created_at).toLocaleString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <select
                        value={ticket.status}
                        onChange={(e) => handleStatusChange(ticket.id, e.target.value as TicketStatus)}
                        className="text-xs font-semibold bg-white border border-border rounded-md px-2.5 py-1.5 text-ink focus:outline-none focus:border-brand-orange"
                        aria-label="Ticket Status"
                      >
                        <option value="open">Open</option>
                        <option value="in_progress">In Progress</option>
                        <option value="resolved">Resolved</option>
                        <option value="closed">Closed</option>
                      </select>

                      <select
                        value={ticket.priority}
                        onChange={(e) => handlePriorityChange(ticket.id, e.target.value as TicketPriority)}
                        className="text-xs font-semibold bg-white border border-border rounded-md px-2.5 py-1.5 text-ink focus:outline-none focus:border-brand-orange"
                        aria-label="Ticket Priority"
                      >
                        <option value="low">Priority: Low</option>
                        <option value="normal">Priority: Normal</option>
                        <option value="high">Priority: High</option>
                        <option value="urgent">Priority: Urgent</option>
                      </select>

                      <button
                        type="button"
                        onClick={() => handleDelete(ticket.id)}
                        className="p-1.5 text-error hover:bg-error/10 rounded-md"
                        title="Delete Ticket"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <p className="text-sm text-body bg-white p-3 rounded-lg border border-border/70 whitespace-pre-line">
                    {ticket.message}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
}
