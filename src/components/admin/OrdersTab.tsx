import React, { useMemo, useState } from 'react';
import { CheckCircle2, FileText, MapPin, Search, XCircle } from 'lucide-react';
import type { Order, OrderStatus } from '../../types/store';
import { canAdminVerifyPayment, getOrderDeliverySummary } from '../../utils/orderActions';
import { getPaymentDisplayLabel } from '../../utils/productQaAndPayments';

interface OrdersTabProps {
  orders: Order[];
  onUpdateStatus: (orderId: string, status: OrderStatus) => void;
  onVerifyPayment?: (orderId: string, decision: 'approve' | 'reject', note?: string) => void;
  onOpenInvoice: (order: Order) => void;
}

const ORDER_STATUSES: OrderStatus[] = [
  'Pending Payment',
  'Processing',
  'Shipped',
  'Delivered',
  'Cancelled',
];

export const OrdersTab: React.FC<OrdersTabProps> = ({
  orders,
  onUpdateStatus,
  onVerifyPayment,
  onOpenInvoice,
}) => {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | 'NeedsVerify' | OrderStatus>('All');
  const [activeNoteOrderId, setActiveNoteOrderId] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState('');

  const counts = useMemo(() => {
    const map: Record<string, number> = { All: orders.length, NeedsVerify: 0 };
    for (const st of ORDER_STATUSES) map[st] = 0;
    for (const order of orders) {
      map[order.status] = (map[order.status] ?? 0) + 1;
      if (canAdminVerifyPayment(order)) map.NeedsVerify += 1;
    }
    return map;
  }, [orders]);

  const filtered = useMemo(() => {
    const qLower = query.trim().toLowerCase();
    return orders.filter((order) => {
      if (statusFilter === 'NeedsVerify') {
        if (!canAdminVerifyPayment(order)) return false;
      } else if (statusFilter !== 'All' && order.status !== statusFilter) {
        return false;
      }
      if (qLower) {
        const hay = `${order.id} ${order.customerName} ${order.customerEmail} ${order.trackingNumber} ${order.paymentReference ?? ''} ${order.deliveryZone ?? ''} ${order.pickupLocation ?? ''}`.toLowerCase();
        if (!hay.includes(qLower)) return false;
      }
      return true;
    });
  }, [orders, query, statusFilter]);

  const submitReject = (orderId: string) => {
    onVerifyPayment?.(orderId, 'reject', noteDraft.trim() || 'Reference could not be verified');
    setActiveNoteOrderId(null);
    setNoteDraft('');
  };

  return (
    <div className="space-y-5">
      {/* Toolbar: Search + Status Filter Tabs */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setStatusFilter('NeedsVerify')}
            className={`border px-3 py-1.5 text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
              statusFilter === 'NeedsVerify'
                ? 'border-[#467867] bg-[#467867] text-white'
                : 'border-[#467867] bg-[#ECF5F2] text-[#2F5B4C] hover:bg-[#467867] hover:text-white'
            }`}
          >
            Verify Payment ({counts.NeedsVerify ?? 0})
          </button>
          {(['All', ...ORDER_STATUSES] as ('All' | OrderStatus)[]).map((st) => {
            const active = statusFilter === st;
            return (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`border px-3 py-1.5 text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
                  active
                    ? 'border-black bg-black text-white'
                    : 'border-[#D4D4D4] bg-white text-[#555555] hover:border-black hover:text-black'
                }`}
              >
                {st} ({counts[st] ?? 0})
              </button>
            );
          })}
        </div>

        <div className="flex h-10 w-full max-w-xs items-center border border-[#D4D4D4] bg-white px-3 focus-within:border-black">
          <Search className="h-4 w-4 text-[#666666] mr-2 shrink-0" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search order ID, FT/TB ref, zone..."
            aria-label="Search orders"
            className="w-full bg-transparent text-xs text-[#111111] outline-none"
          />
        </div>
      </div>

      {/* Orders Table */}
      <div className="overflow-x-auto border border-[#E5E5E5] bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-[#F5F5F5] text-xs font-bold uppercase tracking-wider text-black">
            <tr>
              <th className="px-4 py-3">Order &amp; Delivery</th>
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">Items</th>
              <th className="px-4 py-3">Payment &amp; Verify</th>
              <th className="px-4 py-3 text-right">Total</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Receipt</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EFEFEF]">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-12 text-center text-xs text-[#666666]">
                  No orders matched your current search or status filter.
                </td>
              </tr>
            ) : (
              filtered.map((order) => {
                const itemCount = order.items.reduce((sum, i) => sum + i.quantity, 0);
                const delivery = getOrderDeliverySummary(order, 'en');
                const needsVerify = Boolean(onVerifyPayment && canAdminVerifyPayment(order));
                const showRejectBox = activeNoteOrderId === order.id;

                return (
                  <tr key={order.id} className="hover:bg-[#FAFAFA] align-top">
                    <td className="px-4 py-3 min-w-[180px]">
                      <p className="font-bold text-black tabular-nums">{order.id}</p>
                      <p className="text-[11px] text-[#666666] tabular-nums">{order.createdAt}</p>
                      <p className="mt-1 inline-flex items-start gap-1 text-[11px] text-[#467867]">
                        <MapPin className="h-3 w-3 shrink-0 mt-0.5" />
                        <span className="line-clamp-2">
                          {delivery.isPickup ? 'Store Pickup — Bole' : delivery.label}
                        </span>
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-black">{order.customerName}</p>
                      <p className="text-xs text-[#666666]">{order.customerEmail}</p>
                    </td>
                    <td className="px-4 py-3 text-xs text-[#444444] tabular-nums whitespace-nowrap">
                      {itemCount} {itemCount === 1 ? 'item' : 'items'}
                      <p className="text-[11px] text-[#888888]">{order.trackingNumber}</p>
                    </td>
                    <td className="px-4 py-3 text-xs min-w-[210px]">
                      <p className="font-semibold text-black">
                        {getPaymentDisplayLabel(order.paymentMethod)}
                      </p>
                      <p
                        className={`text-[11px] ${
                          order.paymentStatus === 'Rejected'
                            ? 'text-red-600 font-semibold'
                            : order.paymentStatus === 'Verified'
                              ? 'text-[#467867] font-semibold'
                              : 'text-[#666666]'
                        }`}
                      >
                        {order.paymentStatus}
                      </p>
                      {order.paymentReference && (
                        <p className="mt-0.5 font-mono text-[11px] text-black">
                          Ref: {order.paymentReference}
                        </p>
                      )}
                      {order.paymentNote && (
                        <p className="mt-0.5 text-[11px] text-[#666666] italic">
                          “{order.paymentNote}”
                        </p>
                      )}
                      {needsVerify && !showRejectBox && (
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          <button
                            type="button"
                            onClick={() => onVerifyPayment?.(order.id, 'approve')}
                            className="inline-flex h-7 items-center gap-1 bg-[#467867] px-2.5 text-[10px] font-bold uppercase tracking-wider text-white hover:opacity-90 cursor-pointer"
                          >
                            <CheckCircle2 className="h-3 w-3" />
                            Approve
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setActiveNoteOrderId(order.id);
                              setNoteDraft('');
                            }}
                            className="inline-flex h-7 items-center gap-1 border border-red-300 bg-white px-2.5 text-[10px] font-bold uppercase tracking-wider text-red-700 hover:bg-red-50 cursor-pointer"
                          >
                            <XCircle className="h-3 w-3" />
                            Reject
                          </button>
                        </div>
                      )}
                      {needsVerify && showRejectBox && (
                        <div className="mt-2 space-y-1.5">
                          <input
                            type="text"
                            value={noteDraft}
                            onChange={(e) => setNoteDraft(e.target.value)}
                            placeholder="Reason (e.g. ref not found)"
                            aria-label="Payment rejection reason"
                            className="h-7 w-full border border-[#D4D4D4] px-2 text-[11px] outline-none focus:border-black"
                          />
                          <div className="flex gap-1.5">
                            <button
                              type="button"
                              onClick={() => submitReject(order.id)}
                              className="h-7 bg-red-600 px-2.5 text-[10px] font-bold uppercase tracking-wider text-white hover:bg-red-700 cursor-pointer"
                            >
                              Confirm Reject
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setActiveNoteOrderId(null);
                                setNoteDraft('');
                              }}
                              className="h-7 border border-[#D4D4D4] bg-white px-2 text-[10px] font-semibold text-[#555555] cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums whitespace-nowrap">
                      <p className="font-semibold text-black">${order.total.toFixed(2)}</p>
                      {order.pointsDiscount && order.pointsDiscount > 0 && (
                        <p className="text-[10px] text-[#467867]">
                          -{order.pointsRedeemed} pts (-${order.pointsDiscount.toFixed(2)})
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={order.status}
                        aria-label={`Status for order ${order.id}`}
                        onChange={(e) => onUpdateStatus(order.id, e.target.value as OrderStatus)}
                        className="h-9 border border-[#D4D4D4] bg-white px-2 text-xs font-semibold outline-none focus:border-black cursor-pointer"
                      >
                        {ORDER_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onOpenInvoice(order)}
                        className="inline-flex h-8 items-center gap-1.5 border border-[#D4D4D4] px-2.5 text-xs font-semibold text-black hover:border-black hover:bg-black hover:text-white transition-colors cursor-pointer"
                      >
                        <FileText className="h-3.5 w-3.5" />
                        Invoice
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
