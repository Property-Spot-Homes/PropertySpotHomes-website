import { Configuration } from '@/lib/types';

export const SEO_CONFIG_MAP: Record<string, Configuration> = {
  '1-rk': '1 RK',
  '1-bhk': '1 BHK',
  '2-bhk': '2 BHK',
  '3-bhk': '3 BHK',
  '4-bhk': '4 BHK',
  '4-plus-bhk': '4+ BHK',
  'jodi': 'Jodi',
  'studio': 'Studio',
};

export const CONFIG_TO_SLUG: Record<string, string> = {
  '1 RK': '1-rk',
  '1 BHK': '1-bhk',
  '2 BHK': '2-bhk',
  '3 BHK': '3-bhk',
  '4 BHK': '4-bhk',
  '4+ BHK': '4-plus-bhk',
  'Jodi': 'jodi',
  'Studio': 'studio',
};

/**
 * Parses URL slugs like '2-bhk-flats-in-vasai-west' into config and locality slug.
 */
export function parseProgrammaticSeoSlug(slug: string): {
  configSlug: string;
  config: Configuration;
  localitySlug: string;
} | null {
  const match = slug.match(/^(1-rk|1-bhk|2-bhk|3-bhk|4-bhk|4-plus-bhk|jodi|studio)-flats-in-(.+)$/);
  if (!match) return null;

  const configSlug = match[1];
  const localitySlug = match[2];
  const config = SEO_CONFIG_MAP[configSlug];

  if (!config) return null;

  return {
    configSlug,
    config,
    localitySlug,
  };
}

/**
 * Generates SEO slug from configuration and locality slug
 */
export function buildProgrammaticSeoSlug(config: Configuration, localitySlug: string): string {
  const configSlug = CONFIG_TO_SLUG[config] || config.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  return `${configSlug}-flats-in-${localitySlug}`;
}

