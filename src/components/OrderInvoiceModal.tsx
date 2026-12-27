import React, { useEffect } from 'react';
import { Printer, X } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import type { Order } from '../types/store';
import { getOrderDeliverySummary } from '../utils/orderActions';
import { getPaymentDisplayLabel } from '../utils/productQaAndPayments';

interface OrderInvoiceModalProps {
  order: Order | null;
  onClose: () => void;
}

const PAYMENT_LABELS: Record<Order['paymentMethod'], string> = {
  stripe_sandbox: getPaymentDisplayLabel('stripe_sandbox'),
  paypal: getPaymentDisplayLabel('paypal'),
  chapa: getPaymentDisplayLabel('chapa'),
  telebirr: getPaymentDisplayLabel('telebirr'),
  cbe_birr: getPaymentDisplayLabel('cbe_birr'),
  chapa_telebirr: getPaymentDisplayLabel('chapa_telebirr'),
  cod: getPaymentDisplayLabel('cod'),
};

export const OrderInvoiceModal: React.FC<OrderInvoiceModalProps> = ({ order, onClose }) => {
  useEffect(() => {
    if (!order) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [order, onClose]);

  if (!order) return null;

  const deliverySummary = getOrderDeliverySummary(order, 'en');

  const handlePrint = () => {
    window.print();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 print:static print:inset-auto print:block print:p-0"
      role="dialog"
      aria-modal="true"
      aria-labelledby="invoice-modal-title"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/60 print:hidden"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Modal Container / Printable Invoice Sheet */}
      <div className="relative z-10 w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-white shadow-2xl border border-[#E5E5E5] print:max-w-none print:max-h-none print:overflow-visible print:shadow-none print:border-0">
        {/* Toolbar (hidden when printing) */}
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#E5E5E5] bg-white px-6 py-3 print:hidden">
          <span className="text-xs font-bold uppercase tracking-[0.12em] text-[#666666]">
            Order Receipt · {order.id}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex h-9 items-center gap-2 bg-black px-4 text-xs font-bold uppercase tracking-wider text-white hover:bg-neutral-800 transition-colors cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5" />
              Print / Save PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close invoice"
              className="flex h-9 w-9 items-center justify-center border border-[#D4D4D4] text-black hover:border-black cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Invoice Document Body */}
        <div className="p-6 sm:p-10 text-[#111111] print:p-8">
          <div className="flex flex-col gap-4 border-b-2 border-black pb-6 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <BrandLogo size="md" />
              <p className="mt-2 text-xs text-[#666666]">
                SPORTIFY Athletics Direct · support@sportify.store
              </p>
            </div>
            <div className="sm:text-right">
              <h2
                id="invoice-modal-title"
                className="font-display text-3xl font-extrabold uppercase tracking-tight text-black leading-none"
              >
                Invoice
              </h2>
              <p className="mt-1 text-sm font-bold text-black tabular-nums">#{order.id}</p>
              <p className="text-xs text-[#666666] tabular-nums">Issued {order.createdAt}</p>
            </div>
          </div>

          {/* Billing / Shipping / Fulfillment Metadata */}
          <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-3 text-xs">
            <div>
              <p className="font-bold uppercase tracking-wider text-[#666666] mb-1.5">
                Bill &amp; Ship To
              </p>
              <p className="font-semibold text-black">{order.shippingAddress.fullName}</p>
              <p className="text-[#444444]">{order.shippingAddress.street}</p>
              <p className="text-[#444444]">
                {order.shippingAddress.city}, {order.shippingAddress.state}{' '}
                {order.shippingAddress.postalCode}
              </p>
              <p className="text-[#444444]">{order.shippingAddress.country}</p>
              <p className="mt-1 text-[#666666]">{order.customerEmail}</p>
              {order.shippingAddress.phone && (
                <p className="text-[#666666] tabular-nums">{order.shippingAddress.phone}</p>
              )}
            </div>

            <div>
              <p className="font-bold uppercase tracking-wider text-[#666666] mb-1.5">
                Fulfillment
              </p>
              <p className="font-semibold text-black">{deliverySummary.label}</p>
              {deliverySummary.isPickup && deliverySummary.pickupAddress && (
                <p className="mt-0.5 text-[#467867]">{deliverySummary.pickupAddress}</p>
              )}
              {deliverySummary.eta && (
                <p className="mt-0.5 text-[#666666]">ETA: {deliverySummary.eta}</p>
              )}
              <p className="mt-1 text-[#444444] tabular-nums">
                Tracking: <span className="font-semibold text-black">{order.trackingNumber}</span>
              </p>
              <p className="mt-1 text-[#444444]">
                Status:{' '}
                <span
                  className={`font-semibold uppercase ${
                    order.status === 'Cancelled' ? 'text-red-600' : 'text-[#467867]'
                  }`}
                >
                  {order.status}
                </span>
              </p>
            </div>

            <div>
              <p className="font-bold uppercase tracking-wider text-[#666666] mb-1.5">Payment</p>
              <p className="font-semibold text-black">{PAYMENT_LABELS[order.paymentMethod]}</p>
              <p
                className={`mt-1 ${
                  order.paymentStatus === 'Rejected'
                    ? 'text-red-600 font-semibold'
                    : order.paymentStatus === 'Verified'
                      ? 'text-[#467867] font-semibold'
                      : 'text-[#444444]'
                }`}
              >
                {order.paymentStatus}
              </p>
              {order.paymentReference && (
                <p className="mt-1 text-[#444444] font-mono text-[11px]">
                  Ref: <span className="font-semibold text-black">{order.paymentReference}</span>
                </p>
              )}
              {order.paymentNote && (
                <p className="mt-1 text-[#666666] italic">“{order.paymentNote}”</p>
              )}
              {order.couponCode && (
                <p className="mt-1 text-[#444444]">
                  Promo Applied: <span className="font-semibold text-black">{order.couponCode}</span>
                </p>
              )}
            </div>
          </div>

          {/* Line Items Table */}
          <div className="mt-8 overflow-x-auto border-t border-b border-[#E5E5E5]">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F5F5F5] text-[11px] font-bold uppercase tracking-wider text-black">
                <tr>
                  <th className="py-2.5 px-3">Item</th>
                  <th className="py-2.5 px-3">Variant</th>
                  <th className="py-2.5 px-3 text-right">Qty</th>
                  <th className="py-2.5 px-3 text-right">Unit Price</th>
                  <th className="py-2.5 px-3 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFEFEF]">
                {order.items.map((item, idx) => (
                  <tr key={`${item.productId}-${idx}`}>
                    <td className="py-3 px-3 font-semibold text-black">{item.name}</td>
                    <td className="py-3 px-3 text-[#555555]">
                      {item.color} · {item.size}
                    </td>
                    <td className="py-3 px-3 text-right tabular-nums">{item.quantity}</td>
                    <td className="py-3 px-3 text-right tabular-nums">${item.price.toFixed(2)}</td>
                    <td className="py-3 px-3 text-right font-semibold tabular-nums">
                      ${(item.price * item.quantity).toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Totals Summary */}
          <div className="mt-6 flex justify-end">
            <dl className="w-full max-w-xs space-y-2 text-xs tabular-nums">
              <div className="flex justify-between text-[#555555]">
                <dt>Subtotal</dt>
                <dd>${order.subtotal.toFixed(2)}</dd>
              </div>
              {order.discount > 0 && (
                <div className="flex justify-between text-[#467867] font-medium">
                  <dt>Discount{order.couponCode ? ` (${order.couponCode})` : ''}</dt>
                  <dd>-${order.discount.toFixed(2)}</dd>
                </div>
              )}
              {order.pointsDiscount && order.pointsDiscount > 0 && (
                <div className="flex justify-between text-[#467867] font-medium">
                  <dt>Club Points ({order.pointsRedeemed} pts)</dt>
                  <dd>-${order.pointsDiscount.toFixed(2)}</dd>
                </div>
              )}
              {order.giftCardApplied && order.giftCardApplied > 0 && (
                <div className="flex justify-between text-[#467867] font-medium">
                  <dt>Gift Card{order.giftCardCode ? ` (${order.giftCardCode})` : ''}</dt>
                  <dd>-${order.giftCardApplied.toFixed(2)}</dd>
                </div>
              )}
              <div className="flex justify-between text-[#555555]">
                <dt>Shipping</dt>
                <dd>{order.shipping === 0 ? 'Free' : `$${order.shipping.toFixed(2)}`}</dd>
              </div>
              <div className="flex justify-between border-t-2 border-black pt-2.5 text-base font-bold text-black">
                <dt className="uppercase tracking-wider">Total</dt>
                <dd>${order.total.toFixed(2)}</dd>
              </div>
            </dl>
          </div>

          {/* Footer Note */}
          <div className="mt-10 border-t border-[#E5E5E5] pt-4 text-[11px] text-[#767677] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <span>Unworn gear may be returned within 60 days of delivery.</span>
            <span className="font-semibold text-black uppercase tracking-wider whitespace-nowrap shrink-0">
              Thank you for training with SPORTIFY
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
