'use client';

import * as React from 'react';
import { ShieldCheck } from 'lucide-react';
import {
  calculateMonthlyEmi,
  convertTenureValue,
  formatInrCurrency,
  type TenureUnit,
} from '@/lib/utils/emi';

interface EmiCalculatorBodyProps {
  idPrefix: string;
  propertyPrice?: number;
  defaultLoanAmount?: number;
  defaultRate?: number;
  defaultTenureYears?: number;
  compact?: boolean;
  onLoanChange?: (loanAmount: number) => void;
}

const DEFAULT_MAX_LOAN_SLIDER = 20_000_000;

export function EmiCalculatorBody({
  idPrefix,
  propertyPrice,
  defaultLoanAmount = 4_500_000,
  defaultRate = 8.5,
  defaultTenureYears = 20,
  compact = false,
}: EmiCalculatorBodyProps) {
  const hasPropertyPrice = typeof propertyPrice === 'number' && propertyPrice > 0;
  const initialLoan = hasPropertyPrice
    ? Math.round(propertyPrice * 0.8)
    : defaultLoanAmount;

  const [loanAmount, setLoanAmount] = React.useState<number>(initialLoan);
  const [loanText, setLoanText] = React.useState<string>(String(initialLoan));

  const [rate, setRate] = React.useState<number>(defaultRate);
  const [rateText, setRateText] = React.useState<string>(String(defaultRate));

  const [tenureUnit, setTenureUnit] = React.useState<TenureUnit>('years');
  const [tenureValue, setTenureValue] = React.useState<number>(defaultTenureYears);
  const [tenureText, setTenureText] = React.useState<string>(String(defaultTenureYears));

  // Keep initial loan synchronized if propertyPrice prop changes across route navigation
  React.useEffect(() => {
    if (typeof propertyPrice === 'number' && propertyPrice > 0) {
      const next = Math.round(propertyPrice * 0.8);
      setLoanAmount(next);
      setLoanText(String(next));
    }
  }, [propertyPrice]);

  const downPaymentPct = hasPropertyPrice && propertyPrice! > 0
    ? Math.max(0, Math.min(100, Math.round(((propertyPrice! - loanAmount) / propertyPrice!) * 100)))
    : 20;
  const downPaymentAmount = hasPropertyPrice ? Math.max(0, propertyPrice! - loanAmount) : 0;

  const maxLoanSlider = hasPropertyPrice
    ? Math.max(propertyPrice!, DEFAULT_MAX_LOAN_SLIDER)
    : Math.max(loanAmount, DEFAULT_MAX_LOAN_SLIDER);

  const tenureMonths = tenureUnit === 'years' ? tenureValue * 12 : tenureValue;
  const { emi, totalInterest, totalPayment } = calculateMonthlyEmi({
    principal: loanAmount,
    annualRatePct: rate,
    tenureMonths,
  });

  const principalRatioPct =
    totalPayment > 0 ? Math.min(100, Math.max(0, Math.round((loanAmount / totalPayment) * 100))) : 0;

  const handleLoanTextChange = (raw: string) => {
    const cleaned = raw.replace(/[^0-9]/g, '');
    setLoanText(cleaned);
    if (cleaned === '') {
      setLoanAmount(0);
      return;
    }
    const parsed = Number(cleaned);
    if (Number.isFinite(parsed)) {
      const clamped = Math.min(1_000_000_000, Math.max(0, parsed));
      setLoanAmount(clamped);
    }
  };

  const handleLoanBlur = () => {
    const normalized = Math.max(0, Math.round(loanAmount));
    setLoanAmount(normalized);
    setLoanText(String(normalized));
  };

  const handleDownPaymentPctChange = (pct: number) => {
    if (!hasPropertyPrice) return;
    const clampedPct = Math.max(0, Math.min(90, pct));
    const nextLoan = Math.round(propertyPrice! * (1 - clampedPct / 100));
    setLoanAmount(nextLoan);
    setLoanText(String(nextLoan));
  };

  const handleRateTextChange = (raw: string) => {
    const cleaned = raw.replace(/[^0-9.]/g, '');
    if ((cleaned.match(/\./g) || []).length > 1) return;
    setRateText(cleaned);
    if (cleaned === '' || cleaned === '.') {
      setRate(0);
      return;
    }
    const parsed = Number(cleaned);
    if (Number.isFinite(parsed)) {
      setRate(Math.min(30, Math.max(0, parsed)));
    }
  };

  const handleRateBlur = () => {
    const normalized = Math.min(30, Math.max(0, Number(rate.toFixed(2))));
    setRate(normalized);
    setRateText(String(normalized));
  };

  const handleUnitSwitch = (nextUnit: TenureUnit) => {
    if (nextUnit === tenureUnit) return;
    const converted = convertTenureValue(tenureValue, tenureUnit, nextUnit);
    setTenureUnit(nextUnit);
    setTenureValue(converted);
    setTenureText(String(converted));
  };

  const handleTenureTextChange = (raw: string) => {
    const cleaned = raw.replace(/[^0-9]/g, '');
    setTenureText(cleaned);
    if (cleaned === '') {
      setTenureValue(0);
      return;
    }
    const maxVal = tenureUnit === 'years' ? 40 : 480;
    const parsed = Number(cleaned);
    if (Number.isFinite(parsed)) {
      setTenureValue(Math.min(maxVal, Math.max(0, parsed)));
    }
  };

  const handleTenureBlur = () => {
    const maxVal = tenureUnit === 'years' ? 40 : 480;
    const normalized = Math.min(maxVal, Math.max(1, Math.round(tenureValue || 1)));
    setTenureValue(normalized);
    setTenureText(String(normalized));
  };

  const layoutGridClass = compact
    ? 'grid grid-cols-1 gap-6'
    : 'mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start';

  const sliderMaxTenure = tenureUnit === 'years' ? 30 : 360;

  return (
    <div className={layoutGridClass}>
      {/* Controls */}
      <div className={compact ? 'space-y-5' : 'lg:col-span-7 space-y-5'}>
        {/* Optional Down Payment Quick Adjuster when pre-filled with propertyPrice */}
        {hasPropertyPrice && (
          <div className="space-y-2 rounded-xl border border-border bg-surface/60 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
              <label htmlFor={`${idPrefix}-down-payment`} className="text-ink">
                Down Payment ({downPaymentPct}%)
              </label>
              <span className="text-brand-orange">{formatInrCurrency(downPaymentAmount)}</span>
            </div>
            <input
              id={`${idPrefix}-down-payment`}
              type="range"
              min={0}
              max={80}
              step={5}
              value={Math.min(80, downPaymentPct)}
              onChange={(e) => handleDownPaymentPctChange(Number(e.target.value))}
              className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-brand-orange"
            />
            <div className="flex justify-between text-[11px] text-body font-medium">
              <span>0%</span>
              <span>20% Standard</span>
              <span>50%</span>
              <span>80%</span>
            </div>
          </div>
        )}

        {/* Loan Amount */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label htmlFor={`${idPrefix}-loan-input`} className="text-sm font-semibold text-ink">
              Loan Amount (₹)
            </label>
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-semibold text-brand-orange">
                {formatInrCurrency(loanAmount)}
              </span>
              <input
                id={`${idPrefix}-loan-input`}
                type="text"
                inputMode="numeric"
                value={loanText}
                onChange={(e) => handleLoanTextChange(e.target.value)}
                onBlur={handleLoanBlur}
                aria-label="Enter loan amount in rupees"
                className="w-32 sm:w-36 h-11 px-3 rounded-lg border border-border bg-white text-sm font-bold text-ink text-right focus:outline-none focus:ring-2 focus:ring-brand-orange/30 focus:border-brand-orange"
              />
            </div>
          </div>
          <input
            type="range"
            aria-label="Loan amount slider"
            min={100000}
            max={maxLoanSlider}
            step={50000}
            value={Math.min(maxLoanSlider, Math.max(100000, loanAmount))}
            onChange={(e) => {
              const v = Number(e.target.value);
              setLoanAmount(v);
              setLoanText(String(v));
            }}
            className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-brand-orange"
          />
          <div className="flex justify-between text-[11px] text-body font-medium">
            <span>₹1 Lakh</span>
            <span>{formatInrCurrency(Math.round(maxLoanSlider / 2))}</span>
            <span>{formatInrCurrency(maxLoanSlider)}</span>
          </div>
        </div>

        {/* Interest Rate */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label htmlFor={`${idPrefix}-rate-input`} className="text-sm font-semibold text-ink">
              Interest Rate (% p.a.)
            </label>
            <div className="flex items-center gap-1.5">
              <input
                id={`${idPrefix}-rate-input`}
                type="text"
                inputMode="decimal"
                value={rateText}
                onChange={(e) => handleRateTextChange(e.target.value)}
                onBlur={handleRateBlur}
                aria-label="Enter annual interest rate percentage"
                className="w-24 h-11 px-3 rounded-lg border border-border bg-white text-sm font-bold text-brand-purple text-right focus:outline-none focus:ring-2 focus:ring-brand-purple/30 focus:border-brand-purple"
              />
              <span className="text-xs font-semibold text-body">%</span>
            </div>
          </div>
          <input
            type="range"
            aria-label="Interest rate slider"
            min={5}
            max={18}
            step={0.1}
            value={Math.min(18, Math.max(5, rate))}
            onChange={(e) => {
              const v = Number(e.target.value);
              setRate(v);
              setRateText(String(v));
            }}
            className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-brand-purple"
          />
          <div className="flex justify-between text-[11px] text-body font-medium">
            <span>5%</span>
            <span>10%</span>
            <span>18%</span>
          </div>
        </div>

        {/* Tenure (Years or Months) */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label htmlFor={`${idPrefix}-tenure-input`} className="text-sm font-semibold text-ink">
              Loan Tenure
            </label>
            <div className="flex items-center gap-2">
              <div className="inline-flex rounded-lg border border-border bg-surface p-0.5" role="group" aria-label="Tenure unit">
                <button
                  type="button"
                  onClick={() => handleUnitSwitch('years')}
                  className={`min-h-[40px] px-2.5 text-xs font-semibold rounded-md transition-colors ${
                    tenureUnit === 'years'
                      ? 'bg-ink text-white shadow-sm'
                      : 'text-body hover:text-ink'
                  }`}
                >
                  Yrs
                </button>
                <button
                  type="button"
                  onClick={() => handleUnitSwitch('months')}
                  className={`min-h-[40px] px-2.5 text-xs font-semibold rounded-md transition-colors ${
                    tenureUnit === 'months'
                      ? 'bg-ink text-white shadow-sm'
                      : 'text-body hover:text-ink'
                  }`}
                >
                  Mos
                </button>
              </div>
              <input
                id={`${idPrefix}-tenure-input`}
                type="text"
                inputMode="numeric"
                value={tenureText}
                onChange={(e) => handleTenureTextChange(e.target.value)}
                onBlur={handleTenureBlur}
                aria-label={`Enter tenure in ${tenureUnit}`}
                className="w-20 h-11 px-3 rounded-lg border border-border bg-white text-sm font-bold text-ink text-right focus:outline-none focus:ring-2 focus:ring-ink/20 focus:border-ink"
              />
            </div>
          </div>
          <input
            type="range"
            aria-label="Loan tenure slider"
            min={1}
            max={sliderMaxTenure}
            step={1}
            value={Math.min(sliderMaxTenure, Math.max(1, tenureValue))}
            onChange={(e) => {
              const v = Number(e.target.value);
              setTenureValue(v);
              setTenureText(String(v));
            }}
            className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-ink"
          />
          <div className="flex justify-between text-[11px] text-body font-medium">
            <span>{tenureUnit === 'years' ? '1 Yr' : '1 Mo'}</span>
            <span>{tenureUnit === 'years' ? '15 Yrs' : '180 Mos'}</span>
            <span>{tenureUnit === 'years' ? '30 Yrs' : '360 Mos'}</span>
          </div>
        </div>
      </div>

      {/* Results Panel */}
      <div
        className={`${
          compact ? '' : 'lg:col-span-5 h-full'
        } bg-ink text-white rounded-xl p-5 sm:p-7 flex flex-col justify-between shadow-xl`}
      >
        <div className="space-y-5">
          <div>
            <span className="text-xs uppercase tracking-wider text-gray-300 font-semibold">
              Estimated Monthly EMI
            </span>
            <div className="text-3xl sm:text-4xl font-extrabold font-heading text-[#FF8A6B] mt-1">
              {formatInrCurrency(emi)}{' '}
              <span className="text-sm font-normal text-gray-300">/ mo</span>
            </div>
            <p className="text-[11px] text-gray-300 mt-1">
              {tenureMonths} monthly installments at {rate}% p.a.
            </p>
          </div>

          {/* Principal vs Interest Share Bar */}
          {totalPayment > 0 && (
            <div className="space-y-1.5">
              <div className="h-2.5 w-full rounded-full overflow-hidden bg-gray-800 flex">
                <div
                  className="bg-emerald-400 h-full transition-all"
                  style={{ width: `${principalRatioPct}%` }}
                />
                <div
                  className="bg-[#FF8A6B] h-full transition-all"
                  style={{ width: `${100 - principalRatioPct}%` }}
                />
              </div>
              <div className="flex justify-between text-[11px] text-gray-300">
                <span>Principal ({principalRatioPct}%)</span>
                <span>Interest ({100 - principalRatioPct}%)</span>
              </div>
            </div>
          )}

          <div className="space-y-2.5 pt-3 border-t border-gray-800 text-sm">
            <div className="flex justify-between items-center text-gray-300">
              <span>Principal / Loan Amount</span>
              <span className="font-semibold text-white">{formatInrCurrency(loanAmount)}</span>
            </div>
            <div className="flex justify-between items-center text-gray-300">
              <span>Total Interest Payable</span>
              <span className="font-semibold text-[#FF8A6B]">{formatInrCurrency(totalInterest)}</span>
            </div>
            <div className="flex justify-between items-center text-gray-300 pt-2.5 border-t border-gray-800">
              <span className="font-bold text-white">Total Payable Amount</span>
              <span className="font-bold text-white text-base">
                {formatInrCurrency(totalPayment)}
              </span>
            </div>
          </div>
        </div>

        <div className="mt-6 pt-4 border-t border-gray-800 flex items-center gap-2 text-xs text-emerald-400">
          <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-400" />
          <span>Indicative estimate — final sanction terms depend on lender assessment</span>
        </div>
      </div>
    </div>
  );
}
