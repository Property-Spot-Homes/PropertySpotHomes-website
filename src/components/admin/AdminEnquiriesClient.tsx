'use client';

import React, { useState, useCallback } from 'react';
import {
  Search,
  Download,
  Mail,
  Phone,
  ExternalLink,
  MessageSquare,
  X,
  Calendar,
  Building2,
  RefreshCw,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';
import { Enquiry } from '@/lib/types';
import { updateEnquiryStatus } from '@/lib/api/enquiries';
import Link from 'next/link';

type StatusTab = 'all' | 'new' | 'contracted' | 'site_visit_scheduled' | 'closed' | 'spam';

function isStaleServerActionError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err ?? '');
  return /Failed to find Server Action|was not found on the server/i.test(msg);
}

interface AdminEnquiriesClientProps {
  initialEnquiries: Enquiry[];
}

export function AdminEnquiriesClient({ initialEnquiries }: AdminEnquiriesClientProps) {
  const router = useRouter();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusTab>('all');
  const [enquiries, setEnquiries] = useState<Enquiry[]>(initialEnquiries);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedEnquiry, setSelectedEnquiry] = useState<Enquiry | null>(null);
  const { toast } = useToast();

  const loadEnquiries = useCallback(async () => {
    setIsLoading(true);
    try {
      const response = await fetch('/api/admin/enquiries?pageSize=150&sortBy=created_at-desc', {
        cache: 'no-store',
      });
      if (!response.ok) {
        if (response.status === 401 || response.status === 403) {
          window.location.reload();
          return;
        }
        throw new Error(`HTTP ${response.status}`);
      }
      const res = (await response.json()) as { enquiries?: Enquiry[] };
      setEnquiries(res.enquiries ?? []);
      router.refresh();
    } catch (err: any) {
      if (isStaleServerActionError(err)) {
        window.location.reload();
        return;
      }
      toast({
        title: 'Failed to load leads',
        description: err.message || 'Could not fetch enquiries from database.',
        type: 'error',
      });
    } finally {
      setIsLoading(false);
    }
  }, [router, toast]);

  const handleStatusChange = async (id: string, newStatus: Enquiry['status']) => {
    const prevEnquiries = [...enquiries];
    setEnquiries((prev) => prev.map((e) => (e.id === id ? { ...e, status: newStatus } : e)));
    if (selectedEnquiry && selectedEnquiry.id === id) {
      setSelectedEnquiry((prev) => (prev ? { ...prev, status: newStatus } : null));
    }

    try {
      const result = await updateEnquiryStatus(id, newStatus);
      if (!result.success) {
        setEnquiries(prevEnquiries);
        toast({
          title: 'Status Update Failed',
          description: result.error || 'Could not update status in database.',
          type: 'error',
        });
      } else {
        toast({
          title: 'Status Updated',
          description: `Lead status changed to ${newStatus === 'contracted' ? 'Contacted' : newStatus.replace(/_/g, ' ')}.`,
          type: 'success',
        });
      }
    } catch (err: any) {
      setEnquiries(prevEnquiries);
      if (isStaleServerActionError(err)) {
        window.location.reload();
        return;
      }
      toast({
        title: 'Status Update Failed',
        description: err?.message || 'Could not update status in database.',
        type: 'error',
      });
    }
  };

  const counts = {
    all: enquiries.length,
    new: enquiries.filter((e) => e.status === 'new').length,
    contracted: enquiries.filter((e) => e.status === 'contracted').length,
    site_visit_scheduled: enquiries.filter((e) => e.status === 'site_visit_scheduled').length,
    closed: enquiries.filter((e) => e.status === 'closed').length,
    spam: enquiries.filter((e) => e.status === 'spam').length,
  };

  const filteredEnquiries = enquiries.filter((e) => {
    if (statusFilter !== 'all' && e.status !== statusFilter) {
      return false;
    }

    if (!searchTerm.trim()) return true;
    const term = searchTerm.toLowerCase();
    return (
      e.name?.toLowerCase().includes(term) ||
      e.mobile?.includes(term) ||
      e.email?.toLowerCase().includes(term) ||
      e.property_title?.toLowerCase().includes(term) ||
      e.configuration?.toLowerCase().includes(term) ||
      e.message?.toLowerCase().includes(term)
    );
  });

  const handleExport = () => {
    if (filteredEnquiries.length === 0) {
      toast({
        title: 'No Data to Export',
        description: 'There are no enquiries matching the current filter.',
        type: 'info',
      });
      return;
    }

    try {
      const headers = ['Lead ID', 'Name', 'Mobile', 'Email', 'Property / Source', 'Configuration', 'Status', 'Date', 'Message'];
      const rows = filteredEnquiries.map((e) => [
        `"${e.id}"`,
        `"${e.name.replace(/"/g, '""')}"`,
        `"${e.mobile}"`,
        `"${(e.email || '').replace(/"/g, '""')}"`,
        `"${(e.property_title || (e.project_id ? `Project (${e.project_id})` : e.property_id ? `Property (${e.property_id})` : 'General Contact')).replace(/"/g, '""')}"`,
        `"${(e.configuration || '').replace(/"/g, '""')}"`,
        `"${e.status === 'contracted' ? 'Contacted' : e.status}"`,
        `"${new Date(e.created_at).toLocaleString()}"`,
        `"${(e.message || '').replace(/"/g, '""')}"`,
      ]);

      const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.setAttribute('href', url);
      link.setAttribute('download', `property-spot-leads-${new Date().toISOString().split('T')[0]}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      toast({
        title: 'Export Complete',
        description: `Exported ${filteredEnquiries.length} leads to CSV.`,
        type: 'success',
      });
    } catch {
      toast({
        title: 'Export Failed',
        description: 'Could not generate CSV file.',
        type: 'error',
      });
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'new':
        return 'bg-amber-50 border-amber-300 text-amber-700';
      case 'contracted':
        return 'bg-blue-50 border-blue-300 text-blue-700';
      case 'site_visit_scheduled':
        return 'bg-purple-50 border-purple-300 text-purple-700';
      case 'closed':
        return 'bg-emerald-50 border-emerald-300 text-emerald-700';
      case 'spam':
        return 'bg-gray-100 border-gray-300 text-gray-600';
      default:
        return 'bg-gray-50 border-gray-200 text-gray-700';
    }
  };

  const statusOptions: { value: Enquiry['status']; label: string }[] = [
    { value: 'new', label: 'New Lead' },
    { value: 'contracted', label: 'Contacted' },
    { value: 'site_visit_scheduled', label: 'Site Visit' },
    { value: 'closed', label: 'Closed' },
    { value: 'spam', label: 'Spam' },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-ink">Enquiries CRM</h1>
          <p className="text-body text-sm mt-1">Real-time leads from property pages and contact forms</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={loadEnquiries} disabled={isLoading}>
            <RefreshCw className={`w-4 h-4 mr-1.5 ${isLoading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Button variant="outline" size="sm" onClick={handleExport}>
            <Download className="w-4 h-4 mr-1.5" />
            Export CSV
          </Button>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 border-b border-border text-sm">
        <button
          onClick={() => setStatusFilter('all')}
          className={`px-3.5 py-2 font-medium rounded-lg whitespace-nowrap transition-colors flex items-center gap-2 ${
            statusFilter === 'all'
              ? 'bg-ink text-white font-semibold'
              : 'text-body hover:text-ink hover:bg-surface'
          }`}
        >
          <span>All Leads</span>
          <span className={`text-xs px-1.5 py-0.5 rounded-full ${statusFilter === 'all' ? 'bg-white/20 text-white' : 'bg-surface border border-border text-body'}`}>
            {counts.all}
          </span>
        </button>

        <button
          onClick={() => setStatusFilter('new')}
          className={`px-3.5 py-2 font-medium rounded-lg whitespace-nowrap transition-colors flex items-center gap-2 ${
            statusFilter === 'new'
              ? 'bg-amber-600 text-white font-semibold'
              : 'text-body hover:text-ink hover:bg-surface'
          }`}
        >
          <span>New</span>
          <span className={`text-xs px-1.5 py-0.5 rounded-full ${statusFilter === 'new' ? 'bg-white/20 text-white' : 'bg-amber-100 text-amber-700'}`}>
            {counts.new}
          </span>
        </button>

        <button
          onClick={() => setStatusFilter('contracted')}
          className={`px-3.5 py-2 font-medium rounded-lg whitespace-nowrap transition-colors flex items-center gap-2 ${
            statusFilter === 'contracted'
              ? 'bg-blue-600 text-white font-semibold'
              : 'text-body hover:text-ink hover:bg-surface'
          }`}
        >
          <span>Contacted</span>
          <span className={`text-xs px-1.5 py-0.5 rounded-full ${statusFilter === 'contracted' ? 'bg-white/20 text-white' : 'bg-blue-100 text-blue-700'}`}>
            {counts.contracted}
          </span>
        </button>

        <button
          onClick={() => setStatusFilter('site_visit_scheduled')}
          className={`px-3.5 py-2 font-medium rounded-lg whitespace-nowrap transition-colors flex items-center gap-2 ${
            statusFilter === 'site_visit_scheduled'
              ? 'bg-purple-600 text-white font-semibold'
              : 'text-body hover:text-ink hover:bg-surface'
          }`}
        >
          <span>Site Visits</span>
          <span className={`text-xs px-1.5 py-0.5 rounded-full ${statusFilter === 'site_visit_scheduled' ? 'bg-white/20 text-white' : 'bg-purple-100 text-purple-700'}`}>
            {counts.site_visit_scheduled}
          </span>
        </button>

        <button
          onClick={() => setStatusFilter('closed')}
          className={`px-3.5 py-2 font-medium rounded-lg whitespace-nowrap transition-colors flex items-center gap-2 ${
            statusFilter === 'closed'
              ? 'bg-emerald-600 text-white font-semibold'
              : 'text-body hover:text-ink hover:bg-surface'
          }`}
        >
          <span>Closed</span>
          <span className={`text-xs px-1.5 py-0.5 rounded-full ${statusFilter === 'closed' ? 'bg-white/20 text-white' : 'bg-emerald-100 text-emerald-700'}`}>
            {counts.closed}
          </span>
        </button>

        <button
          onClick={() => setStatusFilter('spam')}
          className={`px-3.5 py-2 font-medium rounded-lg whitespace-nowrap transition-colors flex items-center gap-2 ${
            statusFilter === 'spam'
              ? 'bg-gray-600 text-white font-semibold'
              : 'text-body hover:text-ink hover:bg-surface'
          }`}
        >
          <span>Spam</span>
          <span className={`text-xs px-1.5 py-0.5 rounded-full ${statusFilter === 'spam' ? 'bg-white/20 text-white' : 'bg-gray-200 text-gray-700'}`}>
            {counts.spam}
          </span>
        </button>
      </div>

      {/* Toolbar Search */}
      <div className="flex flex-col sm:flex-row justify-between items-center gap-4 bg-white p-4 rounded-lg border border-border">
        <div className="relative w-full sm:w-96">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted" />
          <input
            type="text"
            placeholder="Search by name, phone, email, or property..."
            className="w-full pl-9 pr-4 py-2 bg-surface border border-transparent rounded-md text-sm focus:outline-none focus:border-brand-orange focus:bg-white transition-colors"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="text-xs text-muted font-medium">
          Showing {filteredEnquiries.length} of {enquiries.length} leads
        </div>
      </div>

      {/* Data Table */}
      <div className="bg-white rounded-lg border border-border overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-surface text-ink font-semibold border-b border-border">
              <tr>
                <th className="px-6 py-4">Customer Details</th>
                <th className="px-6 py-4">Contact</th>
                <th className="px-6 py-4">Source & Property</th>
                <th className="px-6 py-4">Date</th>
                <th className="px-6 py-4">Status Pipeline</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="px-6 py-16 text-center">
                    <div className="flex flex-col items-center justify-center">
                      <RefreshCw className="w-8 h-8 text-brand-orange animate-spin mb-3" />
                      <p className="text-ink font-semibold">Loading leads from Supabase...</p>
                    </div>
                  </td>
                </tr>
              ) : filteredEnquiries.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-16 text-center">
                    <div className="flex flex-col items-center justify-center">
                      <div className="w-16 h-16 bg-surface rounded-full flex items-center justify-center mb-4">
                        <Mail className="w-8 h-8 text-muted" />
                      </div>
                      <p className="text-ink font-semibold">No enquiries found</p>
                      <p className="text-body text-sm mt-1">
                        {searchTerm ? 'Try adjusting your search criteria.' : 'No leads submitted in this category yet.'}
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredEnquiries.map((enquiry) => (
                  <tr key={enquiry.id} className="border-b border-border hover:bg-surface/50 transition-colors">
                    <td className="px-6 py-4 font-medium text-ink">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-brand-orange/10 text-brand-orange flex items-center justify-center font-bold text-xs shrink-0">
                          {enquiry.name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <p className="font-semibold text-ink">{enquiry.name}</p>
                          {enquiry.message && (
                            <p className="text-xs text-body font-normal line-clamp-1 max-w-xs mt-0.5" title={enquiry.message}>
                              &quot;{enquiry.message}&quot;
                            </p>
                          )}
                        </div>
                      </div>
                    </td>

                    <td className="px-6 py-4">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 text-body group">
                          <Phone className="w-3.5 h-3.5 text-muted" />
                          <span className="font-mono text-xs">{enquiry.mobile || 'N/A'}</span>
                          {enquiry.mobile && (
                            <a
                              href={`https://wa.me/${enquiry.mobile.replace(/[^0-9]/g, '')}`}
                              target="_blank"
                              rel="noreferrer"
                              title="Message on WhatsApp"
                              className="opacity-0 group-hover:opacity-100 transition-opacity bg-green-50 text-green-600 p-1 rounded hover:bg-green-100"
                            >
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>
                        {enquiry.email && (
                          <div className="flex items-center gap-2 text-body text-xs">
                            <Mail className="w-3.5 h-3.5 text-muted" />
                            <span className="truncate max-w-[180px]">{enquiry.email}</span>
                          </div>
                        )}
                      </div>
                    </td>

                    <td className="px-6 py-4">
                      <div className="space-y-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="capitalize inline-block bg-surface px-2 py-0.5 rounded text-xs border border-border font-medium">
                            {enquiry.project_id && !enquiry.property_id
                              ? 'Project Page'
                              : enquiry.property_id
                              ? 'Property Page'
                              : 'General Contact'}
                          </span>
                          {enquiry.configuration && (
                            <span className="inline-block bg-brand-orange/10 text-brand-orange px-2 py-0.5 rounded text-xs font-semibold">
                              {enquiry.configuration}
                            </span>
                          )}
                        </div>
                        {enquiry.property_title && (
                          <p className="text-xs text-brand-orange font-medium max-w-[220px] truncate" title={enquiry.property_title}>
                            {enquiry.property_title}
                          </p>
                        )}
                      </div>
                    </td>

                    <td className="px-6 py-4 whitespace-nowrap text-body text-xs">
                      {new Date(enquiry.created_at).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </td>

                    <td className="px-6 py-4 whitespace-nowrap">
                      <select
                        value={enquiry.status}
                        onChange={(e) => handleStatusChange(enquiry.id, e.target.value as Enquiry['status'])}
                        className={`text-xs font-bold px-2.5 py-1.5 rounded-lg border focus:outline-none focus:ring-2 focus:ring-brand-orange/20 cursor-pointer ${getStatusColor(
                          enquiry.status
                        )}`}
                      >
                        {statusOptions.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </td>

                    <td className="px-6 py-4 whitespace-nowrap text-right">
                      <Button variant="outline" size="sm" onClick={() => setSelectedEnquiry(enquiry)}>
                        View Details
                      </Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Lead Detail View Modal */}
      {selectedEnquiry && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white rounded-2xl max-w-lg w-full border border-border shadow-2xl overflow-hidden animate-scale-in">
            {/* Modal Header */}
            <div className="p-6 border-b border-border flex items-center justify-between bg-surface">
              <div>
                <h3 className="font-bold text-lg text-ink">Lead Details</h3>
                <p className="text-xs text-muted">ID: {selectedEnquiry.id}</p>
              </div>
              <button
                onClick={() => setSelectedEnquiry(null)}
                className="w-8 h-8 rounded-full hover:bg-gray-200 flex items-center justify-center text-muted hover:text-ink transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
              {/* Customer summary */}
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-brand-orange/10 text-brand-orange flex items-center justify-center font-bold text-base">
                  {selectedEnquiry.name.charAt(0).toUpperCase()}
                </div>
                <div>
                  <h4 className="font-bold text-ink text-base">{selectedEnquiry.name}</h4>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-xs text-muted flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" />
                      {new Date(selectedEnquiry.created_at).toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>
              </div>

              {/* Status Selector */}
              <div className="p-3 bg-surface rounded-xl border border-border flex items-center justify-between">
                <span className="text-xs font-semibold text-ink">Pipeline Status</span>
                <select
                  value={selectedEnquiry.status}
                  onChange={(e) => handleStatusChange(selectedEnquiry.id, e.target.value as Enquiry['status'])}
                  className={`text-xs font-bold px-3 py-1.5 rounded-lg border focus:outline-none focus:ring-2 focus:ring-brand-orange/20 cursor-pointer ${getStatusColor(
                    selectedEnquiry.status
                  )}`}
                >
                  {statusOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Contact actions */}
              <div className="grid grid-cols-2 gap-3">
                <a
                  href={`https://wa.me/${selectedEnquiry.mobile.replace(/[^0-9]/g, '')}`}
                  target="_blank"
                  rel="noreferrer"
                  className="p-3 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-700 text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
                >
                  <MessageSquare className="w-4 h-4" />
                  <span>WhatsApp Chat</span>
                </a>
                <a
                  href={`tel:${selectedEnquiry.mobile}`}
                  className="p-3 rounded-xl bg-blue-50 hover:bg-blue-100 border border-blue-200 text-blue-700 text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
                >
                  <Phone className="w-4 h-4" />
                  <span>Direct Call</span>
                </a>
              </div>

              {/* Property / Project Details if linked */}
              {(selectedEnquiry.property_title || selectedEnquiry.configuration || selectedEnquiry.project_id) && (
                <div className="p-4 rounded-xl border border-border bg-surface/50 space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-brand-orange uppercase tracking-wider">
                    <Building2 className="w-4 h-4" />
                    <span>Associated Listing</span>
                  </div>
                  {selectedEnquiry.property_title && (
                    <p className="font-semibold text-ink text-sm">{selectedEnquiry.property_title}</p>
                  )}
                  {selectedEnquiry.configuration && (
                    <p className="text-xs text-ink">
                      Requested Configuration:{' '}
                      <span className="inline-block bg-brand-orange/10 text-brand-orange px-2 py-0.5 rounded font-semibold">
                        {selectedEnquiry.configuration}
                      </span>
                    </p>
                  )}
                  {selectedEnquiry.property?.slug && (
                    <Link
                      href={`/property/${selectedEnquiry.property.slug}`}
                      target="_blank"
                      className="inline-flex items-center gap-1 text-xs text-brand-orange hover:underline font-semibold"
                    >
                      <span>View property listing</span>
                      <ExternalLink className="w-3 h-3" />
                    </Link>
                  )}
                </div>
              )}

              {/* Customer Message */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-ink uppercase tracking-wider">Customer Message</label>
                <div className="p-4 rounded-xl bg-surface border border-border text-sm text-body leading-relaxed whitespace-pre-wrap">
                  {selectedEnquiry.message || 'No additional message provided.'}
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-border bg-surface flex justify-end">
              <Button variant="outline" size="sm" onClick={() => setSelectedEnquiry(null)}>
                Close
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
