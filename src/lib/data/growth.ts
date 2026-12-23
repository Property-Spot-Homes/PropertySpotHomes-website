export interface GrowthYearRow {
  fy: string;
  current: boolean;
  locationsServed: readonly string[];
  sqftSold: number;
  employees: number;
  soldValueCr: number;
  propertiesEnrolled: number;
}

export type GrowthMetricKey =
  | 'sqftSold'
  | 'employees'
  | 'soldValueCr'
  | 'propertiesEnrolled';

export interface GrowthMetricConfig {
  key: GrowthMetricKey;
  label: string;
  aggregation: 'sum' | 'latest';
}

export const GROWTH_METRICS: readonly GrowthMetricConfig[] = [
  { key: 'sqftSold', label: 'Sq.ft Sold', aggregation: 'sum' },
  { key: 'employees', label: 'No. of Employees', aggregation: 'latest' },
  { key: 'soldValueCr', label: 'Sold Value (Cr)', aggregation: 'sum' },
  { key: 'propertiesEnrolled', label: 'No. of Properties Enrolled', aggregation: 'sum' },
] as const;

export const GROWTH_DATA: readonly GrowthYearRow[] = [
  {
    fy: 'FY 21-22',
    current: false,
    locationsServed: ['Vasai'],
    sqftSold: 13500,
    employees: 3,
    soldValueCr: 10.125,
    propertiesEnrolled: 33,
  },
  {
    fy: 'FY 22-23',
    current: false,
    locationsServed: ['Vasai', 'Naigaon'],
    sqftSold: 22500,
    employees: 5,
    soldValueCr: 17.775,
    propertiesEnrolled: 126,
  },
  {
    fy: 'FY 23-24',
    current: false,
    locationsServed: ['Palghar', 'Vasai', 'Naigaon'],
    sqftSold: 31500,
    employees: 7,
    soldValueCr: 26.145,
    propertiesEnrolled: 352,
  },
  {
    fy: 'FY 24-25',
    current: false,
    locationsServed: ['Palghar', 'Vasai', 'Virar', 'Naigaon'],
    sqftSold: 42750,
    employees: 12,
    soldValueCr: 37.1925,
    propertiesEnrolled: 653,
  },
  {
    fy: 'FY 25-26',
    current: false,
    locationsServed: [
      'Palghar',
      'Vasai',
      'Virar',
      'Nalasopara',
      'Naigaon',
      'Mirar Road',
      'Dahisar',
      'Borivali',
      'Kandivali',
    ],
    sqftSold: 95726,
    employees: 25,
    soldValueCr: 83.28162,
    propertiesEnrolled: 993,
  },
  {
    fy: 'FY 26-27',
    current: true,
    locationsServed: [
      'Palghar',
      'Vasai',
      'Virar',
      'Nalasopara',
      'Naigaon',
      'Mirar Road',
      'Dahisar',
      'Borivali',
      'Kandivali',
      'Malad',
    ],
    sqftSold: 62000,
    employees: 35,
    soldValueCr: 60.76,
    propertiesEnrolled: 1764,
  },
] as const;

export const GROWTH_SECTION_SUBTITLE =
  'Year-wise sq.ft sold, sold value, employees and properties enrolled, from FY 21-22 to FY 26-27 (Current).';

const EN_IN_EXACT_FORMATTER = new Intl.NumberFormat('en-IN', {
  maximumFractionDigits: 10,
});

export function formatGrowthNumber(value: number): string {
  return EN_IN_EXACT_FORMATTER.format(value);
}

export function roundToFiveDecimals(value: number): number {
  return Math.round((value + Number.EPSILON) * 100000) / 100000;
}

export function getGrowthMetricHeadline(
  rows: readonly GrowthYearRow[],
  metric: GrowthMetricConfig
): { value: number; periodLabel: string } {
  if (rows.length === 0) {
    return { value: 0, periodLabel: '' };
  }

  if (metric.aggregation === 'latest') {
    const latestRow = rows.find((row) => row.current) ?? rows[rows.length - 1];
    return {
      value: latestRow[metric.key],
      periodLabel: latestRow.current ? `${latestRow.fy} (Current)` : latestRow.fy,
    };
  }

  const total = rows.reduce((sum, row) => sum + row[metric.key], 0);
  return {
    value: roundToFiveDecimals(total),
    periodLabel: `Total, ${rows[0].fy} to ${rows[rows.length - 1].fy}`,
  };
}

export function getAddedLocationsForRow(
  rows: readonly GrowthYearRow[],
  index: number
): string[] {
  if (index <= 0 || index >= rows.length) {
    return [];
  }
  const previousLocations = new Set(rows[index - 1].locationsServed);
  return rows[index].locationsServed.filter((loc) => !previousLocations.has(loc));
}

export function getGrowthRowByFy(
  fy: string,
  rows: readonly GrowthYearRow[] = GROWTH_DATA
): GrowthYearRow | undefined {
  return rows.find((row) => row.fy === fy);
}

/**
 * Data accessor structured for future migration to a database/API or Admin CMS.
 */
export function getGrowthData(): readonly GrowthYearRow[] {
  return GROWTH_DATA;
}
