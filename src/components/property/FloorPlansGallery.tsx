import React from 'react';
import Image from 'next/image';
import { ExternalLink, FileText } from 'lucide-react';
import { isConfiguredNextImageSrc } from '@/lib/utils/property-gallery';
import type { ResolvedMediaItem } from '@/lib/utils/effective-media';

interface FloorPlanDisplayItem extends ResolvedMediaItem {
  label?: string;
}

export function FloorPlansGallery({
  title,
  floorPlans,
}: {
  title: string;
  floorPlans: FloorPlanDisplayItem[];
}) {
  if (!floorPlans || floorPlans.length === 0) {
    return null;
  }

  return (
    <div className="bg-white rounded-2xl p-6 sm:p-8 border border-border shadow-sm space-y-4">
      <div>
        <h2 className="text-xl font-bold font-heading text-ink">Floor Plans</h2>
        <p className="text-xs text-muted mt-0.5">
          Layout dimensions and unit plans for {title}
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {floorPlans.map((fp, idx) => {
          const isPdf = fp.kind === 'document' || /\.pdf(\?|$)/i.test(fp.url);
          const itemLabel = fp.label || `Floor Plan ${idx + 1}`;

          if (isPdf) {
            return (
              <a
                key={`${fp.url}-${idx}`}
                href={fp.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface/60 p-4 hover:border-brand-orange transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-lg bg-brand-orange/10 text-brand-orange flex items-center justify-center shrink-0">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-ink truncate">{itemLabel}</p>
                    <p className="text-xs text-muted">PDF Floor Plan</p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-brand-orange shrink-0">
                  <span>View PDF</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </span>
              </a>
            );
          }

          return (
            <div
              key={`${fp.url}-${idx}`}
              className="rounded-xl border border-border overflow-hidden bg-surface/40 flex flex-col"
            >
              <a
                href={fp.url}
                target="_blank"
                rel="noopener noreferrer"
                className="relative block aspect-[4/3] w-full bg-gray-100 group"
              >
                <Image
                  src={fp.url}
                  alt={`${title} — ${itemLabel}`}
                  fill
                  sizes="(max-width: 640px) 100vw, 420px"
                  unoptimized={!isConfiguredNextImageSrc(fp.url)}
                  className="object-contain p-2 group-hover:scale-[1.02] transition-transform duration-300"
                />
              </a>
              <div className="px-3.5 py-2.5 bg-white border-t border-border flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-ink truncate">
                  {itemLabel}
                </span>
                <a
                  href={fp.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-brand-orange hover:underline shrink-0"
                >
                  <span>Full View</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
