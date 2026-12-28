import React, { useEffect, useMemo, useState } from 'react';
import { Download, Mail, Search, Trash2 } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { isApiEnabled } from '../../services/api';
import { newsletterSyncService } from '../../services/syncServices';
import { downloadCsvFile } from '../../utils/adminReportsAndFit';
import {
  buildSubscribersCsv,
  loadSubscribers,
  saveSubscribers,
  type NewsletterSubscriberEntry,
} from '../../utils/storeSettingsAndNewsletter';

interface SubscribersTabProps {
  onCountChange?: (activeCount: number) => void;
}

type StatusFilter = 'all' | 'active' | 'unsubscribed';

export const SubscribersTab: React.FC<SubscribersTabProps> = ({ onCountChange }) => {
  const { addToast } = useStore();
  const [subscribers, setSubscribers] = useState<NewsletterSubscriberEntry[]>(() =>
    loadSubscribers()
  );
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');

  useEffect(() => {
    if (!isApiEnabled()) return;
    let active = true;
    newsletterSyncService
      .list()
      .then((remote) => {
        if (!active || !remote) return;
        setSubscribers(remote);
        saveSubscribers(remote);
      })
      .catch(() => {
        // Keep local cache if backend unavailable
      });
    return () => {
      active = false;
    };
  }, []);

  const activeCount = useMemo(
    () => subscribers.filter((entry) => entry.isActive).length,
    [subscribers]
  );

  useEffect(() => {
    onCountChange?.(activeCount);
  }, [activeCount, onCountChange]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return subscribers.filter((entry) => {
      if (statusFilter === 'active' && !entry.isActive) return false;
      if (statusFilter === 'unsubscribed' && entry.isActive) return false;
      if (q && !entry.email.toLowerCase().includes(q) && !entry.source.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [query, statusFilter, subscribers]);

  const handleToggle = async (entry: NewsletterSubscriberEntry) => {
    const nextActive = !entry.isActive;
    const next = subscribers.map((item) =>
      item.id === entry.id ? { ...item, isActive: nextActive } : item
    );
    setSubscribers(next);
    saveSubscribers(next);

    if (isApiEnabled()) {
      try {
        await newsletterSyncService.toggleActive(entry.id, nextActive);
      } catch {
        // Keep optimistic local update
      }
    }
    addToast(
      nextActive ? `${entry.email} reactivated.` : `${entry.email} marked unsubscribed.`,
      'info'
    );
  };

  const handleDelete = async (entry: NewsletterSubscriberEntry) => {
    const next = subscribers.filter((item) => item.id !== entry.id);
    setSubscribers(next);
    saveSubscribers(next);

    if (isApiEnabled()) {
      try {
        await newsletterSyncService.remove(entry.id);
      } catch {
        // Keep local removal
      }
    }
    addToast(`Removed ${entry.email} from subscribers.`, 'info');
  };

  const handleExportCsv = () => {
    const stamp = new Date().toISOString().slice(0, 10);
    downloadCsvFile(`sportify-subscribers-${stamp}.csv`, buildSubscribersCsv(filtered));
    addToast(`Exported ${filtered.length} subscriber(s) to CSV.`, 'success');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E5E5E5] pb-5">
        <div>
          <h2 className="font-display text-3xl font-extrabold uppercase tracking-tight text-black">
            Club Subscribers
          </h2>
          <p className="mt-1 text-xs text-[#666666]">
            Footer newsletter signups synced with Django when connected. CSV exports sanitize
            spreadsheet formulas automatically.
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
      <div className="grid grid-cols-3 gap-4">
        <div className="border border-[#E5E5E5] bg-white p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#666666]">Total</p>
          <p className="mt-1 font-display text-3xl font-extrabold text-black tabular-nums">
            {subscribers.length}
          </p>
        </div>
        <div className="border border-[#E5E5E5] bg-white p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#467867]">Active</p>
          <p className="mt-1 font-display text-3xl font-extrabold text-[#467867] tabular-nums">
            {activeCount}
          </p>
        </div>
        <div className="border border-[#E5E5E5] bg-white p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#666666]">
            Unsubscribed
          </p>
          <p className="mt-1 font-display text-3xl font-extrabold text-black tabular-nums">
            {subscribers.length - activeCount}
          </p>
        </div>
      </div>

      {/* Search & filter bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[220px] max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#767677]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by email or source..."
            className="h-10 w-full border border-[#D4D4D4] bg-white pl-9 pr-3 text-sm outline-none focus:border-black"
          />
        </div>
        <div className="flex border border-[#D4D4D4] bg-white">
          {(['all', 'active', 'unsubscribed'] as StatusFilter[]).map((key) => {
            const selected = statusFilter === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setStatusFilter(key)}
                className={`px-3.5 py-2 text-[11px] font-bold uppercase tracking-wider cursor-pointer transition-colors ${
                  selected ? 'bg-black text-white' : 'text-[#555555] hover:text-black'
                }`}
              >
                {key}
              </button>
            );
          })}
        </div>
      </div>

      {/* Subscriber table */}
      <div className="overflow-x-auto border border-[#E5E5E5] bg-white">
        {filtered.length === 0 ? (
          <div className="py-16 text-center">
            <Mail className="mx-auto h-8 w-8 text-[#999999] mb-2" />
            <p className="text-sm font-semibold text-black">No subscribers found</p>
            <p className="mt-1 text-xs text-[#666666]">
              Signups from the footer newsletter form will appear here automatically.
            </p>
          </div>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#E5E5E5] bg-[#F5F5F5] text-[11px] font-bold uppercase tracking-wider text-[#555555]">
              <tr>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Source</th>
                <th className="px-4 py-3">Subscribed</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFEFEF]">
              {filtered.map((entry) => (
                <tr key={entry.id} className="hover:bg-[#FAFAFA]">
                  <td className="px-4 py-3 font-medium text-black">{entry.email}</td>
                  <td className="px-4 py-3 text-xs uppercase tracking-wider text-[#666666]">
                    {entry.source}
                  </td>
                  <td className="px-4 py-3 text-xs text-[#666666] tabular-nums">
                    {entry.createdAt}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-block px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                        entry.isActive
                          ? 'bg-[#ECF5F2] text-[#2F5B4C]'
                          : 'bg-[#F5F5F5] text-[#666666]'
                      }`}
                    >
                      {entry.isActive ? 'Active' : 'Unsubscribed'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => handleToggle(entry)}
                      className="border border-[#D4D4D4] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-black hover:border-black cursor-pointer"
                    >
                      {entry.isActive ? 'Unsubscribe' : 'Reactivate'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(entry)}
                      aria-label={`Remove ${entry.email}`}
                      className="inline-flex h-7 w-7 items-center justify-center border border-[#D4D4D4] text-[#666666] hover:border-red-600 hover:text-red-600 cursor-pointer align-middle"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};
