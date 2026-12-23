'use server';

import { getAuthenticatedAdminClient } from './admin-auth-guard';
import { getGlobalSettings, updateSettings } from './global-settings';
import { revalidatePublicAndInsightsPaths } from './revalidate-public';

export type InsightsDataSourceMode = 'disabled' | 'csv_excel' | 'external_api';

export interface InsightsProviderSettings {
  mode: InsightsDataSourceMode;
  providerName: string;
  endpointUrl: string;
  hasServerApiKey: boolean;
}

const VALID_MODES = new Set<InsightsDataSourceMode>(['disabled', 'csv_excel', 'external_api']);

export async function getInsightsProviderSettings(): Promise<InsightsProviderSettings> {
  const settings = await getGlobalSettings();
  const rawMode = (settings.insights_data_source_mode || 'disabled') as InsightsDataSourceMode;
  const mode: InsightsDataSourceMode = VALID_MODES.has(rawMode) ? rawMode : 'disabled';

  return {
    mode,
    providerName: settings.insights_api_provider_name || '',
    endpointUrl: settings.insights_api_endpoint_url || '',
    hasServerApiKey: Boolean(process.env.INSIGHTS_API_KEY?.trim()),
  };
}

export async function saveInsightsProviderSettings(input: {
  mode: InsightsDataSourceMode;
  providerName: string;
  endpointUrl: string;
}): Promise<{ success: boolean; error?: string }> {
  const { supabase: client, error: authErr } = await getAuthenticatedAdminClient();
  if (!client) return { success: false, error: authErr || 'Unauthorized' };

  const mode: InsightsDataSourceMode = VALID_MODES.has(input.mode) ? input.mode : 'disabled';
  const cleanEndpoint = input.endpointUrl.trim();
  if (cleanEndpoint) {
    try {
      const url = new URL(cleanEndpoint);
      if (url.protocol !== 'https:' && url.protocol !== 'http:') {
        return { success: false, error: 'External API Endpoint URL must start with https:// or http://.' };
      }
    } catch {
      return { success: false, error: 'Please enter a valid External API Endpoint URL.' };
    }
  }

  const res = await updateSettings({
    insights_data_source_mode: mode,
    insights_api_provider_name: input.providerName.trim(),
    insights_api_endpoint_url: cleanEndpoint,
  });

  if (res.error) {
    return { success: false, error: res.error };
  }

  await revalidatePublicAndInsightsPaths();
  return { success: true };
}

/**
 * Pluggable server-side external API adapter for external real-estate/registration
 * data providers (activated when mode === 'external_api' and INSIGHTS_API_KEY env is set).
 */
export async function fetchExternalLocalityBenchmark(localitySlug: string): Promise<{
  avgPricePsf?: number;
  transactions?: number;
  periodLabel?: string;
  sourceName?: string;
} | null> {
  const config = await getInsightsProviderSettings();
  const apiKey = process.env.INSIGHTS_API_KEY?.trim();
  if (config.mode !== 'external_api' || !config.endpointUrl || !apiKey) {
    return null;
  }

  try {
    const endpoint = new URL(config.endpointUrl);
    endpoint.searchParams.set('locality', localitySlug);

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    const res = await fetch(endpoint.toString(), {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        Accept: 'application/json',
      },
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (!res.ok) return null;
    const payload = (await res.json()) as Record<string, unknown>;

    const avgPricePsf = Number(payload.avgPricePsf ?? payload.avg_price_psf);
    const transactions = Number(payload.transactions ?? payload.count);

    return {
      avgPricePsf: Number.isFinite(avgPricePsf) && avgPricePsf > 0 ? avgPricePsf : undefined,
      transactions: Number.isFinite(transactions) && transactions >= 0 ? transactions : undefined,
      periodLabel: typeof payload.periodLabel === 'string' ? payload.periodLabel : undefined,
      sourceName: config.providerName || 'Verified Market API',
    };
  } catch (err) {
    console.warn('[insights-provider] External API lookup failed:', err);
    return null;
  }
}
