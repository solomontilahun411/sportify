import React, { useEffect, useState } from 'react';
import { Check, Inbox, Mail, Send, Trash2 } from 'lucide-react';
import { isApiEnabled } from '../../services/api';
import { supportSyncService } from '../../services/syncServices';
import {
  loadSupportMessages,
  saveSupportMessages,
  type SupportMessageEntry,
  type SupportTicketStatus,
} from '../../utils/ethiopiaDeliveryAndClub';

interface SupportTabProps {
  onCountChange?: (openCount: number) => void;
}

const STATUS_LABELS: Record<SupportTicketStatus, string> = {
  open: 'Open',
  in_progress: 'In Progress',
  resolved: 'Resolved',
};

const STATUS_BADGES: Record<SupportTicketStatus, string> = {
  open: 'border-black bg-black text-white',
  in_progress: 'border-[#B45309] bg-[#FEF3C7] text-[#92400E]',
  resolved: 'border-[#467867] bg-[#ECF5F2] text-[#2F5B4C]',
};

export const SupportTab: React.FC<SupportTabProps> = ({ onCountChange }) => {
  const [messages, setMessages] = useState<SupportMessageEntry[]>(() => loadSupportMessages());
  const [statusFilter, setStatusFilter] = useState<'all' | SupportTicketStatus>('all');
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [savedId, setSavedId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    const openCount = messages.filter((m) => m.status !== 'resolved').length;
    onCountChange?.(openCount);
  }, [messages, onCountChange]);

  useEffect(() => {
    if (!isApiEnabled()) return;
    let active = true;
    supportSyncService
      .list()
      .then((remote) => {
        if (!active || !remote) return;
        setMessages((prev) => {
          const seen = new Set(remote.map((m) => m.id));
          const merged = [...remote, ...prev.filter((m) => !seen.has(m.id))];
          saveSupportMessages(merged);
          return merged;
        });
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  const persist = (next: SupportMessageEntry[]) => {
    setMessages(next);
    saveSupportMessages(next);
  };

  const handleStatusChange = async (entry: SupportMessageEntry, nextStatus: SupportTicketStatus) => {
    const updated = messages.map((m) => (m.id === entry.id ? { ...m, status: nextStatus } : m));
    persist(updated);
    if (isApiEnabled() && /^\d+$/.test(entry.id)) {
      await supportSyncService.update(entry.id, { status: nextStatus }).catch(() => undefined);
    }
  };

  const handleSendReply = async (entry: SupportMessageEntry) => {
    const replyText = (replyDrafts[entry.id] ?? entry.adminReply ?? '').trim();
    if (!replyText) return;
    setBusyId(entry.id);
    try {
      const today = new Date().toISOString().slice(0, 10);
      const nextStatus: SupportTicketStatus =
        entry.status === 'open' ? 'resolved' : entry.status;
      const updated = messages.map((m) =>
        m.id === entry.id
          ? { ...m, adminReply: replyText, repliedAt: today, status: nextStatus }
          : m
      );
      persist(updated);
      if (isApiEnabled() && /^\d+$/.test(entry.id)) {
        await supportSyncService
          .update(entry.id, { adminReply: replyText, status: nextStatus })
          .catch(() => undefined);
      }
      setSavedId(entry.id);
      window.setTimeout(() => setSavedId((curr) => (curr === entry.id ? null : curr)), 2000);
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (entry: SupportMessageEntry) => {
    const updated = messages.filter((m) => m.id !== entry.id);
    persist(updated);
    if (isApiEnabled() && /^\d+$/.test(entry.id)) {
      await supportSyncService.remove(entry.id).catch(() => undefined);
    }
  };

  const filtered =
    statusFilter === 'all' ? messages : messages.filter((m) => m.status === statusFilter);
  const openCount = messages.filter((m) => m.status !== 'resolved').length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E5E5] pb-4">
        <div>
          <h2 className="font-display text-2xl font-bold uppercase text-black">
            Support Inbox ({messages.length})
          </h2>
          <p className="text-xs text-[#666666] tabular-nums">
            {openCount} open · Replies save to Django and trigger email notifications when SMTP is
            active.
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {(['all', 'open', 'in_progress', 'resolved'] as const).map((key) => {
            const active = statusFilter === key;
            const label = key === 'all' ? 'All' : STATUS_LABELS[key];
            return (
              <button
                key={key}
                type="button"
                onClick={() => setStatusFilter(key)}
                className={`h-8 border px-3 text-[11px] font-bold uppercase tracking-wider cursor-pointer transition-colors ${
                  active
                    ? 'border-black bg-black text-white'
                    : 'border-[#D4D4D4] bg-white text-[#444444] hover:border-black'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="border border-[#E5E5E5] bg-white py-14 text-center">
          <Inbox className="mx-auto h-9 w-9 text-[#BDBDBD] mb-2" />
          <p className="text-sm text-[#666666]">
            {statusFilter === 'all'
              ? 'No customer support messages yet.'
              : `No ${STATUS_LABELS[statusFilter].toLowerCase()} messages.`}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((entry) => (
            <div key={entry.id} className="border border-[#E5E5E5] bg-white p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${STATUS_BADGES[entry.status]}`}
                    >
                      {STATUS_LABELS[entry.status]}
                    </span>
                    <span className="text-xs font-bold uppercase tracking-wider text-black">
                      {entry.topic}
                    </span>
                    {entry.orderNumber && (
                      <span className="text-[11px] font-mono text-[#467867]">
                        #{entry.orderNumber}
                      </span>
                    )}
                    <span className="text-[11px] text-[#767677] tabular-nums">
                      {entry.createdAt}
                    </span>
                  </div>
                  <p className="flex flex-wrap items-center gap-2 text-xs text-[#444444]">
                    <span className="font-semibold text-black">{entry.name}</span>
                    <span className="inline-flex items-center gap-1 text-[#666666]">
                      <Mail className="h-3 w-3" /> {entry.email}
                    </span>
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <select
                    aria-label={`Status for message from ${entry.name}`}
                    value={entry.status}
                    onChange={(e) =>
                      void handleStatusChange(entry, e.target.value as SupportTicketStatus)
                    }
                    className="h-8 border border-[#D4D4D4] bg-white px-2.5 text-[11px] font-semibold outline-none focus:border-black cursor-pointer"
                  >
                    <option value="open">Open</option>
                    <option value="in_progress">In Progress</option>
                    <option value="resolved">Resolved</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => void handleDelete(entry)}
                    aria-label="Delete support message"
                    className="inline-flex h-8 w-8 items-center justify-center border border-[#D4D4D4] text-[#767677] hover:border-red-600 hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <p className="bg-[#F5F5F5] p-3.5 text-sm leading-relaxed text-[#222222] whitespace-pre-wrap">
                {entry.message}
              </p>

              <div className="space-y-2 border-t border-[#EFEFEF] pt-3">
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[#666666]">
                  Admin Reply
                  {entry.repliedAt ? ` · Last replied ${entry.repliedAt}` : ''}
                </label>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <textarea
                    rows={2}
                    value={replyDrafts[entry.id] ?? entry.adminReply ?? ''}
                    onChange={(e) =>
                      setReplyDrafts((prev) => ({ ...prev, [entry.id]: e.target.value }))
                    }
                    placeholder="Type reply to customer (saved & emailed if SMTP is enabled)..."
                    className="flex-1 border border-[#D4D4D4] px-3 py-2 text-xs outline-none focus:border-black resize-none"
                  />
                  <button
                    type="button"
                    disabled={busyId === entry.id}
                    onClick={() => void handleSendReply(entry)}
                    className="inline-flex h-10 sm:h-auto sm:self-end items-center justify-center gap-1.5 bg-black px-4 py-2.5 text-[11px] font-bold uppercase tracking-wider text-white hover:bg-neutral-800 disabled:opacity-60 cursor-pointer shrink-0"
                  >
                    {savedId === entry.id ? (
                      <>
                        <Check className="h-3.5 w-3.5" /> Saved
                      </>
                    ) : (
                      <>
                        <Send className="h-3.5 w-3.5" /> Send Reply
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
