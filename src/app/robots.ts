import { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/admin/', '/api/', '/profile', '/thank-you'],
      },
    ],
    sitemap: 'https://propertyspothomes.com/sitemap.xml',
    host: 'https://propertyspothomes.com',
  };
}
