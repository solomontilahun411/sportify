import React, { useState } from 'react';
import { Package, Search, Truck, CheckCircle2, FileText } from 'lucide-react';
import { OrderInvoiceModal } from '../components/OrderInvoiceModal';
import { SafeImage } from '../components/SafeImage';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import type { Order, OrderStatus } from '../types/store';

const STATUS_STEPS: OrderStatus[] = ['Pending Payment', 'Processing', 'Shipped', 'Delivered'];

export const OrdersPage: React.FC = () => {
  const { orders } = useStore();
  const { user } = useAuth();
  const [lookupId, setLookupId] = useState('');
  const [invoiceOrder, setInvoiceOrder] = useState<Order | null>(null);

  const matchingOrders = lookupId.trim()
    ? orders.filter(
        (o) =>
          o.id.toLowerCase().includes(lookupId.trim().toLowerCase()) ||
          o.customerEmail.toLowerCase().includes(lookupId.trim().toLowerCase()) ||
          o.trackingNumber.toLowerCase().includes(lookupId.trim().toLowerCase())
      )
    : user
      ? orders.filter(
          (o) =>
            user.role === 'admin' ||
            o.customerEmail.toLowerCase() === user.email.toLowerCase() ||
            o.userId === user.id
        )
      : orders.slice(0, 2);

  return (
    <>
      <main
        className={`mx-auto max-w-[1200px] px-4 py-12 sm:px-6 lg:px-10 ${
          invoiceOrder ? 'print:hidden' : ''
        }`}
      >
        <div className="flex flex-col gap-5 border-b border-[#E5E5E5] pb-6 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-xs font-medium text-[#666666]">Order History &amp; Logistics</p>
            <h1 className="mt-1 font-display text-4xl sm:text-5xl font-extrabold uppercase tracking-tight text-black">
              Orders &amp; Tracking
            </h1>
          </div>
          <div className="flex h-11 w-full max-w-sm items-center border border-[#D4D4D4] bg-white px-3 focus-within:border-black">
            <Search className="h-4 w-4 text-[#666666] mr-2 shrink-0" />
            <input
              type="search"
              value={lookupId}
              onChange={(e) => setLookupId(e.target.value)}
              placeholder="Lookup order ID (e.g. SP-10042)"
              className="w-full bg-transparent text-sm outline-none"
            />
          </div>
        </div>

        {matchingOrders.length === 0 ? (
          <div className="py-20 text-center">
            <Package className="mx-auto h-10 w-10 text-[#BDBDBD] mb-3" />
            <p className="font-display text-2xl font-bold uppercase text-black">No matching orders</p>
            <p className="mt-1 text-sm text-[#666666]">
              Try searching by Order ID such as SP-10042 or your checkout email address.
            </p>
          </div>
        ) : (
          <div className="mt-8 space-y-6">
            {matchingOrders.map((order) => {
              const activeIdx = Math.max(0, STATUS_STEPS.indexOf(order.status));
              return (
                <article key={order.id} className="border border-[#E5E5E5] bg-white p-6">
                  <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#EFEFEF] pb-4">
                    <div>
                      <div className="flex items-center gap-3">
                        <h2 className="font-display text-2xl font-bold text-black tabular-nums">
                          {order.id}
                        </h2>
                        <span
                          className={`text-xs font-semibold uppercase tracking-wider ${
                            order.status === 'Cancelled' ? 'text-red-600' : 'text-[#467867]'
                          }`}
                        >
                          {order.status}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-[#666666] tabular-nums">
                        Placed {order.createdAt} · Tracking {order.trackingNumber} · {order.paymentStatus}
                      </p>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="text-right tabular-nums">
                        <p className="text-xs text-[#767677] uppercase">Total</p>
                        <p className="text-lg font-bold text-black">${order.total.toFixed(2)}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setInvoiceOrder(order)}
                        className="inline-flex h-9 items-center gap-1.5 border border-black px-3 text-xs font-bold uppercase tracking-wider text-black hover:bg-black hover:text-white transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <FileText className="h-3.5 w-3.5" />
                        Invoice
                      </button>
                    </div>
                  </div>

                  {/* Progress Timeline */}
                  {order.status !== 'Cancelled' && (
                    <div className="mt-5 grid grid-cols-4 gap-2">
                      {STATUS_STEPS.map((step, i) => {
                        const done = i <= activeIdx;
                        return (
                          <div key={step} className="space-y-1.5">
                            <div className={`h-1 w-full ${done ? 'bg-black' : 'bg-[#E5E5E5]'}`} />
                            <p
                              className={`text-[11px] font-medium flex items-center gap-1 ${
                                done ? 'text-black' : 'text-[#888888]'
                              }`}
                            >
                              {i === 2 && done && <Truck className="h-3 w-3 shrink-0" />}
                              {i === 3 && done && <CheckCircle2 className="h-3 w-3 shrink-0" />}
                              <span className="truncate">{step}</span>
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  <ul className="mt-5 divide-y divide-[#F0F0F0]">
                    {order.items.map((item, idx) => (
                      <li key={idx} className="flex items-center gap-4 py-3">
                        <div className="h-14 w-16 shrink-0 bg-[#F5F5F5] overflow-hidden">
                          <SafeImage src={item.image} alt={item.name} className="h-full w-full object-cover" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-black truncate">{item.name}</p>
                          <p className="text-xs text-[#666666]">
                            {item.color} · {item.size} · Qty {item.quantity}
                          </p>
                        </div>
                        <p className="text-sm font-semibold tabular-nums">
                          ${(item.price * item.quantity).toFixed(2)}
                        </p>
                      </li>
                    ))}
                  </ul>

                  <div className="mt-4 flex flex-col gap-3 border-t border-[#EFEFEF] pt-4 text-xs text-[#555555] sm:flex-row sm:items-center sm:justify-between">
                    <p>
                      Shipping to:{' '}
                      <span className="font-medium text-black">
                        {order.shippingAddress.fullName}, {order.shippingAddress.city},{' '}
                        {order.shippingAddress.state} {order.shippingAddress.postalCode}
                      </span>
                    </p>
                    <div className="flex flex-wrap items-center gap-4 tabular-nums">
                      <span>Subtotal ${order.subtotal.toFixed(2)}</span>
                      {order.discount > 0 && (
                        <span className="text-[#467867] font-medium">
                          Discount -${order.discount.toFixed(2)}
                        </span>
                      )}
                      <span>Shipping {order.shipping === 0 ? 'Free' : `$${order.shipping.toFixed(2)}`}</span>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>

      <OrderInvoiceModal order={invoiceOrder} onClose={() => setInvoiceOrder(null)} />
    </>
  );
};
