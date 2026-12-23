import React from 'react';
import type { LegalPageData } from '@/lib/types/cms-pages';
import {
  OFFICIAL_CONTACT_EMAIL,
  OFFICIAL_OFFICE_ADDRESS,
  OFFICIAL_RERA_NUMBER,
  OFFICIAL_SUPPORT_PHONE,
} from '@/lib/constants/company';

function renderSectionBody(body: string) {
  const blocks = body.split(/\n{2,}/).filter(Boolean);

  return blocks.map((block, bIdx) => {
    const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
    const isBulletList = lines.length > 0 && lines.every((l) => l.startsWith('- '));

    if (isBulletList) {
      return (
        <ul key={bIdx} className="list-disc pl-5 mt-2 space-y-2">
          {lines.map((line, lIdx) => (
            <li key={lIdx}>{line.slice(2)}</li>
          ))}
        </ul>
      );
    }

    return (
      <p key={bIdx} className={bIdx > 0 ? 'mt-4' : undefined}>
        {block}
      </p>
    );
  });
}

export function LegalPageView({ page }: { page: LegalPageData }) {
  return (
    <div className="min-h-screen bg-surface py-12 sm:py-20">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 bg-white p-8 sm:p-12 rounded-2xl shadow-sm border border-border">
        <h1 className="text-3xl sm:text-4xl font-extrabold font-heading text-ink mb-2">
          {page.title}
        </h1>
        <p className="text-sm text-muted mb-8 pb-8 border-b border-border">
          Last updated: {page.lastUpdated}
        </p>

        <div className="prose prose-orange max-w-none text-body">
          {page.intro && <p>{page.intro}</p>}

          {page.sections.map((section) => (
            <section key={section.id} className="mt-8">
              {section.heading && (
                <h2 className="text-xl font-bold text-ink mt-8 mb-4">
                  {section.heading}
                </h2>
              )}
              {section.body && renderSectionBody(section.body)}
            </section>
          ))}
        </div>

        <div className="mt-10 pt-6 border-t border-border text-xs text-body space-y-1">
          <p className="font-semibold text-ink">Registered Office &amp; Compliance</p>
          <p>{OFFICIAL_OFFICE_ADDRESS}</p>
          <p>
            MahaRERA Registration: <span className="font-semibold text-ink">{OFFICIAL_RERA_NUMBER}</span> • Email:{' '}
            <a href={`mailto:${OFFICIAL_CONTACT_EMAIL}`} className="text-brand-orange hover:underline">
              {OFFICIAL_CONTACT_EMAIL}
            </a>{' '}
            • Helpline:{' '}
            <a href={`tel:${OFFICIAL_SUPPORT_PHONE.replace(/\s+/g, '')}`} className="text-brand-orange hover:underline">
              {OFFICIAL_SUPPORT_PHONE}
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}
