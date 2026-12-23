export const AUTO_HERO_PROPERTY_STAT = 'auto';

const LEGACY_STATIC_PLACEHOLDERS = new Set(['auto', '500+']);

/**
 * Returns true when Hero "Verified Properties" should be derived dynamically
 * from live published listings rather than an explicit admin text override.
 */
export function isAutoHeroPropertyStat(rawSetting?: string | null): boolean {
  const trimmed = rawSetting?.trim() ?? '';
  if (!trimmed) return true;
  return LEGACY_STATIC_PLACEHOLDERS.has(trimmed.toLowerCase());
}

/**
 * Resolves the Hero "Verified Properties" counter string from settings + live DB count.
 */
export function resolveHeroPropertyStat(
  rawSetting?: string | null,
  livePublishedCount?: number | null
): string {
  if (!isAutoHeroPropertyStat(rawSetting)) {
    return rawSetting!.trim();
  }

  if (
    typeof livePublishedCount === 'number' &&
    Number.isFinite(livePublishedCount) &&
    livePublishedCount >= 0
  ) {
    return String(Math.floor(livePublishedCount));
  }

  return '—';
}
