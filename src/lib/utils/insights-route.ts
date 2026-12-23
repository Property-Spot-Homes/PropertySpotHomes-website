import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getInsightsConfig } from '@/lib/api/insights-config';

const localityParamSchema = z
  .string()
  .min(1)
  .max(80)
  .regex(/^[a-z0-9-]+$/i, 'Invalid locality slug');

export async function handleInsightsGet<T>(
  localityParam: string,
  routeTag: string,
  fetcher: (localitySlug: string) => Promise<T>
) {
  try {
    const config = await getInsightsConfig();
    if (!config.settings.isSectionEnabled) {
      return NextResponse.json(
        { error: 'Price Insights are currently disabled' },
        { status: 404 }
      );
    }

    const parsed = localityParamSchema.safeParse(localityParam);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid locality parameter' },
        { status: 400 }
      );
    }

    const data = await fetcher(parsed.data);

    return NextResponse.json(data, {
      headers: {
        'Cache-Control': 'public, s-maxage=86400, stale-while-revalidate=3600',
      },
    });
  } catch (err: unknown) {
    console.error(`[${routeTag} GET error]:`, err);
    return NextResponse.json(
      { error: 'Failed to load property price insights' },
      { status: 500 }
    );
  }
}
