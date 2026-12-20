import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, CreditCard, ShieldAlert, Truck } from 'lucide-react';
import { SafeImage } from '../components/SafeImage';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useStore } from '../context/StoreContext';
import { isApiEnabled } from '../services/api';
import { orderService } from '../services/orderService';
import type { DeliveryMethod, Order } from '../types/store';

export const CheckoutPage: React.FC = () => {
  const { user } = useAuth();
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
  const { createOrderAsync, addToast } = useStore();

  const defaultAddr = user?.addresses[0];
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
  const [paymentMethod, setPaymentMethod] = useState<'cod' | 'stripe_sandbox'>('cod');
  const [promoCode, setPromoCode] = useState('');
  const [promoFeedback, setPromoFeedback] = useState('');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  if (confirmedOrder) {
    return (
      <main className="mx-auto max-w-3xl px-6 py-16">
        <div className="border border-[#E5E5E5] bg-white p-8 sm:p-10">
          <div className="flex items-center gap-3 text-[#467867]">
            <CheckCircle2 className="h-7 w-7" />
            <p className="text-xs font-bold uppercase tracking-[0.14em]">
              {confirmedOrder.paymentMethod === 'cod'
                ? 'Order Confirmed — Cash on Delivery'
                : 'Order Created — Awaiting Payment Provider Confirmation'}
            </p>
          </div>
          <h1 className="mt-3 font-display text-4xl sm:text-5xl font-extrabold uppercase text-black">
            Order {confirmedOrder.id}
          </h1>
          <p className="mt-2 text-sm text-[#555555] leading-relaxed">
            {confirmedOrder.paymentMethod === 'cod'
              ? `Thank you, ${confirmedOrder.customerName}. Your Cash on Delivery order is scheduled for preparation.`
              : `Your order draft ${confirmedOrder.id} has been recorded. No real payment has been captured — connect your live Stripe backend endpoint to complete card confirmation.`}
          </p>

          <div className="mt-6 grid grid-cols-1 gap-4 border-t border-b border-[#E5E5E5] py-5 text-sm sm:grid-cols-3 tabular-nums">
            <div>
              <p className="text-xs text-[#767677] uppercase">Order Total</p>
              <p className="mt-1 font-bold text-black">${confirmedOrder.total.toFixed(2)}</p>
            </div>
            <div>
              <p className="text-xs text-[#767677] uppercase">Payment Status</p>
              <p className="mt-1 font-semibold text-black">{confirmedOrder.paymentStatus}</p>
            </div>
            <div>
              <p className="text-xs text-[#767677] uppercase">Tracking Reference</p>
              <p className="mt-1 font-semibold text-black">{confirmedOrder.trackingNumber}</p>
            </div>
          </div>

          <ul className="mt-6 divide-y divide-[#EFEFEF]">
            {confirmedOrder.items.map((item, idx) => (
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
                <p className="text-sm font-semibold tabular-nums">${item.price * item.quantity}</p>
              </li>
            ))}
          </ul>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              to="/orders"
              className="inline-flex h-11 items-center gap-2 bg-black px-6 text-xs font-bold uppercase tracking-[0.12em] text-white hover:bg-neutral-800"
            >
              Track Order <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/catalog"
              className="inline-flex h-11 items-center border border-black px-6 text-xs font-bold uppercase tracking-[0.12em] text-black hover:bg-[#F5F5F5]"
            >
              Continue Shopping
            </Link>
          </div>
        </div>
      </main>
    );
  }

  if (items.length === 0) {
    return (
      <main className="mx-auto max-w-2xl px-6 py-24 text-center">
        <h1 className="font-display text-4xl font-extrabold uppercase text-black">
          Your bag is empty
        </h1>
        <p className="mt-2 text-sm text-[#666666]">
          Add footwear or sportswear to your bag before checking out.
        </p>
        <Link
          to="/catalog"
          className="mt-6 inline-flex h-11 items-center gap-2 bg-black px-6 text-xs font-bold uppercase tracking-[0.12em] text-white"
        >
          Shop Catalog <ArrowRight className="h-4 w-4" />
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
          country: country.trim(),
          phone: phone.trim() || 'Not provided',
        },
        deliveryMethod,
        paymentMethod,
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
        total,
        couponCode: coupon?.code,
      });

      if (paymentMethod === 'stripe_sandbox' && isApiEnabled()) {
        try {
          await orderService.createStripeIntent(order.id);
        } catch {
          addToast('Order saved — configure STRIPE_SECRET_KEY on backend to capture payment.', 'info');
        }
      }

      clearCart();
      setConfirmedOrder(order);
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

  const handleCoupon = async () => {
    if (!promoCode.trim()) return;
    const res = await applyCouponAsync(promoCode);
    setPromoFeedback(res.message);
    if (res.ok) setPromoCode('');
  };

  return (
    <main className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6 lg:px-10">
      <div className="border-b border-[#E5E5E5] pb-5">
        <p className="text-xs font-medium text-[#666666]">Secure Order Flow</p>
        <h1 className="mt-1 font-display text-4xl sm:text-5xl font-extrabold uppercase tracking-tight text-black">
          Checkout
        </h1>
      </div>

      <form onSubmit={handleSubmit} className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-[1.35fr_1fr] items-start">
        {/* Left: Customer, Shipping, Delivery, Payment */}
        <div className="space-y-8">
          {/* Contact Information */}
          <section className="space-y-4">
            <h2 className="font-display text-2xl font-bold uppercase text-black">
              1. Customer Information
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider mb-1">
                  Full Name *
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
                  Email Address *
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
                  Phone Number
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
            <h2 className="font-display text-2xl font-bold uppercase text-black">
              2. Shipping Address
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold uppercase tracking-wider mb-1">
                  Street Address *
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
                  City *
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
                  State / Region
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
                  Postal Code *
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
                  Country
                </label>
                <input
                  type="text"
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  className="h-11 w-full border border-[#D4D4D4] px-3 text-sm outline-none focus:border-black"
                />
              </div>
            </div>
          </section>

          {/* Delivery Method */}
          <section className="border-t border-[#E5E5E5] pt-7 space-y-3">
            <h2 className="font-display text-2xl font-bold uppercase text-black">
              3. Delivery Method
            </h2>
            {(
              [
                { id: 'standard', label: 'Standard Delivery', eta: '4–6 business days', price: subtotal - discount >= 100 || coupon?.type === 'shipping' ? 'Free' : '$12.00' },
                { id: 'express', label: 'Express Courier', eta: '2–3 business days', price: '$15.00' },
                { id: 'next-day', label: 'Next-Day Priority', eta: '1 business day', price: '$25.00' },
              ] as { id: DeliveryMethod; label: string; eta: string; price: string }[]
            ).map((opt) => (
              <label
                key={opt.id}
                className={`flex items-center justify-between border p-4 cursor-pointer transition-colors ${
                  deliveryMethod === opt.id ? 'border-black bg-[#F5F5F5]' : 'border-[#D4D4D4] hover:border-black'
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
                    <span className="block text-xs text-[#666666]">{opt.eta}</span>
                  </span>
                </span>
                <span className="text-sm font-bold text-black tabular-nums">{opt.price}</span>
              </label>
            ))}
          </section>

          {/* Payment Method */}
          <section className="border-t border-[#E5E5E5] pt-7 space-y-3">
            <h2 className="font-display text-2xl font-bold uppercase text-black">
              4. Payment Method
            </h2>

            <label
              className={`flex items-start gap-3 border p-4 cursor-pointer ${
                paymentMethod === 'cod' ? 'border-black bg-[#F5F5F5]' : 'border-[#D4D4D4]'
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
                  <Truck className="h-4 w-4" /> Cash on Delivery
                </p>
                <p className="mt-0.5 text-xs text-[#666666]">
                  Pay directly in cash or mobile transfer upon receiving your package. Free delivery on orders over $100.
                </p>
              </div>
            </label>

            <label
              className={`flex items-start gap-3 border p-4 cursor-pointer ${
                paymentMethod === 'stripe_sandbox' ? 'border-black bg-[#F5F5F5]' : 'border-[#D4D4D4]'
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
                  <CreditCard className="h-4 w-4" /> Card Payment (Pending Provider Setup)
                </p>
                <p className="mt-0.5 text-xs text-[#666666]">
                  Saves your order as <strong>Pending Payment</strong> awaiting verified Stripe Checkout confirmation from your backend API. No real card is charged here.
                </p>
              </div>
            </label>

            {paymentMethod === 'stripe_sandbox' && (
              <div className="flex items-start gap-2.5 border border-[#D4D4D4] bg-white p-3.5 text-xs text-[#444444]">
                <ShieldAlert className="h-4 w-4 text-black shrink-0 mt-0.5" />
                <p>
                  To protect customers, real payments are never simulated as paid without verified payment-provider webhooks. Connect Stripe in your Django backend phase to activate live card capture.
                </p>
              </div>
            )}
          </section>

          {formError && <p className="text-sm text-red-600">{formError}</p>}
        </div>

        {/* Right: Order Summary */}
        <aside className="bg-[#F5F5F5] p-6 sm:p-8 lg:sticky lg:top-28 space-y-5">
          <h2 className="font-display text-2xl font-bold uppercase text-black">
            Order Summary ({items.reduce((s, i) => s + i.quantity, 0)})
          </h2>

          <ul className="divide-y divide-[#E0E0E0]">
            {items.map((item) => (
              <li key={item.key} className="flex gap-3 py-3">
                <div className="h-16 w-20 shrink-0 bg-white overflow-hidden">
                  <SafeImage src={item.image} alt={item.name} className="h-full w-full object-cover" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-black truncate">{item.name}</p>
                  <p className="text-xs text-[#666666]">
                    {item.color} · {item.size} · ×{item.quantity}
                  </p>
                </div>
                <p className="text-sm font-semibold text-black tabular-nums">
                  ${item.price * item.quantity}
                </p>
              </li>
            ))}
          </ul>

          {/* Coupon */}
          <div className="border-t border-[#E0E0E0] pt-4">
            {coupon ? (
              <div className="flex items-center justify-between text-xs bg-white px-3 py-2 border border-[#D4D4D4]">
                <span className="font-semibold text-black">Code: {coupon.code}</span>
                <button type="button" onClick={removeCoupon} className="underline text-[#666666] cursor-pointer">
                  Remove
                </button>
              </div>
            ) : (
              <div className="flex gap-2">
                <input
                  type="text"
                  value={promoCode}
                  onChange={(e) => setPromoCode(e.target.value)}
                  placeholder="Promo code (SPORTIFY10)"
                  className="h-10 flex-1 border border-[#D4D4D4] bg-white px-3 text-xs uppercase outline-none focus:border-black"
                />
                <button
                  type="button"
                  onClick={handleCoupon}
                  className="h-10 border border-black bg-white px-4 text-xs font-bold uppercase tracking-wider hover:bg-black hover:text-white transition-colors cursor-pointer"
                >
                  Apply
                </button>
              </div>
            )}
            {promoFeedback && !coupon && (
              <p className="mt-1.5 text-[11px] text-[#555555]">{promoFeedback}</p>
            )}
          </div>

          <div className="space-y-2 border-t border-[#E0E0E0] pt-4 text-sm tabular-nums">
            <div className="flex justify-between text-[#555555]">
              <span>Subtotal</span>
              <span>${subtotal.toFixed(2)}</span>
            </div>
            {discount > 0 && (
              <div className="flex justify-between text-[#467867] font-medium">
                <span>Discount</span>
                <span>-${discount.toFixed(2)}</span>
              </div>
            )}
            <div className="flex justify-between text-[#555555]">
              <span>Shipping</span>
              <span>{shippingCost === 0 ? 'Free' : `$${shippingCost.toFixed(2)}`}</span>
            </div>
            <div className="flex justify-between border-t border-[#D4D4D4] pt-3 text-lg font-bold text-black">
              <span>Total</span>
              <span>${total.toFixed(2)}</span>
            </div>
          </div>

          <button
            type="submit"
            className="flex h-12 w-full items-center justify-between bg-black px-5 text-xs font-bold uppercase tracking-[0.14em] text-white hover:bg-neutral-800 transition-colors cursor-pointer"
          >
            <span>
              {paymentMethod === 'cod' ? 'Place Cash on Delivery Order' : 'Save Order Pending Payment'}
            </span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </aside>
      </form>
    </main>
  );
};
