import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { COUPONS, INITIAL_ORDERS, INITIAL_PRODUCTS, INITIAL_REVIEWS } from '../data/catalogData';
import { getAccessToken, isApiEnabled } from '../services/api';
import { couponService } from '../services/couponService';
import { inventoryService } from '../services/inventoryService';
import { orderService } from '../services/orderService';
import { productService } from '../services/productService';
import { reviewService } from '../services/reviewService';
import { newsletterSyncService } from '../services/syncServices';
import type { Coupon, Order, OrderStatus, Product, Review, ToastMessage } from '../types/store';
import { isNumericApiId, mapApiCoupon } from '../utils/apiMappers';
import {
  applyPaymentVerificationLocally,
  cancelOrderLocally,
} from '../utils/orderActions';
import {
  adjustStockQuantity,
  computeProductRating,
  mergeSeedProducts,
  normalizeCouponCode,
} from '../utils/storeLogic';
import {
  loadSubscribers,
  saveSubscribers,
  upsertSubscriber,
} from '../utils/storeSettingsAndNewsletter';

interface StoreContextValue {
  products: Product[];
  orders: Order[];
  reviews: Review[];
  coupons: Coupon[];
  newsletterEmails: string[];
  toasts: ToastMessage[];
  dataSource: 'api' | 'local';
  isLoadingCatalog: boolean;
  addToast: (message: string, type?: ToastMessage['type']) => void;
  removeToast: (id: string) => void;
  addProduct: (product: Omit<Product, 'id' | 'createdAt' | 'rating' | 'reviewCount'>) => Product;
  updateProduct: (id: string, updates: Partial<Product>) => void;
  deleteProduct: (id: string) => void;
  adjustProductStock: (id: string, delta: number) => void;
  setProductStock: (id: string, stock: number) => void;
  createOrder: (order: Omit<Order, 'id' | 'createdAt' | 'trackingNumber'>) => Order;
  createOrderAsync: (order: Omit<Order, 'id' | 'createdAt' | 'trackingNumber'>) => Promise<Order>;
  updateOrderStatus: (id: string, status: OrderStatus) => void;
  cancelOrder: (id: string) => { ok: boolean; message: string };
  verifyOrderPayment: (id: string, decision: 'approve' | 'reject', note?: string) => void;
  addReview: (review: Omit<Review, 'id' | 'createdAt' | 'verified'>) => Review;
  addReviewAsync: (review: Omit<Review, 'id' | 'createdAt' | 'verified'>) => Promise<Review>;
  toggleReviewStatus: (id: string) => void;
  toggleReviewVerified: (id: string) => void;
  deleteReview: (id: string) => void;
  loadProductReviews: (productId: string) => Promise<void>;
  addCoupon: (coupon: Coupon) => { ok: boolean; message: string };
  toggleCouponActive: (code: string) => void;
  deleteCoupon: (code: string) => void;
  subscribeNewsletter: (email: string) => { ok: boolean; message: string };
}

const StoreContext = createContext<StoreContextValue | undefined>(undefined);

const STORAGE_KEYS = {
  products: 'sportify_products_v1',
  orders: 'sportify_orders_v1',
  reviews: 'sportify_reviews_v1',
  coupons: 'sportify_coupons_v1',
  newsletter: 'sportify_newsletter_v1',
};

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [products, setProducts] = useState<Product[]>(() => {
    const saved = loadJson<Product[]>(STORAGE_KEYS.products, INITIAL_PRODUCTS);
    return mergeSeedProducts(saved, INITIAL_PRODUCTS);
  });
  const [orders, setOrders] = useState<Order[]>(() => loadJson(STORAGE_KEYS.orders, INITIAL_ORDERS));
  const [reviews, setReviews] = useState<Review[]>(() => {
    const saved = loadJson<Review[]>(STORAGE_KEYS.reviews, INITIAL_REVIEWS);
    const existingIds = new Set(saved.map((r) => r.id));
    const additions = INITIAL_REVIEWS.filter((r) => !existingIds.has(r.id));
    return additions.length > 0 ? [...saved, ...additions] : saved;
  });
  const [coupons, setCoupons] = useState<Coupon[]>(() =>
    loadJson<Coupon[]>(STORAGE_KEYS.coupons, COUPONS).map((c) => ({
      ...c,
      active: c.active !== false,
    }))
  );
  const [newsletterEmails, setNewsletterEmails] = useState<string[]>(() =>
    loadJson(STORAGE_KEYS.newsletter, [])
  );
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [dataSource, setDataSource] = useState<'api' | 'local'>('local');
  const [isLoadingCatalog, setIsLoadingCatalog] = useState(false);
  const [couponIdMap, setCouponIdMap] = useState<Record<string, number>>({});

  // Hydrate catalog from Django REST Framework API when VITE_API_URL is configured
  useEffect(() => {
    if (!isApiEnabled()) return;
    let active = true;
    setIsLoadingCatalog(true);
    productService
      .list()
      .then(({ results }) => {
        if (!active) return;
        if (results.length > 0) {
          setProducts(results);
          setDataSource('api');
        }
      })
      .catch(() => {
        if (active) setDataSource('local');
      })
      .finally(() => {
        if (active) setIsLoadingCatalog(false);
      });

    if (getAccessToken()) {
      orderService
        .list()
        .then((apiOrders) => {
          if (active && apiOrders.length > 0) {
            setOrders(apiOrders);
          }
        })
        .catch(() => {
          // keep local orders fallback
        });

      couponService
        .list()
        .then(({ coupons: apiCoupons, records }) => {
          if (!active) return;
          if (apiCoupons.length > 0) {
            setCoupons(apiCoupons);
            const map: Record<string, number> = {};
            records.forEach((rec) => {
              map[normalizeCouponCode(rec.code)] = rec.id;
            });
            setCouponIdMap(map);
          }
        })
        .catch(() => {
          // non-admin or API unavailable — keep local coupons
        });

      reviewService
        .listAll(true)
        .then((apiReviews) => {
          if (active && apiReviews.length > 0) {
            setReviews(apiReviews);
          }
        })
        .catch(() => {
          // keep local reviews fallback
        });
    }

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.products, JSON.stringify(products));
    } catch {
      // ignore storage errors
    }
  }, [products]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.orders, JSON.stringify(orders));
    } catch {
      // ignore storage errors
    }
  }, [orders]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.reviews, JSON.stringify(reviews));
    } catch {
      // ignore storage errors
    }
  }, [reviews]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.coupons, JSON.stringify(coupons));
    } catch {
      // ignore storage errors
    }
  }, [coupons]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.newsletter, JSON.stringify(newsletterEmails));
    } catch {
      // ignore storage errors
    }
  }, [newsletterEmails]);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback(
    (message: string, type: ToastMessage['type'] = 'success') => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { id, type, message }]);
      window.setTimeout(() => removeToast(id), 3400);
    },
    [removeToast]
  );

  const syncProductRatingFromReviews = useCallback(
    (productId: string, nextReviews: Review[]) => {
      setProducts((prev) =>
        prev.map((p) => {
          if (p.id !== productId) return p;
          const seed = INITIAL_PRODUCTS.find((s) => s.id === productId);
          const { rating, reviewCount } = computeProductRating(
            nextReviews,
            productId,
            seed?.rating ?? p.rating,
            seed?.reviewCount ?? 0
          );
          return { ...p, rating, reviewCount };
        })
      );
    },
    []
  );

  const addProduct = useCallback(
    (data: Omit<Product, 'id' | 'createdAt' | 'rating' | 'reviewCount'>) => {
      const newProduct: Product = {
        ...data,
        id: `prod-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        createdAt: new Date().toISOString().slice(0, 10),
        rating: 5.0,
        reviewCount: 0,
      };
      setProducts((prev) => [newProduct, ...prev]);
      addToast(`Added "${newProduct.name}" to catalog`);
      return newProduct;
    },
    [addToast]
  );

  const updateProduct = useCallback(
    (id: string, updates: Partial<Product>) => {
      setProducts((prev) => prev.map((p) => (p.id === id ? { ...p, ...updates } : p)));
      addToast('Product updated');
    },
    [addToast]
  );

  const adjustProductStock = useCallback(
    (id: string, delta: number) => {
      if (isApiEnabled() && getAccessToken() && isNumericApiId(id)) {
        inventoryService
          .adjustStock({
            productId: Number(id),
            delta,
            reason: delta >= 0 ? 'restock' : 'adjustment',
            note: 'Admin dashboard stock adjustment',
          })
          .catch(() => {
            addToast('Could not sync stock adjustment to server', 'error');
          });
      }
      setProducts((prev) =>
        prev.map((p) => (p.id === id ? { ...p, stock: adjustStockQuantity(p.stock, delta) } : p))
      );
      addToast(delta >= 0 ? `Restocked +${delta} units` : `Adjusted stock by ${delta}`);
    },
    [addToast]
  );

  const setProductStock = useCallback(
    (id: string, stock: number) => {
      const safeStock = Math.max(0, Math.floor(Number.isFinite(stock) ? stock : 0));
      if (isApiEnabled() && getAccessToken() && isNumericApiId(id)) {
        inventoryService
          .adjustStock({
            productId: Number(id),
            setStock: safeStock,
            reason: 'adjustment',
            note: 'Admin dashboard inline stock update',
          })
          .catch(() => {
            addToast('Could not sync stock update to server', 'error');
          });
      }
      setProducts((prev) => prev.map((p) => (p.id === id ? { ...p, stock: safeStock } : p)));
      addToast(`Stock updated to ${safeStock} units`);
    },
    [addToast]
  );

  const deleteProduct = useCallback(
    (id: string) => {
      const target = products.find((p) => p.id === id);
      if (isApiEnabled() && dataSource === 'api' && target) {
        productService.delete(target.slug).catch(() => {
          addToast('Could not delete product from backend API', 'error');
        });
      }
      setProducts((prev) => prev.filter((p) => p.id !== id));
      addToast('Product removed from catalog', 'info');
    },
    [addToast, dataSource, products]
  );

  const createOrder = useCallback(
    (orderData: Omit<Order, 'id' | 'createdAt' | 'trackingNumber'>) => {
      const orderNum = 10043 + orders.length;
      const newOrder: Order = {
        ...orderData,
        id: `SP-${orderNum}`,
        createdAt: new Date().toISOString().slice(0, 10),
        trackingNumber: `SPX-${Math.floor(88291200 + Math.random() * 9000)}`,
      };
      setOrders((prev) => [newOrder, ...prev]);
      setProducts((prev) =>
        prev.map((prod) => {
          const orderedQty = newOrder.items
            .filter((item) => item.productId === prod.id)
            .reduce((sum, item) => sum + item.quantity, 0);
          if (!orderedQty) return prod;
          return { ...prod, stock: Math.max(0, prod.stock - orderedQty) };
        })
      );
      return newOrder;
    },
    [orders.length]
  );

  const createOrderAsync = useCallback(
    async (orderData: Omit<Order, 'id' | 'createdAt' | 'trackingNumber'>) => {
      if (isApiEnabled() && getAccessToken()) {
        try {
          const apiOrder = await orderService.createFromCart({
            shippingAddress: orderData.shippingAddress,
            deliveryMethod: orderData.deliveryMethod,
            deliveryZone: orderData.deliveryZone,
            pickupLocation: orderData.pickupLocation,
            paymentMethod: orderData.paymentMethod,
            paymentReference: orderData.paymentReference,
            couponCode: orderData.couponCode,
          });
          setOrders((prev) => [apiOrder, ...prev]);
          return apiOrder;
        } catch {
          // Fall back to local order creation if backend cart is empty or unavailable
        }
      }
      return createOrder(orderData);
    },
    [createOrder]
  );

  const updateOrderStatus = useCallback(
    (id: string, status: OrderStatus) => {
      if (isApiEnabled() && getAccessToken() && /^\d+$/.test(id)) {
        orderService.updateStatus(Number(id), status).catch(() => {
          addToast('Could not sync status with backend API', 'error');
        });
      }
      setOrders((prev) => prev.map((o) => (o.id === id ? { ...o, status } : o)));
      addToast(`Order ${id} marked as ${status}`);
    },
    [addToast]
  );

  const cancelOrder = useCallback(
    (id: string): { ok: boolean; message: string } => {
      const result = cancelOrderLocally(orders, products, id);
      if (!result.ok) {
        const msg =
          result.reason === 'not_found'
            ? 'Order not found.'
            : 'Only Pending Payment or Processing orders can be cancelled.';
        addToast(msg, 'error');
        return { ok: false, message: msg };
      }
      setOrders(result.orders);
      setProducts(result.products);
      if (isApiEnabled() && getAccessToken() && /^\d+$/.test(id)) {
        orderService.cancelOrder(Number(id)).catch(() => {
          addToast('Could not sync cancellation with server', 'error');
        });
      }
      addToast(`Order ${id} cancelled and items returned to stock.`, 'info');
      return { ok: true, message: `Order ${id} cancelled.` };
    },
    [addToast, orders, products]
  );

  const verifyOrderPayment = useCallback(
    (id: string, decision: 'approve' | 'reject', note?: string) => {
      const result = applyPaymentVerificationLocally(orders, products, id, decision, note);
      if (!result.ok) {
        addToast(
          result.reason === 'cancelled'
            ? 'Cancelled orders cannot have payment approved.'
            : 'Order not found.',
          'error'
        );
        return;
      }
      setOrders(result.orders);
      if (result.restocked) {
        setProducts(result.products);
      }
      if (isApiEnabled() && getAccessToken() && /^\d+$/.test(id)) {
        orderService.verifyPayment(Number(id), decision, note).catch(() => {
          addToast('Could not sync payment verification with server', 'error');
        });
      }
      addToast(
        decision === 'approve'
          ? `Payment verified for ${id} — moved to Processing.`
          : `Payment rejected for ${id}${result.restocked ? ' — cancelled & restocked' : ''}.`,
        decision === 'approve' ? 'success' : 'info'
      );
    },
    [addToast, orders, products]
  );

  const addReview = useCallback(
    (reviewData: Omit<Review, 'id' | 'createdAt' | 'verified'>) => {
      const newReview: Review = {
        ...reviewData,
        id: `rev-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        createdAt: new Date().toISOString().slice(0, 10),
        verified: true,
        status: 'approved',
      };
      setReviews((prev) => {
        const next = [newReview, ...prev];
        syncProductRatingFromReviews(reviewData.productId, next);
        return next;
      });
      addToast('Thank you for reviewing this product');
      return newReview;
    },
    [addToast, syncProductRatingFromReviews]
  );

  const addReviewAsync = useCallback(
    async (reviewData: Omit<Review, 'id' | 'createdAt' | 'verified'>) => {
      if (isApiEnabled() && getAccessToken() && /^\d+$/.test(reviewData.productId)) {
        try {
          const apiReview = await reviewService.create({
            productId: reviewData.productId,
            rating: reviewData.rating,
            title: reviewData.title,
            comment: reviewData.comment,
          });
          setReviews((prev) => [apiReview, ...prev]);
          addToast('Review saved to server');
          return apiReview;
        } catch {
          addToast('Saved locally — sign in to sync reviews to server', 'info');
        }
      }
      return addReview(reviewData);
    },
    [addReview, addToast]
  );

  const toggleReviewStatus = useCallback(
    (id: string) => {
      const target = reviews.find((r) => r.id === id);
      if (!target) return;
      const nextStatus: Review['status'] = target.status === 'hidden' ? 'approved' : 'hidden';
      if (isApiEnabled() && getAccessToken() && isNumericApiId(id)) {
        reviewService.updateModeration(id, { status: nextStatus }).catch(() => {
          addToast('Could not sync review status with server', 'error');
        });
      }
      setReviews((prev) => {
        const next = prev.map((r) => (r.id === id ? { ...r, status: nextStatus } : r));
        syncProductRatingFromReviews(target.productId, next);
        return next;
      });
      addToast(nextStatus === 'approved' ? 'Review published' : 'Review hidden from storefront', 'info');
    },
    [addToast, reviews, syncProductRatingFromReviews]
  );

  const toggleReviewVerified = useCallback(
    (id: string) => {
      const target = reviews.find((r) => r.id === id);
      if (!target) return;
      const nextVerified = !target.verified;
      if (isApiEnabled() && getAccessToken() && isNumericApiId(id)) {
        reviewService.updateModeration(id, { verified_purchase: nextVerified }).catch(() => {
          addToast('Could not sync review verification with server', 'error');
        });
      }
      setReviews((prev) =>
        prev.map((r) => (r.id === id ? { ...r, verified: nextVerified } : r))
      );
      addToast('Review verification updated', 'info');
    },
    [addToast, reviews]
  );

  const deleteReview = useCallback(
    (id: string) => {
      if (isApiEnabled() && getAccessToken() && isNumericApiId(id)) {
        reviewService.remove(id).catch(() => {
          addToast('Could not delete review from server', 'error');
        });
      }
      setReviews((prev) => {
        const target = prev.find((r) => r.id === id);
        const next = prev.filter((r) => r.id !== id);
        if (target) {
          syncProductRatingFromReviews(target.productId, next);
        }
        return next;
      });
      addToast('Review deleted', 'info');
    },
    [addToast, syncProductRatingFromReviews]
  );

  const loadProductReviews = useCallback(async (productId: string) => {
    if (!isApiEnabled() || !/^\d+$/.test(productId)) return;
    try {
      const apiReviews = await reviewService.listByProduct(productId);
      if (apiReviews.length > 0) {
        setReviews((prev) => {
          const others = prev.filter((r) => r.productId !== productId);
          return [...apiReviews, ...others];
        });
      }
    } catch {
      // keep local reviews
    }
  }, []);

  const addCoupon = useCallback(
    (coupon: Coupon) => {
      const code = normalizeCouponCode(coupon.code);
      if (!code || code.length < 3) {
        return { ok: false, message: 'Promo code must be at least 3 characters.' };
      }
      if (coupons.some((c) => normalizeCouponCode(c.code) === code)) {
        return { ok: false, message: `Promo code "${code}" already exists.` };
      }
      const nextCoupon: Coupon = {
        ...coupon,
        code,
        value: coupon.type === 'shipping' ? 0 : Math.max(1, coupon.value),
        minSubtotal: Math.max(0, coupon.minSubtotal),
        active: coupon.active !== false,
      };
      if (isApiEnabled() && getAccessToken()) {
        couponService
          .create(nextCoupon)
          .then((record) => {
            setCouponIdMap((prev) => ({ ...prev, [normalizeCouponCode(record.code)]: record.id }));
            setCoupons((prev) =>
              prev.map((c) => (normalizeCouponCode(c.code) === code ? mapApiCoupon(record) : c))
            );
          })
          .catch(() => {
            addToast('Could not sync new promo code to server', 'error');
          });
      }
      setCoupons((prev) => [nextCoupon, ...prev]);
      addToast(`Created promo code ${code}`);
      return { ok: true, message: `Created promo code ${code}` };
    },
    [addToast, coupons]
  );

  const toggleCouponActive = useCallback(
    (code: string) => {
      const normalized = normalizeCouponCode(code);
      const target = coupons.find((c) => normalizeCouponCode(c.code) === normalized);
      if (!target) return;
      const nextActive = target.active === false;
      const backendId = couponIdMap[normalized];
      if (isApiEnabled() && getAccessToken() && backendId) {
        couponService.update(backendId, { active: nextActive }).catch(() => {
          addToast('Could not sync promo code status to server', 'error');
        });
      }
      setCoupons((prev) =>
        prev.map((c) => (normalizeCouponCode(c.code) === normalized ? { ...c, active: nextActive } : c))
      );
      addToast(`Updated status for ${code}`, 'info');
    },
    [addToast, couponIdMap, coupons]
  );

  const deleteCoupon = useCallback(
    (code: string) => {
      const normalized = normalizeCouponCode(code);
      const backendId = couponIdMap[normalized];
      if (isApiEnabled() && getAccessToken() && backendId) {
        couponService.remove(backendId).catch(() => {
          addToast('Could not delete promo code from server', 'error');
        });
      }
      setCoupons((prev) => prev.filter((c) => normalizeCouponCode(c.code) !== normalized));
      setCouponIdMap((prev) => {
        const next = { ...prev };
        delete next[normalized];
        return next;
      });
      addToast(`Deleted promo code ${code}`, 'info');
    },
    [addToast, couponIdMap]
  );

  const subscribeNewsletter = useCallback(
    (rawEmail: string) => {
      const existing = loadSubscribers();
      const result = upsertSubscriber(existing, rawEmail, 'footer');
      if (!result.ok) {
        return { ok: false, message: result.error };
      }
      saveSubscribers(result.entries);
      setNewsletterEmails(result.entries.filter((e) => e.isActive).map((e) => e.email));

      if (isApiEnabled()) {
        void newsletterSyncService.subscribe(result.added.email, 'footer').catch(() => undefined);
      }

      if (result.duplicate) {
        return { ok: true, message: 'You are already subscribed to SPORTIFY Club updates.' };
      }
      addToast('Welcome to SPORTIFY Club');
      return { ok: true, message: 'Subscribed! Welcome to SPORTIFY Club updates and early drops.' };
    },
    [addToast]
  );

  return (
    <StoreContext.Provider
      value={{
        products,
        orders,
        reviews,
        coupons,
        newsletterEmails,
        toasts,
        dataSource,
        isLoadingCatalog,
        addToast,
        removeToast,
        addProduct,
        updateProduct,
        deleteProduct,
        adjustProductStock,
        setProductStock,
        createOrder,
        createOrderAsync,
        updateOrderStatus,
        cancelOrder,
        verifyOrderPayment,
        addReview,
        addReviewAsync,
        toggleReviewStatus,
        toggleReviewVerified,
        deleteReview,
        loadProductReviews,
        addCoupon,
        toggleCouponActive,
        deleteCoupon,
        subscribeNewsletter,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
};

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
