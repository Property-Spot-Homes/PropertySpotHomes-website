'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { getAuthenticatedAdminClient } from './admin-auth-guard';
import { getInsightsConfig } from './insights-config';
import { revalidatePublicAndInsightsPaths } from './revalidate-public';
import {
  previewReadyReckonerCsv,
  previewRegistrationsCsv,
  readyReckonerRowSchema,
  type CsvPreviewResult,
  type IgrCsvRow,
  type RateUnit,
  type ReadyReckonerCsvRow,
} from '@/lib/utils/insights-csv';
import { toLocalitySlug } from '@/lib/utils/locality-helpers';
import { pgUuidSchema } from '@/lib/validations/uuid';
import { isInsightCardVisible, type InsightCardKey } from '@/lib/utils/insights-visibility';
import { buildHeatmapData } from '@/lib/utils/heatmap-stats';
import { computeMedian } from '@/lib/utils/price-stats';
import { formatPeriodRange } from '@/lib/utils/format-indian';

export interface AdminReadyReckonerItem {
  id: string;
  locality_slug: string;
  year: number;
  rate_psf: number;
  zone_code: string | null;
  source: string;
  is_sample: boolean;
  import_batch_id: string | null;
  imported_at: string | null;
  updated_at: string;
}

export interface AdminImportBatchItem {
  id: string;
  data_type: 'ready_reckoner' | 'registrations';
  filename: string;
  source_note: string;
  unit_in_file: RateUnit;
  row_count: number;
  imported_at: string;
}

export interface LocalityCardReadinessItem {
  cardKey: InsightCardKey;
  title: string;
  isEnabledInConfig: boolean;
  isLiveInProduction: boolean;
  hasSampleOnly: boolean;
  reason: string;
}

export interface LocalityReadinessRow {
  groupSlug: string;
  label: string;
  region: string;
  childSlugs: string[];
  liveCardCount: number;
  minCardsRequired: number;
  sectionVisibleInProd: boolean;
  cards: LocalityCardReadinessItem[];
}

export interface AdminInsightsDataWorkspace {
  readyReckonerRows: AdminReadyReckonerItem[];
  batches: AdminImportBatchItem[];
  localityOptions: Array<{ slug: string; name: string; parentArea: string }>;
  readinessMatrix: LocalityReadinessRow[];
}

const confirmImportInputSchema = z.object({
  dataType: z.enum(['ready_reckoner', 'registrations']),
  csvText: z.string().min(1, 'CSV content is empty').max(2_000_000, 'CSV file exceeds 2MB limit'),
  unitInFile: z.enum(['psf', 'psm']),
  filename: z.string().trim().min(1, 'Filename is required').max(200),
  sourceNote: z.string().trim().min(2, 'Source note must be at least 2 characters').max(240),
});

async function loadLocalitySlugMaps(supabase: NonNullable<Awaited<ReturnType<typeof getAuthenticatedAdminClient>>['supabase']>) {
  const { data } = await supabase
    .from('localities')
    .select('id, name, slug, parent_area, region, center_lat, center_lng, show_in_insights, insights_sort_order')
    .order('insights_sort_order', { ascending: true })
    .order('name', { ascending: true });

  const rows = data ?? [];
  const slugToId = new Map<string, string>();
  const knownSlugs = new Set<string>();

  for (const r of rows) {
    slugToId.set(r.slug, r.id);
    knownSlugs.add(r.slug);
    const parentSlug = toLocalitySlug(r.parent_area || r.name);
    if (parentSlug) {
      knownSlugs.add(parentSlug);
    }
  }

  return { localityRows: rows, slugToId, knownSlugs };
}

export async function getAdminInsightsDataWorkspace(): Promise<AdminInsightsDataWorkspace> {
  const { supabase } = await getAuthenticatedAdminClient();
  if (!supabase) {
    return {
      readyReckonerRows: [],
      batches: [],
      localityOptions: [],
      readinessMatrix: [],
    };
  }

  const [
    { localityRows },
    { data: rrRows },
    { data: batchRows },
    { data: regRows },
    { data: snapRows },
    { data: propRows },
    { data: projRows },
    { data: devRows },
    config,
  ] = await Promise.all([
    loadLocalitySlugMaps(supabase),
    supabase
      .from('ready_reckoner_rates')
      .select('id, locality_slug, year, rate_psf, zone_code, source, is_sample, import_batch_id, imported_at, updated_at')
      .order('year', { ascending: false })
      .order('locality_slug', { ascending: true }),
    supabase
      .from('insights_import_batches')
      .select('id, data_type, filename, source_note, unit_in_file, row_count, imported_at')
      .order('imported_at', { ascending: false })
      .limit(50),
    supabase
      .from('registrations')
      .select('locality_slug, period_start, period_end, transactions, avg_rate_psf, is_sample'),
    supabase
      .from('price_snapshots')
      .select('locality_slug, quarter_start, is_sample'),
    supabase
      .from('properties')
      .select('locality_id, listing_type, status, price, carpet_area_sqft, project_id'),
    supabase
      .from('projects')
      .select('id, developer_id, locality_slug, is_published, is_sample'),
    supabase
      .from('developers')
      .select('id, is_published, is_sample'),
    getInsightsConfig(),
  ]);

  // Precompute production heatmap readiness across all localities
  const latestRealRegBySlug = new Map<string, NonNullable<typeof regRows>[number]>();
  for (const r of regRows ?? []) {
    if (!r.is_sample && Number(r.avg_rate_psf) > 0 && !latestRealRegBySlug.has(r.locality_slug)) {
      latestRealRegBySlug.set(r.locality_slug, r);
    }
  }
  const latestRealRrBySlug = new Map<string, NonNullable<typeof rrRows>[number]>();
  for (const r of rrRows ?? []) {
    if (!r.is_sample && Number(r.rate_psf) > 0 && !latestRealRrBySlug.has(r.locality_slug)) {
      latestRealRrBySlug.set(r.locality_slug, r);
    }
  }

  const salePsfByLocalityId = new Map<string, number[]>();
  const saleCountByLocalityId = new Map<string, number>();
  const rentCountByLocalityId = new Map<string, number>();

  for (const p of propRows ?? []) {
    if (!p.locality_id || p.status !== 'published') continue;
    if (p.listing_type === 'sale' && Number(p.price) > 0) {
      saleCountByLocalityId.set(p.locality_id, (saleCountByLocalityId.get(p.locality_id) ?? 0) + 1);
      if (Number(p.carpet_area_sqft) > 0) {
        const arr = salePsfByLocalityId.get(p.locality_id) ?? [];
        arr.push(Number(p.price) / Number(p.carpet_area_sqft));
        salePsfByLocalityId.set(p.locality_id, arr);
      }
    } else if (p.listing_type === 'rent' && Number(p.price) > 0) {
      rentCountByLocalityId.set(p.locality_id, (rentCountByLocalityId.get(p.locality_id) ?? 0) + 1);
    }
  }

  const heatmapBuild = buildHeatmapData(
    localityRows.map((loc) => {
      const reg = latestRealRegBySlug.get(loc.slug);
      const rr = latestRealRrBySlug.get(loc.slug);
      const asking = salePsfByLocalityId.get(loc.id) ?? [];
      const tabName = (loc.parent_area || loc.name).trim();
      return {
        id: loc.id,
        slug: loc.slug,
        name: loc.name,
        tabSlug: toLocalitySlug(tabName),
        tabName,
        centerLat: loc.center_lat !== null ? Number(loc.center_lat) : null,
        centerLng: loc.center_lng !== null ? Number(loc.center_lng) : null,
        igr: reg
          ? {
              avgRatePsf: Number(reg.avg_rate_psf),
              periodLabel: formatPeriodRange(reg.period_start, reg.period_end),
              isSample: false,
            }
          : null,
        readyReckoner: rr
          ? {
              ratePsf: Number(rr.rate_psf),
              year: rr.year,
              isSample: false,
            }
          : null,
        asking: asking.length > 0 ? { medianPsf: computeMedian(asking), listingCount: asking.length } : null,
      };
    }),
    {
      isProduction: true,
      activeTabSlug: '',
      minLocalities: config.settings.minLocalitiesForHeatmap,
    }
  );

  const cardConfigByKey = new Map(config.cards.map((c) => [c.cardKey, c]));
  const publishedRealDevIds = new Set(
    (devRows ?? []).filter((d) => d.is_published && !d.is_sample).map((d) => d.id)
  );

  // Build unique parent_area groups for the readiness matrix
  const groupsMap = new Map<
    string,
    {
      groupSlug: string;
      label: string;
      region: string;
      order: number;
      rows: typeof localityRows;
    }
  >();

  for (const loc of localityRows) {
    const baseLabel = (loc.parent_area || loc.name).trim();
    const groupSlug = toLocalitySlug(baseLabel);
    if (!groupSlug) continue;
    const existing = groupsMap.get(groupSlug);
    const sortOrder = loc.insights_sort_order ?? 100;
    if (!existing) {
      groupsMap.set(groupSlug, {
        groupSlug,
        label: config.settings.tabLabels[groupSlug] || baseLabel,
        region: loc.region,
        order: sortOrder,
        rows: [loc],
      });
    } else {
      existing.rows.push(loc);
      if (sortOrder < existing.order) existing.order = sortOrder;
    }
  }

  const orderedGroups = Array.from(groupsMap.values()).sort((a, b) => {
    if (a.order !== b.order) return a.order - b.order;
    return a.label.localeCompare(b.label);
  });

  const readinessMatrix: LocalityReadinessRow[] = orderedGroups.map((group) => {
    const matchedSlugs = Array.from(new Set([group.groupSlug, ...group.rows.map((r) => r.slug)]));
    const matchedIds = group.rows.map((r) => r.id);
    const matchedSlugSet = new Set(matchedSlugs);

    const realSnapCount = (snapRows ?? []).filter(
      (s) => !s.is_sample && matchedSlugSet.has(s.locality_slug)
    ).length;
    const sampleSnapCount = (snapRows ?? []).filter(
      (s) => s.is_sample && matchedSlugSet.has(s.locality_slug)
    ).length;

    const realRegCount = (regRows ?? []).filter(
      (r) => !r.is_sample && matchedSlugSet.has(r.locality_slug) && Number(r.transactions) > 0
    ).length;
    const sampleRegCount = (regRows ?? []).filter(
      (r) => r.is_sample && matchedSlugSet.has(r.locality_slug) && Number(r.transactions) > 0
    ).length;

    const realRrCount = (rrRows ?? []).filter(
      (r) => !r.is_sample && matchedSlugSet.has(r.locality_slug) && Number(r.rate_psf) > 0
    ).length;
    const sampleRrCount = (rrRows ?? []).filter(
      (r) => r.is_sample && matchedSlugSet.has(r.locality_slug) && Number(r.rate_psf) > 0
    ).length;

    const totalSaleListings = matchedIds.reduce(
      (sum, id) => sum + (saleCountByLocalityId.get(id) ?? 0),
      0
    );
    const totalSaleWithArea = matchedIds.reduce(
      (sum, id) => sum + (salePsfByLocalityId.get(id)?.length ?? 0),
      0
    );
    const totalRentListings = matchedIds.reduce(
      (sum, id) => sum + (rentCountByLocalityId.get(id) ?? 0),
      0
    );

    const realPublishedProjects = (projRows ?? []).filter(
      (p) => p.is_published && !p.is_sample && matchedSlugSet.has(p.locality_slug)
    );
    const samplePublishedProjects = (projRows ?? []).filter(
      (p) => p.is_published && p.is_sample && matchedSlugSet.has(p.locality_slug)
    );

    const realLinkedDevCount = realPublishedProjects.filter(
      (p) => p.developer_id && publishedRealDevIds.has(p.developer_id)
    ).length;

    const checkCard = (
      cardKey: InsightCardKey,
      hasRealData: boolean,
      hasSampleOnly: boolean,
      missingReason: string
    ): LocalityCardReadinessItem => {
      const cfg = cardConfigByKey.get(cardKey);
      const isEnabledInConfig = cfg?.isEnabled ?? true;
      const title = cfg?.title || cardKey;

      if (!isEnabledInConfig) {
        return {
          cardKey,
          title,
          isEnabledInConfig: false,
          isLiveInProduction: false,
          hasSampleOnly: false,
          reason: 'Disabled in Pages -> Property Price Insights',
        };
      }

      const visible = isInsightCardVisible(
        { hasEnoughData: hasRealData, isSample: false },
        { isProduction: true }
      );

      return {
        cardKey,
        title,
        isEnabledInConfig: true,
        isLiveInProduction: visible,
        hasSampleOnly: !hasRealData && hasSampleOnly,
        reason: visible
          ? 'Live in production'
          : !hasRealData && hasSampleOnly
          ? 'Only sample rows exist (excluded in production)'
          : missingReason,
      };
    };

    const cards: LocalityCardReadinessItem[] = [
      checkCard(
        'heatmap',
        heatmapBuild.hasEnoughData,
        false,
        `Only ${heatmapBuild.markers.length} localities have non-sample rate + coordinates (needs ${config.settings.minLocalitiesForHeatmap})`
      ),
      checkCard(
        'priceTrend',
        realSnapCount >= 2,
        sampleSnapCount >= 2,
        `Need 2+ non-sample quarters in price_snapshots (found ${realSnapCount})`
      ),
      checkCard(
        'askingPrice',
        totalSaleWithArea >= 5,
        false,
        `Only ${totalSaleWithArea} published sale listings with carpet area (needs 5)`
      ),
      checkCard(
        'priceGuide',
        totalSaleListings >= 1,
        false,
        'Needs at least 1 published sale listing'
      ),
      checkCard(
        'registrations',
        realRegCount >= 1,
        sampleRegCount >= 1,
        'No real IGR registration rows imported'
      ),
      checkCard(
        'micromarkets',
        realRegCount >= 1 || realRrCount >= 1,
        sampleRegCount >= 1 || sampleRrCount >= 1,
        'Needs real IGR registration or Ready Reckoner row'
      ),
      checkCard(
        'rentalSupply',
        totalRentListings >= 5,
        false,
        `Only ${totalRentListings} published rent listings (needs 5)`
      ),
      checkCard(
        'developers',
        realLinkedDevCount >= 1,
        samplePublishedProjects.length >= 1,
        'No published real developers with published projects'
      ),
      checkCard(
        'projects',
        realPublishedProjects.length >= 1,
        samplePublishedProjects.length >= 1,
        'No published non-sample projects'
      ),
    ];

    const liveCardCount = cards.filter((c) => c.isLiveInProduction).length;

    return {
      groupSlug: group.groupSlug,
      label: group.label,
      region: group.region,
      childSlugs: group.rows.map((r) => r.slug),
      liveCardCount,
      minCardsRequired: config.settings.minInsightsCardsForSection,
      sectionVisibleInProd:
        config.settings.isSectionEnabled &&
        liveCardCount >= config.settings.minInsightsCardsForSection,
      cards,
    };
  });

  // Deduplicated locality/corridor slug options for manual entry dropdown
  const optionsMap = new Map<string, { slug: string; name: string; parentArea: string }>();
  for (const loc of localityRows) {
    optionsMap.set(loc.slug, {
      slug: loc.slug,
      name: `${loc.name} (${loc.slug})`,
      parentArea: loc.parent_area || loc.name,
    });
    const pSlug = toLocalitySlug(loc.parent_area || loc.name);
    if (pSlug && !optionsMap.has(pSlug)) {
      optionsMap.set(pSlug, {
        slug: pSlug,
        name: `${loc.parent_area || loc.name} corridor (${pSlug})`,
        parentArea: loc.parent_area || loc.name,
      });
    }
  }

  return {
    readyReckonerRows: (rrRows ?? []).map((r) => ({
      ...r,
      rate_psf: Number(r.rate_psf),
      is_sample: Boolean(r.is_sample),
    })),
    batches: (batchRows ?? []).map((b) => ({
      id: b.id,
      data_type: b.data_type as 'ready_reckoner' | 'registrations',
      filename: b.filename,
      source_note: b.source_note,
      unit_in_file: b.unit_in_file as RateUnit,
      row_count: Number(b.row_count),
      imported_at: b.imported_at,
    })),
    localityOptions: Array.from(optionsMap.values()).sort((a, b) => a.name.localeCompare(b.name)),
    readinessMatrix,
  };
}

export async function upsertReadyReckonerRateAdmin(
  rawInput: ReadyReckonerCsvRow & { id?: string }
): Promise<{ success: boolean; error?: string }> {
  const { supabase, user, error: authErr } = await getAuthenticatedAdminClient();
  if (!supabase || !user) return { success: false, error: authErr };

  const parsed = readyReckonerRowSchema.safeParse({
    ...rawInput,
    locality_slug: toLocalitySlug(rawInput.locality_slug || ''),
  });
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues.map((i) => i.message).join(', '),
    };
  }

  const input = parsed.data;
  const { slugToId, knownSlugs } = await loadLocalitySlugMaps(supabase);

  if (knownSlugs.size > 0 && !knownSlugs.has(input.locality_slug)) {
    return {
      success: false,
      error: `Locality slug "${input.locality_slug}" does not exist in localities.`,
    };
  }

  const now = new Date().toISOString();
  const payload = {
    locality_id: slugToId.get(input.locality_slug) ?? null,
    locality_slug: input.locality_slug,
    year: input.year,
    rate_psf: input.rate_psf,
    zone_code: input.zone_code,
    source: input.source,
    is_sample: false,
    imported_by: user.id,
    imported_at: now,
    updated_at: now,
  };

  if (rawInput.id) {
    const { error } = await supabase
      .from('ready_reckoner_rates')
      .update(payload)
      .eq('id', rawInput.id);
    if (error) return { success: false, error: error.message };
  } else {
    const { error } = await supabase
      .from('ready_reckoner_rates')
      .upsert(payload, { onConflict: 'locality_slug,year' });
    if (error) return { success: false, error: error.message };
  }

  revalidatePath('/admin/pages/insights/data');
  revalidatePublicAndInsightsPaths({
    localitySlugs: [input.locality_slug],
    insightLocalitySlugs: [input.locality_slug],
  });

  return { success: true };
}

export async function deleteReadyReckonerRateAdmin(
  id: string
): Promise<{ success: boolean; error?: string }> {
  const { supabase, error: authErr } = await getAuthenticatedAdminClient();
  if (!supabase) return { success: false, error: authErr };

  const uuidCheck = pgUuidSchema('Invalid record ID').safeParse(id);
  if (!uuidCheck.success) {
    return { success: false, error: 'Invalid record ID.' };
  }

  const { data: existing } = await supabase
    .from('ready_reckoner_rates')
    .select('locality_slug')
    .eq('id', id)
    .maybeSingle();

  const { error } = await supabase
    .from('ready_reckoner_rates')
    .delete()
    .eq('id', id);

  if (error) {
    return { success: false, error: error.message };
  }

  revalidatePath('/admin/pages/insights/data');
  revalidatePublicAndInsightsPaths({
    localitySlugs: [existing?.locality_slug],
    insightLocalitySlugs: [existing?.locality_slug],
  });

  return { success: true };
}

export async function previewInsightsCsvAction(params: {
  dataType: 'ready_reckoner' | 'registrations';
  csvText: string;
  unitInFile: RateUnit;
}): Promise<
  | { success: true; preview: CsvPreviewResult<ReadyReckonerCsvRow> | CsvPreviewResult<IgrCsvRow> }
  | { success: false; error: string }
> {
  const { supabase, error: authErr } = await getAuthenticatedAdminClient();
  if (!supabase) return { success: false, error: authErr };

  const { knownSlugs } = await loadLocalitySlugMaps(supabase);

  if (params.dataType === 'ready_reckoner') {
    const preview = previewReadyReckonerCsv(params.csvText, params.unitInFile, knownSlugs);
    return { success: true, preview };
  }

  const preview = previewRegistrationsCsv(params.csvText, params.unitInFile, knownSlugs);
  return { success: true, preview };
}

export async function confirmInsightsCsvImportAction(rawInput: {
  dataType: 'ready_reckoner' | 'registrations';
  csvText: string;
  unitInFile: RateUnit;
  filename: string;
  sourceNote: string;
}): Promise<{
  success: boolean;
  batchId?: string;
  importedCount?: number;
  error?: string;
}> {
  const { supabase, user, error: authErr } = await getAuthenticatedAdminClient();
  if (!supabase || !user) return { success: false, error: authErr };

  const parsedArgs = confirmImportInputSchema.safeParse(rawInput);
  if (!parsedArgs.success) {
    return {
      success: false,
      error: parsedArgs.error.issues.map((i) => i.message).join(', '),
    };
  }

  const { dataType, csvText, unitInFile, filename, sourceNote } = parsedArgs.data;
  const { slugToId, knownSlugs } = await loadLocalitySlugMaps(supabase);
  const now = new Date().toISOString();

  if (dataType === 'ready_reckoner') {
    const preview = previewReadyReckonerCsv(csvText, unitInFile, knownSlugs);
    if (!preview.ok || preview.validRows.length === 0) {
      return {
        success: false,
        error:
          preview.globalError ||
          preview.rowErrors.map((e) => `Row ${e.rowNumber}: ${e.errors.join('; ')}`).join(' | ') ||
          'No valid Ready Reckoner rows to import.',
      };
    }

    const { data: batch, error: batchErr } = await supabase
      .from('insights_import_batches')
      .insert({
        data_type: 'ready_reckoner',
        filename,
        source_note: sourceNote,
        unit_in_file: unitInFile,
        row_count: preview.validRows.length,
        imported_by: user.id,
        imported_at: now,
      })
      .select('id')
      .single();

    if (batchErr || !batch) {
      return { success: false, error: batchErr?.message || 'Could not create import batch record.' };
    }

    const rowsToUpsert = preview.validRows.map(({ data: d }) => ({
      locality_id: slugToId.get(d.locality_slug) ?? null,
      locality_slug: d.locality_slug,
      year: d.year,
      rate_psf: d.rate_psf,
      zone_code: d.zone_code,
      source: sourceNote || d.source,
      is_sample: false,
      import_batch_id: batch.id,
      imported_by: user.id,
      imported_at: now,
      updated_at: now,
    }));

    const { error: upsertErr } = await supabase
      .from('ready_reckoner_rates')
      .upsert(rowsToUpsert, { onConflict: 'locality_slug,year' });

    if (upsertErr) {
      await supabase.from('insights_import_batches').delete().eq('id', batch.id);
      return { success: false, error: upsertErr.message };
    }

    const slugs = rowsToUpsert.map((r) => r.locality_slug);
    revalidatePath('/admin/pages/insights/data');
    revalidatePublicAndInsightsPaths({ localitySlugs: slugs, insightLocalitySlugs: slugs });

    return {
      success: true,
      batchId: batch.id,
      importedCount: rowsToUpsert.length,
    };
  }

  // Registrations (aggregates only)
  const preview = previewRegistrationsCsv(csvText, unitInFile, knownSlugs);
  if (!preview.ok || preview.validRows.length === 0) {
    return {
      success: false,
      error:
        preview.globalError ||
        preview.rowErrors.map((e) => `Row ${e.rowNumber}: ${e.errors.join('; ')}`).join(' | ') ||
        'No valid Registration aggregate rows to import.',
    };
  }

  const { data: batch, error: batchErr } = await supabase
    .from('insights_import_batches')
    .insert({
      data_type: 'registrations',
      filename,
      source_note: sourceNote,
      unit_in_file: unitInFile,
      row_count: preview.validRows.length,
      imported_by: user.id,
      imported_at: now,
    })
    .select('id')
    .single();

  if (batchErr || !batch) {
    return { success: false, error: batchErr?.message || 'Could not create import batch record.' };
  }

  const rowsToUpsert = preview.validRows.map(({ data: d }) => ({
    locality_id: slugToId.get(d.locality_slug) ?? null,
    locality_slug: d.locality_slug,
    period_start: d.period_start,
    period_end: d.period_end,
    transactions: d.transactions,
    gross_value: d.gross_value,
    avg_rate_psf: d.avg_rate_psf,
    source: sourceNote || d.source,
    is_sample: false,
    import_batch_id: batch.id,
    imported_by: user.id,
    imported_at: now,
    updated_at: now,
  }));

  const { error: upsertErr } = await supabase
    .from('registrations')
    .upsert(rowsToUpsert, { onConflict: 'locality_slug,period_start,period_end' });

  if (upsertErr) {
    await supabase.from('insights_import_batches').delete().eq('id', batch.id);
    return { success: false, error: upsertErr.message };
  }

  const slugs = rowsToUpsert.map((r) => r.locality_slug);
  revalidatePath('/admin/pages/insights/data');
  revalidatePublicAndInsightsPaths({ localitySlugs: slugs, insightLocalitySlugs: slugs });

  return {
    success: true,
    batchId: batch.id,
    importedCount: rowsToUpsert.length,
  };
}

export async function deleteImportBatchAdmin(
  batchId: string
): Promise<{ success: boolean; error?: string }> {
  const { supabase, error: authErr } = await getAuthenticatedAdminClient();
  if (!supabase) return { success: false, error: authErr };

  const uuidCheck = pgUuidSchema('Invalid batch ID').safeParse(batchId);
  if (!uuidCheck.success) {
    return { success: false, error: 'Invalid batch ID.' };
  }

  const { error } = await supabase
    .from('insights_import_batches')
    .delete()
    .eq('id', batchId);

  if (error) {
    return { success: false, error: error.message };
  }

  revalidatePath('/admin/pages/insights/data');
  revalidatePublicAndInsightsPaths();
  return { success: true };
}
