import { revalidatePath, revalidateTag } from 'next/cache';

export interface RevalidatePublicOptions {
  localitySlugs?: Array<string | null | undefined>;
  insightLocalitySlugs?: Array<string | null | undefined>;
  propertySlugs?: Array<string | null | undefined>;
  projectSlugs?: Array<string | null | undefined>;
}

/**
 * Unified ISR & cache tag invalidation invoked after every admin mutation.
 * Ensures public 24h ISR pages and dynamic locality/property pages reflect edits immediately.
 */
export function revalidatePublicAndInsightsPaths(options: RevalidatePublicOptions = {}) {
  try {
    revalidatePath('/', 'layout');
    revalidatePath('/');
    revalidatePath('/localities');
    revalidatePath('/buy');
    revalidatePath('/rent');
    revalidatePath('/price-insights');
    revalidatePath('/price-insights/[locality]', 'page');
    revalidatePath('/[slug]', 'page');
    revalidatePath('/properties-in-[slug]', 'page');
    revalidatePath('/sitemap.xml');

    for (const slug of options.localitySlugs ?? []) {
      const clean = slug?.trim();
      if (!clean) continue;
      revalidatePath(`/properties-in-${clean}`);
      revalidatePath(`/price-insights/${clean}`);
    }

    for (const slug of options.insightLocalitySlugs ?? []) {
      const clean = slug?.trim();
      if (!clean) continue;
      revalidatePath(`/price-insights/${clean}`);
    }

    for (const slug of options.propertySlugs ?? []) {
      const clean = slug?.trim();
      if (!clean) continue;
      revalidatePath(`/property/${clean}`);
    }

    for (const slug of options.projectSlugs ?? []) {
      const clean = slug?.trim();
      if (!clean) continue;
      revalidatePath(`/projects/${clean}`);
    }
    revalidatePath('/projects/[slug]', 'page');

    revalidateTag('insights');
    revalidateTag('localities');
    revalidateTag('properties');
    revalidateTag('projects');
    revalidateTag('price-guide');
  } catch (err) {
    // Next.js cache APIs can throw if invoked outside a request/action context (e.g. CLI scripts)
    console.warn('[revalidatePublicAndInsightsPaths] Non-fatal warning:', err);
  }
}
