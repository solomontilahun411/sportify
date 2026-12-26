import React, { useEffect, useState } from 'react';
import { Download, RefreshCcw, Trash2 } from 'lucide-react';
import { useCurrency } from '../../context/CurrencyContext';
import { useStore } from '../../context/StoreContext';
import { returnsSyncService } from '../../services/syncServices';
import { downloadCsvFile } from '../../utils/adminReportsAndFit';
import {
  buildReturnsCsv,
  loadReturnRequests,
  removeReturnRequest,
  RETURN_STATUS_FLOW,
  type ReturnRequest,
  type ReturnRequestStatus,
  saveReturnRequests,
  updateReturnRequestStatus,
} from '../../utils/returnsAndGiftCards';
import { SafeImage } from '../SafeImage';

export const ReturnsTab: React.FC<{
  onCountChange?: (count: number) => void;
}> = ({ onCountChange }) => {
  const { addToast } = useStore();
  const { formatPrice } = useCurrency();
  const [requests, setRequests] = useState<ReturnRequest[]>(() => loadReturnRequests());
  const [filter, setFilter] = useState<'all' | ReturnRequestStatus>('all');

  useEffect(() => {
    let active = true;
    void returnsSyncService
      .list()
      .then((remote) => {
        if (!active || !remote) return;
        setRequests(remote);
        saveReturnRequests(remote);
        onCountChange?.(remote.filter((r) => r.status === 'Requested').length);
      })
      .catch(() => {
        // retain local cache when offline or unauthenticated
      });
    return () => {
      active = false;
    };
  }, [onCountChange]);

  const syncRequests = (next: ReturnRequest[]) => {
    setRequests(next);
    saveReturnRequests(next);
    onCountChange?.(next.filter((r) => r.status === 'Requested').length);
  };

  const filtered = filter === 'all' ? requests : requests.filter((r) => r.status === filter);

  const handleStatusChange = (id: string, status: ReturnRequestStatus) => {
    const next = updateReturnRequestStatus(requests, id, status);
    syncRequests(next);
    void returnsSyncService.updateStatusByCode(id, status).catch(() => {});
    addToast(`Return ${id} updated to ${status}`, 'success');
  };

  const handleDelete = (id: string) => {
    const next = removeReturnRequest(requests, id);
    syncRequests(next);
    void returnsSyncService.removeByCode(id).catch(() => {});
    addToast(`Return ${id} removed`, 'info');
  };

  const handleExport = () => {
    const stamp = new Date().toISOString().slice(0, 10);
    downloadCsvFile(`sportify-returns-${stamp}.csv`, buildReturnsCsv(requests));
    addToast('Returns CSV downloaded', 'success');
  };

  const openCount = requests.filter((r) => r.status === 'Requested' || r.status === 'Approved').length;
  const exchangeCount = requests.filter((r) => r.type === 'exchange').length;
  const totalValue = requests.reduce((sum, r) => sum + r.unitPrice * r.quantity, 0);

  return (
    <div className="space-y-6">
      {/* KPI Row */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { label: 'Total Requests', value: String(requests.length) },
          { label: 'Open / Pending', value: String(openCount) },
          { label: 'Size Exchanges', value: String(exchangeCount) },
          { label: 'Requested Value', value: formatPrice(totalValue) },
        ].map((kpi) => (
          <div key={kpi.label} className="border border-[#E5E5E5] bg-white p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#666666]">
              {kpi.label}
            </p>
            <p className="mt-1 font-display text-3xl font-extrabold text-black tabular-nums">
              {kpi.value}
            </p>
          </div>
        ))}
      </div>

      {/* Filter & Export Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(['all', ...RETURN_STATUS_FLOW] as const).map((st) => {
            const active = filter === st;
            return (
              <button
                key={st}
                type="button"
                onClick={() => setFilter(st)}
                className={`h-8 border px-3 text-[11px] font-bold uppercase tracking-wider transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'border-black bg-black text-white'
                    : 'border-[#D4D4D4] bg-white text-[#444444] hover:border-black hover:text-black'
                }`}
              >
                {st === 'all' ? `All (${requests.length})` : st}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={handleExport}
          disabled={requests.length === 0}
          className="inline-flex h-8 items-center gap-1.5 border border-black bg-white px-3 text-[11px] font-bold uppercase tracking-wider text-black hover:bg-black hover:text-white disabled:opacity-40 cursor-pointer whitespace-nowrap"
        >
          <Download className="h-3.5 w-3.5" />
          Returns CSV
        </button>
      </div>

      {/* Table */}
      {filtered.length === 0 ? (
        <div className="border border-[#E5E5E5] bg-[#FAFAFA] py-16 text-center">
          <RefreshCcw className="mx-auto h-9 w-9 text-[#BDBDBD] mb-3" />
          <p className="font-display text-2xl font-bold uppercase text-black">
            No return or exchange requests
          </p>
          <p className="mt-1 text-xs text-[#666666]">
            Customer requests submitted from the Orders page will appear here for review.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto border border-[#E5E5E5]">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F5F5F5] font-bold uppercase tracking-wider text-black">
              <tr>
                <th className="px-4 py-3">RMA / Order</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Item &amp; Type</th>
                <th className="px-4 py-3">Reason</th>
                <th className="px-4 py-3 text-right">Value</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFEFEF]">
              {filtered.map((req) => (
                <tr key={req.id} className="hover:bg-[#FAFAFA]">
                  <td className="px-4 py-3 whitespace-nowrap tabular-nums">
                    <p className="font-bold text-black">{req.id}</p>
                    <p className="text-[#666666]">Order {req.orderId}</p>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-black">{req.customerName}</p>
                    <p className="text-[#666666]">{req.customerEmail}</p>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2.5">
                      <div className="h-10 w-12 shrink-0 overflow-hidden bg-[#F5F5F5]">
                        <SafeImage
                          src={req.productImage}
                          alt={req.productName}
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold text-black truncate">{req.productName}</p>
                        <p className="text-[#555555]">
                          {req.type === 'exchange'
                            ? `Exchange: ${req.originalSize} → ${req.exchangeSize}`
                            : `Return: ${req.originalSize}`}
                          {' · '}Qty {req.quantity}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 max-w-[220px]">
                    <p className="text-black font-medium">{req.reason}</p>
                    {req.note && <p className="text-[#666666] truncate">“{req.note}”</p>}
                  </td>
                  <td className="px-4 py-3 text-right font-bold tabular-nums text-black whitespace-nowrap">
                    {formatPrice(req.unitPrice * req.quantity)}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <select
                      aria-label={`Status for ${req.id}`}
                      value={req.status}
                      onChange={(e) =>
                        handleStatusChange(req.id, e.target.value as ReturnRequestStatus)
                      }
                      className="h-8 border border-[#D4D4D4] bg-white px-2 text-xs font-semibold text-black outline-none focus:border-black"
                    >
                      {RETURN_STATUS_FLOW.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => handleDelete(req.id)}
                      aria-label={`Delete ${req.id}`}
                      className="inline-flex p-1.5 text-[#767677] hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
