import { NextRequest } from 'next/server';
import { getMicromarketComparisonData } from '@/lib/api/price-insights';
import { handleInsightsGet } from '@/lib/utils/insights-route';

export const revalidate = 86400; // 24 hours ISR caching

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ locality: string }> }
) {
  const { locality } = await context.params;
  return handleInsightsGet(
    locality,
    '/api/insights/[locality]/micromarkets',
    getMicromarketComparisonData
  );
}
