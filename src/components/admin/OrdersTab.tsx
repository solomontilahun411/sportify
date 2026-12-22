import React, { useMemo, useState } from 'react';
import { FileText, Search } from 'lucide-react';
import type { Order, OrderStatus } from '../../types/store';

interface OrdersTabProps {
  orders: Order[];
  onUpdateStatus: (orderId: string, status: OrderStatus) => void;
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
  onOpenInvoice,
}) => {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | OrderStatus>('All');

  const counts = useMemo(() => {
    const map: Record<string, number> = { All: orders.length };
    for (const st of ORDER_STATUSES) map[st] = 0;
    for (const order of orders) {
      map[order.status] = (map[order.status] ?? 0) + 1;
    }
    return map;
  }, [orders]);

  const filtered = useMemo(() => {
    const qLower = query.trim().toLowerCase();
    return orders.filter((order) => {
      if (statusFilter !== 'All' && order.status !== statusFilter) return false;
      if (qLower) {
        const hay = `${order.id} ${order.customerName} ${order.customerEmail} ${order.trackingNumber}`.toLowerCase();
        if (!hay.includes(qLower)) return false;
      }
      return true;
    });
  }, [orders, query, statusFilter]);

  return (
    <div className="space-y-5">
      {/* Toolbar: Search + Status Filter Tabs */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-1.5">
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
            placeholder="Search order ID, email, tracking..."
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
              <th className="px-4 py-3">Order</th>
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">Items</th>
              <th className="px-4 py-3">Payment</th>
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
                return (
                  <tr key={order.id} className="hover:bg-[#FAFAFA]">
                    <td className="px-4 py-3 whitespace-nowrap">
                      <p className="font-bold text-black tabular-nums">{order.id}</p>
                      <p className="text-[11px] text-[#666666] tabular-nums">{order.createdAt}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-black">{order.customerName}</p>
                      <p className="text-xs text-[#666666]">{order.customerEmail}</p>
                    </td>
                    <td className="px-4 py-3 text-xs text-[#444444] tabular-nums whitespace-nowrap">
                      {itemCount} {itemCount === 1 ? 'item' : 'items'}
                      <p className="text-[11px] text-[#888888]">{order.trackingNumber}</p>
                    </td>
                    <td className="px-4 py-3 text-xs text-[#555555]">{order.paymentStatus}</td>
                    <td className="px-4 py-3 text-right font-semibold tabular-nums whitespace-nowrap">
                      ${order.total.toFixed(2)}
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
