'use client';

import React, { useMemo, useState } from 'react';
import { Plus, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';

export const POPULAR_AMENITIES = [
  'Clubhouse',
  'Swimming Pool',
  'Gymnasium',
  '24/7 Security',
  'Power Backup',
  'Kids Play Area',
  'Landscape Garden',
  'Jogging Track',
  'CCTV Surveillance',
  'Intercom Facility',
  'Solar Water Heating',
  'Rooftop Lounge',
  'Covered Parking',
  'EV Charging Station',
  'High-Speed Elevators',
  'Fire Fighting System',
] as const;

interface AmenitiesSelectorProps {
  selected: string[];
  onChange: (next: string[]) => void;
}

export function AmenitiesSelector({ selected, onChange }: AmenitiesSelectorProps) {
  const [customInput, setCustomInput] = useState('');

  const popularLower = useMemo(
    () => new Set(POPULAR_AMENITIES.map((a) => a.toLowerCase())),
    []
  );

  const customAmenities = useMemo(
    () => selected.filter((item) => !popularLower.has(item.trim().toLowerCase())),
    [selected, popularLower]
  );

  const toggleAmenity = (item: string) => {
    const exists = selected.some(
      (a) => a.trim().toLowerCase() === item.trim().toLowerCase()
    );
    if (exists) {
      onChange(
        selected.filter((a) => a.trim().toLowerCase() !== item.trim().toLowerCase())
      );
    } else {
      onChange([...selected, item]);
    }
  };

  const handleAddCustom = () => {
    const trimmed = customInput.trim().slice(0, 80);
    if (!trimmed) return;
    const alreadySelected = selected.some(
      (a) => a.trim().toLowerCase() === trimmed.toLowerCase()
    );
    if (!alreadySelected) {
      // If it matches a preset casing, use the preset casing
      const presetMatch = POPULAR_AMENITIES.find(
        (p) => p.toLowerCase() === trimmed.toLowerCase()
      );
      onChange([...selected, presetMatch ?? trimmed]);
    }
    setCustomInput('');
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2 text-xs">
        {POPULAR_AMENITIES.map((item) => {
          const checked = selected.some(
            (a) => a.trim().toLowerCase() === item.toLowerCase()
          );
          return (
            <label
              key={item}
              className="flex items-center gap-2 cursor-pointer text-body hover:text-ink"
            >
              <input
                type="checkbox"
                checked={checked}
                onChange={() => toggleAmenity(item)}
                className="rounded border-border text-brand-orange focus:ring-brand-orange"
              />
              <span>{item}</span>
            </label>
          );
        })}
      </div>

      {/* Custom Amenities */}
      <div className="pt-3 border-t border-border/60 space-y-2.5">
        <label className="block text-xs font-semibold text-ink">
          Add Custom Amenity
        </label>
        <div className="flex gap-2">
          <input
            type="text"
            value={customInput}
            maxLength={80}
            placeholder="e.g. Rooftop Infinity Pool, Temple, Co-working..."
            onChange={(e) => setCustomInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAddCustom();
              }
            }}
            className="flex-1 h-9 rounded-lg border border-border bg-white px-3 text-xs text-ink focus:outline-none focus:border-brand-orange focus:ring-1 focus:ring-brand-orange"
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleAddCustom}
            disabled={!customInput.trim()}
          >
            <Plus className="w-3.5 h-3.5 mr-1" />
            Add
          </Button>
        </div>

        {customAmenities.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-1">
            {customAmenities.map((item) => (
              <span
                key={item}
                className="inline-flex items-center gap-1 rounded-full bg-brand-orange/10 border border-brand-orange/25 px-2.5 py-1 text-xs font-medium text-ink"
              >
                <span>{item}</span>
                <button
                  type="button"
                  onClick={() => toggleAmenity(item)}
                  className="text-muted hover:text-error"
                  aria-label={`Remove ${item}`}
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
