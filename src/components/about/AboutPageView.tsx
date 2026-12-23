import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  Building,
  Home,
  TrendingUp,
  Briefcase,
  Target,
  Shield,
  Users,
  CheckCircle,
  Search,
  Rocket,
  Award,
  Eye,
  Handshake,
  Sparkles,
} from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { buttonVariants, cn } from '@/components/ui/Button';
import { CompanyJourney } from '@/components/about/CompanyJourney';
import { SalesPerformance } from '@/components/about/SalesPerformance';
import { AboutGallery } from '@/components/about/AboutGallery';
import { DirectorCard } from '@/components/about/DirectorCard';
import { getGrowthData, GROWTH_SECTION_SUBTITLE } from '@/lib/data/growth';
import { getDirectorsDirectory } from '@/lib/data/directors';
import { isConfiguredNextImageSrc } from '@/lib/utils/property-gallery';
import type { AboutPageData } from '@/lib/types/about';
import { OFFICIAL_OFFICE_ADDRESS, OFFICIAL_RERA_NUMBER } from '@/lib/constants/company';

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  Building,
  Home,
  TrendingUp,
  Briefcase,
  Target,
  Shield,
  Users,
  Search,
  Rocket,
  Award,
  Eye,
  Handshake,
  Sparkles,
};

export function AboutPageView({ data }: { data: AboutPageData }) {
  const growthRows = getGrowthData();
  const directorsDirectory = getDirectorsDirectory();

  return (
    <div className="min-h-screen bg-surface font-sans">
      {/* 1. Hero Section */}
      <section className="relative bg-ink text-white py-20 sm:py-32 overflow-hidden">
        <div className="absolute inset-0 opacity-20">
          <Image
            src={data.hero.bannerImage || '/banner.png'}
            alt="Property Spot Homes Banner"
            fill
            priority
            sizes="100vw"
            unoptimized={!isConfiguredNextImageSrc(data.hero.bannerImage || '/banner.png')}
            className="object-cover"
          />
        </div>
        <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/80 to-transparent" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <span className="text-[#FF8A6B] font-bold tracking-wider uppercase text-sm mb-4 block">
            {data.hero.badge}
          </span>
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-extrabold font-heading text-white tracking-tight mb-6">
            {data.hero.title} <br className="hidden md:block" />
            <span className="text-[#FF8A6B]">{data.hero.titleHighlight}</span>
          </h1>
          <p className="text-lg sm:text-xl text-gray-300 max-w-3xl mx-auto leading-relaxed">
            {data.hero.subtitle}
          </p>
        </div>
      </section>

      {/* 2. Introduction & Who We Are */}
      <section className="py-20 bg-white border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
            <div className="space-y-6">
              <h2 className="text-3xl font-extrabold font-heading text-ink">
                {data.intro.title}
              </h2>
              <div className="space-y-4 text-body text-lg leading-relaxed">
                {data.intro.p1 && <p>{data.intro.p1}</p>}
                {data.intro.p2 && <p>{data.intro.p2}</p>}
                {data.intro.p3 && <p>{data.intro.p3}</p>}
              </div>
            </div>
            <div className="relative">
              <div className="relative aspect-[4/3] rounded-2xl overflow-hidden shadow-2xl">
                <Image
                  src={
                    data.intro.image ||
                    'https://images.unsplash.com/photo-1560518883-ce09059eeffa?auto=format&fit=crop&w=1000&q=80'
                  }
                  alt="Professional Real Estate Office"
                  fill
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  unoptimized={
                    !isConfiguredNextImageSrc(
                      data.intro.image ||
                        'https://images.unsplash.com/photo-1560518883-ce09059eeffa?auto=format&fit=crop&w=1000&q=80'
                    )
                  }
                  className="object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. What We Do */}
      <section className="py-20 bg-surface">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 className="text-3xl font-extrabold font-heading text-ink mb-4">
              {data.whatWeDo.title}
            </h2>
            <p className="text-lg text-body">{data.whatWeDo.subtitle}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {data.whatWeDo.items.map((item, idx) => {
              const IconComp = ICON_MAP[item.icon] || Building;
              const colorClasses =
                item.color === 'emerald'
                  ? 'bg-emerald-100 text-emerald-600'
                  : item.color === 'purple'
                    ? 'bg-purple-100 text-purple-600'
                    : item.color === 'orange'
                      ? 'bg-brand-orange/10 text-brand-orange'
                      : 'bg-blue-100 text-blue-600';

              return (
                <Card
                  key={item.id || idx}
                  hoverEffect={true}
                  className="p-6 border-transparent hover:border-brand-orange transition-colors"
                >
                  <div
                    className={cn(
                      'w-12 h-12 rounded-xl flex items-center justify-center mb-6',
                      colorClasses
                    )}
                  >
                    <IconComp className="w-6 h-6" />
                  </div>
                  <h3 className="text-lg font-bold text-ink mb-3">
                    {item.title}
                  </h3>
                  <p className="text-sm text-body leading-relaxed">
                    {item.desc}
                  </p>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. Our Approach */}
      <section className="py-20 bg-ink text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 className="text-3xl font-extrabold font-heading text-white mb-4">
              {data.approach.title}
            </h2>
            <p className="text-lg text-gray-300">{data.approach.subtitle}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-12 text-center relative">
            <div className="hidden lg:block absolute top-8 left-[12.5%] right-[12.5%] border-t-2 border-dashed border-white/20 z-0" />

            {data.approach.steps.map((step, idx) => (
              <div key={idx} className="space-y-4 relative z-10 group">
                <div className="w-16 h-16 bg-ink border-2 border-[#FF8A6B]/40 group-hover:border-[#FF8A6B] rounded-full flex items-center justify-center mx-auto text-[#FF8A6B] text-2xl font-bold font-heading shadow-[0_0_15px_rgba(232,96,63,0)] group-hover:shadow-[0_0_15px_rgba(232,96,63,0.3)] transition-all duration-300">
                  {step.step || idx + 1}
                </div>
                <h3 className="text-xl font-bold text-white tracking-wide">
                  {step.title}
                </h3>
                <p className="text-sm text-gray-400 max-w-xs mx-auto">
                  {step.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Why Choose Us */}
      <section className="py-20 bg-white border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-extrabold font-heading text-ink text-center mb-16">
            {data.whyChoose.title}
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {data.whyChoose.features.map((feature, idx) => (
              <div key={idx} className="flex gap-4">
                <CheckCircle className="w-6 h-6 text-brand-orange shrink-0" />
                <div>
                  <h3 className="font-bold text-ink mb-2">{feature.title}</h3>
                  <p className="text-sm text-body leading-relaxed">
                    {feature.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. Target Audiences (Homebuyers, Investors, Developers) */}
      <section className="py-20 bg-surface">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
          {/* Homebuyers */}
          <div className="bg-white rounded-2xl shadow-sm border border-border p-8 sm:p-12">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
              <div>
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-100 text-emerald-700 font-bold text-xs uppercase tracking-wider mb-4">
                  <Users className="w-4 h-4" /> {data.audiences.homebuyers.badge}
                </div>
                <h3 className="text-2xl font-bold text-ink mb-4">
                  {data.audiences.homebuyers.title}
                </h3>
                <p className="text-body mb-6">{data.audiences.homebuyers.desc}</p>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {data.audiences.homebuyers.points.map((item, idx) => (
                    <li
                      key={idx}
                      className="flex items-center gap-2 text-sm text-ink font-medium"
                    >
                      <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />{' '}
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="bg-emerald-50 rounded-xl p-8 border border-emerald-100 text-center">
                <div className="relative aspect-video w-full rounded-lg overflow-hidden shadow-md mb-6">
                  <Image
                    src={data.audiences.homebuyers.image}
                    alt={data.audiences.homebuyers.title}
                    fill
                    sizes="(max-width: 1024px) 100vw, 45vw"
                    unoptimized={!isConfiguredNextImageSrc(data.audiences.homebuyers.image)}
                    className="object-cover"
                  />
                </div>
                <Link
                  href={data.audiences.homebuyers.ctaLink || '/buy'}
                  className={cn(
                    buttonVariants({ variant: 'primary' }),
                    'w-full justify-center'
                  )}
                >
                  {data.audiences.homebuyers.ctaText || 'Start Your Search'}
                </Link>
              </div>
            </div>
          </div>

          {/* Investors */}
          <div className="bg-white rounded-2xl shadow-sm border border-border p-8 sm:p-12">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
              <div className="order-2 lg:order-1 bg-purple-50 rounded-xl p-8 border border-purple-100 text-center">
                <div className="relative aspect-video w-full rounded-lg overflow-hidden shadow-md mb-6">
                  <Image
                    src={data.audiences.investors.image}
                    alt={data.audiences.investors.title}
                    fill
                    sizes="(max-width: 1024px) 100vw, 45vw"
                    unoptimized={!isConfiguredNextImageSrc(data.audiences.investors.image)}
                    className="object-cover"
                  />
                </div>
                <Link
                  href={data.audiences.investors.ctaLink || '/buy'}
                  className={cn(
                    buttonVariants({ variant: 'primary' }),
                    'w-full justify-center bg-purple-600 hover:bg-purple-700'
                  )}
                >
                  {data.audiences.investors.ctaText || 'Explore Opportunities'}
                </Link>
              </div>
              <div className="order-1 lg:order-2">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-100 text-purple-700 font-bold text-xs uppercase tracking-wider mb-4">
                  <TrendingUp className="w-4 h-4" />{' '}
                  {data.audiences.investors.badge}
                </div>
                <h3 className="text-2xl font-bold text-ink mb-4">
                  {data.audiences.investors.title}
                </h3>
                <p className="text-body mb-6">{data.audiences.investors.desc}</p>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {data.audiences.investors.points.map((item, idx) => (
                    <li
                      key={idx}
                      className="flex items-center gap-2 text-sm text-ink font-medium"
                    >
                      <div className="w-1.5 h-1.5 rounded-full bg-purple-500" />{' '}
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          {/* Developers */}
          <div className="bg-white rounded-2xl shadow-sm border border-border p-8 sm:p-12">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
              <div>
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-100 text-blue-700 font-bold text-xs uppercase tracking-wider mb-4">
                  <Building className="w-4 h-4" />{' '}
                  {data.audiences.developers.badge}
                </div>
                <h3 className="text-2xl font-bold text-ink mb-4">
                  {data.audiences.developers.title}
                </h3>
                <p className="text-body mb-6">{data.audiences.developers.desc}</p>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {data.audiences.developers.points.map((item, idx) => (
                    <li
                      key={idx}
                      className="flex items-center gap-2 text-sm text-ink font-medium"
                    >
                      <div className="w-1.5 h-1.5 rounded-full bg-blue-500" />{' '}
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="bg-blue-50 rounded-xl p-8 border border-blue-100 text-center">
                <div className="relative aspect-video w-full rounded-lg overflow-hidden shadow-md mb-6">
                  <Image
                    src={data.audiences.developers.image}
                    alt={data.audiences.developers.title}
                    fill
                    sizes="(max-width: 1024px) 100vw, 45vw"
                    unoptimized={!isConfiguredNextImageSrc(data.audiences.developers.image)}
                    className="object-cover"
                  />
                </div>
                <Link
                  href={data.audiences.developers.ctaLink || '/contact'}
                  className={cn(
                    buttonVariants({ variant: 'primary' }),
                    'w-full justify-center bg-blue-600 hover:bg-blue-700'
                  )}
                >
                  {data.audiences.developers.ctaText || 'Partner With Us'}
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Data-driven Sales Performance Chart */}
      <SalesPerformance
        title={data.salesPerformance.title}
        subtitle={GROWTH_SECTION_SUBTITLE}
        rows={growthRows}
      />

      {/* Data-driven Company Journey */}
      <CompanyJourney
        title={data.journey.title}
        subtitle={data.journey.subtitle}
        milestones={data.journey.milestones}
      />

      {/* 7. Vision, Mission & Values */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-12 mb-20">
            <div className="p-8 bg-surface rounded-2xl border border-border">
              <div className="w-12 h-12 bg-brand-orange/10 rounded-xl flex items-center justify-center mb-6">
                <Eye className="w-6 h-6 text-brand-orange" />
              </div>
              <h3 className="text-2xl font-bold text-ink mb-4">
                {data.visionMission.visionTitle}
              </h3>
              <p className="text-body leading-relaxed">
                {data.visionMission.visionDesc}
              </p>
            </div>

            <div className="p-8 bg-surface rounded-2xl border border-border">
              <div className="w-12 h-12 bg-brand-orange/10 rounded-xl flex items-center justify-center mb-6">
                <Target className="w-6 h-6 text-brand-orange" />
              </div>
              <h3 className="text-2xl font-bold text-ink mb-4">
                {data.visionMission.missionTitle}
              </h3>
              <ul className="space-y-3 text-body">
                {data.visionMission.missionPoints.map((point, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <div className="w-1.5 h-1.5 rounded-full bg-brand-orange mt-2 shrink-0" />
                    {point}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="text-center max-w-3xl mx-auto mb-12">
            <h2 className="text-3xl font-extrabold font-heading text-ink mb-4">
              {data.visionMission.valuesTitle}
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
            {data.visionMission.values.map((val, idx) => {
              const IconComponent = ICON_MAP[val.icon] || Shield;
              return (
                <div key={idx} className="text-center p-6">
                  <IconComponent className="w-8 h-8 text-brand-orange mx-auto mb-4" />
                  <h3 className="font-bold text-ink mb-2">{val.title}</h3>
                  <p className="text-xs text-body">{val.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 8. Our Leadership Team */}
      <section id="directors" className="py-20 bg-surface border-t border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 className="text-3xl font-extrabold font-heading text-ink mb-4">
              {data.leadership.title}
            </h2>
            <p className="text-lg text-body">{directorsDirectory.taglineHeading}</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {directorsDirectory.directors.map((director) => (
              <DirectorCard key={director.slug} director={director} />
            ))}
          </div>
        </div>
      </section>

      {/* 9. Life at Property Spot (Gallery) */}
      <AboutGallery
        title={data.gallery.title}
        subtitle={data.gallery.subtitle}
        images={data.gallery.images}
      />

      {/* 10. Footer CTA */}
      <section className="bg-ink text-white py-20 text-center">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl sm:text-4xl font-extrabold font-heading text-white mb-6">
            {data.footerCta.headline}
          </h2>
          <p className="text-lg text-gray-300 mb-8 max-w-2xl mx-auto">
            {data.footerCta.subtitle}
          </p>
          <div className="bg-white/10 p-8 rounded-2xl backdrop-blur-sm border border-white/20 inline-block max-w-2xl w-full">
            <h3 className="text-xl font-bold mb-6 text-white">
              {data.footerCta.boxTitle}
            </h3>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link
                href={data.footerCta.primaryCtaLink || '/buy'}
                className={buttonVariants({ variant: 'primary', size: 'lg' })}
              >
                {data.footerCta.primaryCtaText || 'Explore Properties'}
              </Link>
              <Link
                href={data.footerCta.secondaryCtaLink || '/contact'}
                className={cn(
                  buttonVariants({ variant: 'outline', size: 'lg' }),
                  'bg-transparent border-white text-white hover:bg-white hover:text-ink'
                )}
              >
                {data.footerCta.secondaryCtaText || 'Contact Our Team'}
              </Link>
            </div>
            <p className="mt-6 text-sm text-gray-400 font-medium tracking-widest uppercase whitespace-pre-line">
              {data.footerCta.brandTagline}
            </p>
            <p className="mt-3 text-xs text-gray-400 max-w-lg mx-auto leading-relaxed">
              {OFFICIAL_OFFICE_ADDRESS} • MahaRERA: {OFFICIAL_RERA_NUMBER}
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
