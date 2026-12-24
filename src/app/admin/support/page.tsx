'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  LifeBuoy,
  Mail,
  Clock,
  CheckCircle,
  AlertCircle,
  Trash2,
  XCircle,
  Search,
  RefreshCw,
  ExternalLink,
} from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';
import { getGlobalSettings } from '@/lib/api/global-settings';
import { OFFICIAL_SUPPORT_EMAIL } from '@/lib/constants/company';
import {
  getSupportTickets,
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
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | TicketStatus>('all');
  const [supportEmail, setSupportEmail] = useState(OFFICIAL_SUPPORT_EMAIL);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [ticketsData, settings] = await Promise.all([
        getSupportTickets(),
        getGlobalSettings(),
      ]);
      setTickets(ticketsData);
      if (settings?.support_email?.trim()) {
        setSupportEmail(settings.support_email.trim());
      }
    } catch (err) {
      console.error('Failed to load support tickets:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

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

  const filteredTickets = tickets.filter((ticket) => {
    if (statusFilter !== 'all' && ticket.status !== statusFilter) return false;
    const q = searchTerm.trim().toLowerCase();
    if (!q) return true;
    return (
      ticket.name.toLowerCase().includes(q) ||
      ticket.email.toLowerCase().includes(q) ||
      ticket.subject.toLowerCase().includes(q) ||
      ticket.message.toLowerCase().includes(q)
    );
  });

  const openCount = tickets.filter((t) => t.status === 'open').length;
  const inProgressCount = tickets.filter((t) => t.status === 'in_progress').length;
  const resolvedCount = tickets.filter((t) => t.status === 'resolved' || t.status === 'closed').length;

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-20">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-ink">Support Tickets Queue</h1>
          <p className="text-body text-sm mt-1">
            View, prioritize, and update customer support tickets submitted by users. Support desk:{' '}
            <a href={`mailto:${supportEmail}`} className="font-semibold text-brand-orange hover:underline">
              {supportEmail}
            </a>
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Link
            href="/support"
            target="_blank"
            className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-lg border border-border bg-white text-ink hover:bg-surface transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            View User Support Page
          </Link>
          <Button type="button" variant="outline" size="sm" onClick={loadData} disabled={isLoading}>
            <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${isLoading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        <Card hoverEffect={false} className="p-4">
          <p className="text-xs font-semibold text-muted uppercase">Total Tickets</p>
          <p className="text-2xl font-bold text-ink mt-1">{tickets.length}</p>
        </Card>
        <Card hoverEffect={false} className="p-4">
          <p className="text-xs font-semibold text-amber-700 uppercase">Open</p>
          <p className="text-2xl font-bold text-ink mt-1">{openCount}</p>
        </Card>
        <Card hoverEffect={false} className="p-4">
          <p className="text-xs font-semibold text-blue-700 uppercase">In Progress</p>
          <p className="text-2xl font-bold text-ink mt-1">{inProgressCount}</p>
        </Card>
        <Card hoverEffect={false} className="p-4">
          <p className="text-xs font-semibold text-emerald-700 uppercase">Resolved / Closed</p>
          <p className="text-2xl font-bold text-ink mt-1">{resolvedCount}</p>
        </Card>
      </div>

      {/* Search & Status Filters */}
      <Card hoverEffect={false} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by customer name, email, subject, or message..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full h-10 pl-9 pr-4 rounded-lg border border-border bg-surface text-sm text-ink focus:outline-none focus:border-brand-orange focus:bg-white transition-colors"
          />
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {(['all', 'open', 'in_progress', 'resolved', 'closed'] as const).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                statusFilter === status
                  ? 'bg-brand-orange text-white shadow-sm'
                  : 'bg-surface text-body hover:text-ink border border-border'
              }`}
            >
              {status === 'all' ? 'All' : STATUS_BADGE_MAP[status].label}
            </button>
          ))}
        </div>
      </Card>

      {/* Support Tickets Viewer */}
      <Card hoverEffect={false} className="p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <LifeBuoy className="w-5 h-5 text-brand-orange" />
            <h2 className="text-lg font-bold text-ink">Submitted Tickets</h2>
          </div>
          <span className="text-xs text-muted font-medium">
            Showing {filteredTickets.length} of {tickets.length}
          </span>
        </div>

        {isLoading ? (
          <div className="p-10 text-center text-muted text-sm">Loading tickets from Supabase...</div>
        ) : filteredTickets.length === 0 ? (
          <div className="p-10 text-center bg-surface rounded-lg border border-border text-sm text-muted">
            {tickets.length === 0
              ? 'No customer support tickets submitted yet.'
              : 'No tickets match your current search or filter.'}
          </div>
        ) : (
          <div className="space-y-4">
            {filteredTickets.map((ticket) => {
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

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <a
                        href={`mailto:${ticket.email}?subject=${encodeURIComponent(`Re: ${ticket.subject}`)}`}
                        className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1.5 rounded-md border border-border bg-white text-ink hover:border-brand-orange hover:text-brand-orange transition-colors"
                      >
                        <Mail className="w-3.5 h-3.5" />
                        Reply
                      </a>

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
