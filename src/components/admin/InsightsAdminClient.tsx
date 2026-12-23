'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Sliders,
  Layers,
  ListOrdered,
  ExternalLink,
  RotateCcw,
  Save,
  ArrowUp,
  ArrowDown,
  Eye,
  EyeOff,
  AlertTriangle,
  Check,
  Lightbulb,
} from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button, buttonVariants } from '@/components/ui/Button';
import { Input, Select, Textarea } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import {
  INSIGHTS_THRESHOLD_BOUNDS,
  INSIGHTS_TINT_PRESETS,
  type InsightsCardConfig,
  type InsightsSectionSettings,
  type InsightsTintKey,
} from '@/lib/utils/insights-config';
import {
  resetInsightsConfigToDefaults,
  updateInsightsCardsConfig,
  updateInsightsSectionSettings,
  updateInsightsTabsConfig,
  type AdminInsightTabGroup,
  type AdminInsightsWorkspaceData,
} from '@/lib/api/insights-config-admin';
import {
  saveInsightsProviderSettings,
  type InsightsDataSourceMode,
  type InsightsProviderSettings,
} from '@/lib/api/insights-provider';

interface InsightsAdminClientProps {
  initialData: AdminInsightsWorkspaceData;
}

type AdminTab = 'section' | 'tabs' | 'cards';

export function InsightsAdminClient({ initialData }: InsightsAdminClientProps) {
  const router = useRouter();
  const { toast } = useToast();

  const [activeTab, setActiveTab] = React.useState<AdminTab>('section');
  const [section, setSection] = React.useState<InsightsSectionSettings>(
    initialData.config.settings
  );
  const [tabGroups, setTabGroups] = React.useState<AdminInsightTabGroup[]>(
    initialData.tabGroups
  );
  const [cards, setCards] = React.useState<InsightsCardConfig[]>(
    initialData.config.cards
  );

  const [isSavingSection, setIsSavingSection] = React.useState(false);
  const [provider, setProvider] = React.useState<InsightsProviderSettings>(
    initialData.providerSettings
  );
  const [isSavingProvider, setIsSavingProvider] = React.useState(false);
  const [isSavingTabs, setIsSavingTabs] = React.useState(false);
  const [isSavingCards, setIsSavingCards] = React.useState(false);
  const [isResetModalOpen, setIsResetModalOpen] = React.useState(false);
  const [isResetting, setIsResetting] = React.useState(false);

  const handleSaveSection = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingSection(true);
    try {
      const res = await updateInsightsSectionSettings(section);
      if (res.success) {
        toast({
          title: 'Section Settings Saved',
          description: 'Homepage & Insights threshold configuration updated and revalidated.',
          type: 'success',
        });
        router.refresh();
      } else {
        toast({
          title: 'Save Failed',
          description: res.error || 'Could not update section settings.',
          type: 'error',
        });
      }
    } finally {
      setIsSavingSection(false);
    }
  };

  const handleSaveProvider = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingProvider(true);
    try {
      const res = await saveInsightsProviderSettings({
        mode: provider.mode,
        providerName: provider.providerName,
        endpointUrl: provider.endpointUrl,
      });
      if (res.success) {
        toast({
          title: 'Data Source Adapter Saved',
          description: 'Price Insights market feed configuration updated.',
          type: 'success',
        });
        router.refresh();
      } else {
        toast({
          title: 'Save Failed',
          description: res.error || 'Could not update market data source settings.',
          type: 'error',
        });
      }
    } finally {
      setIsSavingProvider(false);
    }
  };

  const moveTabGroup = (index: number, delta: -1 | 1) => {
    const nextIdx = index + delta;
    if (nextIdx < 0 || nextIdx >= tabGroups.length) return;
    setTabGroups((prev) => {
      const copy = [...prev];
      const [moved] = copy.splice(index, 1);
      copy.splice(nextIdx, 0, moved);
      return copy.map((item, i) => ({ ...item, sortOrder: (i + 1) * 10 }));
    });
  };

  const handleSaveTabs = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingTabs(true);
    try {
      const payload = tabGroups.map((g, idx) => ({
        groupSlug: g.groupSlug,
        displayLabel: g.displayLabel.trim(),
        isVisible: g.isVisible,
        sortOrder: (idx + 1) * 10,
      }));
      const res = await updateInsightsTabsConfig(payload);
      if (res.success) {
        toast({
          title: 'Corridor Tabs Updated',
          description: 'Locality tab visibility, labels, and order saved.',
          type: 'success',
        });
        router.refresh();
      } else {
        toast({
          title: 'Save Failed',
          description: res.error || 'Could not update locality tabs.',
          type: 'error',
        });
      }
    } finally {
      setIsSavingTabs(false);
    }
  };

  const moveCard = (index: number, delta: -1 | 1) => {
    const nextIdx = index + delta;
    if (nextIdx < 0 || nextIdx >= cards.length) return;
    setCards((prev) => {
      const copy = [...prev];
      const [moved] = copy.splice(index, 1);
      copy.splice(nextIdx, 0, moved);
      return copy.map((c, i) => ({ ...c, sortOrder: i + 1 }));
    });
  };

  const updateCardField = <K extends keyof InsightsCardConfig>(
    cardKey: InsightsCardConfig['cardKey'],
    field: K,
    value: InsightsCardConfig[K]
  ) => {
    setCards((prev) =>
      prev.map((c) => (c.cardKey === cardKey ? { ...c, [field]: value } : c))
    );
  };

  const handleSaveCards = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingCards(true);
    try {
      const normalized = cards.map((c, idx) => ({
        ...c,
        sortOrder: idx + 1,
      }));
      const res = await updateInsightsCardsConfig(normalized);
      if (res.success) {
        setCards(normalized);
        toast({
          title: 'Card Settings Saved',
          description: 'All 9 Price Insights cards updated and revalidated.',
          type: 'success',
        });
        router.refresh();
      } else {
        toast({
          title: 'Save Failed',
          description: res.error || 'Could not update card settings.',
          type: 'error',
        });
      }
    } finally {
      setIsSavingCards(false);
    }
  };

  const handleResetConfirm = async () => {
    setIsResetting(true);
    try {
      const res = await resetInsightsConfigToDefaults();
      if (res.success) {
        setIsResetModalOpen(false);
        toast({
          title: 'Defaults Restored',
          description: 'Insights section and card settings have been reset to defaults.',
          type: 'success',
        });
        window.location.reload();
      } else {
        toast({
          title: 'Reset Failed',
          description: res.error || 'Could not reset insights configuration.',
          type: 'error',
        });
      }
    } finally {
      setIsResetting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-5xl pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-muted uppercase tracking-wider mb-1">
            <Link href="/admin/pages" className="hover:text-brand-orange">Pages</Link>
            <span>/</span>
            <span>Property Price Insights</span>
          </div>
          <h1 className="text-2xl font-bold text-ink flex items-center gap-2">
            <Sliders className="w-6 h-6 text-brand-orange" />
            Homepage Insights Configuration
          </h1>
          <p className="text-body text-sm mt-1">
            Control the &quot;Property Price Insights in Mumbai &amp; MMR&quot; section, corridor tabs, card order, tints, and visibility thresholds.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Link
            href="/admin/pages/insights/data"
            className={buttonVariants({ variant: 'primary', size: 'sm' })}
          >
            Market Data &amp; Imports
          </Link>
          <Link
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className={buttonVariants({ variant: 'outline', size: 'sm' })}
          >
            <ExternalLink className="w-4 h-4 mr-1.5" />
            Preview
          </Link>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setIsResetModalOpen(true)}
            className="text-error border-error/30 hover:bg-error/5"
          >
            <RotateCcw className="w-4 h-4 mr-1.5" />
            Reset to Defaults
          </Button>
        </div>
      </div>

      {/* Integrity Notice */}
      <div className="rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs text-amber-950 flex items-start gap-2.5">
        <Lightbulb className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
        <p>
          Computed price metrics, listing distributions, and auto-generated insight sentences are always calculated live from verified records (and{' '}
          <code className="font-mono text-[11px]">is_sample</code> rows remain excluded in production). Admins control presentation, ordering, visibility, and callout display.
        </p>
      </div>

      {/* Navigation Tabs */}
      <div
        role="tablist"
        aria-label="Insights configuration sections"
        className="flex items-center gap-2 border-b border-border pb-3"
      >
        {(
          [
            { key: 'section', label: 'Section', icon: Sliders },
            { key: 'tabs', label: `Tabs (${tabGroups.length})`, icon: ListOrdered },
            { key: 'cards', label: `Cards (${cards.length})`, icon: Layers },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.key;
          return (
            <button
              key={item.key}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(item.key)}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
                isActive
                  ? 'bg-ink text-white shadow-sm'
                  : 'bg-white text-body border border-border hover:text-ink'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: SECTION */}
      {activeTab === 'section' && (
        <>
        <form onSubmit={handleSaveSection} className="space-y-6">
          <Card hoverEffect={false} className="p-6 space-y-5">
            <div className="flex items-center justify-between pb-4 border-b border-border">
              <div>
                <h2 className="text-lg font-bold text-ink">Section Visibility &amp; Copy</h2>
                <p className="text-xs text-muted mt-0.5">
                  Controls the entire Property Price Insights section on the homepage.
                </p>
              </div>
              <label className="inline-flex items-center gap-2 cursor-pointer text-sm font-semibold text-ink">
                <input
                  type="checkbox"
                  checked={section.isSectionEnabled}
                  onChange={(e) =>
                    setSection((prev) => ({ ...prev, isSectionEnabled: e.target.checked }))
                  }
                  className="w-4 h-4 rounded text-brand-orange focus:ring-brand-orange"
                />
                <span>{section.isSectionEnabled ? 'Visible on Homepage' : 'Hidden'}</span>
              </label>
            </div>

            <Input
              label="Section Heading"
              value={section.heading}
              onChange={(e) => setSection((prev) => ({ ...prev, heading: e.target.value }))}
              required
            />

            <Textarea
              label="Section Subtitle"
              rows={2}
              value={section.subtitle}
              onChange={(e) => setSection((prev) => ({ ...prev, subtitle: e.target.value }))}
              required
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Footer Link Text Template"
                value={section.footerLinkTemplate}
                onChange={(e) =>
                  setSection((prev) => ({ ...prev, footerLinkTemplate: e.target.value }))
                }
                placeholder="Property Price Insights in {locality}"
                required
              />

              <Select
                label="Default Active Locality Tab"
                value={section.defaultLocalitySlug || ''}
                onChange={(e) =>
                  setSection((prev) => ({
                    ...prev,
                    defaultLocalitySlug: e.target.value || null,
                  }))
                }
                options={[
                  { label: 'First visible corridor tab (Automatic)', value: '' },
                  ...tabGroups
                    .filter((g) => g.isVisible)
                    .map((g) => ({
                      label: `${g.displayLabel} (${g.groupSlug})`,
                      value: g.groupSlug,
                    })),
                ]}
              />
            </div>

            <Input
              label="Fallback Link Text (shown when fewer than min cards have data)"
              value={section.browseFallbackText}
              onChange={(e) =>
                setSection((prev) => ({ ...prev, browseFallbackText: e.target.value }))
              }
              required
            />
          </Card>

          <Card hoverEffect={false} className="p-6 space-y-4">
            <div>
              <h2 className="text-lg font-bold text-ink">SEO &amp; Minimum Data Thresholds</h2>
              <p className="text-xs text-muted mt-0.5">
                Enforced within safe bounds to prevent thin content or sparse charts in production.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <Input
                  label="Min Cards for Section"
                  type="number"
                  min={INSIGHTS_THRESHOLD_BOUNDS.minInsightsCardsForSection.min}
                  max={INSIGHTS_THRESHOLD_BOUNDS.minInsightsCardsForSection.max}
                  value={section.minInsightsCardsForSection}
                  onChange={(e) =>
                    setSection((prev) => ({
                      ...prev,
                      minInsightsCardsForSection: Number(e.target.value),
                    }))
                  }
                  required
                />
                <p className="text-[11px] text-muted mt-1">
                  Range: {INSIGHTS_THRESHOLD_BOUNDS.minInsightsCardsForSection.min}–
                  {INSIGHTS_THRESHOLD_BOUNDS.minInsightsCardsForSection.max} cards (default{' '}
                  {INSIGHTS_THRESHOLD_BOUNDS.minInsightsCardsForSection.default})
                </p>
              </div>

              <div>
                <Input
                  label="Min Published Listings to Index"
                  type="number"
                  min={INSIGHTS_THRESHOLD_BOUNDS.minPublishedListingsForIndex.min}
                  max={INSIGHTS_THRESHOLD_BOUNDS.minPublishedListingsForIndex.max}
                  value={section.minPublishedListingsForIndex}
                  onChange={(e) =>
                    setSection((prev) => ({
                      ...prev,
                      minPublishedListingsForIndex: Number(e.target.value),
                    }))
                  }
                  required
                />
                <p className="text-[11px] text-muted mt-1">
                  Range: {INSIGHTS_THRESHOLD_BOUNDS.minPublishedListingsForIndex.min}–
                  {INSIGHTS_THRESHOLD_BOUNDS.minPublishedListingsForIndex.max} listings (default{' '}
                  {INSIGHTS_THRESHOLD_BOUNDS.minPublishedListingsForIndex.default})
                </p>
              </div>

              <div>
                <Input
                  label="Min Localities for Heatmap"
                  type="number"
                  min={INSIGHTS_THRESHOLD_BOUNDS.minLocalitiesForHeatmap.min}
                  max={INSIGHTS_THRESHOLD_BOUNDS.minLocalitiesForHeatmap.max}
                  value={section.minLocalitiesForHeatmap}
                  onChange={(e) =>
                    setSection((prev) => ({
                      ...prev,
                      minLocalitiesForHeatmap: Number(e.target.value),
                    }))
                  }
                  required
                />
                <p className="text-[11px] text-muted mt-1">
                  Range: {INSIGHTS_THRESHOLD_BOUNDS.minLocalitiesForHeatmap.min}–
                  {INSIGHTS_THRESHOLD_BOUNDS.minLocalitiesForHeatmap.max} localities (default{' '}
                  {INSIGHTS_THRESHOLD_BOUNDS.minLocalitiesForHeatmap.default})
                </p>
              </div>
            </div>
          </Card>

          <div className="flex justify-end">
            <Button type="submit" variant="primary" isLoading={isSavingSection}>
              <Save className="w-4 h-4 mr-2" />
              Save Section Settings
            </Button>
          </div>
        </form>

        {/* Data Source Mode Card (CSV / Excel OR External API) */}
        <Card hoverEffect={false} className="p-6 space-y-4 mt-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
            <div>
              <h2 className="text-lg font-bold text-ink">Market Data Source Adapter (API Key or Excel/CSV)</h2>
              <p className="text-xs text-muted mt-0.5">
                Switch seamlessly once the client supplies either Excel/CSV market sheets or a third-party API key. Sample data stays strictly hidden on the public site.
              </p>
            </div>
            <Link
              href="/admin/pages/insights/data"
              className={buttonVariants({ variant: 'outline', size: 'sm' })}
            >
              Open CSV / Excel Importer
            </Link>
          </div>

          <form onSubmit={handleSaveProvider} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Select
                label="Active Market Data Source"
                value={provider.mode}
                onChange={(e) =>
                  setProvider((prev) => ({
                    ...prev,
                    mode: e.target.value as InsightsDataSourceMode,
                  }))
                }
                options={[
                  { label: 'Disabled / Live Inventory Only (Recommended Until Verified Feed)', value: 'disabled' },
                  { label: 'Excel / CSV File Imports (IGR & Ready Reckoner)', value: 'csv_excel' },
                  { label: 'External Market Data API (Server-Side Key)', value: 'external_api' },
                ]}
              />
              <Input
                label="Provider Label (Shown as Citation Source)"
                placeholder="e.g. Maharashtra IGR / Verified Partner API"
                value={provider.providerName}
                onChange={(e) =>
                  setProvider((prev) => ({ ...prev, providerName: e.target.value }))
                }
              />
            </div>

            {provider.mode === 'external_api' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-border/60">
                <Input
                  label="External API Endpoint URL"
                  type="url"
                  placeholder="https://api.example.com/v1/locality-rates"
                  value={provider.endpointUrl}
                  onChange={(e) =>
                    setProvider((prev) => ({ ...prev, endpointUrl: e.target.value }))
                  }
                />
                <div className="p-3 rounded-lg border border-border bg-surface/70 text-xs flex flex-col justify-center">
                  <span className="font-semibold text-ink">
                    Server Secret <code className="font-mono">INSIGHTS_API_KEY</code>:{' '}
                    <span className={provider.hasServerApiKey ? 'text-emerald-700' : 'text-amber-700'}>
                      {provider.hasServerApiKey ? 'Configured in Server Env' : 'Not Set Yet'}
                    </span>
                  </span>
                  <span className="text-muted mt-1">
                    Add <code className="font-mono">INSIGHTS_API_KEY</code> via server secrets / <code className="font-mono">.env.local</code> — never exposed to browser clients.
                  </span>
                </div>
              </div>
            )}

            <div className="flex justify-end">
              <Button type="submit" variant="outline" isLoading={isSavingProvider}>
                <Save className="w-4 h-4 mr-2" />
                Save Data Source Mode
              </Button>
            </div>
          </form>
        </Card>
        </>
      )}

      {/* TAB 2: TABS (LOCALITY GROUPS) */}
      {activeTab === 'tabs' && (
        <form onSubmit={handleSaveTabs} className="space-y-4">
          <Card hoverEffect={false} className="p-6 space-y-4">
            <div>
              <h2 className="text-lg font-bold text-ink">Corridor Locality Tabs</h2>
              <p className="text-xs text-muted mt-0.5">
                Reorder tabs (North to South or custom), toggle visibility, and customize display labels without breaking URL slugs.
              </p>
            </div>

            <div className="space-y-2.5">
              {tabGroups.map((group, idx) => (
                <div
                  key={group.groupSlug}
                  className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border p-3.5 transition-colors ${
                    group.isVisible
                      ? 'bg-white border-border'
                      : 'bg-gray-50 border-border/70 opacity-75'
                  }`}
                >
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <div className="flex flex-col gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => moveTabGroup(idx, -1)}
                        disabled={idx === 0}
                        aria-label={`Move ${group.displayLabel} tab up`}
                        className="p-1 rounded border border-border bg-surface hover:bg-gray-200 disabled:opacity-30 disabled:cursor-not-allowed"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveTabGroup(idx, 1)}
                        disabled={idx === tabGroups.length - 1}
                        aria-label={`Move ${group.displayLabel} tab down`}
                        className="p-1 rounded border border-border bg-surface hover:bg-gray-200 disabled:opacity-30 disabled:cursor-not-allowed"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="flex-1 min-w-0 space-y-1">
                      <Input
                        value={group.displayLabel}
                        onChange={(e) => {
                          const val = e.target.value;
                          setTabGroups((prev) =>
                            prev.map((item) =>
                              item.groupSlug === group.groupSlug
                                ? { ...item, displayLabel: val }
                                : item
                            )
                          );
                        }}
                        aria-label={`Display label for ${group.defaultLabel}`}
                        className="h-9 text-sm font-semibold"
                        required
                      />
                      <p className="text-[11px] text-muted truncate">
                        Slug: <code className="font-mono">/price-insights/{group.groupSlug}</code> &middot;{' '}
                        {group.region} &middot; {group.childNames.join(', ')}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setTabGroups((prev) =>
                        prev.map((item) =>
                          item.groupSlug === group.groupSlug
                            ? { ...item, isVisible: !item.isVisible }
                            : item
                        )
                      )
                    }
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold shrink-0 transition-colors ${
                      group.isVisible
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-gray-200 text-gray-600'
                    }`}
                  >
                    {group.isVisible ? (
                      <>
                        <Eye className="w-3.5 h-3.5" />
                        <span>Visible (#{idx + 1})</span>
                      </>
                    ) : (
                      <>
                        <EyeOff className="w-3.5 h-3.5" />
                        <span>Hidden</span>
                      </>
                    )}
                  </button>
                </div>
              ))}
            </div>
          </Card>

          <div className="flex justify-end">
            <Button type="submit" variant="primary" isLoading={isSavingTabs}>
              <Save className="w-4 h-4 mr-2" />
              Save Tab Order &amp; Labels
            </Button>
          </div>
        </form>
      )}

      {/* TAB 3: CARDS */}
      {activeTab === 'cards' && (
        <form onSubmit={handleSaveCards} className="space-y-4">
          <div className="space-y-4">
            {cards.map((card, idx) => {
              const tintPreset = INSIGHTS_TINT_PRESETS[card.tintKey] ?? INSIGHTS_TINT_PRESETS.peach;
              return (
                <Card key={card.cardKey} hoverEffect={false} className="p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-border/80">
                    <div className="flex items-center gap-2.5">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => moveCard(idx, -1)}
                          disabled={idx === 0}
                          aria-label={`Move ${card.title} card up`}
                          className="p-1.5 rounded border border-border bg-surface hover:bg-gray-200 disabled:opacity-30 disabled:cursor-not-allowed"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveCard(idx, 1)}
                          disabled={idx === cards.length - 1}
                          aria-label={`Move ${card.title} card down`}
                          className="p-1.5 rounded border border-border bg-surface hover:bg-gray-200 disabled:opacity-30 disabled:cursor-not-allowed"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <span className="inline-flex items-center rounded-md bg-surface border border-border px-2 py-0.5 text-xs font-bold text-muted">
                        #{idx + 1}
                      </span>
                      <span className="text-xs font-mono text-muted">{card.cardKey}</span>
                    </div>

                    <div className="flex items-center gap-4">
                      <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink cursor-pointer">
                        <input
                          type="checkbox"
                          checked={card.showInsightCallout}
                          onChange={(e) =>
                            updateCardField(card.cardKey, 'showInsightCallout', e.target.checked)
                          }
                          className="rounded text-brand-orange"
                        />
                        <span>Show Insight Callout</span>
                      </label>

                      <button
                        type="button"
                        onClick={() =>
                          updateCardField(card.cardKey, 'isEnabled', !card.isEnabled)
                        }
                        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                          card.isEnabled
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-gray-200 text-gray-600'
                        }`}
                      >
                        {card.isEnabled ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                        <span>{card.isEnabled ? 'Enabled' : 'Disabled'}</span>
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Input
                      label="Card Title"
                      value={card.title}
                      onChange={(e) => updateCardField(card.cardKey, 'title', e.target.value)}
                      required
                    />
                    <Input
                      label="Subtitle Template"
                      value={card.subtitleTemplate}
                      onChange={(e) =>
                        updateCardField(card.cardKey, 'subtitleTemplate', e.target.value)
                      }
                      placeholder="in {locality}"
                      required
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
                    <div className="space-y-1.5">
                      <span className="block text-xs font-semibold text-ink">
                        Header Tint ({tintPreset.label})
                      </span>
                      <div className="flex flex-wrap items-center gap-2">
                        {(Object.keys(INSIGHTS_TINT_PRESETS) as InsightsTintKey[]).map(
                          (tintKey) => {
                            const preset = INSIGHTS_TINT_PRESETS[tintKey];
                            const selected = card.tintKey === tintKey;
                            return (
                              <button
                                key={tintKey}
                                type="button"
                                onClick={() => updateCardField(card.cardKey, 'tintKey', tintKey)}
                                aria-label={`Select ${preset.label} tint for ${card.title}`}
                                aria-pressed={selected}
                                title={preset.label}
                                style={{ backgroundColor: preset.swatchHex }}
                                className={`w-7 h-7 rounded-full border flex items-center justify-center transition-transform ${
                                  selected
                                    ? 'border-ink ring-2 ring-brand-orange scale-110'
                                    : 'border-black/15 hover:scale-105'
                                }`}
                              >
                                {selected && <Check className="w-3.5 h-3.5 text-ink" />}
                              </button>
                            );
                          }
                        )}
                      </div>
                    </div>

                    <Input
                      label="Optional Footer Note"
                      placeholder="e.g. Updated quarterly from verified listings"
                      value={card.footerNote || ''}
                      onChange={(e) =>
                        updateCardField(card.cardKey, 'footerNote', e.target.value || null)
                      }
                    />
                  </div>
                </Card>
              );
            })}
          </div>

          <div className="flex justify-end sticky bottom-4 z-10">
            <div className="bg-white p-3 rounded-xl shadow-lg border border-border">
              <Button type="submit" variant="primary" isLoading={isSavingCards}>
                <Save className="w-4 h-4 mr-2" />
                Save Card Settings
              </Button>
            </div>
          </div>
        </form>
      )}

      {/* Reset Confirmation Modal */}
      <Modal
        isOpen={isResetModalOpen}
        onClose={() => !isResetting && setIsResetModalOpen(false)}
        title="Reset Insights Configuration?"
      >
        <div className="space-y-4">
          <div className="flex items-start gap-3 p-4 rounded-lg bg-amber-50 border border-amber-200 text-amber-950 text-sm">
            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 text-amber-700" />
            <div>
              <p className="font-semibold">
                Restore default headings, thresholds, tab labels, and all 9 card settings?
              </p>
              <p className="text-xs mt-1 text-body">
                Locality tab order in your Localities table is preserved; section headings, thresholds, custom tab labels, and card titles/tints/order reset to factory defaults.
              </p>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsResetModalOpen(false)}
              disabled={isResetting}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="primary"
              className="bg-error hover:bg-error/90 text-white"
              onClick={handleResetConfirm}
              isLoading={isResetting}
            >
              Confirm Reset
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
