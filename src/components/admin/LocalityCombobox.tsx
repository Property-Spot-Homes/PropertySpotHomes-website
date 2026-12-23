'use client';

import * as React from 'react';
import { createPortal } from 'react-dom';
import { Search, Plus, AlertTriangle, Check, X } from 'lucide-react';
import type { Locality, Region } from '@/lib/types';
import type { NewInlineLocalityInput } from '@/lib/validations/property';
import {
  composeLocalityNameWithSide,
  findNearMatchLocalities,
} from '@/lib/utils/locality-helpers';

interface LocalityComboboxProps {
  localities: Locality[];
  selectedLocalityId: string;
  newLocality: NewInlineLocalityInput | null;
  onSelectExisting: (localityId: string) => void;
  onChangeNewLocality: (val: NewInlineLocalityInput | null) => void;
}

export function LocalityCombobox({
  localities,
  selectedLocalityId,
  newLocality,
  onSelectExisting,
  onChangeNewLocality,
}: LocalityComboboxProps) {
  const selectedExisting = localities.find((l) => l.id === selectedLocalityId) ?? null;

  const [isOpen, setIsOpen] = React.useState(false);
  const [query, setQuery] = React.useState('');
  const [customParentMode, setCustomParentMode] = React.useState(false);
  const [nearMatchAcknowledged, setNearMatchAcknowledged] = React.useState(false);
  const containerRef = React.useRef<HTMLDivElement | null>(null);
  const inputWrapperRef = React.useRef<HTMLDivElement | null>(null);
  const dropdownRef = React.useRef<HTMLDivElement | null>(null);
  const [dropdownStyle, setDropdownStyle] = React.useState<{
    top?: number;
    bottom?: number;
    left: number;
    width: number;
  } | null>(null);

  const updateDropdownPosition = React.useCallback(() => {
    if (!inputWrapperRef.current) return;
    const rect = inputWrapperRef.current.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const preferUp = spaceBelow < 260 && rect.top > spaceBelow;
    if (preferUp) {
      setDropdownStyle({
        bottom: window.innerHeight - rect.top + 6,
        left: rect.left,
        width: rect.width,
      });
    } else {
      setDropdownStyle({
        top: rect.bottom + 6,
        left: rect.left,
        width: rect.width,
      });
    }
  }, []);

  React.useEffect(() => {
    if (!isOpen) return;
    updateDropdownPosition();
    window.addEventListener('resize', updateDropdownPosition);
    window.addEventListener('scroll', updateDropdownPosition, true);
    return () => {
      window.removeEventListener('resize', updateDropdownPosition);
      window.removeEventListener('scroll', updateDropdownPosition, true);
    };
  }, [isOpen, updateDropdownPosition]);

  const distinctParents = React.useMemo(() => {
    const set = new Set<string>();
    for (const loc of localities) {
      const parent = (loc.parent_area || loc.name).trim();
      if (parent) set.add(parent);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [localities]);

  React.useEffect(() => {
    function handleOutside(e: MouseEvent) {
      const target = e.target as Node;
      const inContainer = containerRef.current?.contains(target);
      const inDropdown = dropdownRef.current?.contains(target);
      if (!inContainer && !inDropdown) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const filteredLocalities = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return localities;
    return localities.filter(
      (loc) =>
        loc.name.toLowerCase().includes(q) ||
        (loc.parent_area || '').toLowerCase().includes(q) ||
        loc.region.toLowerCase().includes(q)
    );
  }, [localities, query]);

  const queryMatch = React.useMemo(
    () => findNearMatchLocalities(query, localities),
    [query, localities]
  );

  const composedNewName = newLocality
    ? composeLocalityNameWithSide(newLocality.name, newLocality.side)
    : '';

  const draftMatch = React.useMemo(
    () =>
      newLocality
        ? findNearMatchLocalities(composedNewName, localities)
        : { exactMatch: null, nearMatches: [] },
    [newLocality, composedNewName, localities]
  );

  const handleChooseExisting = (loc: Locality) => {
    onChangeNewLocality(null);
    onSelectExisting(loc.id);
    setQuery('');
    setNearMatchAcknowledged(false);
    setIsOpen(false);
  };

  const handleStartNewLocality = () => {
    const initialName = query.trim();
    setNearMatchAcknowledged(false);
    setCustomParentMode(false);
    onSelectExisting('');
    onChangeNewLocality({
      name: initialName,
      parent_area: initialName,
      side: 'none',
      region: 'Vasai-Virar',
    });
    setIsOpen(false);
  };

  return (
    <div ref={containerRef} className="space-y-2.5">
      <label className="block text-sm font-medium text-ink">
        Locality <span className="text-error">*</span>
      </label>

      {newLocality ? (
        <div className="rounded-xl border border-brand-orange/40 bg-orange-50/40 p-3.5 space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="inline-flex items-center gap-1 rounded-full bg-brand-orange/15 text-brand-orange px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider">
                New Locality (Atomic Save)
              </span>
              <p className="text-xs font-semibold text-ink mt-1">
                Will create: &quot;{composedNewName || '...'}&quot;
              </p>
              <p className="text-[11px] text-muted">
                Marked Needs Review &amp; shown in Insights tabs once saved.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                onChangeNewLocality(null);
                if (localities[0]) onSelectExisting(localities[0].id);
              }}
              className="text-xs text-muted hover:text-ink inline-flex items-center gap-1"
            >
              <X className="w-3.5 h-3.5" /> Cancel
            </button>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-medium text-ink">
              Base Locality / Station Name
            </label>
            <input
              type="text"
              value={newLocality.name}
              onChange={(e) => {
                const next = e.target.value;
                setNearMatchAcknowledged(false);
                onChangeNewLocality({
                  ...newLocality,
                  name: next,
                  parent_area:
                    newLocality.parent_area === newLocality.name ? next : newLocality.parent_area,
                });
              }}
              placeholder="e.g. Charkop or Kelve"
              className="w-full rounded-lg border border-border bg-white px-3 py-2 text-sm text-ink focus:outline-none focus:border-brand-orange"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-xs font-medium text-ink mb-1">Side</label>
              <select
                value={newLocality.side}
                onChange={(e) => {
                  setNearMatchAcknowledged(false);
                  onChangeNewLocality({
                    ...newLocality,
                    side: e.target.value as 'East' | 'West' | 'none',
                  });
                }}
                className="w-full rounded-lg border border-border bg-white px-2.5 py-2 text-xs text-ink focus:outline-none focus:border-brand-orange"
              >
                <option value="none">None</option>
                <option value="East">East</option>
                <option value="West">West</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-ink mb-1">Region</label>
              <select
                value={newLocality.region}
                onChange={(e) =>
                  onChangeNewLocality({
                    ...newLocality,
                    region: e.target.value as Region,
                  })
                }
                className="w-full rounded-lg border border-border bg-white px-2.5 py-2 text-xs text-ink focus:outline-none focus:border-brand-orange"
              >
                <option value="Palghar">Palghar</option>
                <option value="Vasai-Virar">Vasai-Virar</option>
                <option value="Western Suburbs">Western Suburbs</option>
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-medium text-ink">Parent Area</label>
              <button
                type="button"
                onClick={() => setCustomParentMode((prev) => !prev)}
                className="text-[11px] font-medium text-brand-orange hover:underline"
              >
                {customParentMode ? 'Select existing parent' : 'Type custom parent'}
              </button>
            </div>

            {customParentMode ? (
              <input
                type="text"
                value={newLocality.parent_area}
                onChange={(e) =>
                  onChangeNewLocality({ ...newLocality, parent_area: e.target.value })
                }
                placeholder="e.g. Virar"
                className="w-full rounded-lg border border-border bg-white px-3 py-2 text-xs text-ink focus:outline-none focus:border-brand-orange"
                required
              />
            ) : (
              <select
                value={distinctParents.includes(newLocality.parent_area) ? newLocality.parent_area : '__custom__'}
                onChange={(e) => {
                  if (e.target.value === '__custom__') {
                    setCustomParentMode(true);
                  } else {
                    onChangeNewLocality({ ...newLocality, parent_area: e.target.value });
                  }
                }}
                className="w-full rounded-lg border border-border bg-white px-2.5 py-2 text-xs text-ink focus:outline-none focus:border-brand-orange"
              >
                <option value="__custom__">New parent area: {newLocality.name || '...'}</option>
                {distinctParents.map((parent) => (
                  <option key={parent} value={parent}>
                    {parent}
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* Exact duplicate prevention */}
          {draftMatch.exactMatch && (
            <div className="rounded-lg border border-error/40 bg-red-50 p-2.5 text-xs text-red-900 space-y-2">
              <p className="font-semibold">
                &quot;{draftMatch.exactMatch.name}&quot; already exists in your database.
              </p>
              <button
                type="button"
                onClick={() => handleChooseExisting(draftMatch.exactMatch!)}
                className="inline-flex items-center gap-1 rounded-md bg-white border border-red-200 px-2.5 py-1 font-semibold text-red-800 hover:bg-red-100"
              >
                <Check className="w-3.5 h-3.5" /> Select existing {draftMatch.exactMatch.name}
              </button>
            </div>
          )}

          {/* Near-match warning ("Did you mean Virar West?") */}
          {!draftMatch.exactMatch && draftMatch.nearMatches.length > 0 && (
            <div className="rounded-lg border border-amber-300 bg-amber-50 p-2.5 text-xs text-amber-950 space-y-2">
              <div className="flex items-start gap-1.5 font-semibold">
                <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <span>
                  Similar locality found — did you mean{' '}
                  {draftMatch.nearMatches.map((m) => m.name).join(' or ')}?
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {draftMatch.nearMatches.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => handleChooseExisting(m)}
                    className="rounded-md bg-white border border-amber-300 px-2 py-1 text-[11px] font-semibold text-amber-900 hover:bg-amber-100"
                  >
                    Use {m.name}
                  </button>
                ))}
              </div>
              <label className="flex items-center gap-1.5 pt-1 text-[11px] cursor-pointer">
                <input
                  type="checkbox"
                  checked={nearMatchAcknowledged}
                  onChange={(e) => setNearMatchAcknowledged(e.target.checked)}
                  required
                  className="rounded text-amber-700"
                />
                <span>No, create &quot;{composedNewName}&quot; as a new distinct locality</span>
              </label>
            </div>
          )}
        </div>
      ) : (
        <div className="relative">
          <div ref={inputWrapperRef} className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted pointer-events-none" />
            <input
              type="text"
              role="combobox"
              aria-expanded={isOpen}
              aria-controls="locality-combobox-list"
              aria-autocomplete="list"
              placeholder={
                selectedExisting
                  ? `${selectedExisting.name} (${selectedExisting.region})`
                  : 'Search localities or type to add...'
              }
              value={isOpen ? query : selectedExisting ? `${selectedExisting.name} (${selectedExisting.region})` : query}
              onFocus={() => {
                setQuery('');
                setIsOpen(true);
              }}
              onChange={(e) => {
                setQuery(e.target.value);
                if (!isOpen) setIsOpen(true);
              }}
              className="w-full h-11 rounded-lg border border-border bg-white pl-9 pr-3 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-brand-orange/20 focus:border-brand-orange"
            />
          </div>

          {isOpen &&
            dropdownStyle &&
            typeof document !== 'undefined' &&
            createPortal(
              <div
                ref={dropdownRef}
                id="locality-combobox-list"
                role="listbox"
                style={{
                  position: 'fixed',
                  top: dropdownStyle.top,
                  bottom: dropdownStyle.bottom,
                  left: dropdownStyle.left,
                  width: dropdownStyle.width,
                  zIndex: 9999,
                }}
                className="max-h-72 overflow-y-auto rounded-xl border border-border bg-white shadow-2xl py-1.5 text-sm"
              >
                {query.trim().length >= 2 && !queryMatch.exactMatch && queryMatch.nearMatches.length > 0 && (
                  <div className="mx-2 my-1 rounded-lg border border-amber-200 bg-amber-50 p-2 text-xs text-amber-900">
                    <p className="font-semibold flex items-center gap-1">
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-700" />
                      Did you mean {queryMatch.nearMatches[0].name}?
                    </p>
                  </div>
                )}

                {filteredLocalities.map((loc) => {
                  const isSelected = loc.id === selectedLocalityId;
                  return (
                    <button
                      key={loc.id}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => handleChooseExisting(loc)}
                      className={`w-full px-3 py-2 text-left flex items-center justify-between gap-2 hover:bg-surface transition-colors ${
                        isSelected ? 'bg-orange-50/70 font-semibold text-ink' : 'text-body'
                      }`}
                    >
                      <span>
                        <span className="text-ink font-medium">{loc.name}</span>{' '}
                        <span className="text-xs text-muted">({loc.region})</span>
                      </span>
                      {isSelected && <Check className="w-4 h-4 text-brand-orange shrink-0" />}
                    </button>
                  );
                })}

                {filteredLocalities.length === 0 && (
                  <p className="px-3 py-2 text-xs text-muted">No matching localities found.</p>
                )}

                {query.trim().length >= 2 && !queryMatch.exactMatch && (
                  <div className="mt-1 pt-1 border-t border-border px-2">
                    <button
                      type="button"
                      onClick={handleStartNewLocality}
                      className="w-full rounded-lg px-2.5 py-2 text-left text-xs font-semibold text-brand-orange hover:bg-brand-orange/10 flex items-center gap-1.5 transition-colors"
                    >
                      <Plus className="w-4 h-4 shrink-0" />
                      <span>Add new locality &apos;{query.trim()}&apos;</span>
                    </button>
                  </div>
                )}
              </div>,
              document.body
            )}
        </div>
      )}
    </div>
  );
}
