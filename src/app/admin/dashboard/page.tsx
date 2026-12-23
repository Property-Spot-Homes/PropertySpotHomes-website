import React from 'react';
import Link from 'next/link';
import {
  Building2,
  FolderKanban,
  MessageSquare,
  Briefcase,
  ArrowUpRight,
  Plus,
  MapPin,
  Heart,
  Clock,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { getProperties } from '@/lib/api/properties';
import { getEnquiryStats, getEnquiries } from '@/lib/api/enquiries';
import { getLocalities } from '@/lib/api/localities';
import { getAdminJobApplications } from '@/lib/api/careers';
import { createAdminClient } from '@/utils/supabase/admin';
import type { Property } from '@/lib/types';

export const dynamic = 'force-dynamic';

function formatShortDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return iso;
  }
}

const ENQUIRY_STATUS_STYLE: Record<string, { label: string; badgeClass: string }> = {
  new: { label: 'New', badgeClass: 'bg-blue-50 text-blue-700 border-blue-200' },
  contracted: { label: 'Contacted', badgeClass: 'bg-amber-50 text-amber-700 border-amber-200' },
  site_visit_scheduled: {
    label: 'Site Visit',
    badgeClass: 'bg-purple-50 text-purple-700 border-purple-200',
  },
  closed: { label: 'Closed', badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  spam: { label: 'Spam', badgeClass: 'bg-slate-100 text-slate-500 border-slate-200' },
};

export default async function AdminDashboardPage() {
  const [
    propsRes,
    enquiryStats,
    recentEnquiriesRes,
    localities,
    jobAppsRes,
  ] = await Promise.all([
    getProperties({ status: 'all', pageSize: 500 }),
    getEnquiryStats(),
    getEnquiries({ page: 1, pageSize: 6 }),
    getLocalities({ includePropertyCounts: true }),
    getAdminJobApplications(),
  ]);

  let publishedProjectsCount = 0;
  let totalProjectsCount = 0;
  let developersCount = 0;
  const savedCountByPropertyId = new Map<string, number>();

  try {
    const admin = createAdminClient();
    const [projectsRes, developersRes, savedRes] = await Promise.all([
      admin.from('projects').select('id, status'),
      admin.from('developers').select('id', { count: 'exact', head: true }),
      admin.from('saved_properties').select('property_id'),
    ]);

    if (projectsRes.data) {
      totalProjectsCount = projectsRes.data.length;
      publishedProjectsCount = projectsRes.data.filter((p) => p.status === 'published').length;
    }
    developersCount = developersRes.count ?? 0;

    for (const row of savedRes.data ?? []) {
      if (!row.property_id) continue;
      savedCountByPropertyId.set(
        row.property_id,
        (savedCountByPropertyId.get(row.property_id) ?? 0) + 1
      );
    }
  } catch (err) {
    console.warn('[AdminDashboardPage] Optional aggregate query failed:', err);
  }

  const allProps = propsRes.properties;
  const publishedPropsCount = allProps.filter((p) => p.status === 'published').length;
  const draftOrOtherPropsCount = allProps.length - publishedPropsCount;

  const jobApplications = jobAppsRes.applications;
  const newJobAppsCount = jobApplications.filter((a) => a.status === 'new').length;
  const shortlistedJobAppsCount = jobApplications.filter((a) => a.status === 'shortlisted').length;

  const propById = new Map<string, Property>();
  for (const prop of allProps) {
    propById.set(prop.id, prop);
  }

  const mostSavedProperties = Array.from(savedCountByPropertyId.entries())
    .map(([propertyId, saveCount]) => {
      const property = propById.get(propertyId);
      return property ? { property, saveCount } : null;
    })
    .filter((entry): entry is { property: Property; saveCount: number } => entry !== null)
    .sort((a, b) => b.saveCount - a.saveCount)
    .slice(0, 5);

  const localitiesWithListings = [...localities]
    .sort(
      (a, b) =>
        (b.published_property_count ?? b.listing_count ?? 0) -
        (a.published_property_count ?? a.listing_count ?? 0)
    )
    .slice(0, 6);

  const activeLocalitiesCount = localities.filter(
    (l) => (l.published_property_count ?? l.listing_count ?? 0) > 0
  ).length;

  const statCards = [
    {
      title: 'Live Properties',
      value: publishedPropsCount,
      subtitle: `${allProps.length} total · ${draftOrOtherPropsCount} draft/archived`,
      href: '/admin/properties',
      icon: Building2,
      iconClass: 'bg-brand-primary/10 text-brand-primary',
    },
    {
      title: 'Active Projects',
      value: publishedProjectsCount,
      subtitle: `${totalProjectsCount} total projects · ${developersCount} developers`,
      href: '/admin/projects',
      icon: FolderKanban,
      iconClass: 'bg-indigo-50 text-indigo-600',
    },
    {
      title: 'Enquiry Leads',
      value: enquiryStats.total,
      subtitle: `${enquiryStats.newLeads} new · ${enquiryStats.siteVisits} site visits · ${enquiryStats.closed} closed`,
      href: '/admin/enquiries',
      icon: MessageSquare,
      iconClass: 'bg-emerald-50 text-emerald-600',
    },
    {
      title: 'Job Applications',
      value: jobApplications.length,
      subtitle: `${newJobAppsCount} new · ${shortlistedJobAppsCount} shortlisted`,
      href: '/admin/pages/careers',
      icon: Briefcase,
      iconClass: 'bg-amber-50 text-amber-600',
    },
  ];

  return (
    <div className="space-y-8 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            Admin Overview
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Live database metrics across properties, projects, enquiries, and localities.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/admin/properties/new"
            className="inline-flex items-center gap-2 rounded-xl bg-brand-primary px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-brand-primary/90 transition-colors"
          >
            <Plus className="w-4 h-4" />
            Add Property
          </Link>
          <Link
            href="/admin/projects/new"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
          >
            <FolderKanban className="w-4 h-4 text-brand-primary" />
            Add Project
          </Link>
        </div>
      </div>

      {/* Live KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.title}
              href={card.href}
              className="group rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm hover:border-brand-primary/30 hover:shadow-md transition-all"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    {card.title}
                  </p>
                  <p className="text-3xl font-extrabold text-slate-900 mt-2">
                    {card.value.toLocaleString('en-IN')}
                  </p>
                </div>
                <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${card.iconClass}`}>
                  <Icon className="w-5 h-5" />
                </div>
              </div>
              <div className="mt-4 flex items-center justify-between text-xs text-slate-500 pt-3 border-t border-slate-100">
                <span className="truncate">{card.subtitle}</span>
                <ArrowUpRight className="w-4 h-4 shrink-0 text-slate-400 group-hover:text-brand-primary transition-colors" />
              </div>
            </Link>
          );
        })}
      </div>

      {/* Recent Enquiries + Saved Properties */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Enquiries */}
        <div className="lg:col-span-2 rounded-2xl border border-slate-200/80 bg-white shadow-sm overflow-hidden">
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
            <div>
              <h2 className="text-base font-bold text-slate-900">Recent Enquiries</h2>
              <p className="text-xs text-slate-500">
                Latest leads submitted via property pages & contact forms
              </p>
            </div>
            <Link
              href="/admin/enquiries"
              className="text-xs font-semibold text-brand-primary hover:underline inline-flex items-center gap-1"
            >
              Manage CRM <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {recentEnquiriesRes.enquiries.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              No enquiries have been submitted yet.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentEnquiriesRes.enquiries.map((enq) => {
                const statusInfo = ENQUIRY_STATUS_STYLE[enq.status] ?? {
                  label: enq.status,
                  badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
                };
                return (
                  <div
                    key={enq.id}
                    className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2.5 flex-wrap">
                        <p className="text-sm font-semibold text-slate-900 truncate">{enq.name}</p>
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold border ${statusInfo.badgeClass}`}
                        >
                          {statusInfo.label}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5 truncate">
                        {enq.mobile}
                        {enq.property_title ? ` · ${enq.property_title}` : ' · General Enquiry'}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 text-xs text-slate-400 shrink-0">
                      <Clock className="w-3.5 h-3.5" />
                      <span>{formatShortDate(enq.created_at)}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Most Saved Properties */}
        <div className="rounded-2xl border border-slate-200/80 bg-white shadow-sm overflow-hidden">
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
            <div>
              <h2 className="text-base font-bold text-slate-900">Most Saved Homes</h2>
              <p className="text-xs text-slate-500">Live user shortlist counts</p>
            </div>
            <Heart className="w-4 h-4 text-rose-500" />
          </div>

          {mostSavedProperties.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              No properties have been shortlisted by visitors yet.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {mostSavedProperties.map(({ property, saveCount }) => (
                <Link
                  key={property.id}
                  href={`/admin/properties/${property.id}`}
                  className="px-6 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 truncate">
                      {property.title}
                    </p>
                    <p className="text-xs text-slate-500 truncate">
                      {property.locality_name || 'MMR'} · {property.price_display}
                    </p>
                  </div>
                  <span className="shrink-0 inline-flex items-center gap-1 rounded-full bg-rose-50 border border-rose-200 px-2.5 py-1 text-xs font-semibold text-rose-700">
                    <Heart className="w-3 h-3 fill-rose-500 text-rose-500" />
                    {saveCount}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Live Localities Coverage + Enquiry Pipeline Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-2xl border border-slate-200/80 bg-white shadow-sm overflow-hidden">
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
            <div>
              <h2 className="text-base font-bold text-slate-900">Top Localities by Live Inventory</h2>
              <p className="text-xs text-slate-500">
                {activeLocalitiesCount} of {localities.length} localities currently have published listings
              </p>
            </div>
            <Link
              href="/admin/localities"
              className="text-xs font-semibold text-brand-primary hover:underline inline-flex items-center gap-1"
            >
              Manage Localities <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="divide-y divide-slate-100">
            {localitiesWithListings.map((loc) => {
              const liveCount = loc.published_property_count ?? loc.listing_count ?? 0;
              return (
                <div
                  key={loc.id}
                  className="px-6 py-3.5 flex items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-slate-100 flex items-center justify-center text-slate-500 shrink-0">
                      <MapPin className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate">{loc.name}</p>
                      <p className="text-xs text-slate-500 truncate">{loc.region}</p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-bold text-slate-900">
                      {liveCount} {liveCount === 1 ? 'Listing' : 'Listings'}
                    </p>
                    <p className="text-xs text-slate-500">
                      {loc.avg_price_sqft > 0
                        ? `₹ ${loc.avg_price_sqft.toLocaleString('en-IN')}/sq.ft avg`
                        : 'No sale avg yet'}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* CRM Lead Breakdown */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm flex flex-col justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900">Lead Pipeline Summary</h2>
            <p className="text-xs text-slate-500 mt-0.5">Real-time status breakdown</p>

            <div className="mt-5 space-y-3">
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-600 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-blue-500" /> New Enquiries
                </span>
                <span className="font-bold text-slate-900">{enquiryStats.newLeads}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-600 flex items-center gap-2">
                  <Clock className="w-4 h-4 text-amber-500" /> Contacted
                </span>
                <span className="font-bold text-slate-900">{enquiryStats.contracted}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-600 flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-purple-500" /> Site Visits Scheduled
                </span>
                <span className="font-bold text-slate-900">{enquiryStats.siteVisits}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-600 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" /> Closed
                </span>
                <span className="font-bold text-slate-900">{enquiryStats.closed}</span>
              </div>
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between text-xs">
            <Link
              href="/admin/pages/insights"
              className="font-semibold text-brand-primary hover:underline"
            >
              Price Insights Controls →
            </Link>
            <Link
              href="/admin/pages/homepage"
              className="font-semibold text-slate-600 hover:text-slate-900"
            >
              Edit Homepage →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
