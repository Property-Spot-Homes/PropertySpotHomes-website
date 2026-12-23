import React from 'react';
import { Play, Youtube, Instagram, Facebook } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { getSocialVideos, type SocialVideoRecord } from '@/lib/api/social-videos';
import { SOCIAL_LINKS } from '@/lib/constants/social';

const FALLBACK_THUMB = 'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&w=800&q=80';

interface SocialMediaFeedProps {
  videos?: SocialVideoRecord[];
}

export async function SocialMediaFeed({ videos }: SocialMediaFeedProps = {}) {
  const activeVideos = videos ?? (await getSocialVideos());

  const getPlatformIcon = (platform: string) => {
    switch (platform) {
      case 'youtube':
        return <Youtube className="w-5 h-5 text-white" />;
      case 'instagram':
        return <Instagram className="w-5 h-5 text-white" />;
      case 'facebook':
        return <Facebook className="w-5 h-5 text-white" />;
      default:
        return <Play className="w-5 h-5 text-white" />;
    }
  };

  const getPlatformBrandColor = (platform: string) => {
    switch (platform) {
      case 'youtube':
        return 'bg-[#FF0000]';
      case 'instagram':
        return 'bg-gradient-to-tr from-[#f09433] via-[#dc2743] to-[#bc1888]';
      case 'facebook':
        return 'bg-[#1877F2]';
      default:
        return 'bg-brand-orange';
    }
  };

  return (
    <section className="py-12 sm:py-20 bg-white relative overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col items-center text-center mb-8 sm:mb-14">
          <span className="text-xs sm:text-sm font-semibold uppercase tracking-wider text-brand-orange mb-2 sm:mb-3">
            Watch &amp; Tour
          </span>
          <h2 className="text-2xl sm:text-4xl md:text-5xl font-extrabold font-heading text-ink tracking-tight mb-3 sm:mb-4">
            Connect With Us on Social Media
          </h2>
          <p className="text-sm sm:text-lg text-body max-w-2xl">
            Take a virtual tour, hear from our happy clients, and stay updated with the latest real estate trends.
          </p>
        </div>

        {activeVideos.length === 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            {[
              {
                name: 'Instagram',
                handle: '@propertyspot_',
                desc: 'Daily property reels, site walkthroughs, and new project launches across Palghar to Malad.',
                href: SOCIAL_LINKS.instagram,
                icon: <Instagram className="w-6 h-6 text-white" />,
                badgeBg: 'bg-gradient-to-tr from-[#f09433] via-[#dc2743] to-[#bc1888]',
                cta: 'Follow on Instagram',
              },
              {
                name: 'YouTube',
                handle: '@propertyspot0',
                desc: 'Full home tours, locality deep-dives, and MahaRERA project reviews in HD.',
                href: SOCIAL_LINKS.youtube,
                icon: <Youtube className="w-6 h-6 text-white" />,
                badgeBg: 'bg-[#FF0000]',
                cta: 'Subscribe on YouTube',
              },
              {
                name: 'Facebook',
                handle: 'Property Spot Homes',
                desc: 'Market updates, price insights, and verified builder offers in Mumbai Western Suburbs.',
                href: SOCIAL_LINKS.facebook,
                icon: <Facebook className="w-6 h-6 text-white" />,
                badgeBg: 'bg-[#1877F2]',
                cta: 'Connect on Facebook',
              },
            ].map((channel) => (
              <a
                key={channel.name}
                href={channel.href}
                target="_blank"
                rel="noopener noreferrer"
                className="group block"
              >
                <Card hoverEffect={true} className="p-6 bg-surface border-border h-full flex flex-col justify-between">
                  <div>
                    <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shadow-md mb-4 ${channel.badgeBg}`}>
                      {channel.icon}
                    </div>
                    <h3 className="text-lg font-bold font-heading text-ink group-hover:text-brand-orange transition-colors">
                      {channel.name}
                    </h3>
                    <p className="text-xs font-semibold text-brand-purple mb-2">{channel.handle}</p>
                    <p className="text-sm text-body leading-relaxed">{channel.desc}</p>
                  </div>
                  <div className="mt-5 pt-4 border-t border-border text-xs font-bold text-brand-orange uppercase tracking-wider group-hover:translate-x-1 transition-transform">
                    {channel.cta} &rarr;
                  </div>
                </Card>
              </a>
            ))}
          </div>
        ) : (
          <>
          <div className="flex items-stretch overflow-x-auto snap-x snap-mandatory gap-4 sm:gap-6 pb-4 sm:pb-8 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
            {activeVideos.map((video) => (
              <a
                key={video.id}
                href={video.video_url}
                target="_blank"
                rel="noopener noreferrer"
                className="w-[78vw] sm:w-[350px] lg:w-[400px] flex-shrink-0 snap-start group flex flex-col"
              >
                <Card hoverEffect={true} className="overflow-hidden bg-surface border-border flex flex-col h-full w-full">
                  <div className="relative aspect-video w-full overflow-hidden shrink-0">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={video.thumbnail_url || FALLBACK_THUMB}
                      alt={video.title}
                      className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-black/30 group-hover:bg-black/10 transition-colors duration-300" />

                      {/* Play Button Overlay */}
                      <div className="absolute inset-0 flex items-center justify-center">
                        <div className="w-14 h-14 rounded-full bg-white/30 backdrop-blur-sm flex items-center justify-center group-hover:bg-brand-orange/90 transition-colors duration-300 shadow-lg">
                          <Play className="w-6 h-6 text-white ml-1" fill="currentColor" />
                        </div>
                      </div>

                      {/* Platform Badge */}
                      <div className={`absolute top-4 left-4 p-2 rounded-full shadow-md ${getPlatformBrandColor(video.platform)}`}>
                        {getPlatformIcon(video.platform)}
                      </div>
                    </div>

                    <div className="p-5">
                      <h3 className="font-bold text-lg text-ink line-clamp-2 group-hover:text-brand-orange transition-colors">
                        {video.title}
                      </h3>
                      <div className="mt-3 flex items-center text-xs font-semibold text-body uppercase tracking-wider">
                        Watch on {video.platform}
                      </div>
                    </div>
                  </Card>
                </a>
              ))}
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
              <a
                href={SOCIAL_LINKS.youtube}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-border bg-surface text-sm font-semibold text-ink hover:border-brand-orange hover:text-brand-orange transition-colors"
              >
                <Youtube className="w-4 h-4 text-[#FF0000]" />
                YouTube
              </a>
              <a
                href={SOCIAL_LINKS.instagram}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-border bg-surface text-sm font-semibold text-ink hover:border-brand-orange hover:text-brand-orange transition-colors"
              >
                <Instagram className="w-4 h-4 text-[#dc2743]" />
                Instagram
              </a>
              <a
                href={SOCIAL_LINKS.facebook}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-border bg-surface text-sm font-semibold text-ink hover:border-brand-orange hover:text-brand-orange transition-colors"
              >
                <Facebook className="w-4 h-4 text-[#1877F2]" />
                Facebook
              </a>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
