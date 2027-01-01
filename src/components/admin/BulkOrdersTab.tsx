import React, { useEffect, useMemo, useState } from 'react';
import { Briefcase, Download, Search, Trash2 } from 'lucide-react';
import { useCurrency } from '../../context/CurrencyContext';
import { useStore } from '../../context/StoreContext';
import { isApiEnabled } from '../../services/api';
import { bulkInquirySyncService } from '../../services/syncServices';
import { downloadCsvFile } from '../../utils/adminReportsAndFit';
import {
  buildBulkInquiriesCsv,
  loadBulkInquiries,
  saveBulkInquiries,
  type BulkOrderInquiry,
  type BulkOrderStatus,
} from '../../utils/wholesaleAndBulkImport';

interface BulkOrdersTabProps {
  onCountChange?: (newCount: number) => void;
}

const STATUS_OPTIONS: BulkOrderStatus[] = ['new', 'quoted', 'approved', 'completed', 'declined'];

const STATUS_BADGE: Record<BulkOrderStatus, string> = {
  new: 'bg-black text-white',
  quoted: 'bg-[#ECF5F2] text-[#2F5B4C]',
  approved: 'bg-emerald-100 text-emerald-800',
  completed: 'bg-[#F5F5F5] text-[#444444]',
  declined: 'bg-red-50 text-red-700',
};

export const BulkOrdersTab: React.FC<BulkOrdersTabProps> = ({ onCountChange }) => {
  const { formatPrice } = useCurrency();
  const { addToast } = useStore();
  const [inquiries, setInquiries] = useState<BulkOrderInquiry[]>(() => loadBulkInquiries());
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | BulkOrderStatus>('all');
  const [draftQuotes, setDraftQuotes] = useState<Record<string, string>>({});
  const [draftNotes, setDraftNotes] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!isApiEnabled()) return;
    let active = true;
    bulkInquirySyncService
      .list()
      .then((remote) => {
        if (!active || !remote) return;
        setInquiries(remote);
        saveBulkInquiries(remote);
      })
      .catch(() => {
        // Keep local cache if backend unavailable
      });
    return () => {
      active = false;
    };
  }, []);

  const newCount = useMemo(
    () => inquiries.filter((i) => i.status === 'new').length,
    [inquiries]
  );

  useEffect(() => {
    onCountChange?.(newCount);
  }, [newCount, onCountChange]);

  const pipelineUsd = useMemo(
    () =>
      inquiries
        .filter((i) => i.status !== 'declined')
        .reduce((sum, i) => sum + (i.quotedTotal ?? i.estimatedTotal), 0),
    [inquiries]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return inquiries.filter((item) => {
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (
        q &&
        !item.organizationName.toLowerCase().includes(q) &&
        !item.referenceCode.toLowerCase().includes(q) &&
        !item.contactEmail.toLowerCase().includes(q) &&
        !item.city.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [inquiries, query, statusFilter]);

  const persistUpdate = async (
    entry: BulkOrderInquiry,
    patch: { status?: BulkOrderStatus; quotedTotal?: number; adminNotes?: string }
  ) => {
    const next = inquiries.map((item) =>
      item.id === entry.id ? { ...item, ...patch } : item
    );
    setInquiries(next);
    saveBulkInquiries(next);

    if (isApiEnabled()) {
      try {
        await bulkInquirySyncService.update(entry.id, patch);
      } catch {
        // Keep optimistic local state
      }
    }
    addToast(`Updated ${entry.referenceCode}.`, 'success');
  };

  const handleDelete = async (entry: BulkOrderInquiry) => {
    const next = inquiries.filter((item) => item.id !== entry.id);
    setInquiries(next);
    saveBulkInquiries(next);
    if (isApiEnabled()) {
      try {
        await bulkInquirySyncService.remove(entry.id);
      } catch {
        // Keep local deletion
      }
    }
    addToast(`Removed ${entry.referenceCode}.`, 'info');
  };

  const handleExportCsv = () => {
    const stamp = new Date().toISOString().slice(0, 10);
    downloadCsvFile(`sportify-bulk-orders-${stamp}.csv`, buildBulkInquiriesCsv(filtered));
    addToast(`Exported ${filtered.length} bulk inquiry record(s).`, 'success');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E5E5E5] pb-5">
        <div>
          <h2 className="font-display text-3xl font-extrabold uppercase tracking-tight text-black">
            Bulk &amp; Wholesale Orders
          </h2>
          <p className="mt-1 text-xs text-[#666666]">
            Club, school, gym, and corporate quote requests from /wholesale.
          </p>
        </div>
        <button
          type="button"
          onClick={handleExportCsv}
          disabled={filtered.length === 0}
          className="inline-flex h-10 items-center gap-2 border border-black px-4 text-xs font-bold uppercase tracking-wider text-black hover:bg-[#F5F5F5] disabled:opacity-40 cursor-pointer"
        >
          <Download className="h-4 w-4" /> Export CSV ({filtered.length})
        </button>
      </div>

      {/* Summary metrics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="border border-[#E5E5E5] bg-white p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#666666]">
            Total Requests
          </p>
          <p className="mt-1 font-display text-3xl font-extrabold text-black tabular-nums">
            {inquiries.length}
          </p>
        </div>
        <div className="border border-[#E5E5E5] bg-white p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#467867]">
            New / Pending Quote
          </p>
          <p className="mt-1 font-display text-3xl font-extrabold text-[#467867] tabular-nums">
            {newCount}
          </p>
        </div>
        <div className="border border-[#E5E5E5] bg-white p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#666666]">
            Active Pipeline
          </p>
          <p className="mt-1 font-display text-3xl font-extrabold text-black tabular-nums">
            {formatPrice(pipelineUsd, { compact: true })}
          </p>
        </div>
      </div>

      {/* Search & filter */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[220px] max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#767677]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search club, reference, email, city..."
            className="h-10 w-full border border-[#D4D4D4] bg-white pl-9 pr-3 text-sm outline-none focus:border-black"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | BulkOrderStatus)}
          aria-label="Filter bulk orders by status"
          className="h-10 border border-[#D4D4D4] bg-white px-3 text-xs font-bold uppercase tracking-wider outline-none focus:border-black"
        >
          <option value="all">All Statuses</option>
          {STATUS_OPTIONS.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>
      </div>

      {/* Inquiry list */}
      {filtered.length === 0 ? (
        <div className="border border-[#E5E5E5] bg-white py-16 text-center">
          <Briefcase className="mx-auto h-8 w-8 text-[#999999] mb-2" />
          <p className="text-sm font-semibold text-black">No bulk order inquiries yet</p>
          <p className="mt-1 text-xs text-[#666666]">
            Requests submitted from the Team &amp; Wholesale page will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((entry) => {
            const quoteVal =
              draftQuotes[entry.id] !== undefined
                ? draftQuotes[entry.id]
                : entry.quotedTotal !== undefined
                  ? String(entry.quotedTotal)
                  : String(entry.estimatedTotal);
            const noteVal =
              draftNotes[entry.id] !== undefined ? draftNotes[entry.id] : entry.adminNotes;

            return (
              <div key={entry.id} className="border border-[#E5E5E5] bg-white p-5 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#EFEFEF] pb-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-black">
                        {entry.referenceCode}
                      </span>
                      <span
                        className={`px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${STATUS_BADGE[entry.status]}`}
                      >
                        {entry.status}
                      </span>
                      <span className="text-[11px] text-[#767677] tabular-nums">
                        {entry.createdAt}
                      </span>
                    </div>
                    <h3 className="mt-1 text-base font-bold text-black">
                      {entry.organizationName}
                    </h3>
                    <p className="text-xs text-[#555555]">
                      {entry.contactName} · {entry.contactEmail}
                      {entry.contactPhone ? ` · ${entry.contactPhone}` : ''} · {entry.city}
                    </p>
                  </div>
                  <div className="text-right tabular-nums">
                    <p className="text-xs text-[#666666]">
                      {entry.quantity} pcs · {entry.discountPercent}% tier off
                    </p>
                    <p className="font-display text-2xl font-extrabold text-black">
                      {formatPrice(entry.quotedTotal ?? entry.estimatedTotal)}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-2 text-xs text-[#444444] sm:grid-cols-2">
                  <p>
                    <span className="font-bold text-black">Category:</span> {entry.productCategory}
                  </p>
                  {entry.targetDate && (
                    <p>
                      <span className="font-bold text-black">Target Date:</span> {entry.targetDate}
                    </p>
                  )}
                  {entry.sizeBreakdown && (
                    <p className="sm:col-span-2">
                      <span className="font-bold text-black">Sizes:</span> {entry.sizeBreakdown}
                    </p>
                  )}
                  {entry.customizationNotes && (
                    <p className="sm:col-span-2">
                      <span className="font-bold text-black">Notes:</span>{' '}
                      {entry.customizationNotes}
                    </p>
                  )}
                </div>

                {/* Admin action row */}
                <div className="grid grid-cols-1 gap-3 border-t border-[#EFEFEF] pt-3 sm:grid-cols-[150px_150px_1fr_auto_auto] items-end">
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-[#666666] mb-1">
                      Status
                    </label>
                    <select
                      value={entry.status}
                      onChange={(e) =>
                        void persistUpdate(entry, { status: e.target.value as BulkOrderStatus })
                      }
                      className="h-9 w-full border border-[#D4D4D4] bg-white px-2 text-xs uppercase font-semibold outline-none focus:border-black"
                    >
                      {STATUS_OPTIONS.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-[#666666] mb-1">
                      Quoted USD
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={quoteVal}
                      onChange={(e) =>
                        setDraftQuotes((prev) => ({ ...prev, [entry.id]: e.target.value }))
                      }
                      className="h-9 w-full border border-[#D4D4D4] px-2.5 text-xs tabular-nums outline-none focus:border-black"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-[#666666] mb-1">
                      Internal / Reply Note
                    </label>
                    <input
                      type="text"
                      value={noteVal}
                      onChange={(e) =>
                        setDraftNotes((prev) => ({ ...prev, [entry.id]: e.target.value }))
                      }
                      placeholder="Lead time, custom print fee, proforma sent..."
                      className="h-9 w-full border border-[#D4D4D4] px-2.5 text-xs outline-none focus:border-black"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const num = Number(quoteVal);
                      void persistUpdate(entry, {
                        quotedTotal: Number.isFinite(num) && num >= 0 ? num : entry.estimatedTotal,
                        adminNotes: noteVal.trim(),
                        status: entry.status === 'new' ? 'quoted' : entry.status,
                      });
                    }}
                    className="h-9 bg-black px-4 text-[11px] font-bold uppercase tracking-wider text-white hover:bg-neutral-800 cursor-pointer whitespace-nowrap"
                  >
                    Save Quote
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDelete(entry)}
                    aria-label={`Delete ${entry.referenceCode}`}
                    className="inline-flex h-9 w-9 items-center justify-center border border-[#D4D4D4] text-[#666666] hover:border-red-600 hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
