import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Minus, Plus, ShoppingBag, Tag, Trash2, X } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { SafeImage } from './SafeImage';

export const CartDrawer: React.FC = () => {
  const {
    items,
    isOpen,
    closeCart,
    removeItem,
    updateQuantity,
    subtotal,
    discount,
    shippingCost,
    total,
    coupon,
    applyCouponAsync,
    removeCoupon,
    freeShippingThreshold,
  } = useCart();
  const navigate = useNavigate();

  const [promoInput, setPromoInput] = useState('');
  const [promoMsg, setPromoMsg] = useState<{ ok: boolean; message: string } | null>(null);

  if (!isOpen) return null;

  const remainingForFree = Math.max(0, freeShippingThreshold - (subtotal - discount));
  const progressPct = Math.min(100, Math.round(((subtotal - discount) / freeShippingThreshold) * 100));

  const handleApplyPromo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!promoInput.trim()) return;
    const res = await applyCouponAsync(promoInput);
    setPromoMsg(res);
    if (res.ok) setPromoInput('');
  };

  const handleCheckout = () => {
    closeCart();
    navigate('/checkout');
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Shopping Bag">
      <div
        className="fixed inset-0 bg-black/50 transition-opacity"
        onClick={closeCart}
        aria-hidden="true"
      />

      <aside className="relative flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
        {/* Header */}
        <div className="flex h-16 items-center justify-between border-b border-[#E5E5E5] px-6">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-5 w-5 text-black" />
            <h2 className="font-display text-2xl font-bold tracking-wide uppercase text-black">
              Your Bag
            </h2>
            <span className="text-sm text-[#666666] tabular-nums">
              ({items.reduce((s, i) => s + i.quantity, 0)})
            </span>
          </div>
          <button
            type="button"
            onClick={closeCart}
            aria-label="Close shopping bag"
            className="flex h-10 w-10 items-center justify-center text-black hover:bg-[#F5F5F5] transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Free shipping progress */}
        {items.length > 0 && (
          <div className="border-b border-[#EFEFEF] bg-[#F5F5F5] px-6 py-3">
            <p className="text-xs text-[#111111] tabular-nums">
              {remainingForFree === 0
                ? 'You have unlocked complimentary standard shipping.'
                : `Add $${remainingForFree.toFixed(0)} more for free standard shipping.`}
            </p>
            <div className="mt-2 h-1 w-full bg-[#DCDCDC]">
              <div
                className="h-full bg-black transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        )}

        {/* Item list */}
        <div className="flex-1 overflow-y-auto px-6 py-4">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center py-12">
              <ShoppingBag className="h-10 w-10 text-[#BDBDBD] mb-4" />
              <p className="font-display text-2xl font-bold uppercase text-[#111111]">
                Your bag is empty
              </p>
              <p className="mt-2 text-sm text-[#666666] max-w-xs">
                Explore running shoes, basketball sneakers, and cold-weather training essentials.
              </p>
              <Link
                to="/catalog"
                onClick={closeCart}
                className="mt-6 inline-flex items-center gap-2 bg-black px-6 py-3 text-xs font-bold tracking-[0.12em] uppercase text-white hover:bg-neutral-800 transition-colors"
              >
                Shop Collection <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-[#EFEFEF]">
              {items.map((item) => (
                <li key={item.key} className="flex gap-4 py-4">
                  <Link
                    to={`/product/${item.slug}`}
                    onClick={closeCart}
                    className="h-24 w-28 shrink-0 overflow-hidden bg-[#F5F5F5]"
                  >
                    <SafeImage
                      src={item.image}
                      alt={item.name}
                      className="h-full w-full object-cover"
                    />
                  </Link>
                  <div className="flex flex-1 flex-col min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        to={`/product/${item.slug}`}
                        onClick={closeCart}
                        className="text-sm font-semibold text-[#111111] hover:underline leading-snug line-clamp-1"
                      >
                        {item.name}
                      </Link>
                      <button
                        type="button"
                        onClick={() => removeItem(item.key)}
                        aria-label={`Remove ${item.name}`}
                        className="text-[#767677] hover:text-black p-1 cursor-pointer shrink-0"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    <p className="mt-0.5 text-xs text-[#666666]">
                      {item.color} · {item.size}
                    </p>
                    <div className="mt-auto flex items-center justify-between pt-3">
                      <div className="flex items-center border border-[#D4D4D4]">
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.key, item.quantity - 1)}
                          aria-label="Decrease quantity"
                          className="flex h-8 w-8 items-center justify-center text-[#111111] hover:bg-[#F5F5F5] cursor-pointer"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-8 text-center text-xs font-semibold tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.key, item.quantity + 1)}
                          aria-label="Increase quantity"
                          className="flex h-8 w-8 items-center justify-center text-[#111111] hover:bg-[#F5F5F5] cursor-pointer"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <div className="text-right tabular-nums">
                        <span className="text-sm font-semibold text-[#111111]">
                          ${item.price * item.quantity}
                        </span>
                      </div>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Summary & Checkout */}
        {items.length > 0 && (
          <div className="border-t border-[#E5E5E5] bg-white px-6 py-5 space-y-4">
            {/* Promo Code */}
            <div>
              {coupon ? (
                <div className="flex items-center justify-between bg-[#F5F5F5] px-3 py-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[#111111]">
                    <Tag className="h-3.5 w-3.5" />
                    {coupon.code} ({coupon.description})
                  </span>
                  <button
                    type="button"
                    onClick={removeCoupon}
                    className="text-[#666666] hover:text-black underline cursor-pointer"
                  >
                    Remove
                  </button>
                </div>
              ) : (
                <form onSubmit={handleApplyPromo} className="flex gap-2">
                  <input
                    type="text"
                    value={promoInput}
                    onChange={(e) => setPromoInput(e.target.value)}
                    placeholder="Promo code (e.g. SPORTIFY10)"
                    className="h-10 flex-1 border border-[#D4D4D4] px-3 text-xs uppercase outline-none focus:border-black"
                  />
                  <button
                    type="submit"
                    className="h-10 border border-black px-4 text-xs font-semibold uppercase tracking-wider text-black hover:bg-black hover:text-white transition-colors cursor-pointer"
                  >
                    Apply
                  </button>
                </form>
              )}
              {promoMsg && !coupon && (
                <p className={`mt-1.5 text-[11px] ${promoMsg.ok ? 'text-[#467867]' : 'text-red-600'}`}>
                  {promoMsg.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5 text-sm tabular-nums">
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
              <div className="flex justify-between border-t border-[#E5E5E5] pt-2.5 text-base font-bold text-black">
                <span>Total</span>
                <span>${total.toFixed(2)}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleCheckout}
              className="flex h-12 w-full items-center justify-between bg-black px-5 text-xs font-bold tracking-[0.14em] uppercase text-white transition-colors hover:bg-neutral-800 cursor-pointer"
            >
              <span>Proceed to Checkout</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </aside>
    </div>
  );
};
