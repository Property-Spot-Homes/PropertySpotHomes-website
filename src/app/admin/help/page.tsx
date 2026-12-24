'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Search,
  Book,
  MessageSquare,
  Settings,
  Shield,
  Building2,
  MapPin,
  Users,
  Sparkles,
  ChevronDown,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { searchAdminGuide, type AdminGuideSection } from '@/lib/data/admin-guide';

const ICON_MAP: Record<AdminGuideSection['iconKey'], React.ComponentType<{ className?: string }>> = {
  book: Book,
  building: Building2,
  message: MessageSquare,
  map: MapPin,
  users: Users,
  shield: Shield,
  settings: Settings,
  sparkles: Sparkles,
};

export default function AdminHelpPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedArticleId, setExpandedArticleId] = useState<string | null>('dashboard-metrics');

  const filteredSections = searchAdminGuide(searchTerm);

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-20">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-ink">Admin Operations Guide</h1>
          <p className="text-body text-sm mt-1">
            Accurate step-by-step documentation for every section of the Property Spot Homes Admin Dashboard.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full bg-brand-orange/10 text-brand-orange shrink-0">
          <Sparkles className="w-3.5 h-3.5" />
          Synced with Property Brain Copilot
        </span>
      </div>

      {/* Copilot Quick Reference Card */}
      <Card hoverEffect={false} className="p-5 bg-ink text-[#F8F6F2] border-gray-800">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-base font-bold text-[#F8F6F2] flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-brand-orange" />
              Ask or Command Property Brain Copilot
            </h2>
            <p className="text-xs text-[#E7E3DC] leading-relaxed">
              Open the sparkle icon in the bottom-right corner to ask live DB questions or request direct updates such as:{' '}
              <span className="font-mono text-[#F8F6F2]">
                &quot;Hide user AI chatbot&quot;
              </span>
              ,{' '}
              <span className="font-mono text-[#F8F6F2]">
                &quot;Change support email to support@propertyspothomes.com&quot;
              </span>
              ,{' '}
              <span className="font-mono text-[#F8F6F2]">
                &quot;Mark ticket ... as resolved&quot;
              </span>
              , or{' '}
              <span className="font-mono text-[#F8F6F2]">
                &quot;Publish project DEEP SKY&quot;
              </span>
              .
            </p>
          </div>
        </div>
      </Card>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted" />
        <input
          type="text"
          placeholder="Search admin workflows, RERA, map coordinates, enquiries, tickets, settings..."
          className="w-full pl-12 pr-4 py-3.5 bg-white border border-border rounded-xl text-sm text-ink focus:outline-none focus:border-brand-orange focus:ring-2 focus:ring-brand-orange/20 transition-colors shadow-sm"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      {/* Expandable Guide Sections */}
      {filteredSections.length === 0 ? (
        <Card hoverEffect={false} className="p-10 text-center">
          <p className="text-sm font-semibold text-ink">No guide articles matched &quot;{searchTerm}&quot;</p>
          <p className="text-xs text-muted mt-1">
            Try searching for projects, maps, leads, tickets, insights, blog, or ask Property Brain Copilot directly.
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-5">
          {filteredSections.map((section) => {
            const Icon = ICON_MAP[section.iconKey] || Book;
            return (
              <Card key={section.id} hoverEffect={false} className="p-5 sm:p-6">
                <div className="flex items-center gap-3 mb-4">
                  <div className={`p-2 rounded-lg ${section.colorClass}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <h2 className="text-lg font-bold text-ink">{section.category}</h2>
                </div>

                <div className="divide-y divide-border rounded-xl border border-border overflow-hidden">
                  {section.articles.map((article) => {
                    const isOpen = expandedArticleId === article.id || searchTerm.trim().length > 0;
                    return (
                      <div key={article.id} className="bg-white">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedArticleId(expandedArticleId === article.id ? null : article.id)
                          }
                          aria-expanded={isOpen}
                          className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-surface/60 transition-colors"
                        >
                          <div>
                            <h3 className="text-sm font-bold text-ink">{article.title}</h3>
                            <p className="text-xs text-muted mt-0.5">{article.summary}</p>
                          </div>
                          <ChevronDown
                            className={`w-4 h-4 text-muted shrink-0 transition-transform ${
                              isOpen ? 'rotate-180 text-brand-orange' : ''
                            }`}
                          />
                        </button>

                        {isOpen && (
                          <div className="px-4 pb-4 pt-2 border-t border-border/60 bg-surface/40 space-y-3">
                            <ol className="space-y-2">
                              {article.steps.map((step, idx) => (
                                <li key={idx} className="flex items-start gap-2.5 text-xs sm:text-sm text-body leading-relaxed">
                                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                                  <span>{step}</span>
                                </li>
                              ))}
                            </ol>

                            {article.notes && (
                              <div className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                                <strong>Note:</strong> {article.notes}
                              </div>
                            )}

                            <div className="pt-1">
                              <Link
                                href={article.adminRoute}
                                className="inline-flex items-center gap-1.5 text-xs font-bold text-brand-orange hover:underline"
                              >
                                <span>{article.adminRouteLabel}</span>
                                <ArrowRight className="w-3.5 h-3.5" />
                              </Link>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
