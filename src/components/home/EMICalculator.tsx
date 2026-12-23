'use client';

import * as React from 'react';
import { Calculator } from 'lucide-react';
import { EmiCalculatorBody } from '@/components/property/EmiCalculatorBody';

export function EMICalculator() {
  const [isOpen, setIsOpen] = React.useState(false);

  return (
    <>
      {/* Floating Button on the right side (lower & slimmer on mobile so Hero search stays clear) */}
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="fixed bottom-24 right-0 sm:bottom-auto sm:top-1/2 sm:-translate-y-1/2 z-[85] bg-brand-orange text-white w-8 sm:w-12 py-3 sm:py-6 rounded-l-xl shadow-[-4px_0_24px_rgba(190,59,28,0.35)] flex flex-col items-center justify-center hover:bg-[#9E2E14] sm:hover:w-14 sm:hover:pr-2 transition-all duration-300 group border border-r-0 border-white/20"
        aria-label="EMI Calc - Open Home Loan EMI Calculator"
      >
        <Calculator className="h-4 w-4 sm:h-5 sm:w-5 mb-2 sm:mb-3 group-hover:scale-110 transition-transform" aria-hidden="true" />
        <span
          className="text-[10px] sm:text-xs font-bold uppercase tracking-widest whitespace-nowrap"
          style={{ writingMode: 'vertical-rl', transform: 'rotate(0deg)' }}
        >
          EMI Calc
        </span>
      </button>

      {/* Modal Popup */}
      {isOpen && (
        <div
          className="fixed inset-0 z-[110] flex items-center justify-center bg-black/60 backdrop-blur-sm p-3 sm:p-4 animate-in fade-in duration-200"
          role="dialog"
          aria-modal="true"
          aria-labelledby="home-emi-modal-title"
        >
          <div className="relative w-full max-w-4xl max-h-[92dvh] overflow-y-auto bg-white rounded-2xl shadow-2xl animate-in zoom-in-95 duration-200">
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Close EMI Calculator"
              className="absolute top-3 right-3 sm:top-4 sm:right-4 z-10 min-h-[44px] min-w-[44px] flex items-center justify-center bg-surface hover:bg-gray-200 rounded-full text-ink transition-colors"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-5 w-5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <line x1="18" y1="6" x2="6" y2="18"></line>
                <line x1="6" y1="6" x2="18" y2="18"></line>
              </svg>
            </button>

            <div className="bg-gradient-to-br from-surface via-white to-purple-50/40 p-5 sm:p-10">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-brand-orange mb-1">
                <Calculator className="h-4 w-4" aria-hidden="true" />
                <span>Financial Planning Tool</span>
              </div>
              <h2 id="home-emi-modal-title" className="text-2xl sm:text-3xl font-bold font-heading text-ink pr-12">
                Home Loan EMI Calculator
              </h2>
              <p className="text-sm text-body mt-1 max-w-xl">
                Enter your custom loan amount, interest rate, and tenure in years or months to calculate exact monthly repayments.
              </p>

              <EmiCalculatorBody idPrefix="home-emi" />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
