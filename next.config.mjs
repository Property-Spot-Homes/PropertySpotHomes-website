import fs from 'node:fs';

/** @type {import('next').NextConfig} */
const nextConfig = {
  ...(process.env.NEXT_PRIVATE_OUTPUT_TRACE_ROOT &&
  fs.existsSync(process.env.NEXT_PRIVATE_OUTPUT_TRACE_ROOT)
    ? { outputFileTracingRoot: fs.realpathSync(process.env.NEXT_PRIVATE_OUTPUT_TRACE_ROOT) }
    : {}),
  experimental: {
    // Throttle SSG worker concurrency so bulk static builds stay within Supabase statement timeouts
    staticGenerationMaxConcurrency: 2,
    staticGenerationMinPagesPerWorker: 120,
  },
  // Emit metadata directly in <head> across all UAs (prevents Next 15 body-streamed metadata failing Lighthouse SEO on dynamic routes)
  htmlLimitedBots: /.*/,
  images: {
    formats: ['image/avif', 'image/webp'],
    deviceSizes: [384, 640, 750, 828, 1080, 1200, 1920],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
      {
        protocol: 'https',
        hostname: 'media.propertyspot.in',
      },
      {
        protocol: 'https',
        hostname: '*.r2.dev',
      },
      {
        protocol: 'https',
        hostname: 'pub-1751cc21614b49b988e7e8ff17ed11eb.r2.dev',
      },
      {
        protocol: 'https',
        hostname: 'propertyspothomes.com',
      },
      {
        protocol: 'https',
        hostname: 'propertyspot.in',
      },
    ],
  },
  async headers() {
    const cspDirectives = [
      "default-src 'self'",
      "base-uri 'self'",
      "form-action 'self'",
      "object-src 'none'",
      "frame-ancestors 'none'",
      "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://www.googletagmanager.com https://static.cloudflareinsights.com",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob: https:",
      "media-src 'self' blob: https://*.r2.dev https://media.propertyspot.in https://propertyspothomes.com",
      "font-src 'self' data: https://fonts.gstatic.com",
      "connect-src 'self' https://*.supabase.co wss://*.supabase.co https://*.r2.dev https://*.r2.cloudflarestorage.com https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com https://cloudflareinsights.com",
      "frame-src 'self' https://www.google.com https://maps.google.com https://www.youtube.com https://www.youtube-nocookie.com https://www.instagram.com https://www.facebook.com https://player.vimeo.com",
    ].join('; ');

    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'Content-Security-Policy', value: cspDirectives },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(self)' },
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=63072000; includeSubDomains; preload',
          },
        ],
      },
    ];
  },
};

export default nextConfig;
