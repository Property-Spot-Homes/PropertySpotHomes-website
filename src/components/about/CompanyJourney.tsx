import React from 'react';
import {
  Flag,
  Rocket,
  Map,
  Target,
  TrendingUp,
  Award,
  Building,
  Sparkles,
} from 'lucide-react';
import type { AboutMilestoneItem } from '@/lib/types/about';
import {
  GROWTH_DATA,
  formatGrowthNumber,
  getGrowthRowByFy,
} from '@/lib/data/growth';

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  Flag,
  Rocket,
  Map,
  Target,
  TrendingUp,
  Award,
  Building,
  Sparkles,
};

function buildCurrentGrowthDescription(): string {
  const row = getGrowthRowByFy('FY 26-27', GROWTH_DATA);
  if (!row) return '';
  return `Currently serving ${row.locationsServed.join(', ')} with ${formatGrowthNumber(row.employees)} employees and ${formatGrowthNumber(row.propertiesEnrolled)} properties enrolled.`;
}

const DEFAULT_MILESTONES: AboutMilestoneItem[] = [
  {
    year: '2018',
    title: 'Company Founded',
    description:
      'Property Spot started with a small team in Vasai, aiming to bring transparency to local real estate.',
    icon: 'Flag',
  },
  {
    year: '2020',
    title: 'Digital Expansion',
    description:
      'Launched our first online portal, helping customers discover properties during the lockdown safely.',
    icon: 'Rocket',
  },
  {
    year: '2023',
    title: 'Palghar Expansion',
    description: 'Expanded our operations to the Palghar district.',
    icon: 'Map',
    fy: 'FY 23-24',
  },
  {
    year: '2025',
    title: 'Zero Brokerage Model',
    description:
      'Pioneered the zero-brokerage primary sales model in the Western Suburbs.',
    icon: 'Target',
    fy: 'FY 25-26',
  },
  {
    year: '2026',
    title: 'Current Growth',
    description: buildCurrentGrowthDescription(),
    icon: 'TrendingUp',
    fy: 'FY 26-27',
  },
];

export interface CompanyJourneyProps {
  title?: string;
  subtitle?: string;
  milestones?: AboutMilestoneItem[];
}

export function CompanyJourney({
  title = 'Our Journey',
  subtitle = 'From a small office in Vasai to a leading real estate platform, here is how we grew over the years.',
  milestones = DEFAULT_MILESTONES,
}: CompanyJourneyProps) {
  const displayMilestones =
    milestones && milestones.length > 0 ? milestones : DEFAULT_MILESTONES;

  return (
    <section className="py-20 bg-surface border-y border-border">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-4xl font-extrabold text-ink font-heading mb-4">
            {title}
          </h2>
          <p className="text-lg text-body max-w-2xl mx-auto">{subtitle}</p>
        </div>

        <div className="relative">
          {/* Vertical Line */}
          <div className="hidden md:block absolute left-1/2 top-0 bottom-0 w-1 bg-border -translate-x-1/2 rounded-full" />

          <div className="space-y-12 md:space-y-0">
            {displayMilestones.map((milestone, index) => {
              const isEven = index % 2 === 0;
              const Icon = ICON_MAP[milestone.icon] || Flag;
              const growthRow = milestone.fy
                ? getGrowthRowByFy(milestone.fy, GROWTH_DATA)
                : undefined;
              const fyLabel = growthRow
                ? growthRow.current
                  ? `${growthRow.fy} (Current)`
                  : growthRow.fy
                : undefined;

              const description =
                growthRow && growthRow.current
                  ? `Currently serving ${growthRow.locationsServed.join(', ')} with ${formatGrowthNumber(growthRow.employees)} employees and ${formatGrowthNumber(growthRow.propertiesEnrolled)} properties enrolled.`
                  : milestone.description;

              const chips = growthRow
                ? [
                    `${fyLabel} · ${formatGrowthNumber(growthRow.employees)} employees`,
                    `${fyLabel} · Locations: ${growthRow.locationsServed.join(', ')}`,
                    `${fyLabel} · Sold Value: ${formatGrowthNumber(growthRow.soldValueCr)} Cr`,
                    `${fyLabel} · ${formatGrowthNumber(growthRow.sqftSold)} sq.ft sold`,
                  ]
                : [];

              return (
                <div
                  key={milestone.year + index}
                  className={`relative flex flex-col md:flex-row items-center ${isEven ? 'md:flex-row-reverse' : ''} group`}
                >
                  {/* Timeline Dot */}
                  <div className="hidden md:flex absolute left-1/2 -translate-x-1/2 w-12 h-12 bg-white border-4 border-brand-orange rounded-full items-center justify-center z-10 transition-transform motion-reduce:transition-none group-hover:scale-110 motion-reduce:group-hover:scale-100 duration-300">
                    <Icon className="w-5 h-5 text-brand-orange" />
                  </div>

                  {/* Mobile Dot */}
                  <div className="md:hidden flex w-12 h-12 bg-white border-4 border-brand-orange rounded-full items-center justify-center z-10 mb-4 shrink-0 shadow-sm">
                    <Icon className="w-5 h-5 text-brand-orange" />
                  </div>

                  {/* Content Card */}
                  <div
                    className={`w-full md:w-1/2 ${isEven ? 'md:pl-12 lg:pl-16 text-center md:text-left' : 'md:pr-12 lg:pr-16 text-center md:text-right'}`}
                  >
                    <div className="bg-white p-6 rounded-2xl shadow-sm border border-border group-hover:shadow-md transition-shadow motion-reduce:transition-none relative">
                      {/* Connecting arrow (desktop only) */}
                      <div
                        className={`hidden md:block absolute top-6 w-4 h-4 bg-white border-border border-b border-l transform rotate-45 ${isEven ? '-left-2 border-t-0 border-r-0' : '-right-2 border-t border-r border-b-0 border-l-0'}`}
                      />

                      <span className="inline-block px-3 py-1 bg-brand-orange/10 text-brand-orange font-bold text-sm rounded-full mb-3">
                        {milestone.year}
                      </span>
                      <h3 className="text-xl font-bold text-ink mb-2">
                        {milestone.title}
                      </h3>
                      <p className="text-body leading-relaxed">{description}</p>

                      {chips.length > 0 && (
                        <div
                          className={`mt-4 pt-4 border-t border-border flex flex-wrap gap-2 justify-center ${isEven ? 'md:justify-start' : 'md:justify-end'}`}
                        >
                          {chips.map((chip) => (
                            <span
                              key={chip}
                              className="inline-block px-3 py-1 rounded-full text-xs font-medium bg-surface border border-border text-ink leading-snug text-left"
                            >
                              {chip}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
