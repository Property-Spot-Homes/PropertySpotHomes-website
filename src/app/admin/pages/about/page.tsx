'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import {
  Save,
  ExternalLink,
  UploadCloud,
  Loader2,
  Trash2,
  Plus,
  ArrowUp,
  ArrowDown,
  Image as ImageIcon,
  Users,
  Compass,
  CheckCircle,
  Eye,
  Target,
  TrendingUp,
  Award,
  Layers,
  Sparkles,
  RefreshCw,
} from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button, buttonVariants, cn } from '@/components/ui/Button';
import { Input, Textarea } from '@/components/ui/Input';
import { useToast } from '@/components/ui/Toast';
import {
  getAboutPageData,
  updateAboutPageData,
} from '@/lib/api/about';
import {
  DEFAULT_ABOUT_DATA,
  type AboutPageData,
  type AboutTeamMember,
  type AboutGalleryImage,
  type AboutMilestoneItem,
  type AboutSalesDataItem,
} from '@/lib/types/about';
import { uploadFileToR2, compressImage } from '@/lib/upload/client-upload';

type TabKey = 
  | 'hero_intro'
  | 'services_approach'
  | 'audiences_why'
  | 'journey_sales'
  | 'vision_values'
  | 'leadership'
  | 'gallery'
  | 'footer_cta';

export default function AboutPageManagement() {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState<TabKey>('hero_intro');
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [formData, setFormData] = useState<AboutPageData>(DEFAULT_ABOUT_DATA);

  // Uploader tracking
  const [uploadingTarget, setUploadingTarget] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);

  // Hidden file inputs
  const heroFileInputRef = useRef<HTMLInputElement | null>(null);
  const introFileInputRef = useRef<HTMLInputElement | null>(null);
  const homebuyersFileInputRef = useRef<HTMLInputElement | null>(null);
  const investorsFileInputRef = useRef<HTMLInputElement | null>(null);
  const developersFileInputRef = useRef<HTMLInputElement | null>(null);
  const galleryFileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    async function loadData() {
      try {
        const data = await getAboutPageData();
        setFormData(data);
      } catch (err) {
        console.error('Error fetching about page data:', err);
        toast({ title: 'Error', description: 'Failed to load About page data.', type: 'error' });
      } finally {
        setIsLoading(false);
      }
    }
    loadData();
  }, [toast]);

  const handleGenericFileUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    targetKey: string,
    onSuccess: (url: string) => void
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingTarget(targetKey);
    setUploadProgress(10);

    try {
      const compressed = await compressImage(file);
      setUploadProgress(40);

      const result = await uploadFileToR2(compressed, {
        folder: 'about-us',
        entityType: 'about-us',
        slug: `about-${targetKey}-${Date.now()}`,
        mediaCategory: 'image',
        onProgress: (p) => setUploadProgress(40 + Math.round(p * 0.55)),
      });

      onSuccess(result.publicUrl);
      toast({ title: 'Image Uploaded', description: 'New image saved successfully.', type: 'success' });
    } catch (err: any) {
      console.error('Image upload failed:', err);
      toast({ title: 'Upload Failed', description: err.message || 'Could not upload image.', type: 'error' });
    } finally {
      setUploadingTarget(null);
      setUploadProgress(0);
      e.target.value = '';
    }
  };

  const handleSaveAll = async () => {
    setIsSaving(true);
    try {
      const result = await updateAboutPageData(formData);
      if (result.success) {
        toast({
          title: 'Changes Published!',
          description: 'About Us page content and media updated live.',
          type: 'success',
        });
      } else {
        toast({
          title: 'Save Failed',
          description: result.error || 'Could not save changes.',
          type: 'error',
        });
      }
    } catch (err: any) {
      toast({
        title: 'Error',
        description: err.message || 'An unexpected error occurred while saving.',
        type: 'error',
      });
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="py-24 flex flex-col items-center justify-center text-center">
        <Loader2 className="w-10 h-10 animate-spin text-brand-orange mb-4" />
        <p className="text-body font-medium">Loading About Us page configuration...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-20">
      
      {/* Top Header Bar */}
      <div className="bg-white rounded-2xl p-6 border border-border shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-muted uppercase tracking-wider mb-1">
            <Link href="/admin/pages" className="hover:text-brand-orange">Pages</Link>
            <span>/</span>
            <span>About Us Management</span>
          </div>
          <h1 className="text-2xl font-bold text-ink">About Us Page CMS</h1>
          <p className="text-body text-xs sm:text-sm mt-0.5">
            Customize all texts, numbers, images, leadership members, and photo galleries in real-time.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <Link
            href="/about"
            target="_blank"
            className={cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'rounded-xl gap-1.5')}
          >
            <ExternalLink className="w-4 h-4" />
            View Live Page
          </Link>
          <Button
            type="button"
            variant="primary"
            size="sm"
            onClick={handleSaveAll}
            disabled={isSaving}
            className="rounded-xl gap-2 font-bold shadow-md shadow-brand-orange/20"
          >
            {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {isSaving ? 'Publishing...' : 'Publish All Changes'}
          </Button>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="flex gap-2 overflow-x-auto pb-2 border-b border-border custom-scrollbar">
        {[
          { id: 'hero_intro', label: '1. Hero & Intro' },
          { id: 'services_approach', label: '2. Services & Approach' },
          { id: 'audiences_why', label: '3. Audiences & Features' },
          { id: 'journey_sales', label: '4. Timeline & Sales Stats' },
          { id: 'vision_values', label: '5. Vision, Mission & Values' },
          { id: 'leadership', label: '6. Leadership Team' },
          { id: 'gallery', label: '7. Photo Gallery' },
          { id: 'footer_cta', label: '8. Footer CTA' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id as TabKey)}
            className={cn(
              "px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all whitespace-nowrap shrink-0",
              activeTab === tab.id
                ? "bg-brand-orange text-white shadow-sm"
                : "bg-white text-body hover:bg-surface border border-border"
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab 1: Hero & Introduction */}
      {activeTab === 'hero_intro' && (
        <div className="space-y-6">
          <Card hoverEffect={false} className="p-6">
            <h2 className="text-lg font-bold text-ink mb-4 flex items-center gap-2">
              <Layers className="w-5 h-5 text-brand-orange" />
              1. Hero Section Banner & Text
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <Input
                label="Hero Tagline / Badge"
                value={formData.hero.badge}
                onChange={(e) => setFormData({ ...formData, hero: { ...formData.hero, badge: e.target.value } })}
              />
              <Input
                label="Hero Heading"
                value={formData.hero.title}
                onChange={(e) => setFormData({ ...formData, hero: { ...formData.hero, title: e.target.value } })}
              />
              <Input
                label="Heading Highlight (Orange Text)"
                value={formData.hero.titleHighlight}
                onChange={(e) => setFormData({ ...formData, hero: { ...formData.hero, titleHighlight: e.target.value } })}
              />
              <div className="md:col-span-2">
                <Textarea
                  label="Hero Subtitle / Description"
                  rows={3}
                  value={formData.hero.subtitle}
                  onChange={(e) => setFormData({ ...formData, hero: { ...formData.hero, subtitle: e.target.value } })}
                />
              </div>

              {/* Banner Image Uploader */}
              <div className="md:col-span-2 pt-2">
                <label className="block text-xs font-semibold text-ink uppercase tracking-wider mb-2">
                  Hero Background Image
                </label>
                <div className="flex flex-col sm:flex-row items-center gap-4 p-4 rounded-xl border border-border bg-surface">
                  <div className="w-full sm:w-48 h-28 rounded-lg overflow-hidden bg-black/10 shrink-0 border border-border relative">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={formData.hero.bannerImage || '/banner.png'}
                      alt="Hero banner preview"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex-1 w-full space-y-2">
                    <input
                      type="file"
                      ref={heroFileInputRef}
                      className="hidden"
                      accept="image/*"
                      onChange={(e) =>
                        handleGenericFileUpload(e, 'hero-banner', (url) =>
                          setFormData({ ...formData, hero: { ...formData.hero, bannerImage: url } })
                        )
                      }
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => heroFileInputRef.current?.click()}
                      disabled={uploadingTarget === 'hero-banner'}
                      className="gap-2"
                    >
                      {uploadingTarget === 'hero-banner' ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin text-brand-orange" />
                          Uploading ({uploadProgress}%)...
                        </>
                      ) : (
                        <>
                          <UploadCloud className="w-4 h-4 text-brand-orange" />
                          Upload New Banner Image
                        </>
                      )}
                    </Button>
                    <p className="text-xs text-muted">Recommended: 1920x1080px JPEG/WebP. Stored on Cloudflare R2.</p>
                  </div>
                </div>
              </div>
            </div>
          </Card>

          <Card hoverEffect={false} className="p-6">
            <h2 className="text-lg font-bold text-ink mb-4 flex items-center gap-2">
              <Eye className="w-5 h-5 text-brand-orange" />
              2. Introduction: &quot;Who We Are&quot;
            </h2>
            <div className="space-y-4">
              <Input
                label="Section Heading"
                value={formData.intro.title}
                onChange={(e) => setFormData({ ...formData, intro: { ...formData.intro, title: e.target.value } })}
              />
              <Textarea
                label="Paragraph 1"
                rows={3}
                value={formData.intro.p1}
                onChange={(e) => setFormData({ ...formData, intro: { ...formData.intro, p1: e.target.value } })}
              />
              <Textarea
                label="Paragraph 2"
                rows={3}
                value={formData.intro.p2}
                onChange={(e) => setFormData({ ...formData, intro: { ...formData.intro, p2: e.target.value } })}
              />
              <Textarea
                label="Paragraph 3 (Concluding summary)"
                rows={3}
                value={formData.intro.p3}
                onChange={(e) => setFormData({ ...formData, intro: { ...formData.intro, p3: e.target.value } })}
              />

              {/* Intro Image Uploader */}
              <div className="pt-2">
                <label className="block text-xs font-semibold text-ink uppercase tracking-wider mb-2">
                  Who We Are Office Image
                </label>
                <div className="flex flex-col sm:flex-row items-center gap-4 p-4 rounded-xl border border-border bg-surface">
                  <div className="w-full sm:w-48 h-32 rounded-lg overflow-hidden bg-black/10 shrink-0 border border-border relative">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={formData.intro.image}
                      alt="Who we are preview"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex-1 w-full space-y-2">
                    <input
                      type="file"
                      ref={introFileInputRef}
                      className="hidden"
                      accept="image/*"
                      onChange={(e) =>
                        handleGenericFileUpload(e, 'intro-office', (url) =>
                          setFormData({ ...formData, intro: { ...formData.intro, image: url } })
                        )
                      }
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => introFileInputRef.current?.click()}
                      disabled={uploadingTarget === 'intro-office'}
                      className="gap-2"
                    >
                      {uploadingTarget === 'intro-office' ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin text-brand-orange" />
                          Uploading ({uploadProgress}%)...
                        </>
                      ) : (
                        <>
                          <UploadCloud className="w-4 h-4 text-brand-orange" />
                          Upload New Office Image
                        </>
                      )}
                    </Button>
                    <p className="text-xs text-muted">Recommended: 800x600px aspect ratio. Stored on Cloudflare R2.</p>
                  </div>
                </div>
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* Tab 2: Services & Approach */}
      {activeTab === 'services_approach' && (
        <div className="space-y-6">
          <Card hoverEffect={false} className="p-6">
            <h2 className="text-lg font-bold text-ink mb-2">What We Do (Services)</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
              <Input
                label="Section Heading"
                value={formData.whatWeDo.title}
                onChange={(e) => setFormData({ ...formData, whatWeDo: { ...formData.whatWeDo, title: e.target.value } })}
              />
              <Input
                label="Section Subtitle"
                value={formData.whatWeDo.subtitle}
                onChange={(e) => setFormData({ ...formData, whatWeDo: { ...formData.whatWeDo, subtitle: e.target.value } })}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {formData.whatWeDo.items.map((item, idx) => (
                <div key={item.id || idx} className="p-4 rounded-xl border border-border bg-surface space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-brand-orange">
                      Service {idx + 1}
                    </span>
                    <span className="text-xs text-muted font-mono">{item.icon}</span>
                  </div>
                  <Input
                    label="Service Title"
                    value={item.title}
                    onChange={(e) => {
                      const newItems = [...formData.whatWeDo.items];
                      newItems[idx].title = e.target.value;
                      setFormData({ ...formData, whatWeDo: { ...formData.whatWeDo, items: newItems } });
                    }}
                  />
                  <Textarea
                    label="Service Description"
                    rows={2}
                    value={item.desc}
                    onChange={(e) => {
                      const newItems = [...formData.whatWeDo.items];
                      newItems[idx].desc = e.target.value;
                      setFormData({ ...formData, whatWeDo: { ...formData.whatWeDo, items: newItems } });
                    }}
                  />
                </div>
              ))}
            </div>
          </Card>

          <Card hoverEffect={false} className="p-6">
            <h2 className="text-lg font-bold text-ink mb-2">Our Approach (4 Steps)</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
              <Input
                label="Section Heading"
                value={formData.approach.title}
                onChange={(e) => setFormData({ ...formData, approach: { ...formData.approach, title: e.target.value } })}
              />
              <Input
                label="Section Subtitle"
                value={formData.approach.subtitle}
                onChange={(e) => setFormData({ ...formData, approach: { ...formData.approach, subtitle: e.target.value } })}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {formData.approach.steps.map((step, idx) => (
                <div key={idx} className="p-4 rounded-xl border border-border bg-surface space-y-3">
                  <span className="w-8 h-8 rounded-full bg-ink text-brand-orange font-bold text-sm flex items-center justify-center">
                    {step.step || idx + 1}
                  </span>
                  <Input
                    label="Step Title"
                    value={step.title}
                    onChange={(e) => {
                      const newSteps = [...formData.approach.steps];
                      newSteps[idx].title = e.target.value;
                      setFormData({ ...formData, approach: { ...formData.approach, steps: newSteps } });
                    }}
                  />
                  <Textarea
                    label="Step Description"
                    rows={3}
                    value={step.desc}
                    onChange={(e) => {
                      const newSteps = [...formData.approach.steps];
                      newSteps[idx].desc = e.target.value;
                      setFormData({ ...formData, approach: { ...formData.approach, steps: newSteps } });
                    }}
                  />
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {/* Tab 3: Audiences & Why Choose Us */}
      {activeTab === 'audiences_why' && (
        <div className="space-y-6">
          <Card hoverEffect={false} className="p-6">
            <h2 className="text-lg font-bold text-ink mb-4">Why Choose Property Spot Homes (6 Key Value Points)</h2>
            <div className="mb-4">
              <Input
                label="Section Title"
                value={formData.whyChoose.title}
                onChange={(e) => setFormData({ ...formData, whyChoose: { ...formData.whyChoose, title: e.target.value } })}
              />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {formData.whyChoose.features.map((feat, idx) => (
                <div key={idx} className="p-4 rounded-xl border border-border bg-surface space-y-2">
                  <span className="text-xs font-bold text-brand-orange uppercase">Feature {idx + 1}</span>
                  <Input
                    label="Feature Title"
                    value={feat.title}
                    onChange={(e) => {
                      const newFeatures = [...formData.whyChoose.features];
                      newFeatures[idx].title = e.target.value;
                      setFormData({ ...formData, whyChoose: { ...formData.whyChoose, features: newFeatures } });
                    }}
                  />
                  <Textarea
                    label="Description"
                    rows={2}
                    value={feat.desc}
                    onChange={(e) => {
                      const newFeatures = [...formData.whyChoose.features];
                      newFeatures[idx].desc = e.target.value;
                      setFormData({ ...formData, whyChoose: { ...formData.whyChoose, features: newFeatures } });
                    }}
                  />
                </div>
              ))}
            </div>
          </Card>

          {/* Target Audiences: Homebuyers, Investors, Developers */}
          <div className="space-y-6">
            {(['homebuyers', 'investors', 'developers'] as const).map((key) => {
              const seg = formData.audiences[key];
              const inputRef = key === 'homebuyers' ? homebuyersFileInputRef : key === 'investors' ? investorsFileInputRef : developersFileInputRef;
              const colorTag = key === 'homebuyers' ? 'Emerald (Buyers)' : key === 'investors' ? 'Purple (Investors)' : 'Blue (Developers)';

              return (
                <Card key={key} hoverEffect={false} className="p-6">
                  <h3 className="text-base font-bold text-ink mb-4 flex items-center justify-between">
                    <span>Target Segment: <span className="text-brand-orange capitalize">{key}</span></span>
                    <span className="text-xs px-2.5 py-1 rounded-full bg-surface border border-border font-medium text-body">{colorTag}</span>
                  </h3>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                    <Input
                      label="Badge Label"
                      value={seg.badge}
                      onChange={(e) => setFormData({
                        ...formData,
                        audiences: {
                          ...formData.audiences,
                          [key]: { ...seg, badge: e.target.value }
                        }
                      })}
                    />
                    <Input
                      label="Segment Heading"
                      value={seg.title}
                      onChange={(e) => setFormData({
                        ...formData,
                        audiences: {
                          ...formData.audiences,
                          [key]: { ...seg, title: e.target.value }
                        }
                      })}
                    />
                    <div className="md:col-span-2">
                      <Textarea
                        label="Description"
                        rows={2}
                        value={seg.desc}
                        onChange={(e) => setFormData({
                          ...formData,
                          audiences: {
                            ...formData.audiences,
                            [key]: { ...seg, desc: e.target.value }
                          }
                        })}
                      />
                    </div>
                    <div className="md:col-span-2">
                      <Textarea
                        label="Checklist Points (One per line)"
                        rows={4}
                        value={seg.points.join('\n')}
                        onChange={(e) => setFormData({
                          ...formData,
                          audiences: {
                            ...formData.audiences,
                            [key]: { ...seg, points: e.target.value.split('\n').filter(Boolean) }
                          }
                        })}
                      />
                    </div>
                    <Input
                      label="CTA Button Text"
                      value={seg.ctaText}
                      onChange={(e) => setFormData({
                        ...formData,
                        audiences: {
                          ...formData.audiences,
                          [key]: { ...seg, ctaText: e.target.value }
                        }
                      })}
                    />
                    <Input
                      label="CTA Button Link"
                      value={seg.ctaLink}
                      onChange={(e) => setFormData({
                        ...formData,
                        audiences: {
                          ...formData.audiences,
                          [key]: { ...seg, ctaLink: e.target.value }
                        }
                      })}
                    />
                  </div>

                  {/* Image uploader */}
                  <div className="p-4 rounded-xl border border-border bg-surface flex flex-col sm:flex-row items-center gap-4">
                    <div className="w-full sm:w-44 h-24 rounded-lg overflow-hidden bg-black/10 shrink-0 border border-border">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={seg.image} alt={seg.title} className="w-full h-full object-cover" />
                    </div>
                    <div className="flex-1 w-full space-y-2">
                      <input
                        type="file"
                        ref={inputRef}
                        className="hidden"
                        accept="image/*"
                        onChange={(e) =>
                          handleGenericFileUpload(e, `audience-${key}`, (url) =>
                            setFormData({
                              ...formData,
                              audiences: {
                                ...formData.audiences,
                                [key]: { ...seg, image: url }
                              }
                            })
                          )
                        }
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => inputRef.current?.click()}
                        disabled={uploadingTarget === `audience-${key}`}
                        className="gap-2"
                      >
                        {uploadingTarget === `audience-${key}` ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin text-brand-orange" />
                            Uploading ({uploadProgress}%)...
                          </>
                        ) : (
                          <>
                            <UploadCloud className="w-4 h-4 text-brand-orange" />
                            Upload New Photo
                          </>
                        )}
                      </Button>
                      <p className="text-xs text-muted">Uploads to Cloudflare R2 directly.</p>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {/* Tab 4: Journey & Sales Stats */}
      {activeTab === 'journey_sales' && (
        <div className="space-y-6">
          <Card hoverEffect={false} className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-lg font-bold text-ink">Company Journey (Milestones Timeline)</h2>
                <p className="text-xs text-muted">Chronological milestones showing company history and growth.</p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  const newM: AboutMilestoneItem = {
                    year: `${new Date().getFullYear()}`,
                    title: 'New Milestone',
                    description: 'Description of milestone achievements...',
                    icon: 'Flag',
                  };
                  setFormData({
                    ...formData,
                    journey: {
                      ...formData.journey,
                      milestones: [...formData.journey.milestones, newM],
                    },
                  });
                }}
                className="gap-1.5"
              >
                <Plus className="w-4 h-4" /> Add Milestone
              </Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              <Input
                label="Timeline Title"
                value={formData.journey.title}
                onChange={(e) => setFormData({ ...formData, journey: { ...formData.journey, title: e.target.value } })}
              />
              <Input
                label="Timeline Subtitle"
                value={formData.journey.subtitle}
                onChange={(e) => setFormData({ ...formData, journey: { ...formData.journey, subtitle: e.target.value } })}
              />
            </div>

            <div className="space-y-3">
              {formData.journey.milestones.map((m, idx) => (
                <div key={idx} className="p-4 rounded-xl border border-border bg-surface flex flex-col md:flex-row items-start md:items-center gap-4">
                  <div className="w-24 shrink-0">
                    <Input
                      label="Year"
                      value={m.year}
                      onChange={(e) => {
                        const next = [...formData.journey.milestones];
                        next[idx].year = e.target.value;
                        setFormData({ ...formData, journey: { ...formData.journey, milestones: next } });
                      }}
                    />
                  </div>
                  <div className="w-full md:w-48 shrink-0">
                    <Input
                      label="Milestone Title"
                      value={m.title}
                      onChange={(e) => {
                        const next = [...formData.journey.milestones];
                        next[idx].title = e.target.value;
                        setFormData({ ...formData, journey: { ...formData.journey, milestones: next } });
                      }}
                    />
                  </div>
                  <div className="flex-1 w-full">
                    <Input
                      label="Description"
                      value={m.description}
                      onChange={(e) => {
                        const next = [...formData.journey.milestones];
                        next[idx].description = e.target.value;
                        setFormData({ ...formData, journey: { ...formData.journey, milestones: next } });
                      }}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const next = formData.journey.milestones.filter((_, i) => i !== idx);
                      setFormData({ ...formData, journey: { ...formData.journey, milestones: next } });
                    }}
                    className="p-2 text-muted hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors shrink-0 self-end md:self-center"
                    title="Delete milestone"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </Card>

          <Card hoverEffect={false} className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-lg font-bold text-ink">Sales Performance & Growth Chart</h2>
                <p className="text-xs text-muted">Controls the interactive bar chart and total sold counter.</p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  const newD: AboutSalesDataItem = {
                    year: `${new Date().getFullYear()}`,
                    propertiesSold: 100,
                    revenue: '50 Cr',
                  };
                  setFormData({
                    ...formData,
                    salesPerformance: {
                      ...formData.salesPerformance,
                      salesData: [...formData.salesPerformance.salesData, newD],
                    },
                  });
                }}
                className="gap-1.5"
              >
                <Plus className="w-4 h-4" /> Add Year Data
              </Button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
              <Input
                label="Chart Heading"
                value={formData.salesPerformance.title}
                onChange={(e) => setFormData({ ...formData, salesPerformance: { ...formData.salesPerformance, title: e.target.value } })}
              />
              <Input
                label="Total Sold Highlight (e.g. 3,620+)"
                value={formData.salesPerformance.totalSold}
                onChange={(e) => setFormData({ ...formData, salesPerformance: { ...formData.salesPerformance, totalSold: e.target.value } })}
              />
              <Input
                label="Subtitle"
                value={formData.salesPerformance.subtitle}
                onChange={(e) => setFormData({ ...formData, salesPerformance: { ...formData.salesPerformance, subtitle: e.target.value } })}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {formData.salesPerformance.salesData.map((d, idx) => (
                <div key={idx} className="p-4 rounded-xl border border-border bg-surface space-y-3 relative group">
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-bold text-brand-orange uppercase">Data Point #{idx + 1}</span>
                    <button
                      type="button"
                      onClick={() => {
                        const next = formData.salesPerformance.salesData.filter((_, i) => i !== idx);
                        setFormData({ ...formData, salesPerformance: { ...formData.salesPerformance, salesData: next } });
                      }}
                      className="p-1 text-muted hover:text-red-500 rounded"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <Input
                    label="Year"
                    value={d.year}
                    onChange={(e) => {
                      const next = [...formData.salesPerformance.salesData];
                      next[idx].year = e.target.value;
                      setFormData({ ...formData, salesPerformance: { ...formData.salesPerformance, salesData: next } });
                    }}
                  />
                  <Input
                    label="Properties Sold (Number)"
                    type="number"
                    value={d.propertiesSold}
                    onChange={(e) => {
                      const next = [...formData.salesPerformance.salesData];
                      next[idx].propertiesSold = parseInt(e.target.value) || 0;
                      setFormData({ ...formData, salesPerformance: { ...formData.salesPerformance, salesData: next } });
                    }}
                  />
                  <Input
                    label="Revenue Text (e.g. 110 Cr)"
                    value={d.revenue}
                    onChange={(e) => {
                      const next = [...formData.salesPerformance.salesData];
                      next[idx].revenue = e.target.value;
                      setFormData({ ...formData, salesPerformance: { ...formData.salesPerformance, salesData: next } });
                    }}
                  />
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {/* Tab 5: Vision, Mission & Values */}
      {activeTab === 'vision_values' && (
        <div className="space-y-6">
          <Card hoverEffect={false} className="p-6">
            <h2 className="text-lg font-bold text-ink mb-4 flex items-center gap-2">
              <Eye className="w-5 h-5 text-brand-orange" />
              Vision & Mission
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4 p-4 rounded-xl border border-border bg-surface">
                <Input
                  label="Vision Title"
                  value={formData.visionMission.visionTitle}
                  onChange={(e) => setFormData({
                    ...formData,
                    visionMission: { ...formData.visionMission, visionTitle: e.target.value },
                  })}
                />
                <Textarea
                  label="Vision Statement"
                  rows={4}
                  value={formData.visionMission.visionDesc}
                  onChange={(e) => setFormData({
                    ...formData,
                    visionMission: { ...formData.visionMission, visionDesc: e.target.value },
                  })}
                />
              </div>

              <div className="space-y-4 p-4 rounded-xl border border-border bg-surface">
                <Input
                  label="Mission Title"
                  value={formData.visionMission.missionTitle}
                  onChange={(e) => setFormData({
                    ...formData,
                    visionMission: { ...formData.visionMission, missionTitle: e.target.value },
                  })}
                />
                <Textarea
                  label="Mission Bullet Points (One per line)"
                  rows={4}
                  value={formData.visionMission.missionPoints.join('\n')}
                  onChange={(e) => setFormData({
                    ...formData,
                    visionMission: {
                      ...formData.visionMission,
                      missionPoints: e.target.value.split('\n').filter(Boolean),
                    },
                  })}
                />
              </div>
            </div>
          </Card>

          <Card hoverEffect={false} className="p-6">
            <h2 className="text-lg font-bold text-ink mb-4 flex items-center gap-2">
              <Target className="w-5 h-5 text-brand-orange" />
              Core Values (5 Pillars)
            </h2>
            <div className="mb-4">
              <Input
                label="Values Section Title"
                value={formData.visionMission.valuesTitle}
                onChange={(e) => setFormData({
                  ...formData,
                  visionMission: { ...formData.visionMission, valuesTitle: e.target.value },
                })}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
              {formData.visionMission.values.map((val, idx) => (
                <div key={idx} className="p-4 rounded-xl border border-border bg-surface space-y-3">
                  <span className="text-xs font-bold text-brand-orange uppercase">Pillar {idx + 1}</span>
                  <Input
                    label="Title"
                    value={val.title}
                    onChange={(e) => {
                      const next = [...formData.visionMission.values];
                      next[idx].title = e.target.value;
                      setFormData({ ...formData, visionMission: { ...formData.visionMission, values: next } });
                    }}
                  />
                  <Textarea
                    label="Description"
                    rows={3}
                    value={val.desc}
                    onChange={(e) => {
                      const next = [...formData.visionMission.values];
                      next[idx].desc = e.target.value;
                      setFormData({ ...formData, visionMission: { ...formData.visionMission, values: next } });
                    }}
                  />
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {/* Tab 6: Leadership Team */}
      {activeTab === 'leadership' && (
        <Card hoverEffect={false} className="p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <div>
              <h2 className="text-lg font-bold text-ink">Leadership Team Management</h2>
              <p className="text-xs text-muted">Add, edit, remove, or change photos of founders & executive leaders.</p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                const newMember: AboutTeamMember = {
                  id: `member-${Date.now()}`,
                  name: 'New Leader',
                  role: 'Executive Director',
                  bio: 'Brief biography highlighting professional expertise...',
                  image: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=600&q=80',
                };
                setFormData({
                  ...formData,
                  leadership: {
                    ...formData.leadership,
                    members: [...formData.leadership.members, newMember],
                  },
                });
              }}
              className="gap-1.5"
            >
              <Plus className="w-4 h-4" /> Add Team Member
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
            <Input
              label="Section Heading"
              value={formData.leadership.title}
              onChange={(e) => setFormData({ ...formData, leadership: { ...formData.leadership, title: e.target.value } })}
            />
            <Input
              label="Section Subtitle"
              value={formData.leadership.subtitle}
              onChange={(e) => setFormData({ ...formData, leadership: { ...formData.leadership, subtitle: e.target.value } })}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {formData.leadership.members.map((member, idx) => (
              <div key={member.id} className="p-5 rounded-2xl border border-border bg-surface flex flex-col justify-between space-y-4">
                <div className="space-y-4">
                  {/* Photo Preview & Uploader */}
                  <div className="relative aspect-[4/5] rounded-xl overflow-hidden bg-gray-200 border border-border group">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={member.image} alt={member.name} className="w-full h-full object-cover" />
                    <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center p-4 text-center">
                      <label className="cursor-pointer bg-white text-ink text-xs font-bold py-2 px-3 rounded-lg shadow hover:bg-brand-orange hover:text-white transition-colors">
                        {uploadingTarget === `member-${member.id}` ? `Uploading ${uploadProgress}%...` : 'Change Photo'}
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) =>
                            handleGenericFileUpload(e, `member-${member.id}`, (url) => {
                              const next = [...formData.leadership.members];
                              next[idx].image = url;
                              setFormData({ ...formData, leadership: { ...formData.leadership, members: next } });
                            })
                          }
                        />
                      </label>
                    </div>
                  </div>

                  <Input
                    label="Full Name"
                    value={member.name}
                    onChange={(e) => {
                      const next = [...formData.leadership.members];
                      next[idx].name = e.target.value;
                      setFormData({ ...formData, leadership: { ...formData.leadership, members: next } });
                    }}
                  />
                  <Input
                    label="Role / Designation"
                    value={member.role}
                    onChange={(e) => {
                      const next = [...formData.leadership.members];
                      next[idx].role = e.target.value;
                      setFormData({ ...formData, leadership: { ...formData.leadership, members: next } });
                    }}
                  />
                  <Textarea
                    label="Short Bio"
                    rows={3}
                    value={member.bio}
                    onChange={(e) => {
                      const next = [...formData.leadership.members];
                      next[idx].bio = e.target.value;
                      setFormData({ ...formData, leadership: { ...formData.leadership, members: next } });
                    }}
                  />
                </div>

                <div className="pt-2 border-t border-border flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      const next = formData.leadership.members.filter((_, i) => i !== idx);
                      setFormData({ ...formData, leadership: { ...formData.leadership, members: next } });
                    }}
                    className="text-xs text-red-500 hover:underline font-semibold flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Remove Member
                  </button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Tab 7: Life at Property Spot (Gallery) */}
      {activeTab === 'gallery' && (
        <Card hoverEffect={false} className="p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <div>
              <h2 className="text-lg font-bold text-ink">Life at Property Spot Homes (Photo Gallery)</h2>
              <p className="text-xs text-muted">Upload culture photos, team celebrations, and office events to Cloudflare R2.</p>
            </div>
            <div>
              <input
                type="file"
                ref={galleryFileInputRef}
                className="hidden"
                accept="image/*"
                onChange={(e) =>
                  handleGenericFileUpload(e, 'gallery-new', (url) => {
                    const newImg: AboutGalleryImage = {
                      id: `gallery-${Date.now()}`,
                      src: url,
                      alt: 'Property Spot Team & Culture',
                    };
                    setFormData({
                      ...formData,
                      gallery: {
                        ...formData.gallery,
                        images: [...formData.gallery.images, newImg],
                      },
                    });
                  })
                }
              />
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={() => galleryFileInputRef.current?.click()}
                disabled={uploadingTarget === 'gallery-new'}
                className="gap-2"
              >
                {uploadingTarget === 'gallery-new' ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Uploading ({uploadProgress}%)...
                  </>
                ) : (
                  <>
                    <UploadCloud className="w-4 h-4" />
                    Upload New Photo to Gallery
                  </>
                )}
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
            <Input
              label="Gallery Heading"
              value={formData.gallery.title}
              onChange={(e) => setFormData({ ...formData, gallery: { ...formData.gallery, title: e.target.value } })}
            />
            <Input
              label="Gallery Subtitle"
              value={formData.gallery.subtitle}
              onChange={(e) => setFormData({ ...formData, gallery: { ...formData.gallery, subtitle: e.target.value } })}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {formData.gallery.images.map((img, idx) => (
              <div key={img.id || idx} className="p-3 rounded-xl border border-border bg-surface flex flex-col justify-between space-y-3">
                <div className="aspect-[4/3] rounded-lg overflow-hidden bg-black/10 border border-border relative">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={img.src} alt={img.alt} className="w-full h-full object-cover" />
                  <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-black/70 text-white text-[10px] font-bold">
                    #{idx + 1}
                  </span>
                </div>

                <Input
                  label="Alt Description"
                  value={img.alt}
                  onChange={(e) => {
                    const next = [...formData.gallery.images];
                    next[idx].alt = e.target.value;
                    setFormData({ ...formData, gallery: { ...formData.gallery, images: next } });
                  }}
                />

                <div className="flex items-center justify-between pt-1 border-t border-border">
                  <div className="flex gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => {
                        if (idx === 0) return;
                        const next = [...formData.gallery.images];
                        const temp = next[idx - 1];
                        next[idx - 1] = next[idx];
                        next[idx] = temp;
                        setFormData({ ...formData, gallery: { ...formData.gallery, images: next } });
                      }}
                      className="p-1 rounded text-muted hover:text-ink disabled:opacity-30"
                      title="Move Up"
                    >
                      <ArrowUp className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === formData.gallery.images.length - 1}
                      onClick={() => {
                        if (idx === formData.gallery.images.length - 1) return;
                        const next = [...formData.gallery.images];
                        const temp = next[idx + 1];
                        next[idx + 1] = next[idx];
                        next[idx] = temp;
                        setFormData({ ...formData, gallery: { ...formData.gallery, images: next } });
                      }}
                      className="p-1 rounded text-muted hover:text-ink disabled:opacity-30"
                      title="Move Down"
                    >
                      <ArrowDown className="w-4 h-4" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      const next = formData.gallery.images.filter((_, i) => i !== idx);
                      setFormData({ ...formData, gallery: { ...formData.gallery, images: next } });
                    }}
                    className="p-1 text-red-500 hover:bg-red-50 rounded"
                    title="Delete photo"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Tab 8: Footer CTA */}
      {activeTab === 'footer_cta' && (
        <Card hoverEffect={false} className="p-6">
          <h2 className="text-lg font-bold text-ink mb-4">Bottom Call To Action Section</h2>
          <div className="space-y-4">
            <Input
              label="Main CTA Headline"
              value={formData.footerCta.headline}
              onChange={(e) => setFormData({ ...formData, footerCta: { ...formData.footerCta, headline: e.target.value } })}
            />
            <Textarea
              label="CTA Subtitle"
              rows={2}
              value={formData.footerCta.subtitle}
              onChange={(e) => setFormData({ ...formData, footerCta: { ...formData.footerCta, subtitle: e.target.value } })}
            />
            <Input
              label="Highlight Card Title"
              value={formData.footerCta.boxTitle}
              onChange={(e) => setFormData({ ...formData, footerCta: { ...formData.footerCta, boxTitle: e.target.value } })}
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Primary Button Text"
                value={formData.footerCta.primaryCtaText}
                onChange={(e) => setFormData({ ...formData, footerCta: { ...formData.footerCta, primaryCtaText: e.target.value } })}
              />
              <Input
                label="Primary Button Link"
                value={formData.footerCta.primaryCtaLink}
                onChange={(e) => setFormData({ ...formData, footerCta: { ...formData.footerCta, primaryCtaLink: e.target.value } })}
              />
              <Input
                label="Secondary Button Text"
                value={formData.footerCta.secondaryCtaText}
                onChange={(e) => setFormData({ ...formData, footerCta: { ...formData.footerCta, secondaryCtaText: e.target.value } })}
              />
              <Input
                label="Secondary Button Link"
                value={formData.footerCta.secondaryCtaLink}
                onChange={(e) => setFormData({ ...formData, footerCta: { ...formData.footerCta, secondaryCtaLink: e.target.value } })}
              />
            </div>
            <Textarea
              label="Bottom Brand Tagline"
              rows={2}
              value={formData.footerCta.brandTagline}
              onChange={(e) => setFormData({ ...formData, footerCta: { ...formData.footerCta, brandTagline: e.target.value } })}
            />
          </div>
        </Card>
      )}

      {/* Sticky Bottom Save Bar */}
      <div className="fixed bottom-0 inset-x-0 bg-white/95 backdrop-blur-md border-t border-border p-4 z-40 flex items-center justify-between max-w-[90rem] mx-auto px-4 sm:px-6 lg:px-8">
        <p className="text-xs text-muted">
          All edits are immediately synced to PostgreSQL upon publishing.
        </p>
        <div className="flex items-center gap-3">
          <Button
            type="button"
            variant="primary"
            onClick={handleSaveAll}
            disabled={isSaving}
            className="rounded-xl font-bold shadow-md shadow-brand-orange/20"
          >
            {isSaving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Save className="w-4 h-4 mr-2" />}
            {isSaving ? 'Publishing Changes...' : 'Publish All Changes'}
          </Button>
        </div>
      </div>

    </div>
  );
}
