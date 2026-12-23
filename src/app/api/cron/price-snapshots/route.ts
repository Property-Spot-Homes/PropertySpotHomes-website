import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/utils/supabase/admin';
import { computeAverage, computeMedian } from '@/lib/utils/price-stats';
import { isAuthorizedCronRequest } from '@/lib/utils/cron-auth';
import { revalidatePublicAndInsightsPaths } from '@/lib/api/revalidate-public';

export const dynamic = 'force-dynamic';

function getQuarterBounds(date: Date) {
  const year = date.getUTCFullYear();
  const quarterIndex = Math.floor(date.getUTCMonth() / 3); // 0..3
  const quarterNumber = quarterIndex + 1;
  const startMonth = quarterIndex * 3;
  const quarterStart = new Date(Date.UTC(year, startMonth, 1));
  const quarterEnd = new Date(Date.UTC(year, startMonth + 3, 1));

  return {
    quarter: `${year}-Q${quarterNumber}`,
    quarterLabel: `Q${quarterNumber} '${String(year).slice(-2)}`,
    quarterStartIso: quarterStart.toISOString().slice(0, 10),
    quarterEndIso: quarterEnd.toISOString(),
  };
}

function toParentSlug(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, '-');
}

/**
 * Scheduled job (Vercel Cron) that aggregates active sale listings in `properties`
 * into `price_snapshots` for the current (or requested `?quarter=YYYY-Q#`) quarter.
 */
export async function GET(req: NextRequest) {
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = req.headers.get('authorization');

  if (!isAuthorizedCronRequest(cronSecret, authHeader)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const supabase = createAdminClient();
    const { searchParams } = new URL(req.url);
    const quarterParam = searchParams.get('quarter');

    let targetDate = new Date();
    if (quarterParam && /^\d{4}-Q[1-4]$/.test(quarterParam)) {
      const [yStr, qStr] = quarterParam.split('-Q');
      targetDate = new Date(Date.UTC(Number(yStr), (Number(qStr) - 1) * 3, 1));
    }

    const bounds = getQuarterBounds(targetDate);

    // Fetch localities for slug + parent_area mapping
    const { data: localities, error: locError } = await supabase
      .from('localities')
      .select('id, name, slug, parent_area');

    if (locError) throw locError;

    const localityById = new Map(
      (localities ?? []).map((l) => [l.id, l])
    );
    const localityIdBySlug = new Map(
      (localities ?? []).map((l) => [l.slug, l.id])
    );

    // Fetch active sale properties created on or before quarter end
    const { data: listings, error: propError } = await supabase
      .from('properties')
      .select('locality_id, price, carpet_area_sqft, status, listing_type, created_at')
      .eq('listing_type', 'sale')
      .eq('status', 'published')
      .gt('price', 0)
      .gt('carpet_area_sqft', 0)
      .lt('created_at', bounds.quarterEndIso);

    if (propError) throw propError;

    const buckets = new Map<string, number[]>();

    for (const row of listings ?? []) {
      if (!row.locality_id) continue;
      const loc = localityById.get(row.locality_id);
      if (!loc) continue;

      const psf = Number(row.price) / Number(row.carpet_area_sqft);
      if (!Number.isFinite(psf) || psf <= 0) continue;

      // Bucket 1: exact locality slug (e.g. virar-west)
      const exactArr = buckets.get(loc.slug) ?? [];
      exactArr.push(psf);
      buckets.set(loc.slug, exactArr);

      // Bucket 2: parent corridor slug (e.g. virar)
      const parentSlug = toParentSlug(loc.parent_area || loc.name);
      if (parentSlug !== loc.slug) {
        const parentArr = buckets.get(parentSlug) ?? [];
        parentArr.push(psf);
        buckets.set(parentSlug, parentArr);
      }
    }

    const rowsToUpsert = Array.from(buckets.entries()).map(([slug, values]) => {
      const avg = computeAverage(values) ?? 0;
      const med = computeMedian(values) ?? 0;

      return {
        locality_id: localityIdBySlug.get(slug) ?? null,
        locality_slug: slug,
        quarter: bounds.quarter,
        quarter_label: bounds.quarterLabel,
        quarter_start: bounds.quarterStartIso,
        avg_price_psf: Math.round(avg * 100) / 100,
        median_price_psf: Math.round(med * 100) / 100,
        listing_count: values.length,
        source: 'Property Spot Listings',
        is_sample: false,
        updated_at: new Date().toISOString(),
      };
    });

    if (rowsToUpsert.length > 0) {
      const { error: upsertError } = await supabase
        .from('price_snapshots')
        .upsert(rowsToUpsert, { onConflict: 'locality_slug,quarter' });
      if (upsertError) throw upsertError;

      revalidatePublicAndInsightsPaths({
        localitySlugs: rowsToUpsert.map((r) => r.locality_slug),
        insightLocalitySlugs: rowsToUpsert.map((r) => r.locality_slug),
      });
    }

    return NextResponse.json({
      ok: true,
      quarter: bounds.quarter,
      snapshotsUpserted: rowsToUpsert.length,
    });
  } catch (err: unknown) {
    console.error('[/api/cron/price-snapshots error]:', err);
    return NextResponse.json({ error: 'Cron aggregation failed' }, { status: 500 });
  }
}
