import { MetadataRoute } from 'next';
import { getProperties } from '@/lib/api/properties';
import { getPublishedProjectsForSitemap } from '@/lib/api/projects-public';
import { getLocalities } from '@/lib/api/localities';
import { getPublishedPosts } from '@/lib/api/blog';
import {
  getInsightLocalityTabs,
  getLocalityInsightsIndexability,
} from '@/lib/api/price-insights';
import { getInsightsConfig } from '@/lib/api/insights-config';
import { getAllDirectors } from '@/lib/data/directors';

const BASE_URL = 'https://propertyspothomes.com';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Fetch live properties, projects, localities, insight tabs, and published articles from Supabase
  const [propertiesResult, publishedProjects, localities, insightTabs, insightsConfig, posts] = await Promise.all([
    getProperties({ status: 'published', pageSize: 200 }).catch(() => ({ properties: [] })),
    getPublishedProjectsForSitemap().catch(() => []),
    getLocalities().catch(() => []),
    getInsightLocalityTabs().catch(() => []),
    getInsightsConfig().catch(() => null),
    getPublishedPosts(100).catch(() => []),
  ]);

  const { properties } = propertiesResult;

  // Check indexability for each /price-insights/[locality] route only when section is enabled
  const insightsEnabled = Boolean(insightsConfig?.settings.isSectionEnabled);
  const insightIndexability = insightsEnabled
    ? await Promise.all(
        insightTabs.map(async (tab) => {
          const status = await getLocalityInsightsIndexability(tab.slug).catch(() => ({
            indexable: false,
          }));
          return { tab, indexable: status.indexable };
        })
      )
    : [];

  // Static core pages
  const staticPages: MetadataRoute.Sitemap = [
    { url: BASE_URL, priority: 1.0, changeFrequency: 'daily', lastModified: new Date() },
    { url: `${BASE_URL}/buy`, priority: 0.9, changeFrequency: 'daily', lastModified: new Date() },
    { url: `${BASE_URL}/rent`, priority: 0.9, changeFrequency: 'daily', lastModified: new Date() },
    { url: `${BASE_URL}/localities`, priority: 0.8, changeFrequency: 'weekly', lastModified: new Date() },
    { url: `${BASE_URL}/blog`, priority: 0.7, changeFrequency: 'weekly', lastModified: new Date() },
    { url: `${BASE_URL}/about`, priority: 0.5, changeFrequency: 'monthly', lastModified: new Date() },
    { url: `${BASE_URL}/help`, priority: 0.6, changeFrequency: 'monthly', lastModified: new Date() },
    { url: `${BASE_URL}/support`, priority: 0.5, changeFrequency: 'monthly', lastModified: new Date() },
    { url: `${BASE_URL}/contact`, priority: 0.5, changeFrequency: 'monthly', lastModified: new Date() },
    { url: `${BASE_URL}/careers`, priority: 0.4, changeFrequency: 'monthly', lastModified: new Date() },
  ];

  // Published project detail URLs
  const projectUrls: MetadataRoute.Sitemap = publishedProjects.map((proj) => ({
    url: `${BASE_URL}/projects/${proj.slug}`,
    lastModified: new Date(proj.updated_at || proj.created_at || new Date()),
    changeFrequency: 'weekly' as const,
    priority: 0.85,
  }));

  // Verified property detail URLs
  const propertyUrls: MetadataRoute.Sitemap = properties.map((p) => ({
    url: `${BASE_URL}/property/${p.slug}`,
    lastModified: new Date(p.updated_at || p.created_at || new Date()),
    changeFrequency: 'weekly' as const,
    priority: 0.8,
  }));

  // Locality exploration URLs
  const localityUrls: MetadataRoute.Sitemap = localities.map((l) => ({
    url: `${BASE_URL}/properties-in-${l.slug}`,
    lastModified: new Date(l.updated_at || l.created_at || new Date()),
    changeFrequency: 'weekly' as const,
    priority: 0.7,
  }));

  // Indexable Price Insights URLs only
  const priceInsightUrls: MetadataRoute.Sitemap = insightIndexability
    .filter((item) => item.indexable)
    .map((item) => ({
      url: `${BASE_URL}/price-insights/${item.tab.slug}`,
      lastModified: new Date(),
      changeFrequency: 'weekly' as const,
      priority: 0.75,
    }));

  // Blog article URLs
  const blogUrls: MetadataRoute.Sitemap = posts.map((post) => ({
    url: `${BASE_URL}/blog/${post.slug}`,
    lastModified: new Date(post.updated_at || post.created_at || new Date()),
    changeFrequency: 'monthly' as const,
    priority: 0.6,
  }));

  // Director profile URLs
  const directorUrls: MetadataRoute.Sitemap = getAllDirectors().map((director) => ({
    url: `${BASE_URL}/about/directors/${director.slug}`,
    lastModified: new Date(),
    changeFrequency: 'monthly' as const,
    priority: 0.5,
  }));

  return [
    ...staticPages,
    ...directorUrls,
    ...projectUrls,
    ...propertyUrls,
    ...localityUrls,
    ...priceInsightUrls,
    ...blogUrls,
  ];
}
