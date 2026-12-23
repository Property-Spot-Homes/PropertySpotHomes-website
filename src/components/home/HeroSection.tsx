import * as React from 'react';
import { Sparkles } from 'lucide-react';
import Image from 'next/image';
import { HeroSearchBox } from '@/components/property/HeroSearchBox';
import { HeroCallLink } from '@/components/home/HeroCallLink';
import { getGlobalSettings, type GlobalSettings } from '@/lib/api/global-settings';
import { getLivePublishedPropertyCount } from '@/lib/api/properties';
import { resolveHeroPropertyStat } from '@/lib/utils/hero-stats';
import { isConfiguredNextImageSrc } from '@/lib/utils/property-gallery';

interface HeroSectionProps {
  settings?: GlobalSettings;
}

function splitHeroHeading(title: string): {
  leading: string;
  accent: string;
  trailing: string;
} {
  const dreamMatch = title.match(/^(.*?)\b(Dream Property)\b(.*)$/i);
  if (dreamMatch) {
    return {
      leading: dreamMatch[1].trim(),
      accent: dreamMatch[2].trim(),
      trailing: dreamMatch[3].trim(),
    };
  }

  const words = title.split(/\s+/).filter(Boolean);
  if (words.length >= 3) {
    return {
      leading: words.slice(0, -2).join(' '),
      accent: words.slice(-2).join(' '),
      trailing: '',
    };
  }

  return { leading: title, accent: '', trailing: '' };
}

export async function HeroSection({ settings }: HeroSectionProps = {}) {
  const [globalSettings, livePublishedCount] = await Promise.all([
    settings ? Promise.resolve(settings) : getGlobalSettings(),
    getLivePublishedPropertyCount(),
  ]);

  const heroTitle =
    globalSettings.hero_title?.trim() || 'Your Dream Property';
  const rawSubtitle = globalSettings.hero_subtitle?.trim() || '';
  const heroSubtitle =
    rawSubtitle && !/\bthousands\b/i.test(rawSubtitle)
      ? rawSubtitle
      : 'Explore verified residential and commercial properties across Palghar, Vasai-Virar, and Mumbai Western Suburbs.';
  const heroImageUrl = globalSettings.hero_image_url?.trim() || '/mumbai-bridge.jpg';
  const contactPhone = globalSettings.contact_phone?.trim() || '+91 72197 65947';

  const statProperties = resolveHeroPropertyStat(
    globalSettings.hero_stat_properties,
    livePublishedCount
  );
  const statLocalities = globalSettings.hero_stat_localities?.trim() || '23+';

  const { leading, accent, trailing } = splitHeroHeading(heroTitle);
  const isKnownOptimizedHost = isConfiguredNextImageSrc(heroImageUrl);

  return (
    <section className="relative overflow-hidden pt-12 pb-20 lg:pt-20 lg:pb-28">
      {/* Background Image & Overlay */}
      <div className="absolute inset-0 -z-20 h-full w-full">
        <Image
          src={heroImageUrl}
          alt={heroTitle}
          fill
          sizes="100vw"
          unoptimized={!isKnownOptimizedHost}
          className="object-cover object-center"
          priority
        />
        <div className="absolute inset-0 bg-ink/70 sm:bg-ink/60 backdrop-blur-[1px]" />
      </div>

      {/* Background Subtle Gradient Blobs */}
      <div className="absolute -top-24 left-1/2 -z-10 h-[500px] w-[800px] -translate-x-1/2 rounded-full bg-gradient-brand opacity-20 blur-3xl" />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center">
        {/* Top Tagline Pill */}
        <div className="inline-flex items-center gap-2 rounded-full bg-white/10 backdrop-blur-md px-4 py-1.5 shadow-sm border border-white/20 text-xs font-semibold text-white mb-6 animate-fade-in">
          <Sparkles className="h-3.5 w-3.5 text-brand-orange" />
          <span>The Brand Never Change · India</span>
        </div>

        {/* Hero Title & Subtitle */}
        <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold font-heading text-white tracking-tight max-w-4xl mx-auto leading-[1.22]">
          {leading}
          {accent && (
            <>
              {leading ? ' ' : ''}
              <span className="inline-block bg-gradient-brand-h bg-clip-text text-transparent pb-[0.18em] -mb-[0.18em] pr-[0.06em]">
                {accent}
              </span>
            </>
          )}
          {trailing && (
            <>
              {' '}
              {trailing}
            </>
          )}
        </h1>
        <p className="mt-4 text-base sm:text-lg text-gray-200 max-w-2xl mx-auto font-normal">
          {heroSubtitle}
        </p>

        <HeroCallLink phone={contactPhone} />

        <HeroSearchBox />

        {/* Quick Stats Bar */}
        <div className="mt-12 grid grid-cols-2 gap-6 sm:gap-12 max-w-md mx-auto pt-6 border-t border-white/20">
          <div>
            <p className="text-xl sm:text-2xl font-bold text-white font-heading">{statProperties}</p>
            <p className="text-xs text-gray-300">Verified Properties</p>
          </div>
          <div>
            <p className="text-xl sm:text-2xl font-bold text-white font-heading">{statLocalities}</p>
            <p className="text-xs text-gray-300">Corridor Localities</p>
          </div>
        </div>
      </div>
    </section>
  );
}
