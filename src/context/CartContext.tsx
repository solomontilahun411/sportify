import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { isApiEnabled } from '../services/api';
import { couponService } from '../services/couponService';
import type { CartItem, Coupon, DeliveryMethod, Product } from '../types/store';
import {
  BUNDLE_COUPON_CODE,
  BUNDLE_DISCOUNT_PERCENT,
  BUNDLE_MIN_ITEMS,
} from '../utils/bundleAndCountdown';
import { calculateCouponDiscount, validateCoupon } from '../utils/storeLogic';
import { useStore } from './StoreContext';

export interface BundleCartEntry {
  product: Product;
  size?: string;
  color?: string;
}

const KIT15_COUPON: Coupon = {
  code: BUNDLE_COUPON_CODE,
  type: 'percent',
  value: BUNDLE_DISCOUNT_PERCENT,
  minSubtotal: 0,
  description: `${BUNDLE_DISCOUNT_PERCENT}% off Build Your Kit bundle`,
  active: true,
};

interface CartContextValue {
  items: CartItem[];
  isOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  addToCart: (
    product: Product,
    options?: { size?: string; color?: string; quantity?: number; openDrawer?: boolean }
  ) => void;
  addBundleToCart: (entries: BundleCartEntry[]) => void;
  removeItem: (key: string) => void;
  updateQuantity: (key: string, quantity: number) => void;
  clearCart: () => void;
  coupon: Coupon | null;
  applyCoupon: (code: string) => { ok: boolean; message: string };
  applyCouponAsync: (code: string) => Promise<{ ok: boolean; message: string }>;
  removeCoupon: () => void;
  deliveryMethod: DeliveryMethod;
  setDeliveryMethod: (method: DeliveryMethod) => void;
  itemCount: number;
  subtotal: number;
  discount: number;
  shippingCost: number;
  total: number;
  freeShippingThreshold: number;
}

const CartContext = createContext<CartContextValue | undefined>(undefined);

const STORAGE_KEY = 'sportify_cart_v1';
const FREE_SHIPPING_THRESHOLD = 100;

function loadCart(): CartItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as CartItem[]) : [];
  } catch {
    return [];
  }
}

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { addToast, coupons } = useStore();
  const [items, setItems] = useState<CartItem[]>(loadCart);
  const [isOpen, setIsOpen] = useState(false);
  const [coupon, setCoupon] = useState<Coupon | null>(null);
  const [deliveryMethod, setDeliveryMethod] = useState<DeliveryMethod>('standard');

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // ignore
    }
  }, [items]);

  const openCart = useCallback(() => setIsOpen(true), []);
  const closeCart = useCallback(() => setIsOpen(false), []);

  const addToCart = useCallback(
    (
      product: Product,
      options?: { size?: string; color?: string; quantity?: number; openDrawer?: boolean }
    ) => {
      const size = options?.size ?? product.sizes[0] ?? 'One Size';
      const color = options?.color ?? product.colors[0]?.name ?? 'Default';
      const quantity = Math.max(1, options?.quantity ?? 1);
      const key = `${product.id}::${size}::${color}`;

      setItems((prev) => {
        const existing = prev.find((i) => i.key === key);
        if (existing) {
          return prev.map((i) =>
            i.key === key ? { ...i, quantity: Math.min(20, i.quantity + quantity) } : i
          );
        }
        return [
          {
            key,
            productId: product.id,
            slug: product.slug,
            name: product.name,
            image: product.images[0] ?? '',
            price: product.price,
            originalPrice: product.originalPrice,
            size,
            color,
            quantity,
            categoryLabel: product.categoryLabel,
          },
          ...prev,
        ];
      });

      addToast(`Added ${product.name} (${size}) to bag`);
      if (options?.openDrawer) {
        setIsOpen(true);
      }
    },
    [addToast]
  );

  const addBundleToCart = useCallback(
    (entries: BundleCartEntry[]) => {
      if (entries.length === 0) return;

      setItems((prev) => {
        const next = [...prev];
        for (const entry of entries) {
          const { product } = entry;
          const size = entry.size ?? product.sizes[0] ?? 'One Size';
          const color = entry.color ?? product.colors[0]?.name ?? 'Default';
          const key = `${product.id}::${size}::${color}`;
          const existingIndex = next.findIndex((i) => i.key === key);
          if (existingIndex >= 0) {
            next[existingIndex] = {
              ...next[existingIndex],
              quantity: Math.min(20, next[existingIndex].quantity + 1),
            };
          } else {
            next.unshift({
              key,
              productId: product.id,
              slug: product.slug,
              name: product.name,
              image: product.images[0] ?? '',
              price: product.price,
              originalPrice: product.originalPrice,
              size,
              color,
              quantity: 1,
              categoryLabel: product.categoryLabel,
            });
          }
        }
        return next;
      });

      if (entries.length >= BUNDLE_MIN_ITEMS) {
        const keepCurrentStronger =
          coupon && coupon.active !== false && coupon.type === 'percent' && coupon.value > BUNDLE_DISCOUNT_PERCENT;
        if (!keepCurrentStronger) {
          setCoupon(KIT15_COUPON);
        }
        addToast(
          keepCurrentStronger
            ? `Added ${entries.length}-piece kit (${coupon.code} ${coupon.value}% off kept)`
            : `Added ${entries.length}-piece kit — ${BUNDLE_DISCOUNT_PERCENT}% off (${BUNDLE_COUPON_CODE}) applied!`
        );
      } else {
        addToast(`Added ${entries[0].product.name} to bag`);
      }
      setIsOpen(true);
    },
    [addToast, coupon]
  );

  const removeItem = useCallback(
    (key: string) => {
      setItems((prev) => prev.filter((item) => item.key !== key));
      addToast('Item removed from bag', 'info');
    },
    [addToast]
  );

  const updateQuantity = useCallback((key: string, quantity: number) => {
    if (quantity <= 0) {
      setItems((prev) => prev.filter((item) => item.key !== key));
      return;
    }
    setItems((prev) =>
      prev.map((item) => (item.key === key ? { ...item, quantity: Math.min(20, quantity) } : item))
    );
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
    setCoupon(null);
  }, []);

  const subtotal = useMemo(
    () => items.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [items]
  );

  const itemCount = useMemo(() => items.reduce((sum, item) => sum + item.quantity, 0), [items]);

  const applyCoupon = useCallback(
    (rawCode: string) => {
      const res = validateCoupon(coupons, rawCode, subtotal);
      if (!res.ok) {
        return { ok: false, message: res.message };
      }
      setCoupon(res.coupon);
      addToast(`Promo code ${res.coupon.code} applied`);
      return { ok: true, message: res.message };
    },
    [addToast, coupons, subtotal]
  );

  const applyCouponAsync = useCallback(
    async (rawCode: string) => {
      if (!isApiEnabled()) {
        return applyCoupon(rawCode);
      }
      const code = rawCode.trim().toUpperCase();
      try {
        const res = await couponService.validate(code, subtotal);
        if (!res.valid || !res.code || !res.discount_type) {
          return { ok: false, message: res.detail ?? 'Coupon is not valid.' };
        }
        const apiCoupon: Coupon = {
          code: res.code,
          type: res.discount_type,
          value: Number(res.value ?? 0),
          minSubtotal: Number(res.min_subtotal ?? 0),
          active: true,
          description:
            res.discount_type === 'shipping'
              ? 'Free standard shipping'
              : res.discount_type === 'percent'
                ? `${res.value}% off`
                : `$${res.value} off`,
        };
        setCoupon(apiCoupon);
        addToast(`Promo code ${apiCoupon.code} applied`);
        return { ok: true, message: `${apiCoupon.code} applied: ${apiCoupon.description}` };
      } catch (err) {
        return {
          ok: false,
          message: err instanceof Error ? err.message : 'Unable to validate promo code.',
        };
      }
    },
    [addToast, applyCoupon, subtotal]
  );

  const removeCoupon = useCallback(() => {
    setCoupon(null);
    addToast('Promo code removed', 'info');
  }, [addToast]);

  const activeCoupon = useMemo(() => {
    if (!coupon) return null;
    const live = coupons.find((c) => c.code === coupon.code);
    return live ?? coupon;
  }, [coupon, coupons]);

  const discount = useMemo(
    () => calculateCouponDiscount(activeCoupon, subtotal),
    [activeCoupon, subtotal]
  );

  const shippingCost = useMemo(() => {
    if (items.length === 0) return 0;
    if (deliveryMethod === 'next-day') return 25;
    if (deliveryMethod === 'express') return 15;
    if (activeCoupon?.type === 'shipping' && activeCoupon.active !== false) return 0;
    return subtotal - discount >= FREE_SHIPPING_THRESHOLD ? 0 : 12;
  }, [activeCoupon, deliveryMethod, discount, items.length, subtotal]);

  const total = Math.max(0, subtotal - discount + shippingCost);

  return (
    <CartContext.Provider
      value={{
        items,
        isOpen,
        openCart,
        closeCart,
        addToCart,
        addBundleToCart,
        removeItem,
        updateQuantity,
        clearCart,
        coupon,
        applyCoupon,
        applyCouponAsync,
        removeCoupon,
        deliveryMethod,
        setDeliveryMethod,
        itemCount,
        subtotal,
        discount,
        shippingCost,
        total,
        freeShippingThreshold: FREE_SHIPPING_THRESHOLD,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside CartProvider');
  return ctx;
}
