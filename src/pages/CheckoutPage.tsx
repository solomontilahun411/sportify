import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  Building2,
  CheckCircle2,
  CreditCard,
  FileText,
  Gift,
  Globe,
  MapPin,
  ShieldAlert,
  Smartphone,
  Tag,
  Truck,
  Wallet,
} from 'lucide-react';
import { OrderInvoiceModal } from '../components/OrderInvoiceModal';
import { SafeImage } from '../components/SafeImage';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useCurrency } from '../context/CurrencyContext';
import { useLanguage } from '../context/LanguageContext';
import { useStore } from '../context/StoreContext';
import { isApiEnabled } from '../services/api';
import { orderService } from '../services/orderService';
import { giftCardSyncService, isAllowedChapaCheckoutUrl } from '../services/syncServices';
import type { Address, DeliveryMethod, Order } from '../types/store';
import {
  computePointsEarned,
  getDeliveryEstimate,
  getEligibleCoupons,
} from '../utils/checkoutLogic';
import { MAX_GIFT_NOTE_LENGTH, sanitizeGiftNote } from '../utils/orderAndCurrency';
import {
  getPaymentDisplayLabel,
  validatePaymentReference,
} from '../utils/productQaAndPayments';
import {
  calculateGiftCardRedemption,
  loadGiftCards,
  redeemGiftCard,
  saveGiftCards,
} from '../utils/returnsAndGiftCards';

export const CheckoutPage: React.FC = () => {
  const { user, addAddress, awardClubPoints } = useAuth();
  const { formatPrice } = useCurrency();
  const { t } = useLanguage();
  const {
    items,
    subtotal,
    discount,
    shippingCost,
    total,
    coupon,
    deliveryMethod,
    setDeliveryMethod,
    clearCart,
    applyCouponAsync,
    removeCoupon,
  } = useCart();
  const { coupons, createOrderAsync, addToast } = useStore();

  const defaultAddr = useMemo(
    () => user?.addresses.find((a) => a.isDefault) ?? user?.addresses[0],
    [user]
  );

  const [selectedAddressId, setSelectedAddressId] = useState<string>(defaultAddr?.id ?? 'new');
  const [fullName, setFullName] = useState(
    defaultAddr?.fullName ?? (user ? `${user.firstName} ${user.lastName}` : '')
  );
  const [email, setEmail] = useState(user?.email ?? '');
  const [phone, setPhone] = useState(defaultAddr?.phone ?? user?.phone ?? '');
  const [street, setStreet] = useState(defaultAddr?.street ?? '');
  const [city, setCity] = useState(defaultAddr?.city ?? '');
  const [state, setState] = useState(defaultAddr?.state ?? '');
  const [postalCode, setPostalCode] = useState(defaultAddr?.postalCode ?? '');
  const [country, setCountry] = useState(defaultAddr?.country ?? 'United States');
  const [saveNewAddress, setSaveNewAddress] = useState(false);
  const [newAddressLabel, setNewAddressLabel] = useState('Home');

  const [paymentMethod, setPaymentMethod] = useState<
    'cod' | 'chapa' | 'telebirr' | 'cbe_birr' | 'stripe_sandbox' | 'paypal'
  >('chapa');
  const [paymentRefInput, setPaymentRefInput] = useState('');
  const [giftWrap, setGiftWrap] = useState(false);
  const [giftNote, setGiftNote] = useState('');
  const [promoCode, setPromoCode] = useState('');
  const [promoFeedback, setPromoFeedback] = useState('');
  const [giftCardInput, setGiftCardInput] = useState('');
  const [appliedGiftCardCode, setAppliedGiftCardCode] = useState<string | null>(null);
  const [giftCardFeedback, setGiftCardFeedback] = useState('');
  const [giftCards, setGiftCards] = useState(() => loadGiftCards());
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);
  const [earnedPoints, setEarnedPoints] = useState(0);
  const [invoiceOpen, setInvoiceOpen] = useState(false);

  const giftCardCalc = useMemo(() => {
    if (!appliedGiftCardCode) return null;
    return calculateGiftCardRedemption(giftCards, appliedGiftCardCode, total);
  }, [appliedGiftCardCode, giftCards, total]);

  const giftCardCredit = giftCardCalc?.ok ? giftCardCalc.amountToApply : 0;
  const amountDue = Math.max(0, Math.round((total - giftCardCredit) * 100) / 100);

  const pointsPreview = useMemo(() => computePointsEarned(amountDue), [amountDue]);
  const eligibleCoupons = useMemo(() => getEligibleCoupons(coupons, subtotal), [coupons, subtotal]);
  const deliveryEstimates = useMemo(
    () => ({
      standard: getDeliveryEstimate('standard'),
      express: getDeliveryEstimate('express'),
      'next-day': getDeliveryEstimate('next-day'),
    }),
    []
  );

  const selectSavedAddress = (addr: Address) => {
    setSelectedAddressId(addr.id);
    setFullName(addr.fullName);
    setStreet(addr.street);
    setCity(addr.city);
    setState(addr.state);
    setPostalCode(addr.postalCode);
    setCountry(addr.country);
    if (addr.phone) setPhone(addr.phone);
    setSaveNewAddress(false);
  };

  const selectNewAddress = () => {
    setSelectedAddressId('new');
    setStreet('');
    setCity('');
    setState('');
    setPostalCode('');
    setCountry('United States');
  };

  if (confirmedOrder) {
    const est = getDeliveryEstimate(confirmedOrder.deliveryMethod);
    return (
      <>
        <main
          className={`mx-auto max-w-3xl px-6 py-16 ${invoiceOpen ? 'print:hidden' : ''}`}
        >
          <div className="border border-[#E5E5E5] bg-white p-8 sm:p-10">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 text-[#467867]">
                <CheckCircle2 className="h-7 w-7" />
                <p className="text-xs font-bold uppercase tracking-[0.14em]">
                  {confirmedOrder.paymentMethod === 'cod'
                    ? 'Order Confirmed — Cash on Delivery'
                    : 'Order Created — Awaiting Payment Provider Confirmation'}
                </p>
              </div>
              {earnedPoints > 0 && user && (
                <span className="inline-flex items-center gap-1.5 bg-black px-3 py-1 text-xs font-bold uppercase tracking-wider text-white tabular-nums">
                  <Award className="h-3.5 w-3.5 text-[#7FB8A3]" />+{earnedPoints} pts earned
                </span>
              )}
            </div>

            <h1 className="mt-3 font-display text-4xl sm:text-5xl font-extrabold uppercase text-black">
              Order {confirmedOrder.id}
            </h1>
            <p className="mt-2 text-sm text-[#555555] leading-relaxed">
              {confirmedOrder.paymentMethod === 'cod'
                ? `Thank you, ${confirmedOrder.customerName}. Your Cash on Delivery order is scheduled for preparation.`
                : confirmedOrder.paymentMethod === 'telebirr' ||
                    confirmedOrder.paymentMethod === 'cbe_birr'
                  ? `Your order draft ${confirmedOrder.id} (${getPaymentDisplayLabel(confirmedOrder.paymentMethod)}) has been recorded as Pending Verification${confirmedOrder.paymentReference ? ` with reference ${confirmedOrder.paymentReference}` : ''}. An admin will verify the transfer before dispatch.`
                  : confirmedOrder.paymentMethod === 'chapa' ||
                      confirmedOrder.paymentMethod === 'chapa_telebirr'
                    ? `Your order draft ${confirmedOrder.id} has been recorded. No real payment has been captured yet — once CHAPA_SECRET_KEY and CHAPA_WEBHOOK_SECRET are configured on the backend, Chapa payments verify automatically.`
                    : confirmedOrder.paymentMethod === 'paypal'
                      ? `Your order draft ${confirmedOrder.id} has been recorded for PayPal (International). Configure PAYPAL_CLIENT_ID and PAYPAL_CLIENT_SECRET on the backend to enable live PayPal capture.`
                      : `Your order draft ${confirmedOrder.id} has been recorded. No real payment has been captured — connect your live Stripe backend endpoint to complete card confirmation.`}
            </p>

            <div className="mt-6 grid grid-cols-1 gap-4 border-t border-b border-[#E5E5E5] py-5 text-sm sm:grid-cols-3 tabular-nums">
              <div>
                <p className="text-xs text-[#767677] uppercase">Order Total</p>
                <p className="mt-1 font-bold text-black">{formatPrice(confirmedOrder.total)}</p>
                {confirmedOrder.giftCardApplied && confirmedOrder.giftCardApplied > 0 && (
                  <p className="text-[11px] text-[#467867] font-medium">
                    Includes -{formatPrice(confirmedOrder.giftCardApplied)} gift card
                  </p>
                )}
              </div>
              <div>
                <p className="text-xs text-[#767677] uppercase">Estimated Arrival</p>
                <p className="mt-1 font-semibold text-black">{est.rangeLabel}</p>
                <p className="text-[11px] text-[#666666]">{est.windowText}</p>
              </div>
              <div>
                <p className="text-xs text-[#767677] uppercase">Tracking Reference</p>
                <p className="mt-1 font-semibold text-black">{confirmedOrder.trackingNumber}</p>
              </div>
            </div>

            <div className="mt-4 text-xs text-[#555555]">
              Shipping to:{' '}
              <span className="font-semibold text-black">
                {confirmedOrder.shippingAddress.fullName}, {confirmedOrder.shippingAddress.street},{' '}
                {confirmedOrder.shippingAddress.city}, {confirmedOrder.shippingAddress.state}{' '}
                {confirmedOrder.shippingAddress.postalCode}
              </span>
            </div>

            {(confirmedOrder.giftWrap || confirmedOrder.giftNote) && (
              <div className="mt-4 flex items-start gap-2.5 border border-[#D4D4D4] bg-[#F5F5F5] p-3 text-xs">
                <Gift className="h-4 w-4 text-[#467867] shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold uppercase tracking-wider text-black">
                    {confirmedOrder.giftWrap ? 'Gift Wrap Included' : 'Gift Message'}
                  </p>
                  {confirmedOrder.giftNote && (
                    <p className="mt-0.5 text-[#333333] italic">“{confirmedOrder.giftNote}”</p>
                  )}
                </div>
              </div>
            )}

            <ul className="mt-5 divide-y divide-[#EFEFEF]">
              {confirmedOrder.items.map((item, idx) => (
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

            <div className="mt-8 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => setInvoiceOpen(true)}
                className="inline-flex h-11 items-center gap-2 bg-black px-6 text-xs font-bold uppercase tracking-[0.12em] text-white hover:bg-neutral-800 cursor-pointer"
              >
                <FileText className="h-4 w-4" /> View / Print Invoice
              </button>
              <Link
                to="/orders"
                className="inline-flex h-11 items-center gap-2 border border-black px-6 text-xs font-bold uppercase tracking-[0.12em] text-black hover:bg-[#F5F5F5]"
              >
                Track Order <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/catalog"
                className="inline-flex h-11 items-center border border-[#D4D4D4] px-6 text-xs font-bold uppercase tracking-[0.12em] text-[#444444] hover:border-black hover:text-black"
              >
                Continue Shopping
              </Link>
            </div>
          </div>
        </main>

        <OrderInvoiceModal
          order={invoiceOpen ? confirmedOrder : null}
          onClose={() => setInvoiceOpen(false)}
        />
      </>
    );
  }

  if (items.length === 0) {
    return (
      <main className="mx-auto max-w-2xl px-6 py-24 text-center">
        <h1 className="font-display text-4xl font-extrabold uppercase text-black">
          {t('checkout.emptyTitle')}
        </h1>
        <p className="mt-2 text-sm text-[#666666]">{t('checkout.emptySub')}</p>
        <Link
          to="/catalog"
          className="mt-6 inline-flex h-11 items-center gap-2 bg-black px-6 text-xs font-bold uppercase tracking-[0.12em] text-white"
        >
          {t('checkout.shopCatalog')} <ArrowRight className="h-4 w-4" />
        </Link>
      </main>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    if (!fullName.trim() || !email.trim() || !street.trim() || !city.trim() || !postalCode.trim()) {
      setFormError('Please complete all required customer and shipping address fields.');
      return;
    }
    const refCheck = validatePaymentReference(paymentMethod, paymentRefInput);
    if (!refCheck.ok) {
      setFormError(refCheck.error);
      return;
    }
    setFormError('');
    setSubmitting(true);

    try {
      const order = await createOrderAsync({
        userId: user?.id,
        customerName: fullName.trim(),
        customerEmail: email.trim(),
        shippingAddress: {
          fullName: fullName.trim(),
          street: street.trim(),
          city: city.trim(),
          state: state.trim() || 'N/A',
          postalCode: postalCode.trim(),
          country: country.trim() || 'United States',
          phone: phone.trim() || 'Not provided',
        },
        deliveryMethod,
        paymentMethod,
        paymentReference: refCheck.clean || undefined,
        paymentStatus:
          paymentMethod === 'cod'
            ? 'Cash on Delivery Pending'
            : 'Awaiting Provider Verification',
        status: paymentMethod === 'cod' ? 'Processing' : 'Pending Payment',
        items: items.map((item) => ({
          productId: item.productId,
          name: item.name,
          image: item.image,
          price: item.price,
          size: item.size,
          color: item.color,
          quantity: item.quantity,
        })),
        subtotal,
        discount,
        shipping: shippingCost,
        total: amountDue,
        couponCode: coupon?.code,
        giftWrap: giftWrap || undefined,
        giftNote: sanitizeGiftNote(giftNote) || undefined,
        giftCardCode: giftCardCredit > 0 && appliedGiftCardCode ? appliedGiftCardCode : undefined,
        giftCardApplied: giftCardCredit > 0 ? giftCardCredit : undefined,
      });

      if (giftCardCredit > 0 && appliedGiftCardCode) {
        const redeemed = redeemGiftCard(giftCards, appliedGiftCardCode, giftCardCredit, order.id);
        if (redeemed.ok) {
          setGiftCards(redeemed.cards);
          saveGiftCards(redeemed.cards);
        }
        if (isApiEnabled() && user) {
          void giftCardSyncService
            .redeem(appliedGiftCardCode, order.id, giftCardCredit)
            .catch(() => undefined);
        }
        setAppliedGiftCardCode(null);
      }

      if (user && selectedAddressId === 'new' && saveNewAddress) {
        addAddress({
          label: newAddressLabel.trim() || 'Shipping',
          fullName: fullName.trim(),
          street: street.trim(),
          city: city.trim(),
          state: state.trim() || 'N/A',
          postalCode: postalCode.trim(),
          country: country.trim() || 'United States',
          phone: phone.trim(),
        });
      }

      if (user && pointsPreview > 0) {
        awardClubPoints(pointsPreview);
        setEarnedPoints(pointsPreview);
      }

      if (paymentMethod === 'chapa' && isApiEnabled()) {
        try {
          const session = await orderService.createChapaSession(
            order.id,
            `${window.location.origin}/orders`
          );
          if (session?.checkout_url && isAllowedChapaCheckoutUrl(session.checkout_url)) {
            clearCart();
            window.location.assign(session.checkout_url);
            return;
          }
          addToast(
            'Order saved — configure CHAPA_SECRET_KEY on backend to capture live Chapa payment.',
            'info'
          );
        } catch {
          addToast(
            'Order saved — configure CHAPA_SECRET_KEY on backend to capture live Chapa payment.',
            'info'
          );
        }
      } else if (
        (paymentMethod === 'telebirr' || paymentMethod === 'cbe_birr') &&
        isApiEnabled() &&
        user &&
        refCheck.clean
      ) {
        try {
          await orderService.submitManualPaymentRef(order.id, paymentMethod, refCheck.clean);
        } catch {
          // Order stays pending verification locally.
        }
      } else if (paymentMethod === 'paypal' && isApiEnabled()) {
        try {
          await orderService.createPayPalSession(order.id);
        } catch {
          addToast(
            'Order saved — configure PAYPAL_CLIENT_ID and PAYPAL_CLIENT_SECRET on backend for live PayPal capture.',
            'info'
          );
        }
      } else if (paymentMethod === 'stripe_sandbox' && isApiEnabled()) {
        try {
          await orderService.createStripeIntent(order.id);
        } catch {
          addToast(
            'Order saved — configure STRIPE_SECRET_KEY on backend to capture payment.',
            'info'
          );
        }
      }

      clearCart();
      setConfirmedOrder(order);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      addToast(
        paymentMethod === 'cod'
          ? `Order ${order.id} placed with Cash on Delivery`
          : `Order draft ${order.id} saved — awaiting payment verification`,
        paymentMethod === 'cod' ? 'success' : 'info'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleCoupon = async (codeOverride?: string) => {
    const code = (codeOverride ?? promoCode).trim();
    if (!code) return;
    const res = await applyCouponAsync(code);
    setPromoFeedback(res.message);
    if (res.ok) setPromoCode('');
  };

  const handleApplyGiftCard = () => {
    const clean = giftCardInput.trim();
    if (!clean) return;
    const latestCards = loadGiftCards();
    setGiftCards(latestCards);
    const calc = calculateGiftCardRedemption(latestCards, clean, total);
    if (!calc.ok) {
      const msg =
        calc.reason === 'not_found'
          ? 'Gift card code not found.'
          : calc.reason === 'disabled'
            ? 'This gift card is disabled.'
            : calc.reason === 'empty_balance'
              ? 'This gift card has a $0.00 balance.'
              : 'Order total is already $0.00.';
      setGiftCardFeedback(msg);
      return;
    }
    setAppliedGiftCardCode(calc.card!.code);
    setGiftCardInput('');
    setGiftCardFeedback('');
    addToast(`Gift card ${calc.card!.code} applied (-${formatPrice(calc.amountToApply)})`, 'success');
  };

  return (
    <main className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6 lg:px-10">
      <div className="border-b border-[#E5E5E5] pb-5">
        <p className="text-xs font-medium text-[#666666]">{t('checkout.kicker')}</p>
        <h1 className="mt-1 font-display text-4xl sm:text-5xl font-extrabold uppercase tracking-tight text-black">
          {t('checkout.title')}
        </h1>
      </div>

      <form
        onSubmit={handleSubmit}
        className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-[1.35fr_1fr] items-start"
      >
        {/* Left: Customer, Shipping, Delivery, Payment */}
        <div className="space-y-8">
          {/* Contact Information */}
          <section className="space-y-4">
            <h2 className="font-display text-2xl font-bold uppercase text-black">
              {t('checkout.stepCustomer')}
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider mb-1">
                  {t('checkout.fullName')}
                </label>
                <input
                  required
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="h-11 w-full border border-[#D4D4D4] px-3 text-sm outline-none focus:border-black"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider mb-1">
                  {t('checkout.email')}
                </label>
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="h-11 w-full border border-[#D4D4D4] px-3 text-sm outline-none focus:border-black"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold uppercase tracking-wider mb-1">
                  {t('checkout.phone')}
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+1 (555) 012-3456"
                  className="h-11 w-full border border-[#D4D4D4] px-3 text-sm outline-none focus:border-black"
                />
              </div>
            </div>
          </section>

          {/* Shipping Address */}
          <section className="border-t border-[#E5E5E5] pt-7 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-2xl font-bold uppercase text-black">
                {t('checkout.stepShipping')}
              </h2>
              {user && (
                <Link
                  to="/account"
                  className="text-xs font-semibold text-[#666666] underline underline-offset-4 hover:text-black"
                >
                  {t('checkout.manageAddresses')}
                </Link>
              )}
            </div>

            {user && user.addresses.length > 0 && (
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {user.addresses.map((addr) => {
                  const selected = selectedAddressId === addr.id;
                  return (
                    <button
                      key={addr.id}
                      type="button"
                      onClick={() => selectSavedAddress(addr)}
                      className={`text-left border p-3.5 transition-colors cursor-pointer ${
                        selected
                          ? 'border-black bg-[#F5F5F5]'
                          : 'border-[#D4D4D4] bg-white hover:border-black'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-black">
                          <MapPin className="h-3.5 w-3.5" />
                          {addr.label}
                        </span>
                        {addr.isDefault && (
                          <span className="bg-black px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-white">
                            Default
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-[#333333] truncate">{addr.street}</p>
                      <p className="text-[11px] text-[#666666]">
                        {addr.city}, {addr.state} {addr.postalCode}
                      </p>
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={selectNewAddress}
                  className={`flex items-center justify-center border border-dashed p-3.5 text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer ${
                    selectedAddressId === 'new'
                      ? 'border-black bg-[#F5F5F5] text-black'
                      : 'border-[#BDBDBD] text-[#555555] hover:border-black hover:text-black'
                  }`}
                >
                  + Use a Different Address
                </button>
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold uppercase tracking-wider mb-1">
                  {t('checkout.street')}
                </label>
                <input
                  required
                  type="text"
                  value={street}
                  onChange={(e) => setStreet(e.target.value)}
                  className="h-11 w-full border border-[#D4D4D4] px-3 text-sm outline-none focus:border-black"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider mb-1">
                  {t('checkout.city')}
                </label>
                <input
                  required
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="h-11 w-full border border-[#D4D4D4] px-3 text-sm outline-none focus:border-black"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider mb-1">
                  {t('checkout.state')}
                </label>
                <input
                  type="text"
                  value={state}
                  onChange={(e) => setState(e.target.value)}
                  className="h-11 w-full border border-[#D4D4D4] px-3 text-sm outline-none focus:border-black"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider mb-1">
                  {t('checkout.postal')}
                </label>
                <input
                  required
                  type="text"
                  value={postalCode}
                  onChange={(e) => setPostalCode(e.target.value)}
                  className="h-11 w-full border border-[#D4D4D4] px-3 text-sm outline-none focus:border-black"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider mb-1">
                  {t('checkout.country')}
                </label>
                <input
                  type="text"
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  className="h-11 w-full border border-[#D4D4D4] px-3 text-sm outline-none focus:border-black"
                />
              </div>
            </div>

            {user && selectedAddressId === 'new' && (
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <label className="flex items-center gap-2 text-xs text-[#333333] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={saveNewAddress}
                    onChange={(e) => setSaveNewAddress(e.target.checked)}
                    className="h-4 w-4 accent-black"
                  />
                  <span>Save this address to my account</span>
                </label>
                {saveNewAddress && (
                  <input
                    type="text"
                    value={newAddressLabel}
                    onChange={(e) => setNewAddressLabel(e.target.value)}
                    placeholder="Label (e.g. Office)"
                    className="h-8 w-36 border border-[#D4D4D4] px-2.5 text-xs outline-none focus:border-black"
                  />
                )}
              </div>
            )}
          </section>

          {/* Delivery Method */}
          <section className="border-t border-[#E5E5E5] pt-7 space-y-3">
            <h2 className="font-display text-2xl font-bold uppercase text-black">
              {t('checkout.stepDelivery')}
            </h2>
            {(
              [
                {
                  id: 'standard',
                  label: 'Standard Delivery',
                  est: deliveryEstimates.standard,
                  price:
                    subtotal - discount >= 100 || coupon?.type === 'shipping'
                      ? 'Free'
                      : formatPrice(12),
                },
                {
                  id: 'express',
                  label: 'Express Courier',
                  est: deliveryEstimates.express,
                  price: formatPrice(15),
                },
                {
                  id: 'next-day',
                  label: 'Next-Day Priority',
                  est: deliveryEstimates['next-day'],
                  price: formatPrice(25),
                },
              ] as {
                id: DeliveryMethod;
                label: string;
                est: ReturnType<typeof getDeliveryEstimate>;
                price: string;
              }[]
            ).map((opt) => (
              <label
                key={opt.id}
                className={`flex items-center justify-between border p-4 cursor-pointer transition-colors ${
                  deliveryMethod === opt.id
                    ? 'border-black bg-[#F5F5F5]'
                    : 'border-[#D4D4D4] hover:border-black'
                }`}
              >
                <span className="flex items-center gap-3">
                  <input
                    type="radio"
                    name="delivery"
                    checked={deliveryMethod === opt.id}
                    onChange={() => setDeliveryMethod(opt.id)}
                    className="accent-black"
                  />
                  <span>
                    <span className="block text-sm font-semibold text-black">{opt.label}</span>
                    <span className="block text-xs text-[#666666]">
                      Est. {opt.est.rangeLabel} · {opt.est.windowText}
                    </span>
                  </span>
                </span>
                <span className="text-sm font-bold text-black tabular-nums">{opt.price}</span>
              </label>
            ))}
          </section>

          {/* Payment Method — Ethiopian & International Rails */}
          <section className="border-t border-[#E5E5E5] pt-7 space-y-5">
            <h2 className="font-display text-2xl font-bold uppercase text-black">
              {t('checkout.stepPayment')}
            </h2>

            {/* Group 1: Ethiopia (ETB) */}
            <div className="space-y-2.5">
              <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#467867]">
                {t('checkout.groupEthiopia')}
              </p>

              <label
                className={`flex items-start gap-3 border p-4 cursor-pointer transition-colors ${
                  paymentMethod === 'chapa' ? 'border-black bg-[#F5F5F5]' : 'border-[#D4D4D4] hover:border-black'
                }`}
              >
                <input
                  type="radio"
                  name="payment"
                  checked={paymentMethod === 'chapa'}
                  onChange={() => setPaymentMethod('chapa')}
                  className="mt-1 accent-black"
                />
                <div>
                  <p className="flex items-center gap-2 text-sm font-semibold text-black">
                    <Wallet className="h-4 w-4 text-[#467867]" /> {t('checkout.chapaLabel')}
                  </p>
                  <p className="mt-0.5 text-xs text-[#666666]">{t('checkout.chapaSub')}</p>
                </div>
              </label>

              {paymentMethod === 'chapa' && (
                <div className="flex items-start gap-2.5 border border-[#467867] bg-[#F5F9F7] p-3.5 text-xs text-[#2E4E43]">
                  <ShieldAlert className="h-4 w-4 text-[#467867] shrink-0 mt-0.5" />
                  <p>{t('checkout.chapaNotice')}</p>
                </div>
              )}

              <label
                className={`flex items-start gap-3 border p-4 cursor-pointer transition-colors ${
                  paymentMethod === 'telebirr' ? 'border-black bg-[#F5F5F5]' : 'border-[#D4D4D4] hover:border-black'
                }`}
              >
                <input
                  type="radio"
                  name="payment"
                  checked={paymentMethod === 'telebirr'}
                  onChange={() => setPaymentMethod('telebirr')}
                  className="mt-1 accent-black"
                />
                <div>
                  <p className="flex items-center gap-2 text-sm font-semibold text-black">
                    <Smartphone className="h-4 w-4 text-[#467867]" /> {t('checkout.telebirrLabel')}
                  </p>
                  <p className="mt-0.5 text-xs text-[#666666]">{t('checkout.telebirrSub')}</p>
                </div>
              </label>

              {paymentMethod === 'telebirr' && (
                <div className="border border-[#467867] bg-[#F5F9F7] p-3.5 space-y-2.5 text-xs text-[#2E4E43]">
                  <div className="flex items-start gap-2.5">
                    <ShieldAlert className="h-4 w-4 text-[#467867] shrink-0 mt-0.5" />
                    <p>{t('checkout.telebirrNotice')}</p>
                  </div>
                  <div>
                    <label
                      htmlFor="telebirr-ref-input"
                      className="block text-[11px] font-bold uppercase tracking-wider text-black mb-1"
                    >
                      {t('checkout.refLabel')}
                    </label>
                    <input
                      id="telebirr-ref-input"
                      type="text"
                      value={paymentRefInput}
                      onChange={(e) => setPaymentRefInput(e.target.value)}
                      placeholder={t('checkout.refPlaceholder')}
                      className="h-9 w-full border border-[#D4D4D4] bg-white px-3 text-xs font-mono uppercase text-black outline-none focus:border-black"
                    />
                  </div>
                </div>
              )}

              <label
                className={`flex items-start gap-3 border p-4 cursor-pointer transition-colors ${
                  paymentMethod === 'cbe_birr' ? 'border-black bg-[#F5F5F5]' : 'border-[#D4D4D4] hover:border-black'
                }`}
              >
                <input
                  type="radio"
                  name="payment"
                  checked={paymentMethod === 'cbe_birr'}
                  onChange={() => setPaymentMethod('cbe_birr')}
                  className="mt-1 accent-black"
                />
                <div>
                  <p className="flex items-center gap-2 text-sm font-semibold text-black">
                    <Building2 className="h-4 w-4 text-[#467867]" /> {t('checkout.cbeLabel')}
                  </p>
                  <p className="mt-0.5 text-xs text-[#666666]">{t('checkout.cbeSub')}</p>
                </div>
              </label>

              {paymentMethod === 'cbe_birr' && (
                <div className="border border-[#467867] bg-[#F5F9F7] p-3.5 space-y-2.5 text-xs text-[#2E4E43]">
                  <div className="flex items-start gap-2.5">
                    <ShieldAlert className="h-4 w-4 text-[#467867] shrink-0 mt-0.5" />
                    <p>{t('checkout.cbeNotice')}</p>
                  </div>
                  <div>
                    <label
                      htmlFor="cbe-ref-input"
                      className="block text-[11px] font-bold uppercase tracking-wider text-black mb-1"
                    >
                      {t('checkout.refLabel')}
                    </label>
                    <input
                      id="cbe-ref-input"
                      type="text"
                      value={paymentRefInput}
                      onChange={(e) => setPaymentRefInput(e.target.value)}
                      placeholder={t('checkout.refPlaceholder')}
                      className="h-9 w-full border border-[#D4D4D4] bg-white px-3 text-xs font-mono uppercase text-black outline-none focus:border-black"
                    />
                  </div>
                </div>
              )}

              <label
                className={`flex items-start gap-3 border p-4 cursor-pointer transition-colors ${
                  paymentMethod === 'cod' ? 'border-black bg-[#F5F5F5]' : 'border-[#D4D4D4] hover:border-black'
                }`}
              >
                <input
                  type="radio"
                  name="payment"
                  checked={paymentMethod === 'cod'}
                  onChange={() => setPaymentMethod('cod')}
                  className="mt-1 accent-black"
                />
                <div>
                  <p className="flex items-center gap-2 text-sm font-semibold text-black">
                    <Truck className="h-4 w-4" /> {t('checkout.codLabel')}
                  </p>
                  <p className="mt-0.5 text-xs text-[#666666]">
                    Pay directly in cash or mobile transfer upon receiving your package. Free delivery
                    on orders over {formatPrice(100, { compact: true })}.
                  </p>
                </div>
              </label>
            </div>

            {/* Group 2: International (USD / EUR) */}
            <div className="space-y-2.5 pt-2 border-t border-[#EFEFEF]">
              <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-black">
                <Globe className="h-3.5 w-3.5" /> {t('checkout.groupInternational')}
              </p>

              <label
                className={`flex items-start gap-3 border p-4 cursor-pointer transition-colors ${
                  paymentMethod === 'stripe_sandbox'
                    ? 'border-black bg-[#F5F5F5]'
                    : 'border-[#D4D4D4] hover:border-black'
                }`}
              >
                <input
                  type="radio"
                  name="payment"
                  checked={paymentMethod === 'stripe_sandbox'}
                  onChange={() => setPaymentMethod('stripe_sandbox')}
                  className="mt-1 accent-black"
                />
                <div>
                  <p className="flex items-center gap-2 text-sm font-semibold text-black">
                    <CreditCard className="h-4 w-4" /> {t('checkout.cardLabel')}
                  </p>
                  <p className="mt-0.5 text-xs text-[#666666]">{t('checkout.cardSub')}</p>
                </div>
              </label>

              {paymentMethod === 'stripe_sandbox' && (
                <div className="flex items-start gap-2.5 border border-[#D4D4D4] bg-white p-3.5 text-xs text-[#444444]">
                  <ShieldAlert className="h-4 w-4 text-black shrink-0 mt-0.5" />
                  <p>
                    To protect customers, real payments are never simulated as paid without verified
                    payment-provider webhooks. Connect Stripe keys in your Django backend to activate
                    live Visa, Mastercard, and Apple Pay capture.
                  </p>
                </div>
              )}

              <label
                className={`flex items-start gap-3 border p-4 cursor-pointer transition-colors ${
                  paymentMethod === 'paypal'
                    ? 'border-black bg-[#F5F5F5]'
                    : 'border-[#D4D4D4] hover:border-black'
                }`}
              >
                <input
                  type="radio"
                  name="payment"
                  checked={paymentMethod === 'paypal'}
                  onChange={() => setPaymentMethod('paypal')}
                  className="mt-1 accent-black"
                />
                <div>
                  <p className="flex items-center gap-2 text-sm font-semibold text-black">
                    <Globe className="h-4 w-4" /> {t('checkout.paypalLabel')}
                  </p>
                  <p className="mt-0.5 text-xs text-[#666666]">{t('checkout.paypalSub')}</p>
                </div>
              </label>

              {paymentMethod === 'paypal' && (
                <div className="flex items-start gap-2.5 border border-[#D4D4D4] bg-white p-3.5 text-xs text-[#444444]">
                  <ShieldAlert className="h-4 w-4 text-black shrink-0 mt-0.5" />
                  <p>{t('checkout.paypalNotice')}</p>
                </div>
              )}
            </div>
          </section>

          {/* Gift Wrap & Gift Note */}
          <section className="border-t border-[#E5E5E5] pt-7 space-y-3">
            <h2 className="flex items-center gap-2 font-display text-2xl font-bold uppercase text-black">
              <Gift className="h-5 w-5 text-[#467867]" />
              {t('checkout.giftOptions')}
            </h2>
            <label className="flex items-start gap-3 border border-[#D4D4D4] bg-white p-4 cursor-pointer hover:border-black transition-colors">
              <input
                type="checkbox"
                checked={giftWrap}
                onChange={(e) => setGiftWrap(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-black"
              />
              <div>
                <p className="text-sm font-semibold text-black">
                  {t('checkout.giftWrapLabel')}
                </p>
                <p className="mt-0.5 text-xs text-[#666666]">
                  {t('checkout.giftWrapSub')}
                </p>
              </div>
            </label>
            <div>
              <div className="flex items-center justify-between mb-1">
                <label htmlFor="gift-note" className="text-xs font-semibold uppercase tracking-wider">
                  {t('checkout.giftNoteLabel')}
                </label>
                <span className="text-[11px] text-[#767677] tabular-nums">
                  {giftNote.length}/{MAX_GIFT_NOTE_LENGTH}
                </span>
              </div>
              <textarea
                id="gift-note"
                rows={3}
                maxLength={MAX_GIFT_NOTE_LENGTH}
                value={giftNote}
                onChange={(e) => setGiftNote(e.target.value)}
                placeholder="Write a personal note to include with this order..."
                className="w-full border border-[#D4D4D4] p-3 text-sm outline-none focus:border-black resize-none"
              />
            </div>
          </section>

          {formError && <p className="text-sm text-red-600">{formError}</p>}
        </div>

        {/* Right: Order Summary */}
        <aside className="bg-[#F5F5F5] p-6 sm:p-8 lg:sticky lg:top-28 space-y-5">
          <h2 className="font-display text-2xl font-bold uppercase text-black">
            {t('checkout.summaryHeading')} ({items.reduce((s, i) => s + i.quantity, 0)})
          </h2>

          <ul className="divide-y divide-[#E0E0E0]">
            {items.map((item) => (
              <li key={item.key} className="flex gap-3 py-3">
                <div className="h-16 w-20 shrink-0 bg-white overflow-hidden">
                  <SafeImage
                    src={item.image}
                    alt={item.name}
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-black truncate">{item.name}</p>
                  <p className="text-xs text-[#666666]">
                    {item.color} · {item.size} · ×{item.quantity}
                  </p>
                </div>
                <p className="text-sm font-semibold text-black tabular-nums">
                  {formatPrice(item.price * item.quantity)}
                </p>
              </li>
            ))}
          </ul>

          {/* Coupon + One-Click Eligible Offers */}
          <div className="border-t border-[#E0E0E0] pt-4 space-y-3">
            {coupon ? (
              <div className="flex items-center justify-between text-xs bg-white px-3 py-2 border border-black">
                <span className="inline-flex items-center gap-1.5 font-semibold text-black">
                  <Tag className="h-3.5 w-3.5 text-[#467867]" />
                  {coupon.code}
                </span>
                <button
                  type="button"
                  onClick={removeCoupon}
                  className="underline text-[#666666] hover:text-black cursor-pointer"
                >
                  {t('checkout.remove')}
                </button>
              </div>
            ) : (
              <div className="flex gap-2">
                <input
                  type="text"
                  value={promoCode}
                  onChange={(e) => setPromoCode(e.target.value)}
                  placeholder={t('checkout.promoPlaceholder')}
                  className="h-10 flex-1 border border-[#D4D4D4] bg-white px-3 text-xs uppercase outline-none focus:border-black"
                />
                <button
                  type="button"
                  onClick={() => handleCoupon()}
                  className="h-10 border border-black bg-white px-4 text-xs font-bold uppercase tracking-wider hover:bg-black hover:text-white transition-colors cursor-pointer"
                >
                  {t('checkout.apply')}
                </button>
              </div>
            )}

            {promoFeedback && !coupon && (
              <p className="text-[11px] text-[#555555]">{promoFeedback}</p>
            )}

            {!coupon && eligibleCoupons.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#666666]">
                  {t('checkout.availableOffers')}
                </p>
                <div className="space-y-1.5">
                  {eligibleCoupons.map(({ coupon: c, eligible, amountNeeded }) => (
                    <div
                      key={c.code}
                      className="flex items-center justify-between gap-2 bg-white border border-[#E0E0E0] px-3 py-2 text-[11px]"
                    >
                      <div className="min-w-0">
                        <span className="font-bold text-black">{c.code}</span>
                        <span className="text-[#666666] ml-1.5">{c.description}</span>
                      </div>
                      {eligible ? (
                        <button
                          type="button"
                          onClick={() => handleCoupon(c.code)}
                          className="shrink-0 font-bold uppercase tracking-wider text-[#467867] underline underline-offset-2 hover:text-black cursor-pointer"
                        >
                          {t('checkout.apply')}
                        </button>
                      ) : (
                        <span className="shrink-0 text-[#888888] tabular-nums">
                          +{formatPrice(amountNeeded, { compact: true })}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Gift Card Redemption */}
          <div className="border-t border-[#E0E0E0] pt-4 space-y-2">
            {appliedGiftCardCode && giftCardCredit > 0 ? (
              <div className="flex items-center justify-between text-xs bg-white px-3 py-2 border border-[#467867]">
                <span className="inline-flex items-center gap-1.5 font-semibold text-black">
                  <Gift className="h-3.5 w-3.5 text-[#467867]" />
                  <span className="font-mono">{appliedGiftCardCode}</span>
                  <span className="text-[#467867] tabular-nums">(-{formatPrice(giftCardCredit)})</span>
                </span>
                <button
                  type="button"
                  onClick={() => setAppliedGiftCardCode(null)}
                  className="underline text-[#666666] hover:text-black cursor-pointer"
                >
                  {t('checkout.remove')}
                </button>
              </div>
            ) : (
              <div className="flex gap-2">
                <input
                  type="text"
                  value={giftCardInput}
                  onChange={(e) => {
                    setGiftCardInput(e.target.value);
                    if (giftCardFeedback) setGiftCardFeedback('');
                  }}
                  placeholder={t('checkout.giftCardPlaceholder')}
                  aria-label="Gift card code"
                  className="h-10 flex-1 border border-[#D4D4D4] bg-white px-3 text-xs font-mono uppercase outline-none focus:border-black"
                />
                <button
                  type="button"
                  onClick={handleApplyGiftCard}
                  className="h-10 border border-black bg-white px-4 text-xs font-bold uppercase tracking-wider hover:bg-black hover:text-white transition-colors cursor-pointer"
                >
                  {t('checkout.redeem')}
                </button>
              </div>
            )}
            {giftCardFeedback && !appliedGiftCardCode && (
              <p className="text-[11px] text-red-600">{giftCardFeedback}</p>
            )}
          </div>

          <div className="space-y-2 border-t border-[#E0E0E0] pt-4 text-sm tabular-nums">
            <div className="flex justify-between text-[#555555]">
              <span>{t('checkout.subtotal')}</span>
              <span>{formatPrice(subtotal)}</span>
            </div>
            {discount > 0 && (
              <div className="flex justify-between text-[#467867] font-medium">
                <span>{t('checkout.discount')}</span>
                <span>-{formatPrice(discount)}</span>
              </div>
            )}
            {giftCardCredit > 0 && (
              <div className="flex justify-between text-[#467867] font-medium">
                <span>{t('checkout.giftCardCredit')}</span>
                <span>-{formatPrice(giftCardCredit)}</span>
              </div>
            )}
            <div className="flex justify-between text-[#555555]">
              <span>{t('checkout.shipping')}</span>
              <span>{shippingCost === 0 ? t('checkout.free') : formatPrice(shippingCost)}</span>
            </div>
            <div className="flex justify-between border-t border-[#D4D4D4] pt-3 text-lg font-bold text-black">
              <span>{t('checkout.total')}</span>
              <span>{formatPrice(amountDue)}</span>
            </div>
          </div>

          {pointsPreview > 0 && (
            <p className="flex items-center gap-1.5 text-xs text-[#467867] font-medium tabular-nums">
              <Award className="h-4 w-4 shrink-0" />
              <span>
                {user
                  ? `You'll earn +${pointsPreview} Sportify Club points`
                  : `Sign in to earn +${pointsPreview} Sportify Club points`}
              </span>
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="flex h-12 w-full items-center justify-between bg-black px-5 text-xs font-bold uppercase tracking-[0.14em] text-white hover:bg-neutral-800 disabled:opacity-60 transition-colors cursor-pointer"
          >
            <span>
              {submitting
                ? t('checkout.placingOrder')
                : paymentMethod === 'cod'
                  ? t('checkout.placeCod')
                  : paymentMethod === 'chapa'
                    ? t('checkout.placeChapa')
                    : paymentMethod === 'telebirr'
                      ? t('checkout.placeTelebirr')
                      : paymentMethod === 'cbe_birr'
                        ? t('checkout.placeCbe')
                        : paymentMethod === 'paypal'
                          ? t('checkout.placePaypal')
                          : t('checkout.placePending')}
            </span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </aside>
      </form>
    </main>
  );
};
