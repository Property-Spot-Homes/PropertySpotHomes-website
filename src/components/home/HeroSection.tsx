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

const REMOVED_LEGACY_SUBTITLE_RX =
  /^explore verified residential and commercial properties across palghar,\s*vasai-virar,\s*and mumbai western suburbs\.?$/i;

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
    rawSubtitle &&
    !/\bthousands\b/i.test(rawSubtitle) &&
    !REMOVED_LEGACY_SUBTITLE_RX.test(rawSubtitle)
      ? rawSubtitle
      : '';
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
    <section className="relative overflow-hidden pt-8 pb-14 sm:pt-14 sm:pb-20 lg:pt-20 lg:pb-24">
      {/* Background Image & Layered Atmospheric Scrim */}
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
        <div className="absolute inset-0 bg-gradient-to-b from-ink/80 via-ink/60 to-ink/85 backdrop-blur-[1px]" />
      </div>

      {/* Subtle Brand Ambient Glow */}
      <div className="pointer-events-none absolute -top-24 left-1/2 -z-10 h-[420px] w-[680px] -translate-x-1/2 rounded-full bg-gradient-brand opacity-25 blur-3xl" />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center">
        {/* Top Tagline Pill */}
        <div className="inline-flex items-center gap-2 rounded-full bg-white/10 backdrop-blur-md px-3.5 py-1.5 shadow-sm border border-white/20 text-[11px] sm:text-xs font-semibold tracking-wide text-white mb-4 sm:mb-6 animate-fade-in">
          <Sparkles className="h-3.5 w-3.5 text-brand-orange shrink-0" />
          <span>The Brand Never Change · India</span>
        </div>

        {/* Hero Title */}
        <h1 className="text-[2rem] leading-[1.16] sm:text-5xl lg:text-6xl font-extrabold font-heading text-white tracking-tight max-w-4xl mx-auto sm:leading-[1.18]">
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

        {heroSubtitle && (
          <p className="mt-3 sm:mt-4 text-sm sm:text-lg text-gray-200 max-w-2xl mx-auto font-normal leading-relaxed">
            {heroSubtitle}
          </p>
        )}

        <HeroCallLink phone={contactPhone} />

        <HeroSearchBox />

        {/* Quick Stats Card */}
        <div className="mt-8 sm:mt-10 max-w-sm sm:max-w-md mx-auto rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 px-4 py-3.5 sm:px-8 sm:py-4 grid grid-cols-2 divide-x divide-white/20 shadow-lg">
          <div className="pr-3 sm:pr-6">
            <p className="text-xl sm:text-2xl font-extrabold text-white font-heading tracking-tight">
              {statProperties}
            </p>
            <p className="text-[11px] sm:text-xs text-gray-200/90 mt-0.5 font-medium">
              Verified Properties
            </p>
          </div>
          <div className="pl-3 sm:pl-6">
            <p className="text-xl sm:text-2xl font-extrabold text-white font-heading tracking-tight">
              {statLocalities}
            </p>
            <p className="text-[11px] sm:text-xs text-gray-200/90 mt-0.5 font-medium">
              Corridor Localities
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
