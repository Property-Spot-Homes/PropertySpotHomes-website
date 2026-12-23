import { z } from 'zod';

export const SQM_TO_SQFT_FACTOR = 10.7639;
export type RateUnit = 'psf' | 'psm';

export const igrRowSchema = z
  .object({
    locality_slug: z.string().trim().min(1, 'locality_slug is required'),
    period_start: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Expected period_start YYYY-MM-DD'),
    period_end: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Expected period_end YYYY-MM-DD'),
    transactions: z.coerce.number().int().nonnegative('transactions must be >= 0'),
    gross_value: z.coerce.number().nonnegative('gross_value must be >= 0'),
    avg_rate_psf: z.coerce.number().nonnegative('avg_rate_psf must be >= 0'),
    source: z.string().trim().optional().default('IGR Maharashtra'),
  })
  .refine((d) => d.period_end >= d.period_start, {
    message: 'period_end must be on or after period_start',
    path: ['period_end'],
  });

export type IgrCsvRow = z.infer<typeof igrRowSchema>;

export const readyReckonerRowSchema = z.object({
  locality_slug: z.string().trim().min(1, 'locality_slug is required'),
  year: z.coerce
    .number()
    .int('Year must be a whole integer')
    .min(2000, 'Year must be 2000 or later')
    .max(2100, 'Year must be 2100 or earlier'),
  rate_psf: z.coerce.number().positive('Rate must be greater than 0'),
  zone_code: z
    .string()
    .trim()
    .max(60)
    .optional()
    .nullable()
    .transform((v) => (v && v.trim() !== '' ? v.trim() : null)),
  source: z
    .string()
    .trim()
    .optional()
    .default('Maharashtra Ready Reckoner (ASR)')
    .transform((v) => v || 'Maharashtra Ready Reckoner (ASR)'),
});

export type ReadyReckonerCsvRow = z.infer<typeof readyReckonerRowSchema>;

/**
 * Header aliases shared with `scripts/import-igr-ready-reckoner.ts` & `scripts/README.md`.
 */
export const IGR_COLUMN_MAP: Record<string, string> = {
  locality_slug: 'locality_slug',
  locality: 'locality_slug',
  micro_market: 'locality_slug',
  village_slug: 'locality_slug',
  period_start: 'period_start',
  from_date: 'period_start',
  period_end: 'period_end',
  to_date: 'period_end',
  transactions: 'transactions',
  reg_count: 'transactions',
  total_registrations: 'transactions',
  gross_value: 'gross_value',
  gross_sales_value: 'gross_value',
  consideration_inr: 'gross_value',
  avg_rate_psf: 'avg_rate_psf',
  registered_rate_psf: 'avg_rate_psf',
  rate_psf: 'avg_rate_psf',
  avg_rate_psm: 'avg_rate_psf',
  registered_rate_psm: 'avg_rate_psf',
  rate_psm: 'avg_rate_psf',
  source: 'source',
};

export const RR_COLUMN_MAP: Record<string, string> = {
  locality_slug: 'locality_slug',
  locality: 'locality_slug',
  year: 'year',
  asr_year: 'year',
  financial_year_start: 'year',
  rate_psf: 'rate_psf',
  rr_rate_psf: 'rate_psf',
  residential_rate_psf: 'rate_psf',
  rate_psm: 'rate_psf',
  rr_rate_psm: 'rate_psf',
  residential_rate_psm: 'rate_psf',
  zone_code: 'zone_code',
  sub_zone: 'zone_code',
  source: 'source',
};

const PII_TOKEN_SET = new Set([
  'name',
  'fullname',
  'buyer',
  'purchaser',
  'seller',
  'vendor',
  'owner',
  'party',
  'executant',
  'claimant',
  'pan',
  'pancard',
  'aadhaar',
  'aadhar',
  'uid',
  'address',
  'street',
  'mobile',
  'phone',
  'email',
  'contact',
]);

const PII_PHRASE_SET = new Set([
  'first_name',
  'last_name',
  'full_name',
  'buyer_name',
  'seller_name',
  'purchaser_name',
  'vendor_name',
  'party_name',
  'owner_name',
  'first_party',
  'second_party',
  'pan_no',
  'pan_number',
  'aadhaar_no',
  'aadhar_no',
  'party_address',
  'residential_address',
  'correspondence_address',
  'mobile_no',
  'phone_no',
  'email_id',
  'flat_no',
  'unit_no',
  'door_no',
  'document_no',
  'doc_no',
  'registration_no',
  'deed_no',
]);

export interface PersonalDataCheckResult {
  rejected: boolean;
  matchedColumns: string[];
  error?: string;
}

/**
 * Rejects any CSV containing personal/party/address/PAN/contact headers
 * so only strictly aggregated records can ever be uploaded.
 */
export function detectPersonalDataHeaders(
  rawHeaders: readonly string[]
): PersonalDataCheckResult {
  const matched: string[] = [];

  for (const raw of rawHeaders) {
    const trimmed = raw.trim();
    if (!trimmed) continue;
    const normalized = trimmed
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '');
    const tokens = normalized.split('_').filter(Boolean);

    const hasPiiToken = tokens.some((t) => PII_TOKEN_SET.has(t));
    const hasPiiPhrase = PII_PHRASE_SET.has(normalized);

    if (hasPiiToken || hasPiiPhrase) {
      matched.push(trimmed);
    }
  }

  if (matched.length > 0) {
    return {
      rejected: true,
      matchedColumns: matched,
      error: `Upload rejected: file contains columns that appear to be personal/party data (${matched.join(
        ', '
      )}). Only aggregate locality-level data is allowed.`,
    };
  }

  return { rejected: false, matchedColumns: [] };
}

/**
 * Converts a price per sq.ft or ₹/sq.metre value into canonical ₹/sq.ft (rounded to 2 decimals).
 */
export function convertRateToPsf(rawRate: number, unit: RateUnit): number {
  if (!Number.isFinite(rawRate) || rawRate < 0) return NaN;
  const converted = unit === 'psm' ? rawRate / SQM_TO_SQFT_FACTOR : rawRate;
  return Math.round(converted * 100) / 100;
}

export function normalizeCsvSlug(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^\w-]+/g, '')
    .replace(/--+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function parseCsvLine(line: string): string[] {
  const fields: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      fields.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  fields.push(current.trim());
  return fields;
}

export function parseCsvWithHeaders(
  rawText: string,
  columnMap: Record<string, string>
): {
  rawHeaders: string[];
  canonicalHeaders: string[];
  rows: Record<string, string>[];
} {
  const cleaned = rawText.replace(/^\uFEFF/, '');
  const lines = cleaned.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) {
    throw new Error('CSV must contain a header row and at least one data row.');
  }

  const rawHeaders = parseCsvLine(lines[0]);
  const normalizedHeaders = rawHeaders.map((h) => h.toLowerCase().trim().replace(/\s+/g, '_'));
  const canonicalHeaders = normalizedHeaders.map((h) => columnMap[h] ?? h);

  const rows = lines.slice(1).map((line) => {
    const values = parseCsvLine(line);
    const record: Record<string, string> = {};
    canonicalHeaders.forEach((key, idx) => {
      record[key] = values[idx] ?? '';
    });
    return record;
  });

  return { rawHeaders, canonicalHeaders, rows };
}

export interface CsvRowValidationError {
  rowNumber: number;
  rawLocality: string;
  errors: string[];
}

export interface CsvPreviewResult<T> {
  ok: boolean;
  globalError: string | null;
  piiRejectedColumns: string[];
  headers: string[];
  totalRows: number;
  validRows: Array<{ rowNumber: number; data: T }>;
  rowErrors: CsvRowValidationError[];
}

function cleanNumericString(val: string | undefined): string {
  return (val || '').replace(/[₹,\s]/g, '');
}

export function previewReadyReckonerCsv(
  csvText: string,
  unitInFile: RateUnit,
  knownLocalitySlugs?: ReadonlySet<string>
): CsvPreviewResult<ReadyReckonerCsvRow> {
  let parsedCsv: ReturnType<typeof parseCsvWithHeaders>;
  try {
    parsedCsv = parseCsvWithHeaders(csvText, RR_COLUMN_MAP);
  } catch (err) {
    return {
      ok: false,
      globalError: err instanceof Error ? err.message : 'Invalid CSV file.',
      piiRejectedColumns: [],
      headers: [],
      totalRows: 0,
      validRows: [],
      rowErrors: [],
    };
  }

  const piiCheck = detectPersonalDataHeaders(parsedCsv.rawHeaders);
  if (piiCheck.rejected) {
    return {
      ok: false,
      globalError: piiCheck.error || 'Personal data columns detected.',
      piiRejectedColumns: piiCheck.matchedColumns,
      headers: parsedCsv.rawHeaders,
      totalRows: parsedCsv.rows.length,
      validRows: [],
      rowErrors: [],
    };
  }

  const validRows: Array<{ rowNumber: number; data: ReadyReckonerCsvRow }> = [];
  const rowErrors: CsvRowValidationError[] = [];

  parsedCsv.rows.forEach((row, idx) => {
    const rowNumber = idx + 2;
    const rawRateStr = cleanNumericString(row.rate_psf);
    const numericRate = rawRateStr === '' ? NaN : Number(rawRateStr);
    const ratePsf = convertRateToPsf(numericRate, unitInFile);
    const normalizedSlug = normalizeCsvSlug(row.locality_slug || '');

    const result = readyReckonerRowSchema.safeParse({
      ...row,
      locality_slug: normalizedSlug,
      rate_psf: Number.isFinite(ratePsf) ? ratePsf : -1,
      zone_code: row.zone_code || null,
      source: row.source || 'Maharashtra Ready Reckoner (ASR)',
    });

    const errors: string[] = [];
    if (!result.success) {
      errors.push(...result.error.issues.map((i) => i.message));
    }
    if (
      normalizedSlug &&
      knownLocalitySlugs &&
      knownLocalitySlugs.size > 0 &&
      !knownLocalitySlugs.has(normalizedSlug)
    ) {
      errors.push(`Unknown locality_slug "${normalizedSlug}"`);
    }

    if (errors.length > 0 || !result.success) {
      rowErrors.push({
        rowNumber,
        rawLocality: row.locality_slug || '',
        errors,
      });
    } else {
      validRows.push({ rowNumber, data: result.data });
    }
  });

  return {
    ok: rowErrors.length === 0 && validRows.length > 0,
    globalError:
      validRows.length === 0 && rowErrors.length > 0
        ? 'All rows failed validation. Fix the highlighted rows and re-upload.'
        : null,
    piiRejectedColumns: [],
    headers: parsedCsv.rawHeaders,
    totalRows: parsedCsv.rows.length,
    validRows,
    rowErrors,
  };
}

export function previewRegistrationsCsv(
  csvText: string,
  unitInFile: RateUnit,
  knownLocalitySlugs?: ReadonlySet<string>
): CsvPreviewResult<IgrCsvRow> {
  let parsedCsv: ReturnType<typeof parseCsvWithHeaders>;
  try {
    parsedCsv = parseCsvWithHeaders(csvText, IGR_COLUMN_MAP);
  } catch (err) {
    return {
      ok: false,
      globalError: err instanceof Error ? err.message : 'Invalid CSV file.',
      piiRejectedColumns: [],
      headers: [],
      totalRows: 0,
      validRows: [],
      rowErrors: [],
    };
  }

  const piiCheck = detectPersonalDataHeaders(parsedCsv.rawHeaders);
  if (piiCheck.rejected) {
    return {
      ok: false,
      globalError: piiCheck.error || 'Personal data columns detected.',
      piiRejectedColumns: piiCheck.matchedColumns,
      headers: parsedCsv.rawHeaders,
      totalRows: parsedCsv.rows.length,
      validRows: [],
      rowErrors: [],
    };
  }

  const validRows: Array<{ rowNumber: number; data: IgrCsvRow }> = [];
  const rowErrors: CsvRowValidationError[] = [];

  parsedCsv.rows.forEach((row, idx) => {
    const rowNumber = idx + 2;
    const rawRateStr = cleanNumericString(row.avg_rate_psf);
    const numericRate = rawRateStr === '' ? NaN : Number(rawRateStr);
    const ratePsf = convertRateToPsf(numericRate, unitInFile);
    const normalizedSlug = normalizeCsvSlug(row.locality_slug || '');

    const result = igrRowSchema.safeParse({
      ...row,
      locality_slug: normalizedSlug,
      gross_value: cleanNumericString(row.gross_value),
      transactions: (row.transactions || '').replace(/[,\s]/g, ''),
      avg_rate_psf: Number.isFinite(ratePsf) ? ratePsf : -1,
      source: row.source || 'IGR Maharashtra',
    });

    const errors: string[] = [];
    if (!result.success) {
      errors.push(...result.error.issues.map((i) => i.message));
    }
    if (
      normalizedSlug &&
      knownLocalitySlugs &&
      knownLocalitySlugs.size > 0 &&
      !knownLocalitySlugs.has(normalizedSlug)
    ) {
      errors.push(`Unknown locality_slug "${normalizedSlug}"`);
    }

    if (errors.length > 0 || !result.success) {
      rowErrors.push({
        rowNumber,
        rawLocality: row.locality_slug || '',
        errors,
      });
    } else {
      validRows.push({ rowNumber, data: result.data });
    }
  });

  return {
    ok: rowErrors.length === 0 && validRows.length > 0,
    globalError:
      validRows.length === 0 && rowErrors.length > 0
        ? 'All rows failed validation. Fix the highlighted rows and re-upload.'
        : null,
    piiRejectedColumns: [],
    headers: parsedCsv.rawHeaders,
    totalRows: parsedCsv.rows.length,
    validRows,
    rowErrors,
  };
}
