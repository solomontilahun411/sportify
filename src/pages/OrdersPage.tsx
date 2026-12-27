import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  FileText,
  Gift,
  MapPin,
  Package,
  RefreshCcw,
  Search,
  Truck,
  X,
} from 'lucide-react';
import { OrderInvoiceModal } from '../components/OrderInvoiceModal';
import { ReturnExchangeModal } from '../components/ReturnExchangeModal';
import { SafeImage } from '../components/SafeImage';
import { useAuth } from '../context/AuthContext';
import { useCurrency } from '../context/CurrencyContext';
import { useLanguage } from '../context/LanguageContext';
import { useStore } from '../context/StoreContext';
import { isApiEnabled } from '../services/api';
import { orderService } from '../services/orderService';
import type { Order } from '../types/store';
import { canCustomerCancelOrder, getOrderDeliverySummary } from '../utils/orderActions';
import { getOrderTrackingState } from '../utils/orderAndCurrency';
import { getPaymentDisplayLabel } from '../utils/productQaAndPayments';
import {
  isOrderEligibleForReturn,
  loadReturnRequests,
  type ReturnRequest,
  saveReturnRequests,
} from '../utils/returnsAndGiftCards';

export const OrdersPage: React.FC = () => {
  const { orders, cancelOrder, addToast } = useStore();
  const { user } = useAuth();
  const { formatPrice } = useCurrency();
  const { t, language } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();
  const [lookupId, setLookupId] = useState('');
  const [invoiceOrder, setInvoiceOrder] = useState<Order | null>(null);
  const [returnOrder, setReturnOrder] = useState<Order | null>(null);
  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null);
  const [returnRequests, setReturnRequests] = useState<ReturnRequest[]>(() => loadReturnRequests());
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [chapaVerifyState, setChapaVerifyState] = useState<{
    txRef: string;
    status: 'checking' | 'verified' | 'pending' | 'failed';
    orderNumber?: string;
    message?: string;
  } | null>(null);

  const txRefParam =
    searchParams.get('tx_ref') ||
    searchParams.get('chapa_tx_ref') ||
    searchParams.get('trx_ref') ||
    '';

  const runChapaVerify = useCallback(
    async (txRef: string) => {
      setChapaVerifyState({ txRef, status: 'checking' });
      if (!isApiEnabled() || !user) {
        setChapaVerifyState({
          txRef,
          status: 'pending',
          message:
            'Sign in with the connected Django API to confirm payment status against Chapa servers.',
        });
        return;
      }
      try {
        const res = await orderService.verifyChapaPayment(txRef);
        if (res.verified) {
          setChapaVerifyState({
            txRef,
            status: 'verified',
            orderNumber: res.order_number,
            message: `Order ${res.order_number} confirmed in ${res.currency}.`,
          });
        } else {
          setChapaVerifyState({
            txRef,
            status: 'pending',
            orderNumber: res.order_number,
            message: `Reference ${txRef} is still awaiting provider confirmation.`,
          });
        }
      } catch {
        setChapaVerifyState({
          txRef,
          status: 'failed',
          message:
            'Unable to verify reference right now. Ensure CHAPA_SECRET_KEY is configured on the backend and retry.',
        });
      }
    },
    [user]
  );

  useEffect(() => {
    const cleanRef = txRefParam.trim();
    if (!cleanRef) return;
    void runChapaVerify(cleanRef);
  }, [txRefParam, runChapaVerify]);

  const dismissVerifyBanner = () => {
    setChapaVerifyState(null);
    if (txRefParam) {
      const next = new URLSearchParams(searchParams);
      next.delete('tx_ref');
      next.delete('chapa_tx_ref');
      next.delete('trx_ref');
      setSearchParams(next, { replace: true });
    }
  };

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

  const handleCopyTracking = async (order: Order) => {
    let copied = false;
    try {
      await navigator.clipboard.writeText(order.trackingNumber);
      copied = true;
    } catch {
      try {
        const helper = document.createElement('textarea');
        helper.value = order.trackingNumber;
        helper.setAttribute('readonly', '');
        helper.style.position = 'fixed';
        helper.style.opacity = '0';
        document.body.appendChild(helper);
        helper.select();
        copied = document.execCommand('copy');
        document.body.removeChild(helper);
      } catch {
        copied = false;
      }
    }

    if (copied) {
      setCopiedId(order.id);
      addToast(`Copied tracking ${order.trackingNumber}`, 'success');
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === order.id ? null : prev));
      }, 2000);
    } else {
      addToast(`Tracking reference: ${order.trackingNumber}`, 'info');
    }
  };

  return (
    <>
      <main
        className={`mx-auto max-w-[1200px] px-4 py-12 sm:px-6 lg:px-10 ${
          invoiceOrder ? 'print:hidden' : ''
        }`}
      >
        <div className="flex flex-col gap-5 border-b border-[#E5E5E5] pb-6 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-xs font-medium text-[#666666]">{t('orders.kicker')}</p>
            <h1 className="mt-1 font-display text-4xl sm:text-5xl font-extrabold uppercase tracking-tight text-black">
              {t('orders.title')}
            </h1>
          </div>
          <div className="flex h-11 w-full max-w-sm items-center border border-[#D4D4D4] bg-white px-3 focus-within:border-black">
            <Search className="h-4 w-4 text-[#666666] mr-2 shrink-0" />
            <input
              type="search"
              value={lookupId}
              onChange={(e) => setLookupId(e.target.value)}
              placeholder={t('orders.searchPlaceholder')}
              className="w-full bg-transparent text-sm outline-none"
            />
          </div>
        </div>

        {chapaVerifyState && (
          <div
            role="status"
            className={`mt-6 flex flex-wrap items-start justify-between gap-4 border p-4 sm:p-5 text-sm ${
              chapaVerifyState.status === 'verified'
                ? 'border-[#467867] bg-[#F5F9F7] text-[#1D3B31]'
                : chapaVerifyState.status === 'failed'
                  ? 'border-red-300 bg-red-50 text-red-900'
                  : 'border-[#D4D4D4] bg-[#FAFAFA] text-black'
            }`}
          >
            <div className="flex items-start gap-3">
              {chapaVerifyState.status === 'verified' ? (
                <CheckCircle2 className="h-5 w-5 text-[#467867] shrink-0 mt-0.5" />
              ) : chapaVerifyState.status === 'failed' ? (
                <AlertCircle className="h-5 w-5 text-red-600 shrink-0 mt-0.5" />
              ) : (
                <Clock className="h-5 w-5 text-[#666666] shrink-0 mt-0.5" />
              )}
              <div>
                <p className="text-xs font-bold uppercase tracking-wider">
                  {chapaVerifyState.status === 'verified'
                    ? t('orders.chapaVerifiedTitle')
                    : chapaVerifyState.status === 'failed'
                      ? t('orders.chapaFailedTitle')
                      : chapaVerifyState.status === 'checking'
                        ? 'Verifying Chapa payment...'
                        : t('orders.chapaPendingTitle')}
                </p>
                <p className="mt-1 text-xs opacity-90">
                  {chapaVerifyState.message || `Checking reference ${chapaVerifyState.txRef}`}
                </p>
                <p className="mt-1 font-mono text-[11px] opacity-75">
                  tx_ref: {chapaVerifyState.txRef}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {chapaVerifyState.status === 'failed' && (
                <button
                  type="button"
                  onClick={() => void runChapaVerify(chapaVerifyState.txRef)}
                  className="h-8 border border-current px-3 text-[11px] font-bold uppercase tracking-wider cursor-pointer"
                >
                  Retry
                </button>
              )}
              <button
                type="button"
                onClick={dismissVerifyBanner}
                aria-label="Dismiss payment verification banner"
                className="p-1 opacity-70 hover:opacity-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {matchingOrders.length === 0 ? (
          <div className="py-20 text-center">
            <Package className="mx-auto h-10 w-10 text-[#BDBDBD] mb-3" />
            <p className="font-display text-2xl font-bold uppercase text-black">
              {t('orders.noMatchTitle')}
            </p>
            <p className="mt-1 text-sm text-[#666666]">{t('orders.noMatchSub')}</p>
          </div>
        ) : (
          <div className="mt-8 space-y-6">
            {matchingOrders.map((order) => {
              const tracking = getOrderTrackingState({
                status: order.status,
                deliveryMethod: order.deliveryMethod,
              });
              const deliverySummary = getOrderDeliverySummary(order, language);
              const isCopied = copiedId === order.id;
              const isCancellingThis = confirmCancelId === order.id;

              return (
                <article key={order.id} className="border border-[#E5E5E5] bg-white p-5 sm:p-6">
                  <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#EFEFEF] pb-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-3">
                        <h2 className="font-display text-2xl font-bold text-black tabular-nums">
                          {order.id}
                        </h2>
                        <span
                          className={`text-xs font-bold uppercase tracking-wider ${
                            tracking.isCancelled ? 'text-red-600' : 'text-[#467867]'
                          }`}
                        >
                          {order.status}
                        </span>
                      </div>
                      <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#666666] tabular-nums">
                        <span>{t('orders.placed')} {order.createdAt}</span>
                        <span className="hidden sm:inline" aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1.5">
                          <span>{t('orders.tracking')}</span>
                          <strong className="text-black font-semibold">{order.trackingNumber}</strong>
                          <button
                            type="button"
                            onClick={() => void handleCopyTracking(order)}
                            aria-label={`Copy tracking number ${order.trackingNumber}`}
                            className="inline-flex items-center gap-1 border border-[#D4D4D4] bg-[#F5F5F5] px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-black hover:border-black transition-colors cursor-pointer"
                          >
                            {isCopied ? (
                              <>
                                <Check className="h-3 w-3 text-[#467867]" /> {t('orders.copied')}
                              </>
                            ) : (
                              <>
                                <Copy className="h-3 w-3" /> {t('orders.copy')}
                              </>
                            )}
                          </button>
                        </span>
                        <span className="hidden sm:inline" aria-hidden="true">·</span>
                        <span
                          className={
                            order.paymentStatus === 'Rejected'
                              ? 'text-red-600 font-semibold'
                              : order.paymentStatus === 'Verified'
                                ? 'text-[#467867] font-semibold'
                                : ''
                          }
                        >
                          {getPaymentDisplayLabel(order.paymentMethod)} — {order.paymentStatus}
                        </span>
                        {order.paymentReference && (
                          <>
                            <span className="hidden sm:inline" aria-hidden="true">·</span>
                            <span className="font-mono text-black">
                              {t('orders.paymentRef')} {order.paymentReference}
                            </span>
                          </>
                        )}
                      </div>
                      {order.paymentNote && (
                        <p className="mt-1 text-xs text-[#666666] italic">“{order.paymentNote}”</p>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
                      <div className="text-right tabular-nums mr-1">
                        <p className="text-xs text-[#767677] uppercase">{t('orders.total')}</p>
                        <p className="text-lg font-bold text-black">{formatPrice(order.total)}</p>
                      </div>
                      {canCustomerCancelOrder(order) &&
                        (isCancellingThis ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                cancelOrder(order.id);
                                setConfirmCancelId(null);
                              }}
                              className="inline-flex h-9 items-center bg-red-600 px-3 text-xs font-bold uppercase tracking-wider text-white hover:bg-red-700 cursor-pointer whitespace-nowrap"
                            >
                              {t('orders.confirmCancel')}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmCancelId(null)}
                              className="inline-flex h-9 items-center border border-[#D4D4D4] bg-white px-2.5 text-xs font-semibold text-[#555555] hover:border-black cursor-pointer whitespace-nowrap"
                            >
                              {t('orders.keepOrder')}
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmCancelId(order.id)}
                            className="inline-flex h-9 items-center gap-1 border border-red-300 bg-white px-3 text-xs font-bold uppercase tracking-wider text-red-700 hover:bg-red-50 transition-colors cursor-pointer whitespace-nowrap"
                          >
                            {t('orders.cancelOrder')}
                          </button>
                        ))}
                      {isOrderEligibleForReturn(order) && (
                        <button
                          type="button"
                          onClick={() => setReturnOrder(order)}
                          className="inline-flex h-9 items-center gap-1.5 border border-[#D4D4D4] bg-white px-3 text-xs font-bold uppercase tracking-wider text-black hover:border-black transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <RefreshCcw className="h-3.5 w-3.5" />
                          {t('returns.button')}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setInvoiceOrder(order)}
                        className="inline-flex h-9 items-center gap-1.5 border border-black px-3 text-xs font-bold uppercase tracking-wider text-black hover:bg-black hover:text-white transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <FileText className="h-3.5 w-3.5" />
                        {t('orders.invoice')}
                      </button>
                    </div>
                  </div>

                  {/* Visual Order Tracking Timeline */}
                  {!tracking.isCancelled && (
                    <div className="mt-5 border border-[#EFEFEF] bg-[#FAFAFA] p-4 sm:p-5">
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                        <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-black">
                          {t('orders.progress')}
                        </p>
                        <p className="text-xs text-[#555555] tabular-nums">
                          {t('orders.estArrival')}{' '}
                          <strong className="text-black font-semibold">
                            {tracking.estimatedArrival}
                          </strong>{' '}
                          <span className="text-[#767677]">({tracking.estimatedWindow})</span>
                        </p>
                      </div>

                      <div className="relative h-1 w-full bg-[#E0E0E0] mb-4 hidden sm:block">
                        <div
                          className="h-full bg-[#467867] transition-all duration-300"
                          style={{ width: `${tracking.progressPercent}%` }}
                        />
                      </div>

                      <ol className="grid grid-cols-1 gap-3 sm:grid-cols-4 sm:gap-2">
                        {tracking.steps.map((step, idx) => {
                          const isCompleted = step.state === 'completed';
                          const isCurrent = step.state === 'current';
                          const active = isCompleted || isCurrent;
                          const StepIcon =
                            idx === 0
                              ? Clock
                              : idx === 1
                                ? Package
                                : idx === 2
                                  ? Truck
                                  : CheckCircle2;

                          return (
                            <li key={step.status} className="flex items-start gap-2.5 sm:block">
                              <span
                                className={`inline-flex h-7 w-7 shrink-0 items-center justify-center border text-xs ${
                                  isCompleted
                                    ? 'border-[#467867] bg-[#467867] text-white'
                                    : isCurrent
                                      ? 'border-black bg-black text-white'
                                      : 'border-[#D4D4D4] bg-white text-[#999999]'
                                }`}
                              >
                                <StepIcon className="h-3.5 w-3.5" />
                              </span>
                              <div className="sm:mt-2">
                                <p
                                  className={`text-xs font-bold uppercase tracking-wider ${
                                    active ? 'text-black' : 'text-[#888888]'
                                  }`}
                                >
                                  {step.label}
                                </p>
                                <p className="text-[11px] text-[#666666]">{step.detail}</p>
                              </div>
                            </li>
                          );
                        })}
                      </ol>
                    </div>
                  )}

                  {/* Gift Note Callout */}
                  {(order.giftWrap || order.giftNote) && (
                    <div className="mt-4 flex items-start gap-3 border border-[#D4D4D4] bg-[#F5F5F5] p-3.5 text-xs">
                      <Gift className="h-4 w-4 text-[#467867] shrink-0 mt-0.5" />
                      <div>
                        <p className="font-bold uppercase tracking-wider text-black">
                          {order.giftWrap ? 'Complimentary Gift Wrap Included' : 'Gift Message'}
                        </p>
                        {order.giftNote && (
                          <p className="mt-1 text-[#333333] italic">“{order.giftNote}”</p>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Active Return / Exchange Requests for this order */}
                  {(() => {
                    const orderReturns = returnRequests.filter((r) => r.orderId === order.id);
                    if (orderReturns.length === 0) return null;
                    return (
                      <div className="mt-4 border border-[#D4D4D4] bg-[#FAFAFA] p-3.5 space-y-2 text-xs">
                        <p className="inline-flex items-center gap-1.5 font-bold uppercase tracking-wider text-black">
                          <RefreshCcw className="h-3.5 w-3.5 text-[#467867]" />
                          {t('orders.returnRequests')} ({orderReturns.length})
                        </p>
                        <ul className="divide-y divide-[#EAEAEA]">
                          {orderReturns.map((req) => (
                            <li key={req.id} className="flex flex-wrap items-center justify-between gap-2 py-2 first:pt-1 last:pb-0">
                              <div className="min-w-0">
                                <span className="font-bold text-black tabular-nums">{req.id}</span>
                                <span className="mx-1.5 text-[#999999]" aria-hidden="true">·</span>
                                <span className="uppercase font-semibold text-[#333333]">
                                  {req.type === 'exchange'
                                    ? `Exchange ${req.originalSize} → ${req.exchangeSize}`
                                    : 'Return'}
                                </span>
                                <span className="mx-1.5 text-[#999999]" aria-hidden="true">·</span>
                                <span className="text-[#555555]">{req.productName}</span>
                              </div>
                              <span
                                className={`font-bold uppercase tracking-wider ${
                                  req.status === 'Rejected'
                                    ? 'text-red-600'
                                    : req.status === 'Completed' || req.status === 'Approved'
                                      ? 'text-[#467867]'
                                      : 'text-black'
                                }`}
                              >
                                {req.status}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    );
                  })()}

                  <ul className="mt-5 divide-y divide-[#F0F0F0]">
                    {order.items.map((item, idx) => (
                      <li key={idx} className="flex items-center gap-4 py-3">
                        <div className="h-14 w-16 shrink-0 bg-[#F5F5F5] overflow-hidden">
                          <SafeImage
                            src={item.image}
                            alt={item.name}
                            className="h-full w-full object-cover"
                          />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-black truncate">{item.name}</p>
                          <p className="text-xs text-[#666666]">
                            {item.color} · {item.size} · Qty {item.quantity}
                          </p>
                        </div>
                        <p className="text-sm font-semibold tabular-nums">
                          {formatPrice(item.price * item.quantity)}
                        </p>
                      </li>
                    ))}
                  </ul>

                  <div className="mt-4 flex flex-col gap-3 border-t border-[#EFEFEF] pt-4 text-xs text-[#555555] sm:flex-row sm:items-start sm:justify-between">
                    <div className="space-y-1">
                      <p className="flex flex-wrap items-center gap-1.5 text-black font-medium">
                        <MapPin className="h-3.5 w-3.5 text-[#467867] shrink-0" />
                        <span>{deliverySummary.label}</span>
                        {deliverySummary.eta && (
                          <span className="text-[#666666] font-normal">· {deliverySummary.eta}</span>
                        )}
                      </p>
                      <p>
                        {deliverySummary.isPickup ? (
                          <>
                            {t('orders.pickupAt')}{' '}
                            <span className="font-medium text-black">
                              {deliverySummary.pickupAddress}
                            </span>
                          </>
                        ) : (
                          <>
                            {t('orders.shippingTo')}{' '}
                            <span className="font-medium text-black">
                              {order.shippingAddress.fullName}, {order.shippingAddress.city},{' '}
                              {order.shippingAddress.state} {order.shippingAddress.postalCode}
                            </span>
                          </>
                        )}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-4 tabular-nums">
                      <span>{t('orders.subtotal')} {formatPrice(order.subtotal)}</span>
                      {order.discount > 0 && (
                        <span className="text-[#467867] font-medium">
                          {t('orders.discount')} -{formatPrice(order.discount)}
                        </span>
                      )}
                      {order.pointsDiscount && order.pointsDiscount > 0 && (
                        <span className="text-[#467867] font-medium">
                          {t('checkout.clubPointsDiscount')} ({order.pointsRedeemed} pts) -{formatPrice(order.pointsDiscount)}
                        </span>
                      )}
                      {order.giftCardApplied && order.giftCardApplied > 0 && (
                        <span className="text-[#467867] font-medium">
                          {t('orders.giftCard')} ({order.giftCardCode}) -{formatPrice(order.giftCardApplied)}
                        </span>
                      )}
                      <span>
                        {t('orders.shipping')}{' '}
                        {order.shipping === 0 ? t('orders.free') : formatPrice(order.shipping)}
                      </span>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>

      <OrderInvoiceModal order={invoiceOrder} onClose={() => setInvoiceOrder(null)} />
      <ReturnExchangeModal
        order={returnOrder}
        existingRequests={returnRequests}
        onClose={() => setReturnOrder(null)}
        onSubmitted={(updated) => {
          setReturnRequests(updated);
          saveReturnRequests(updated);
        }}
      />
    </>
  );
};
