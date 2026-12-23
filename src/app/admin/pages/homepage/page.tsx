'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import {
  Image as ImageIcon,
  Map,
  Layers,
  Save,
  TrendingUp,
  CheckCircle,
  XCircle,
  Plus,
  Trash2,
  UploadCloud,
  Loader2,
  Grid,
  Eye,
  EyeOff,
  Edit,
  ExternalLink,
} from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button, buttonVariants } from '@/components/ui/Button';
import { Input, Textarea, Select } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import {
  PriceGuideGroupItem,
  getPriceGuideGroups,
  savePriceGuideGroups,
  calculateAutoPriceStats,
} from '@/lib/api/price-guide';
import { getGlobalSettings, updateSettings } from '@/lib/api/global-settings';
import { getLivePublishedPropertyCount } from '@/lib/api/properties';
import { AUTO_HERO_PROPERTY_STAT, isAutoHeroPropertyStat } from '@/lib/utils/hero-stats';
import {
  getAllPropertyCategories,
  upsertPropertyCategory,
  deletePropertyCategory,
  type PropertyCategoryItem,
} from '@/lib/api/property-categories';
import {
  getAdminInsightsWorkspaceData,
  updateInsightsSectionSettings,
} from '@/lib/api/insights-config-admin';
import type { InsightsSectionSettings } from '@/lib/utils/insights-config';
import { uploadFileToR2 } from '@/lib/upload/client-upload';
import { slugify } from '@/lib/utils/media-naming';

export default function HomepageManagement() {
  const { toast } = useToast();
  const [isSaving, setIsSaving] = useState(false);

  // Hero state (global_settings)
  const [hero, setHero] = useState({
    title: 'Find Your Dream Property',
    subtitle: '',
    imageUrl: '/mumbai-bridge.jpg',
    statProperties: AUTO_HERO_PROPERTY_STAT,
    statLocalities: '23+',
  });
  const [statPropertiesAuto, setStatPropertiesAuto] = useState(true);
  const [livePublishedPropertyCount, setLivePublishedPropertyCount] = useState<number | null>(null);
  const [isUploadingHero, setIsUploadingHero] = useState(false);
  const [heroUploadProgress, setHeroUploadProgress] = useState(0);
  const heroFileInputRef = useRef<HTMLInputElement | null>(null);

  // Price Insights section visibility toggle (insights_settings)
  const [insightsSettings, setInsightsSettings] = useState<InsightsSectionSettings | null>(null);
  const [insightsEnabled, setInsightsEnabled] = useState(false);

  // Price Guide state
  const [priceGuide, setPriceGuide] = useState({
    enabled: true,
    title: 'Property Price Guide',
    description: 'Get an idea of current property prices based on available Property Spot Homes listings.',
    showViewButton: true,
    groups: [] as PriceGuideGroupItem[],
  });

  // Property Categories state
  const [categories, setCategories] = useState<PropertyCategoryItem[]>([]);
  const [isCatModalOpen, setIsCatModalOpen] = useState(false);
  const [editingCat, setEditingCat] = useState<PropertyCategoryItem | null>(null);
  const [catForm, setCatForm] = useState({
    name: '',
    slug: '',
    description: '',
    image_url: '',
    sort_order: 1,
    is_visible: true,
  });
  const [isSavingCat, setIsSavingCat] = useState(false);
  const [isUploadingCatImg, setIsUploadingCatImg] = useState(false);
  const catFileInputRef = useRef<HTMLInputElement | null>(null);

  const reloadCategories = async () => {
    const fresh = await getAllPropertyCategories();
    setCategories(fresh);
  };

  useEffect(() => {
    async function loadHomepageData() {
      try {
        const [groups, globalSettings, categoryData, insightsWorkspace, liveCount] = await Promise.all([
          getPriceGuideGroups(),
          getGlobalSettings(),
          getAllPropertyCategories(),
          getAdminInsightsWorkspaceData(),
          getLivePublishedPropertyCount(),
        ]);
        setLivePublishedPropertyCount(liveCount);

        if (insightsWorkspace?.config?.settings) {
          setInsightsSettings(insightsWorkspace.config.settings);
          setInsightsEnabled(Boolean(insightsWorkspace.config.settings.isSectionEnabled));
        }

        setPriceGuide((prev) => ({
          ...prev,
          enabled:
            globalSettings.price_guide_enabled !== undefined
              ? globalSettings.price_guide_enabled === 'true'
              : prev.enabled,
          title: globalSettings.price_guide_title || prev.title,
          description: globalSettings.price_guide_description || prev.description,
          showViewButton:
            globalSettings.price_guide_show_view_button !== undefined
              ? globalSettings.price_guide_show_view_button !== 'false'
              : prev.showViewButton,
          groups: groups || [],
        }));

        if (globalSettings && Object.keys(globalSettings).length > 0) {
          const isAutoProp = isAutoHeroPropertyStat(globalSettings.hero_stat_properties);
          const rawSub = (globalSettings.hero_subtitle || '').trim();
          const cleanedSub =
            /^explore verified residential and commercial properties across palghar,\s*vasai-virar,\s*and mumbai western suburbs\.?$/i.test(rawSub)
              ? ''
              : rawSub;
          setStatPropertiesAuto(isAutoProp);
          setHero((prev) => ({
            title: globalSettings.hero_title || prev.title,
            subtitle: cleanedSub,
            imageUrl: globalSettings.hero_image_url || prev.imageUrl,
            statProperties: isAutoProp
              ? AUTO_HERO_PROPERTY_STAT
              : globalSettings.hero_stat_properties || prev.statProperties,
            statLocalities: globalSettings.hero_stat_localities || prev.statLocalities,
          }));
        }

        setCategories(categoryData || []);
      } catch (err) {
        console.error('Failed to load homepage admin data:', err);
      }
    }
    loadHomepageData();
  }, []);

  const handleHeroImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast({
        title: 'Invalid File',
        description: 'Please select an image file (JPEG, PNG, WebP, AVIF).',
        type: 'error',
      });
      return;
    }

    setIsUploadingHero(true);
    setHeroUploadProgress(0);

    try {
      const result = await uploadFileToR2(file, {
        folder: 'homepage',
        entityType: 'homepage',
        mediaCategory: 'hero',
        slug: 'hero-banner',
        onProgress: (percent) => setHeroUploadProgress(percent),
      });

      setHero((prev) => ({ ...prev, imageUrl: result.publicUrl }));
      toast({
        title: 'Hero Image Uploaded',
        description: 'Background image uploaded to Cloudflare R2. Click "Publish Homepage" to save.',
        type: 'success',
      });
    } catch (err: any) {
      toast({
        title: 'Upload Failed',
        description: err.message || 'Failed to upload hero image.',
        type: 'error',
      });
    } finally {
      setIsUploadingHero(false);
      setHeroUploadProgress(0);
      if (heroFileInputRef.current) heroFileInputRef.current.value = '';
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();

    // Price Guide validation (only enforce manual range rules when Price Guide is enabled)
    if (priceGuide.enabled) {
      for (const group of priceGuide.groups) {
        if (group.priceSourceMode === 'manual') {
          if (group.manualMin < 0 || group.manualAvg < 0 || group.manualMax < 0) {
            toast({
              title: 'Validation Error',
              description: `Prices for "${group.displayName}" cannot be negative.`,
              type: 'error',
            });
            return;
          }
          if (group.manualMin > group.manualAvg || group.manualAvg > group.manualMax) {
            toast({
              title: 'Validation Error',
              description: `Prices for "${group.displayName}" must follow: Starting <= Average <= Maximum.`,
              type: 'error',
            });
            return;
          }
        }
      }
    }

    setIsSaving(true);
    try {
      const saveTasks: [
        Promise<{ error?: string }>,
        Promise<{ success: boolean; error?: string }>,
        Promise<{ success: boolean; error?: string }>,
      ] = [
        updateSettings({
          hero_title: hero.title.trim(),
          hero_subtitle: hero.subtitle.trim(),
          hero_image_url: hero.imageUrl.trim(),
          hero_stat_properties: statPropertiesAuto
            ? AUTO_HERO_PROPERTY_STAT
            : hero.statProperties.trim() || AUTO_HERO_PROPERTY_STAT,
          hero_stat_localities: hero.statLocalities.trim(),
          price_guide_enabled: String(priceGuide.enabled),
          price_guide_title: priceGuide.title.trim() || 'Property Price Guide',
          price_guide_description: priceGuide.description.trim(),
          price_guide_show_view_button: String(priceGuide.showViewButton),
        }),
        savePriceGuideGroups(priceGuide.groups),
        insightsSettings
          ? updateInsightsSectionSettings({
              ...insightsSettings,
              isSectionEnabled: insightsEnabled,
            })
          : Promise.resolve({ success: true }),
      ];

      const [heroRes, priceRes, insightsRes] = await Promise.all(saveTasks);

      if (heroRes.error) {
        toast({
          title: 'Hero Save Failed',
          description: heroRes.error,
          type: 'error',
        });
      } else if (!priceRes.success) {
        toast({
          title: 'Price Guide Save Failed',
          description: priceRes.error || 'Could not save price guide groups to database.',
          type: 'error',
        });
      } else if (!insightsRes.success) {
        toast({
          title: 'Price Insights Toggle Failed',
          description: insightsRes.error || 'Could not save Price Insights visibility toggle.',
          type: 'error',
        });
      } else {
        toast({
          title: 'Homepage Published',
          description: 'Hero banner, Price Guide, and Price Insights visibility saved cleanly to Supabase.',
          type: 'success',
        });
      }
    } catch (err: any) {
      toast({
        title: 'Save Error',
        description: err.message || 'An unexpected error occurred.',
        type: 'error',
      });
    } finally {
      setIsSaving(false);
    }
  };

  // Price Guide helpers
  const addGroup = () => {
    setPriceGuide({
      ...priceGuide,
      groups: [
        ...priceGuide.groups,
        {
          id: `temp_${Date.now()}`,
          displayName: 'New Property Segment',
          propertyCategory: 'Apartment',
          configuration: 'Any',
          priceSourceMode: 'auto',
          showListingCount: true,
          manualMin: 0,
          manualAvg: 0,
          manualMax: 0,
          manualListingCount: 0,
          sortOrder: priceGuide.groups.length + 1,
        },
      ],
    });
  };

  const handleModeChange = async (id: string, newMode: 'auto' | 'manual') => {
    const group = priceGuide.groups.find((g) => g.id === id);
    if (!group) return;

    if (newMode === 'manual' && group.priceSourceMode === 'auto') {
      const currentAuto = await calculateAutoPriceStats(group.propertyCategory, group.configuration);
      if (currentAuto) {
        updateGroupFields(id, {
          priceSourceMode: 'manual',
          manualMin: currentAuto.min,
          manualAvg: currentAuto.avg,
          manualMax: currentAuto.max,
          manualListingCount: currentAuto.count,
        });
        return;
      }
    }

    updateGroupFields(id, { priceSourceMode: newMode });
  };

  const updateGroup = (id: string, field: keyof PriceGuideGroupItem, value: any) => {
    setPriceGuide({
      ...priceGuide,
      groups: priceGuide.groups.map((g) => (g.id === id ? { ...g, [field]: value } : g)),
    });
  };

  const updateGroupFields = (id: string, fields: Partial<PriceGuideGroupItem>) => {
    setPriceGuide({
      ...priceGuide,
      groups: priceGuide.groups.map((g) => (g.id === id ? { ...g, ...fields } : g)),
    });
  };

  const removeGroup = (id: string) => {
    setPriceGuide({
      ...priceGuide,
      groups: priceGuide.groups.filter((g) => g.id !== id),
    });
  };

  // Property Category Modal helpers
  const openAddCategoryModal = () => {
    setEditingCat(null);
    setCatForm({
      name: '',
      slug: '',
      description: '',
      image_url: 'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?w=600',
      sort_order: categories.length + 1,
      is_visible: true,
    });
    setIsCatModalOpen(true);
  };

  const openEditCategoryModal = (cat: PropertyCategoryItem) => {
    setEditingCat(cat);
    setCatForm({
      name: cat.name,
      slug: cat.slug,
      description: cat.description || '',
      image_url: cat.image_url || '',
      sort_order: cat.sort_order,
      is_visible: cat.is_visible,
    });
    setIsCatModalOpen(true);
  };

  const handleCatImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith('image/')) return;

    setIsUploadingCatImg(true);
    try {
      const catSlug = slugify(catForm.slug || catForm.name) || 'category';
      const result = await uploadFileToR2(file, {
        folder: 'general',
        entityType: 'general',
        mediaCategory: 'cover',
        slug: catSlug,
      });
      setCatForm((prev) => ({ ...prev, image_url: result.publicUrl }));
      toast({ title: 'Image Uploaded', description: 'Category image uploaded to R2.', type: 'success' });
    } catch (err: any) {
      toast({ title: 'Upload Failed', description: err.message, type: 'error' });
    } finally {
      setIsUploadingCatImg(false);
      if (catFileInputRef.current) catFileInputRef.current.value = '';
    }
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingCat(true);
    const res = await upsertPropertyCategory({
      id: editingCat?.id,
      name: catForm.name,
      slug: catForm.slug || slugify(catForm.name),
      description: catForm.description,
      image_url: catForm.image_url,
      sort_order: catForm.sort_order,
      is_visible: catForm.is_visible,
    });
    setIsSavingCat(false);

    if (res.success) {
      await reloadCategories();
      setIsCatModalOpen(false);
      toast({
        title: editingCat ? 'Category Updated' : 'Category Added',
        description: 'Homepage property category saved.',
        type: 'success',
      });
    } else {
      toast({ title: 'Save Failed', description: res.error || 'Could not save category.', type: 'error' });
    }
  };

  const handleToggleCatVisibility = async (cat: PropertyCategoryItem) => {
    const nextVisible = !cat.is_visible;
    setCategories((prev) => prev.map((c) => (c.id === cat.id ? { ...c, is_visible: nextVisible } : c)));
    const res = await upsertPropertyCategory({
      id: cat.id,
      name: cat.name,
      slug: cat.slug,
      description: cat.description || '',
      image_url: cat.image_url || '',
      sort_order: cat.sort_order,
      is_visible: nextVisible,
    });
    if (!res.success) {
      await reloadCategories();
      toast({ title: 'Error', description: res.error || 'Could not update visibility.', type: 'error' });
    }
  };

  const handleDeleteCategory = async (id: string) => {
    const res = await deletePropertyCategory(id);
    if (res.success) {
      setCategories((prev) => prev.filter((c) => c.id !== id));
      toast({ title: 'Category Deleted', description: 'Removed from homepage categories.', type: 'success' });
    } else {
      toast({ title: 'Delete Failed', description: res.error || 'Could not delete category.', type: 'error' });
    }
  };

  return (
    <div className="space-y-6 max-w-4xl pb-20">
      <div>
        <h1 className="text-2xl font-bold text-ink">Homepage Sections</h1>
        <p className="text-body text-sm mt-1">Manage the Hero Banner, Property Categories, Locality Grid, Featured Properties, and Price Guide.</p>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* HERO BANNER SECTION */}
        <Card hoverEffect={false} className="p-6">
          <h2 className="text-lg font-bold text-ink mb-4 flex items-center gap-2">
            <ImageIcon className="w-5 h-5 text-brand-orange" />
            Hero Banner Section (Supabase Powered)
          </h2>
          <div className="space-y-4">
            <Input
              label="Main Headline"
              value={hero.title}
              onChange={(e) => setHero({ ...hero, title: e.target.value })}
              placeholder="Find Your Dream Property in Mumbai"
              required
            />
            <Textarea
              label="Subheadline (Optional)"
              value={hero.subtitle}
              onChange={(e) => setHero({ ...hero, subtitle: e.target.value })}
              placeholder="Optional short tagline below the headline..."
              rows={2}
            />

            {/* Hero Background Image R2 Uploader */}
            <div className="space-y-2 pt-2">
              <label className="text-sm font-semibold text-ink flex items-center justify-between">
                <span>Hero Background Image</span>
                {isUploadingHero && (
                  <span className="text-xs text-brand-orange flex items-center gap-1">
                    <Loader2 className="w-3 h-3 animate-spin" /> Uploading ({heroUploadProgress}%)
                  </span>
                )}
              </label>
              <input
                ref={heroFileInputRef}
                type="file"
                className="hidden"
                accept="image/jpeg,image/png,image/webp,image/avif"
                onChange={handleHeroImageUpload}
              />
              <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
                {hero.imageUrl && (
                  <div className="relative h-20 w-36 rounded-lg overflow-hidden border border-border shrink-0 bg-surface">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={hero.imageUrl}
                      alt="Hero Background Preview"
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
                <div className="flex-1 w-full space-y-2">
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      type="button"
                      size="sm"
                      onClick={() => heroFileInputRef.current?.click()}
                      disabled={isUploadingHero}
                    >
                      <UploadCloud className="w-4 h-4 mr-1.5" />
                      {isUploadingHero ? `Uploading (${heroUploadProgress}%)` : 'Upload New Image to R2'}
                    </Button>
                  </div>
                  <Input
                    value={hero.imageUrl}
                    onChange={(e) => setHero({ ...hero, imageUrl: e.target.value })}
                    placeholder="/mumbai-bridge.jpg or R2 URL"
                    className="text-xs"
                  />
                </div>
              </div>
            </div>

            {/* 2 Hero Stats */}
            <div className="pt-4 border-t border-border">
              <h3 className="text-sm font-bold text-ink mb-3">Hero Quick Stats Bar</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-sm font-semibold text-ink">Verified Properties</label>
                    <label className="inline-flex items-center gap-1.5 text-xs font-medium text-brand-primary cursor-pointer">
                      <input
                        type="checkbox"
                        checked={statPropertiesAuto}
                        onChange={(e) => {
                          const checked = e.target.checked;
                          setStatPropertiesAuto(checked);
                          setHero((prev) => ({
                            ...prev,
                            statProperties: checked
                              ? AUTO_HERO_PROPERTY_STAT
                              : livePublishedPropertyCount !== null
                                ? String(livePublishedPropertyCount)
                                : '',
                          }));
                        }}
                        className="rounded border-border text-brand-primary focus:ring-brand-primary"
                      />
                      Auto-sync from live listings
                    </label>
                  </div>
                  {statPropertiesAuto ? (
                    <div className="rounded-lg border border-border bg-surface px-3 py-2 text-sm text-ink-light">
                      <span className="font-semibold text-ink">
                        {livePublishedPropertyCount !== null ? livePublishedPropertyCount : '—'}
                      </span>{' '}
                      <span className="text-xs text-ink-muted">
                        (Updates automatically when properties are added, published, or removed)
                      </span>
                    </div>
                  ) : (
                    <Input
                      value={hero.statProperties}
                      onChange={(e) => setHero({ ...hero, statProperties: e.target.value })}
                      placeholder={
                        livePublishedPropertyCount !== null
                          ? String(livePublishedPropertyCount)
                          : '30'
                      }
                    />
                  )}
                </div>
                <Input
                  label="Corridor Localities"
                  value={hero.statLocalities}
                  onChange={(e) => setHero({ ...hero, statLocalities: e.target.value })}
                  placeholder="23+"
                />
              </div>
            </div>
          </div>
        </Card>

        {/* PROPERTY CATEGORIES SECTION */}
        <Card hoverEffect={false} className="p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-lg font-bold text-ink flex items-center gap-2">
                <Grid className="w-5 h-5 text-brand-orange" />
                Property Categories (Supabase Powered)
              </h2>
              <p className="text-xs text-body mt-1">
                Manage &quot;Find Your Ideal Property Type&quot; cards displayed on the homepage.
              </p>
            </div>
            <Button variant="outline" size="sm" type="button" onClick={openAddCategoryModal}>
              <Plus className="w-4 h-4 mr-1" /> Add Category
            </Button>
          </div>

          <div className="space-y-3">
            {categories.length === 0 ? (
              <div className="p-6 text-center bg-surface rounded-lg border border-border text-sm text-muted">
                No property categories configured.
              </div>
            ) : (
              categories.map((cat) => (
                <div key={cat.id} className="flex items-center justify-between gap-3 bg-surface p-3 rounded-lg border border-border">
                  <button
                    type="button"
                    onClick={() => handleToggleCatVisibility(cat)}
                    className={`p-2 rounded-md shrink-0 transition-colors ${
                      cat.is_visible ? 'text-green-600 bg-green-100' : 'text-gray-400 bg-gray-100'
                    }`}
                    title={cat.is_visible ? 'Visible on Homepage' : 'Hidden'}
                  >
                    {cat.is_visible ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                  </button>

                  {cat.image_url && (
                    <div className="relative h-12 w-16 rounded overflow-hidden border border-border shrink-0">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={cat.image_url} alt={cat.name} className="w-full h-full object-cover" />
                    </div>
                  )}

                  <div className={`flex-1 min-w-0 ${!cat.is_visible ? 'opacity-50' : ''}`}>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-brand-orange bg-brand-orange/10 px-1.5 py-0.5 rounded">
                        #{cat.sort_order}
                      </span>
                      <p className="font-semibold text-sm text-ink truncate">{cat.name}</p>
                    </div>
                    <p className="text-xs text-body truncate mt-0.5">{cat.description}</p>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditCategoryModal(cat)}
                      className="p-2 text-muted hover:text-brand-orange hover:bg-brand-orange/10 rounded-md"
                      title="Edit Category"
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteCategory(cat.id)}
                      className="p-2 text-error hover:bg-error/10 rounded-md"
                      title="Delete Category"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>

        {/* PRICE GUIDE SECTION */}
        <Card hoverEffect={false} className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-ink flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-brand-orange" />
              Property Price Guide (Supabase Powered)
            </h2>
            <button
              type="button"
              onClick={() => setPriceGuide({ ...priceGuide, enabled: !priceGuide.enabled })}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold ${
                priceGuide.enabled ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'
              }`}
            >
              {priceGuide.enabled ? (
                <>
                  <CheckCircle className="w-4 h-4" /> Enabled
                </>
              ) : (
                <>
                  <XCircle className="w-4 h-4" /> Disabled
                </>
              )}
            </button>
          </div>

          <div className={`space-y-4 ${!priceGuide.enabled ? 'opacity-50 pointer-events-none' : ''}`}>
            <Input
              label="Section Title"
              value={priceGuide.title}
              onChange={(e) => setPriceGuide({ ...priceGuide, title: e.target.value })}
              placeholder="Property Price Guide"
            />
            <Textarea
              label="Description"
              value={priceGuide.description}
              onChange={(e) => setPriceGuide({ ...priceGuide, description: e.target.value })}
              rows={2}
            />

            <div className="pt-2">
              <label className="flex items-center gap-2 text-sm text-ink cursor-pointer">
                <input
                  type="checkbox"
                  checked={priceGuide.showViewButton}
                  onChange={(e) => setPriceGuide({ ...priceGuide, showViewButton: e.target.checked })}
                  className="rounded text-brand-orange focus:ring-brand-orange/20"
                />
                Show &quot;View Properties&quot; buttons on cards
              </label>
            </div>

            <div className="mt-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-md font-bold text-ink">Price Guide Segments</h3>
                <Button variant="outline" size="sm" type="button" onClick={addGroup}>
                  <Plus className="w-4 h-4 mr-1" /> Add Segment
                </Button>
              </div>

              <div className="space-y-4">
                {priceGuide.groups.map((group) => (
                  <div
                    key={group.id}
                    className={`p-4 rounded-lg border ${
                      group.priceSourceMode === 'manual'
                        ? 'bg-orange-50/50 border-brand-orange/20'
                        : 'bg-surface border-border'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-4 mb-4">
                      <div className="flex-1 grid grid-cols-1 sm:grid-cols-4 gap-4">
                        <Input
                          label="Display Name"
                          value={group.displayName}
                          onChange={(e) => updateGroup(group.id, 'displayName', e.target.value)}
                          placeholder="e.g. 2 BHK Apartments"
                        />
                        <Select
                          label="Property Category"
                          value={group.propertyCategory}
                          onChange={(e) => updateGroup(group.id, 'propertyCategory', e.target.value)}
                          options={[
                            { label: 'Any', value: 'Any' },
                            { label: 'Apartment', value: 'Apartment' },
                            { label: 'Row House', value: 'Row House' },
                            { label: 'Bungalow', value: 'Bungalow' },
                            { label: 'Plot', value: 'Plot' },
                            { label: 'Commercial', value: 'Commercial' },
                            { label: 'Shop', value: 'Shop' },
                          ]}
                        />
                        <Select
                          label="Configuration"
                          value={group.configuration}
                          onChange={(e) => updateGroup(group.id, 'configuration', e.target.value)}
                          options={[
                            { label: 'Any', value: 'Any' },
                            { label: 'Studio', value: 'Studio' },
                            { label: '1 RK', value: '1 RK' },
                            { label: '1 BHK', value: '1 BHK' },
                            { label: '2 BHK', value: '2 BHK' },
                            { label: '3 BHK', value: '3 BHK' },
                            { label: '4 BHK', value: '4 BHK' },
                            { label: '4+ BHK', value: '4+ BHK' },
                          ]}
                        />
                        <Select
                          label="Price Source Mode"
                          value={group.priceSourceMode}
                          onChange={(e) => handleModeChange(group.id, e.target.value as 'auto' | 'manual')}
                          options={[
                            { label: '● Automatic (Calculated from DB)', value: 'auto' },
                            { label: '○ Manual Override', value: 'manual' },
                          ]}
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => removeGroup(group.id)}
                        className="p-2 text-error hover:bg-error/10 rounded-md mt-6"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-border/50">
                      <div className="flex items-center gap-2 pt-2">
                        <label className="flex items-center gap-2 text-xs font-semibold text-ink cursor-pointer">
                          <input
                            type="checkbox"
                            checked={group.showListingCount}
                            onChange={(e) => updateGroup(group.id, 'showListingCount', e.target.checked)}
                            className="rounded text-brand-orange focus:ring-brand-orange/20"
                          />
                          Show Available Listings Count
                        </label>
                      </div>
                      {group.priceSourceMode === 'manual' && (
                        <Input
                          label="Manual Listing Count"
                          type="number"
                          value={group.manualListingCount}
                          onChange={(e) => updateGroup(group.id, 'manualListingCount', Number(e.target.value))}
                        />
                      )}
                    </div>

                    {group.priceSourceMode === 'manual' && (
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 mt-4 border-t border-brand-orange/20">
                        <Input
                          label="Manual Starting Price (₹)"
                          type="number"
                          value={group.manualMin}
                          onChange={(e) => updateGroup(group.id, 'manualMin', Number(e.target.value))}
                        />
                        <Input
                          label="Manual Average Price (₹)"
                          type="number"
                          value={group.manualAvg}
                          onChange={(e) => updateGroup(group.id, 'manualAvg', Number(e.target.value))}
                        />
                        <Input
                          label="Manual Max Price (₹)"
                          type="number"
                          value={group.manualMax}
                          onChange={(e) => updateGroup(group.id, 'manualMax', Number(e.target.value))}
                        />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </Card>

        {/* PROPERTY PRICE INSIGHTS CAROUSEL TOGGLE & LINK */}
        <Card hoverEffect={false} className="p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <h2 className="text-lg font-bold text-ink flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-brand-orange" />
              Property Price Insights Section
            </h2>
            <button
              type="button"
              onClick={() => setInsightsEnabled((prev) => !prev)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold transition-colors ${
                insightsEnabled ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'
              }`}
            >
              {insightsEnabled ? (
                <>
                  <Eye className="w-4 h-4" /> Visible on Website
                </>
              ) : (
                <>
                  <EyeOff className="w-4 h-4" /> Hidden (Sample Data Blocked)
                </>
              )}
            </button>
          </div>
          <div className="p-4 bg-surface rounded-lg border border-border flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
            <span className="text-sm text-body">
              Keep Hidden until real CSV/Excel uploads or the external Price Insights API key is configured. Click &quot;Configure Insights &amp; Data Source&quot; to manage Excel/CSV or API settings.
            </span>
            <Link href="/admin/pages/insights" className={buttonVariants({ variant: 'outline', size: 'sm' })}>
              Configure Insights <ExternalLink className="w-3.5 h-3.5 ml-1.5" />
            </Link>
          </div>
        </Card>

        {/* LOCALITY GRID LINK */}
        <Card hoverEffect={false} className="p-6">
          <h2 className="text-lg font-bold text-ink mb-4 flex items-center gap-2">
            <Map className="w-5 h-5 text-brand-orange" />
            Locality Grid Curation
          </h2>
          <div className="p-4 bg-surface rounded-lg border border-border flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
            <span className="text-sm text-body">
              Curate which corridors appear in the Popular Localities section using the Homepage Featured toggle.
            </span>
            <Link href="/admin/localities" className={buttonVariants({ variant: 'outline', size: 'sm' })}>
              Select Localities <ExternalLink className="w-3.5 h-3.5 ml-1.5" />
            </Link>
          </div>
        </Card>

        {/* FEATURED CAROUSEL LINK */}
        <Card hoverEffect={false} className="p-6">
          <h2 className="text-lg font-bold text-ink mb-4 flex items-center gap-2">
            <Layers className="w-5 h-5 text-brand-orange" />
            Featured Properties Carousel
          </h2>
          <div className="p-4 bg-surface rounded-lg border border-border flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
            <span className="text-sm text-body">
              Properties are automatically fetched where &quot;Featured Property&quot; is enabled.
            </span>
            <Link href="/admin/properties" className={buttonVariants({ variant: 'outline', size: 'sm' })}>
              Manage Featured <ExternalLink className="w-3.5 h-3.5 ml-1.5" />
            </Link>
          </div>
        </Card>

        {/* SUBMIT BAR */}
        <div className="flex justify-end pt-4 sticky bottom-4 z-10">
          <div className="bg-white p-3 rounded-xl shadow-lg border border-border">
            <Button variant="primary" type="submit" disabled={isSaving}>
              <Save className="w-4 h-4 mr-2" />
              {isSaving ? 'Publishing to DB...' : 'Publish Homepage'}
            </Button>
          </div>
        </div>
      </form>

      {/* PROPERTY CATEGORY MODAL */}
      <Modal
        isOpen={isCatModalOpen}
        onClose={() => !isSavingCat && setIsCatModalOpen(false)}
        title={editingCat ? `Edit Category: ${editingCat.name}` : 'Add Property Category'}
      >
        <form onSubmit={handleSaveCategory} className="space-y-4">
          <Input
            label="Category Name"
            placeholder="e.g. Apartments & Flats"
            value={catForm.name}
            onChange={(e) => {
              const name = e.target.value;
              setCatForm((prev) => ({
                ...prev,
                name,
                slug: editingCat ? prev.slug : slugify(name),
              }));
            }}
            required
          />
          <Input
            label="Slug"
            placeholder="apartments"
            value={catForm.slug}
            onChange={(e) => setCatForm({ ...catForm, slug: e.target.value })}
            required
          />
          <Textarea
            label="Description"
            placeholder="Short description shown on the category card..."
            rows={2}
            value={catForm.description}
            onChange={(e) => setCatForm({ ...catForm, description: e.target.value })}
          />
          <div className="space-y-2">
            <label className="text-sm font-semibold text-ink block">Category Image</label>
            <input
              ref={catFileInputRef}
              type="file"
              className="hidden"
              accept="image/jpeg,image/png,image/webp,image/avif"
              onChange={handleCatImageUpload}
            />
            <div className="flex gap-2 items-center">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => catFileInputRef.current?.click()}
                disabled={isUploadingCatImg}
              >
                <UploadCloud className="w-4 h-4 mr-1.5" />
                {isUploadingCatImg ? 'Uploading...' : 'Upload to R2'}
              </Button>
              <Input
                placeholder="Or paste image URL..."
                value={catForm.image_url}
                onChange={(e) => setCatForm({ ...catForm, image_url: e.target.value })}
                className="flex-1 text-xs"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4 items-center">
            <Input
              label="Sort Order"
              type="number"
              value={catForm.sort_order}
              onChange={(e) => setCatForm({ ...catForm, sort_order: Number(e.target.value) })}
            />
            <label className="flex items-center gap-2 pt-5 text-sm font-semibold text-ink cursor-pointer">
              <input
                type="checkbox"
                checked={catForm.is_visible}
                onChange={(e) => setCatForm({ ...catForm, is_visible: e.target.checked })}
                className="w-4 h-4 rounded text-brand-orange focus:ring-brand-orange/20"
              />
              Visible on Homepage
            </label>
          </div>
          <div className="flex justify-end gap-3 pt-3">
            <Button
              variant="outline"
              type="button"
              onClick={() => setIsCatModalOpen(false)}
              disabled={isSavingCat}
            >
              Cancel
            </Button>
            <Button variant="primary" type="submit" isLoading={isSavingCat}>
              {editingCat ? 'Save Category' : 'Add Category'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
