import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, FileText, Search } from 'lucide-react';
import type { Order, User } from '../../types/store';
import { computeCustomerSummaries } from '../../utils/storeAnalytics';

interface CustomersTabProps {
  users: User[];
  orders: Order[];
  onOpenInvoice: (order: Order) => void;
}

export const CustomersTab: React.FC<CustomersTabProps> = ({
  users,
  orders,
  onOpenInvoice,
}) => {
  const [query, setQuery] = useState('');
  const [expandedKey, setExpandedKey] = useState<string | null>(null);

  const summaries = useMemo(() => computeCustomerSummaries(users, orders), [users, orders]);

  const filtered = useMemo(() => {
    const qLower = query.trim().toLowerCase();
    if (!qLower) return summaries;
    return summaries.filter(
      (c) =>
        c.name.toLowerCase().includes(qLower) ||
        c.email.toLowerCase().includes(qLower) ||
        c.role.toLowerCase().includes(qLower)
    );
  }, [summaries, query]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-[#666666] tabular-nums">
          Showing {filtered.length} of {summaries.length} accounts &amp; guest buyers · Click a row to inspect order history
        </p>
        <div className="flex h-10 w-full max-w-xs items-center border border-[#D4D4D4] bg-white px-3 focus-within:border-black">
          <Search className="h-4 w-4 text-[#666666] mr-2 shrink-0" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, email, role..."
            aria-label="Search customers"
            className="w-full bg-transparent text-xs text-[#111111] outline-none"
          />
        </div>
      </div>

      <div className="overflow-x-auto border border-[#E5E5E5] bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-[#F5F5F5] text-xs font-bold uppercase tracking-wider text-black">
            <tr>
              <th className="w-9 px-3 py-3" />
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3 text-right">Orders</th>
              <th className="px-4 py-3 text-right">Total Spent</th>
              <th className="px-4 py-3">Last Order</th>
              <th className="px-4 py-3 text-right">Club Points</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EFEFEF]">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-12 text-center text-xs text-[#666666]">
                  No customers matched &ldquo;{query}&rdquo;.
                </td>
              </tr>
            ) : (
              filtered.map((customer) => {
                const isExpanded = expandedKey === customer.key;
                return (
                  <React.Fragment key={customer.key}>
                    <tr
                      onClick={() => setExpandedKey(isExpanded ? null : customer.key)}
                      className="hover:bg-[#FAFAFA] cursor-pointer"
                    >
                      <td className="px-3 py-3 text-[#666666]">
                        {isExpanded ? (
                          <ChevronDown className="h-4 w-4" />
                        ) : (
                          <ChevronRight className="h-4 w-4" />
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-black">{customer.name}</p>
                        <p className="text-xs text-[#666666]">{customer.email}</p>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`text-[11px] font-bold uppercase tracking-wider ${
                            customer.role === 'admin'
                              ? 'text-[#467867]'
                              : customer.role === 'guest'
                                ? 'text-[#888888]'
                                : 'text-black'
                          }`}
                        >
                          {customer.role}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-semibold tabular-nums">
                        {customer.orderCount}
                      </td>
                      <td className="px-4 py-3 text-right font-bold text-black tabular-nums">
                        ${customer.totalSpent.toFixed(2)}
                      </td>
                      <td className="px-4 py-3 text-xs text-[#666666] tabular-nums whitespace-nowrap">
                        {customer.lastOrderDate ?? '—'}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold tabular-nums">
                        {customer.clubPoints.toLocaleString()}
                      </td>
                    </tr>
                    {isExpanded && (
                      <tr className="bg-[#FAFAFA]">
                        <td colSpan={7} className="px-6 py-4">
                          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 mb-3 border-b border-[#E5E5E5] text-xs">
                            <span className="font-bold uppercase tracking-wider text-black">
                              Order History ({customer.orders.length})
                            </span>
                            <span className="text-[#666666] tabular-nums">
                              Member since {customer.memberSince}
                            </span>
                          </div>
                          {customer.orders.length === 0 ? (
                            <p className="text-xs text-[#666666]">
                              No orders placed by this account yet.
                            </p>
                          ) : (
                            <div className="space-y-2">
                              {customer.orders.map((order) => (
                                <div
                                  key={order.id}
                                  className="flex flex-wrap items-center justify-between gap-3 border border-[#E5E5E5] bg-white px-4 py-2.5 text-xs"
                                >
                                  <div className="flex flex-wrap items-center gap-3 tabular-nums">
                                    <span className="font-bold text-black">{order.id}</span>
                                    <span className="text-[#666666]">{order.createdAt}</span>
                                    <span
                                      className={`font-semibold uppercase ${
                                        order.status === 'Cancelled'
                                          ? 'text-red-600'
                                          : 'text-[#467867]'
                                      }`}
                                    >
                                      {order.status}
                                    </span>
                                    <span className="text-[#555555]">
                                      {order.items.reduce((s, i) => s + i.quantity, 0)} items
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-3">
                                    <span className="font-bold text-black tabular-nums">
                                      ${order.total.toFixed(2)}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        onOpenInvoice(order);
                                      }}
                                      className="inline-flex h-7 items-center gap-1 border border-[#D4D4D4] px-2 text-[11px] font-semibold text-black hover:border-black hover:bg-black hover:text-white transition-colors cursor-pointer"
                                    >
                                      <FileText className="h-3 w-3" />
                                      Invoice
                                    </button>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
