'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  CheckCircle2,
  Database,
  Edit,
  FileSpreadsheet,
  History,
  Plus,
  Search,
  ShieldAlert,
  Trash2,
  Upload,
  XCircle,
  AlertTriangle,
} from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button, buttonVariants } from '@/components/ui/Button';
import { Input, Select } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import type {
  CsvPreviewResult,
  IgrCsvRow,
  RateUnit,
  ReadyReckonerCsvRow,
} from '@/lib/utils/insights-csv';
import {
  confirmInsightsCsvImportAction,
  deleteImportBatchAdmin,
  deleteReadyReckonerRateAdmin,
  previewInsightsCsvAction,
  upsertReadyReckonerRateAdmin,
  type AdminImportBatchItem,
  type AdminInsightsDataWorkspace,
  type AdminReadyReckonerItem,
} from '@/lib/api/insights-data-admin';

interface InsightsDataAdminClientProps {
  initialWorkspace: AdminInsightsDataWorkspace;
}

type WorkspaceTab = 'status' | 'ready_reckoner' | 'registrations' | 'batches';

interface CsvImportWidgetProps {
  dataType: 'ready_reckoner' | 'registrations';
  onImportSuccess: () => void;
}

function CsvImportPanel({ dataType, onImportSuccess }: CsvImportWidgetProps) {
  const { toast } = useToast();
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);

  const [filename, setFilename] = React.useState('');
  const [csvText, setCsvText] = React.useState('');
  const [unitInFile, setUnitInFile] = React.useState<RateUnit | ''>('');
  const [sourceNote, setSourceNote] = React.useState(
    dataType === 'ready_reckoner'
      ? 'Maharashtra Ready Reckoner (ASR)'
      : 'IGR Maharashtra'
  );
  const [isPreviewing, setIsPreviewing] = React.useState(false);
  const [isConfirming, setIsConfirming] = React.useState(false);
  const [preview, setPreview] = React.useState<
    CsvPreviewResult<ReadyReckonerCsvRow> | CsvPreviewResult<IgrCsvRow> | null
  >(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setFilename(file.name);
    setCsvText(text);
    setPreview(null);
  };

  const handlePreview = async () => {
    if (!csvText.trim()) {
      toast({
        title: 'CSV Required',
        description: 'Please upload a CSV file first.',
        type: 'error',
      });
      return;
    }
    if (unitInFile !== 'psf' && unitInFile !== 'psm') {
      toast({
        title: 'Unit Selection Required',
        description: 'Select whether rates in the file are ₹/sq.ft or ₹/sq.metre.',
        type: 'error',
      });
      return;
    }

    setIsPreviewing(true);
    try {
      const res = await previewInsightsCsvAction({
        dataType,
        csvText,
        unitInFile,
      });
      if (!res.success) {
        toast({ title: 'Preview Failed', description: res.error, type: 'error' });
        return;
      }
      setPreview(res.preview);
    } finally {
      setIsPreviewing(false);
    }
  };

  const handleConfirm = async () => {
    if (!preview || !preview.ok || (unitInFile !== 'psf' && unitInFile !== 'psm')) return;
    if (sourceNote.trim().length < 2) {
      toast({
        title: 'Source Note Required',
        description: 'Enter a clear source note (e.g. IGR Maharashtra FY26).',
        type: 'error',
      });
      return;
    }

    setIsConfirming(true);
    try {
      const res = await confirmInsightsCsvImportAction({
        dataType,
        csvText,
        unitInFile,
        filename: filename || `${dataType}.csv`,
        sourceNote: sourceNote.trim(),
      });
      if (res.success) {
        toast({
          title: 'Import Completed',
          description: `Imported ${res.importedCount} verified rows (is_sample = false).`,
          type: 'success',
        });
        setCsvText('');
        setFilename('');
        setPreview(null);
        if (fileInputRef.current) fileInputRef.current.value = '';
        onImportSuccess();
      } else {
        toast({
          title: 'Import Failed',
          description: res.error || 'Could not import CSV rows.',
          type: 'error',
        });
      }
    } finally {
      setIsConfirming(false);
    }
  };

  return (
    <Card hoverEffect={false} className="p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-bold text-ink flex items-center gap-2">
            <FileSpreadsheet className="w-4 h-4 text-brand-orange" />
            <span>
              {dataType === 'ready_reckoner'
                ? 'Import Ready Reckoner (ASR) CSV'
                : 'Import IGR Registrations (Aggregates Only) CSV'}
            </span>
          </h3>
          <p className="text-xs text-muted mt-0.5">
            Upload &rarr; select unit &rarr; preview row validation &rarr; confirm import (always stored with <code className="font-mono">is_sample = false</code>).
          </p>
        </div>
      </div>

      {dataType === 'registrations' && (
        <div className="rounded-xl border border-blue-200 bg-blue-50/70 px-4 py-3 text-xs text-blue-950 flex items-start gap-2.5">
          <ShieldAlert className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
          <p>
            <strong>Aggregates only:</strong> Expected headers are <code className="font-mono">locality_slug, period_start, period_end, transactions, gross_value, avg_rate_psf, source</code>. Files containing personal or party columns (<code className="font-mono">name, PAN, address, party, phone, Aadhaar</code>) are rejected immediately.
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
        <div className="space-y-1.5">
          <label className="block text-sm font-medium text-ink">CSV File</label>
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,text/csv"
            onChange={handleFileChange}
            className="block w-full text-xs text-body file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border file:border-border file:text-xs file:font-semibold file:bg-surface file:text-ink hover:file:bg-gray-100"
          />
          {filename && (
            <p className="text-[11px] text-muted truncate">Selected: {filename}</p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-ink mb-1.5">
            Unit in file <span className="text-error">*</span>
          </label>
          <select
            value={unitInFile}
            onChange={(e) => {
              setUnitInFile(e.target.value as RateUnit | '');
              setPreview(null);
            }}
            className="flex h-11 w-full rounded-lg border border-border bg-white px-3 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-brand-orange/20 focus:border-brand-orange"
            required
          >
            <option value="">Select unit in file...</option>
            <option value="psf">₹ / sq.ft (use values as-is)</option>
            <option value="psm">₹ / sq.metre (convert &divide; 10.7639 to ₹/sq.ft)</option>
          </select>
        </div>

        <Input
          label="Source Note"
          value={sourceNote}
          onChange={(e) => setSourceNote(e.target.value)}
          placeholder="e.g. Maharashtra ASR 2026"
          required
        />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Button
          type="button"
          variant="outline"
          onClick={handlePreview}
          disabled={!csvText || !unitInFile}
          isLoading={isPreviewing}
        >
          <Upload className="w-4 h-4 mr-1.5" />
          Preview &amp; Validate CSV
        </Button>

        {preview && preview.ok && (
          <Button
            type="button"
            variant="primary"
            onClick={handleConfirm}
            isLoading={isConfirming}
          >
            <CheckCircle2 className="w-4 h-4 mr-1.5" />
            Confirm Import ({preview.validRows.length} rows)
          </Button>
        )}
      </div>

      {preview && (
        <div className="rounded-xl border border-border bg-surface/60 p-4 space-y-3">
          {preview.piiRejectedColumns.length > 0 || preview.globalError ? (
            <div className="rounded-lg border border-red-300 bg-red-50 p-3 text-xs text-red-900 flex items-start gap-2">
              <XCircle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Validation Blocked</p>
                <p className="mt-0.5">{preview.globalError}</p>
              </div>
            </div>
          ) : null}

          <div className="flex flex-wrap items-center gap-4 text-xs">
            <span className="font-semibold text-ink">
              Total data rows: {preview.totalRows}
            </span>
            <span className="font-semibold text-emerald-700">
              Valid: {preview.validRows.length}
            </span>
            <span
              className={`font-semibold ${
                preview.rowErrors.length > 0 ? 'text-error' : 'text-muted'
              }`}
            >
              Row errors: {preview.rowErrors.length}
            </span>
            {unitInFile === 'psm' && (
              <span className="rounded-full bg-amber-100 text-amber-800 px-2.5 py-0.5 font-semibold">
                Converted ₹/sq.m &rarr; ₹/sq.ft (&divide; 10.7639)
              </span>
            )}
          </div>

          {preview.rowErrors.length > 0 && (
            <div className="max-h-48 overflow-y-auto rounded-lg border border-red-200 bg-white">
              <table className="w-full text-xs text-left">
                <thead className="bg-red-50 text-red-900 font-semibold border-b border-red-200">
                  <tr>
                    <th className="px-3 py-2">CSV Line</th>
                    <th className="px-3 py-2">Locality</th>
                    <th className="px-3 py-2">Errors</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-red-100">
                  {preview.rowErrors.map((err) => (
                    <tr key={err.rowNumber}>
                      <td className="px-3 py-2 font-mono">Row {err.rowNumber}</td>
                      <td className="px-3 py-2">{err.rawLocality || '(blank)'}</td>
                      <td className="px-3 py-2 text-red-800">{err.errors.join('; ')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {preview.validRows.length > 0 && (
            <div className="max-h-56 overflow-y-auto rounded-lg border border-border bg-white">
              <table className="w-full text-xs text-left">
                <thead className="bg-surface text-ink font-semibold border-b border-border">
                  {dataType === 'ready_reckoner' ? (
                    <tr>
                      <th className="px-3 py-2">Locality Slug</th>
                      <th className="px-3 py-2">Year</th>
                      <th className="px-3 py-2">Converted Rate (₹/sq.ft)</th>
                      <th className="px-3 py-2">Zone Code</th>
                    </tr>
                  ) : (
                    <tr>
                      <th className="px-3 py-2">Locality Slug</th>
                      <th className="px-3 py-2">Period</th>
                      <th className="px-3 py-2">Transactions</th>
                      <th className="px-3 py-2">Gross Value (₹)</th>
                      <th className="px-3 py-2">Rate (₹/sq.ft)</th>
                    </tr>
                  )}
                </thead>
                <tbody className="divide-y divide-border">
                  {preview.validRows.slice(0, 20).map((item) => {
                    if (dataType === 'ready_reckoner') {
                      const d = item.data as ReadyReckonerCsvRow;
                      return (
                        <tr key={item.rowNumber}>
                          <td className="px-3 py-2 font-mono">{d.locality_slug}</td>
                          <td className="px-3 py-2">{d.year}</td>
                          <td className="px-3 py-2 font-semibold text-ink">
                            ₹{d.rate_psf.toLocaleString('en-IN')}/sq.ft
                          </td>
                          <td className="px-3 py-2 text-muted">{d.zone_code || '—'}</td>
                        </tr>
                      );
                    }
                    const d = item.data as IgrCsvRow;
                    return (
                      <tr key={item.rowNumber}>
                        <td className="px-3 py-2 font-mono">{d.locality_slug}</td>
                        <td className="px-3 py-2">
                          {d.period_start} &rarr; {d.period_end}
                        </td>
                        <td className="px-3 py-2">{d.transactions.toLocaleString('en-IN')}</td>
                        <td className="px-3 py-2">₹{d.gross_value.toLocaleString('en-IN')}</td>
                        <td className="px-3 py-2 font-semibold text-ink">
                          ₹{d.avg_rate_psf.toLocaleString('en-IN')}/sq.ft
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {preview.validRows.length > 20 && (
                <p className="px-3 py-1.5 text-[11px] text-muted border-t border-border bg-surface/50">
                  Showing first 20 of {preview.validRows.length} validated rows.
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </Card>
  );
}

export function InsightsDataAdminClient({
  initialWorkspace,
}: InsightsDataAdminClientProps) {
  const router = useRouter();
  const { toast } = useToast();

  const [activeTab, setActiveTab] = React.useState<WorkspaceTab>('status');
  const [statusSearch, setStatusSearch] = React.useState('');
  const [rrSearch, setRrSearch] = React.useState('');

  // Manual Ready Reckoner modal state
  const [isRrModalOpen, setIsRrModalOpen] = React.useState(false);
  const [editingRr, setEditingRr] = React.useState<AdminReadyReckonerItem | null>(null);
  const [rrForm, setRrForm] = React.useState({
    locality_slug: initialWorkspace.localityOptions[0]?.slug || '',
    year: new Date().getFullYear(),
    rate_psf: '',
    zone_code: '',
    source: 'Maharashtra Ready Reckoner (ASR)',
  });
  const [isSavingRr, setIsSavingRr] = React.useState(false);
  const [deletingRr, setDeletingRr] = React.useState<AdminReadyReckonerItem | null>(null);
  const [deletingBatch, setDeletingBatch] = React.useState<AdminImportBatchItem | null>(null);
  const [isDeleting, setIsDeleting] = React.useState(false);

  const filteredReadiness = initialWorkspace.readinessMatrix.filter((row) => {
    const q = statusSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      row.label.toLowerCase().includes(q) ||
      row.groupSlug.toLowerCase().includes(q) ||
      row.region.toLowerCase().includes(q)
    );
  });

  const filteredRrRows = initialWorkspace.readyReckonerRows.filter((r) => {
    const q = rrSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      r.locality_slug.toLowerCase().includes(q) ||
      String(r.year).includes(q) ||
      (r.zone_code || '').toLowerCase().includes(q)
    );
  });

  const openAddRrModal = () => {
    setEditingRr(null);
    setRrForm({
      locality_slug: initialWorkspace.localityOptions[0]?.slug || '',
      year: new Date().getFullYear(),
      rate_psf: '',
      zone_code: '',
      source: 'Maharashtra Ready Reckoner (ASR)',
    });
    setIsRrModalOpen(true);
  };

  const openEditRrModal = (row: AdminReadyReckonerItem) => {
    setEditingRr(row);
    setRrForm({
      locality_slug: row.locality_slug,
      year: row.year,
      rate_psf: String(row.rate_psf),
      zone_code: row.zone_code || '',
      source: row.source,
    });
    setIsRrModalOpen(true);
  };

  const handleSaveRr = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingRr(true);
    try {
      const res = await upsertReadyReckonerRateAdmin({
        id: editingRr?.id,
        locality_slug: rrForm.locality_slug,
        year: Number(rrForm.year),
        rate_psf: Number(rrForm.rate_psf),
        zone_code: rrForm.zone_code.trim() || null,
        source: rrForm.source.trim() || 'Maharashtra Ready Reckoner (ASR)',
      });
      if (res.success) {
        toast({
          title: editingRr ? 'Ready Reckoner Updated' : 'Ready Reckoner Added',
          description: `Saved rate for ${rrForm.locality_slug} (${rrForm.year}).`,
          type: 'success',
        });
        setIsRrModalOpen(false);
        router.refresh();
        window.location.reload();
      } else {
        toast({ title: 'Save Failed', description: res.error || 'Invalid input.', type: 'error' });
      }
    } finally {
      setIsSavingRr(false);
    }
  };

  const handleConfirmDeleteRr = async () => {
    if (!deletingRr) return;
    setIsDeleting(true);
    try {
      const res = await deleteReadyReckonerRateAdmin(deletingRr.id);
      if (res.success) {
        toast({ title: 'Rate Deleted', description: 'Ready Reckoner entry removed.', type: 'success' });
        setDeletingRr(null);
        window.location.reload();
      } else {
        toast({ title: 'Delete Failed', description: res.error || 'Could not delete.', type: 'error' });
      }
    } finally {
      setIsDeleting(false);
    }
  };

  const handleConfirmDeleteBatch = async () => {
    if (!deletingBatch) return;
    setIsDeleting(true);
    try {
      const res = await deleteImportBatchAdmin(deletingBatch.id);
      if (res.success) {
        toast({
          title: 'Batch Deleted',
          description: `Removed "${deletingBatch.filename}" and its imported rows.`,
          type: 'success',
        });
        setDeletingBatch(null);
        window.location.reload();
      } else {
        toast({ title: 'Delete Failed', description: res.error || 'Could not delete batch.', type: 'error' });
      }
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-6xl pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-muted uppercase tracking-wider mb-1">
            <Link href="/admin/pages" className="hover:text-brand-orange">Pages</Link>
            <span>/</span>
            <Link href="/admin/pages/insights" className="hover:text-brand-orange">Price Insights</Link>
            <span>/</span>
            <span>Market Data</span>
          </div>
          <Link
            href="/admin/pages/insights"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted hover:text-ink mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Insights Configuration</span>
          </Link>
          <h1 className="text-2xl font-bold text-ink flex items-center gap-2">
            <Database className="w-6 h-6 text-brand-orange" />
            Market Data &amp; Readiness Status
          </h1>
          <p className="text-body text-sm mt-1">
            Manage Ready Reckoner rates, upload aggregate IGR registrations CSVs, inspect batches, and monitor per-locality production readiness.
          </p>
        </div>

        <Link
          href="/admin/pages/insights"
          className={buttonVariants({ variant: 'outline', size: 'sm' })}
        >
          Configure Section &amp; Cards
        </Link>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-border pb-3">
        {(
          [
            {
              key: 'status',
              label: `Locality Status (${initialWorkspace.readinessMatrix.length})`,
              icon: CheckCircle2,
            },
            {
              key: 'ready_reckoner',
              label: `Ready Reckoner (${initialWorkspace.readyReckonerRows.length})`,
              icon: FileSpreadsheet,
            },
            {
              key: 'registrations',
              label: 'Registrations Import',
              icon: Upload,
            },
            {
              key: 'batches',
              label: `Import Batches (${initialWorkspace.batches.length})`,
              icon: History,
            },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setActiveTab(item.key)}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
                isActive
                  ? 'bg-ink text-white shadow-sm'
                  : 'bg-white text-body border border-border hover:text-ink'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* PANEL 1: PER-LOCALITY STATUS MATRIX */}
      {activeTab === 'status' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded-xl border border-border">
            <div className="relative w-full sm:w-80">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted" />
              <input
                type="text"
                placeholder="Filter localities..."
                value={statusSearch}
                onChange={(e) => setStatusSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-sm bg-surface rounded-lg border border-transparent focus:outline-none focus:border-brand-orange focus:bg-white"
              />
            </div>
            <p className="text-xs text-muted">
              Simulating <strong>Production</strong> rules (<code className="font-mono">is_sample = false</code> only).
            </p>
          </div>

          <div className="space-y-4">
            {filteredReadiness.map((row) => (
              <Card key={row.groupSlug} hoverEffect={false} className="p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-border/80">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-base font-bold text-ink">{row.label}</h3>
                      <span className="text-xs text-muted">({row.region})</span>
                    </div>
                    <p className="text-[11px] text-muted">
                      Slugs covered: {row.childSlugs.join(', ')}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold ${
                        row.sectionVisibleInProd
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-amber-50 text-amber-800 border border-amber-200'
                      }`}
                    >
                      {row.sectionVisibleInProd
                        ? `Homepage Section Visible (${row.liveCardCount}/9 cards)`
                        : `Section Hidden in Prod (${row.liveCardCount}/${row.minCardsRequired} min cards)`}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {row.cards.map((c) => (
                    <div
                      key={c.cardKey}
                      className={`rounded-lg border px-3 py-2 text-xs ${
                        c.isLiveInProduction
                          ? 'border-emerald-200 bg-emerald-50/40'
                          : c.hasSampleOnly
                          ? 'border-amber-200 bg-amber-50/40'
                          : 'border-border bg-surface/60'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 font-semibold">
                        <span className="text-ink truncate">{c.title}</span>
                        <span
                          className={
                            c.isLiveInProduction
                              ? 'text-emerald-700 shrink-0'
                              : c.hasSampleOnly
                              ? 'text-amber-700 shrink-0'
                              : 'text-muted shrink-0'
                          }
                        >
                          {c.isLiveInProduction ? 'Live' : 'Hidden'}
                        </span>
                      </div>
                      <p className="text-[11px] text-body mt-0.5">{c.reason}</p>
                    </div>
                  ))}
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* PANEL 2: READY RECKONER RATES + CSV */}
      {activeTab === 'ready_reckoner' && (
        <div className="space-y-6">
          <CsvImportPanel
            dataType="ready_reckoner"
            onImportSuccess={() => window.location.reload()}
          />

          <Card hoverEffect={false} className="p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-ink">Ready Reckoner (ASR) Rates Table</h2>
                <p className="text-xs text-muted">
                  Stored per locality slug and year in ₹/sq.ft.
                </p>
              </div>
              <div className="flex items-center gap-2.5">
                <div className="relative w-56">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted" />
                  <input
                    type="text"
                    placeholder="Filter slug or year..."
                    value={rrSearch}
                    onChange={(e) => setRrSearch(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 text-xs bg-surface rounded-lg border border-border focus:outline-none focus:border-brand-orange"
                  />
                </div>
                <Button type="button" variant="primary" size="sm" onClick={openAddRrModal}>
                  <Plus className="w-4 h-4 mr-1" /> Add Rate
                </Button>
              </div>
            </div>

            <div className="overflow-x-auto border border-border rounded-lg">
              <table className="w-full text-sm text-left">
                <thead className="bg-surface text-ink font-semibold border-b border-border">
                  <tr>
                    <th className="px-4 py-3">Locality Slug</th>
                    <th className="px-4 py-3">Year</th>
                    <th className="px-4 py-3">Rate (₹/sq.ft)</th>
                    <th className="px-4 py-3">Zone Code</th>
                    <th className="px-4 py-3">Source / Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredRrRows.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-10 text-center text-sm text-muted">
                        No Ready Reckoner records found.
                      </td>
                    </tr>
                  ) : (
                    filteredRrRows.map((row) => (
                      <tr key={row.id} className="hover:bg-surface/50">
                        <td className="px-4 py-3 font-mono text-xs text-ink">
                          {row.locality_slug}
                        </td>
                        <td className="px-4 py-3 font-semibold text-ink">{row.year}</td>
                        <td className="px-4 py-3 font-bold text-brand-orange">
                          ₹{row.rate_psf.toLocaleString('en-IN')}/sq.ft
                        </td>
                        <td className="px-4 py-3 text-xs text-body">{row.zone_code || '—'}</td>
                        <td className="px-4 py-3 text-xs">
                          <span className="text-body">{row.source}</span>
                          {row.is_sample && (
                            <span className="ml-2 inline-flex rounded-full bg-amber-100 text-amber-800 px-2 py-0.5 text-[10px] font-bold uppercase">
                              Sample
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => openEditRrModal(row)}
                            className="p-1.5 text-muted hover:text-brand-orange rounded"
                            title="Edit Rate"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingRr(row)}
                            className="p-1.5 text-muted hover:text-error rounded"
                            title="Delete Rate"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {/* PANEL 3: REGISTRATIONS CSV IMPORT */}
      {activeTab === 'registrations' && (
        <CsvImportPanel
          dataType="registrations"
          onImportSuccess={() => window.location.reload()}
        />
      )}

      {/* PANEL 4: IMPORT BATCHES */}
      {activeTab === 'batches' && (
        <Card hoverEffect={false} className="p-6 space-y-4">
          <div>
            <h2 className="text-lg font-bold text-ink">CSV Import Batches</h2>
            <p className="text-xs text-muted">
              Deleting an import batch deletes every Ready Reckoner or Registration row imported inside that batch.
            </p>
          </div>

          <div className="overflow-x-auto border border-border rounded-lg">
            <table className="w-full text-sm text-left">
              <thead className="bg-surface text-ink font-semibold border-b border-border">
                <tr>
                  <th className="px-4 py-3">File / Batch</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Unit in File</th>
                  <th className="px-4 py-3">Rows</th>
                  <th className="px-4 py-3">Source Note</th>
                  <th className="px-4 py-3">Imported At</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {initialWorkspace.batches.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-10 text-center text-sm text-muted">
                      No CSV batches imported from Admin yet.
                    </td>
                  </tr>
                ) : (
                  initialWorkspace.batches.map((b) => (
                    <tr key={b.id} className="hover:bg-surface/50">
                      <td className="px-4 py-3 font-medium text-ink">{b.filename}</td>
                      <td className="px-4 py-3 text-xs capitalize">
                        {b.data_type.replace('_', ' ')}
                      </td>
                      <td className="px-4 py-3 text-xs uppercase font-mono">
                        {b.unit_in_file}
                      </td>
                      <td className="px-4 py-3 font-semibold text-ink">{b.row_count}</td>
                      <td className="px-4 py-3 text-xs text-body">{b.source_note}</td>
                      <td className="px-4 py-3 text-xs text-muted">
                        {new Date(b.imported_at).toLocaleString('en-IN')}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setDeletingBatch(b)}
                          className="text-error border-error/30 hover:bg-error/5"
                        >
                          <Trash2 className="w-3.5 h-3.5 mr-1" />
                          Delete Batch
                        </Button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* ADD / EDIT READY RECKONER MODAL */}
      <Modal
        isOpen={isRrModalOpen}
        onClose={() => !isSavingRr && setIsRrModalOpen(false)}
        title={editingRr ? 'Edit Ready Reckoner Rate' : 'Add Ready Reckoner Rate'}
      >
        <form onSubmit={handleSaveRr} className="space-y-4">
          <Select
            label="Locality / Corridor Slug"
            value={rrForm.locality_slug}
            onChange={(e) => setRrForm((prev) => ({ ...prev, locality_slug: e.target.value }))}
            options={initialWorkspace.localityOptions.map((o) => ({
              label: o.name,
              value: o.slug,
            }))}
          />
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Year"
              type="number"
              min={2000}
              max={2100}
              value={rrForm.year}
              onChange={(e) => setRrForm((prev) => ({ ...prev, year: Number(e.target.value) }))}
              required
            />
            <Input
              label="Rate (₹ / sq.ft)"
              type="number"
              step="0.01"
              min={1}
              value={rrForm.rate_psf}
              onChange={(e) => setRrForm((prev) => ({ ...prev, rate_psf: e.target.value }))}
              required
            />
          </div>
          <Input
            label="Zone Code (Optional)"
            placeholder="e.g. ASR-VV-04"
            value={rrForm.zone_code}
            onChange={(e) => setRrForm((prev) => ({ ...prev, zone_code: e.target.value }))}
          />
          <Input
            label="Source"
            value={rrForm.source}
            onChange={(e) => setRrForm((prev) => ({ ...prev, source: e.target.value }))}
            required
          />
          <div className="flex justify-end gap-3 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsRrModalOpen(false)}
              disabled={isSavingRr}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" isLoading={isSavingRr}>
              Save Rate
            </Button>
          </div>
        </form>
      </Modal>

      {/* DELETE SINGLE READY RECKONER MODAL */}
      <Modal
        isOpen={!!deletingRr}
        onClose={() => !isDeleting && setDeletingRr(null)}
        title="Delete Ready Reckoner Rate"
      >
        <div className="space-y-4">
          <p className="text-sm text-body">
            Remove Ready Reckoner rate for <strong className="text-ink">{deletingRr?.locality_slug}</strong> ({deletingRr?.year})?
          </p>
          <div className="flex justify-end gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeletingRr(null)}
              disabled={isDeleting}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="primary"
              className="bg-error hover:bg-error/90 text-white"
              onClick={handleConfirmDeleteRr}
              isLoading={isDeleting}
            >
              Delete Rate
            </Button>
          </div>
        </div>
      </Modal>

      {/* DELETE BATCH CONFIRMATION MODAL */}
      <Modal
        isOpen={!!deletingBatch}
        onClose={() => !isDeleting && setDeletingBatch(null)}
        title="Delete Import Batch"
      >
        <div className="space-y-4">
          <div className="flex items-start gap-3 p-4 bg-error-light/30 border border-error/20 rounded-lg text-error text-sm">
            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">
                Delete batch &quot;{deletingBatch?.filename}&quot; ({deletingBatch?.row_count} rows)?
              </p>
              <p className="text-xs text-body mt-1">
                All rows created by this import batch will be removed from Supabase immediately.
              </p>
            </div>
          </div>
          <div className="flex justify-end gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeletingBatch(null)}
              disabled={isDeleting}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="primary"
              className="bg-error hover:bg-error/90 text-white"
              onClick={handleConfirmDeleteBatch}
              isLoading={isDeleting}
            >
              Confirm Delete Batch
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
