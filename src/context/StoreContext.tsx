import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { INITIAL_ORDERS, INITIAL_PRODUCTS, INITIAL_REVIEWS } from '../data/catalogData';
import { getAccessToken, isApiEnabled } from '../services/api';
import { orderService } from '../services/orderService';
import { productService } from '../services/productService';
import { reviewService } from '../services/reviewService';
import type { Order, OrderStatus, Product, Review, ToastMessage } from '../types/store';

interface StoreContextValue {
  products: Product[];
  orders: Order[];
  reviews: Review[];
  newsletterEmails: string[];
  toasts: ToastMessage[];
  dataSource: 'api' | 'local';
  isLoadingCatalog: boolean;
  addToast: (message: string, type?: ToastMessage['type']) => void;
  removeToast: (id: string) => void;
  addProduct: (product: Omit<Product, 'id' | 'createdAt' | 'rating' | 'reviewCount'>) => Product;
  updateProduct: (id: string, updates: Partial<Product>) => void;
  deleteProduct: (id: string) => void;
  createOrder: (order: Omit<Order, 'id' | 'createdAt' | 'trackingNumber'>) => Order;
  createOrderAsync: (order: Omit<Order, 'id' | 'createdAt' | 'trackingNumber'>) => Promise<Order>;
  updateOrderStatus: (id: string, status: OrderStatus) => void;
  addReview: (review: Omit<Review, 'id' | 'createdAt' | 'verified'>) => Review;
  addReviewAsync: (review: Omit<Review, 'id' | 'createdAt' | 'verified'>) => Promise<Review>;
  loadProductReviews: (productId: string) => Promise<void>;
  subscribeNewsletter: (email: string) => { ok: boolean; message: string };
}

const StoreContext = createContext<StoreContextValue | undefined>(undefined);

const STORAGE_KEYS = {
  products: 'sportify_products_v1',
  orders: 'sportify_orders_v1',
  reviews: 'sportify_reviews_v1',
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
  const [products, setProducts] = useState<Product[]>(() => loadJson(STORAGE_KEYS.products, INITIAL_PRODUCTS));
  const [orders, setOrders] = useState<Order[]>(() => loadJson(STORAGE_KEYS.orders, INITIAL_ORDERS));
  const [reviews, setReviews] = useState<Review[]>(() => loadJson(STORAGE_KEYS.reviews, INITIAL_REVIEWS));
  const [newsletterEmails, setNewsletterEmails] = useState<string[]>(() =>
    loadJson(STORAGE_KEYS.newsletter, [])
  );
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [dataSource, setDataSource] = useState<'api' | 'local'>('local');
  const [isLoadingCatalog, setIsLoadingCatalog] = useState(false);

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

  const addProduct = useCallback(
    (data: Omit<Product, 'id' | 'createdAt' | 'rating' | 'reviewCount'>) => {
      const newProduct: Product = {
        ...data,
        id: `prod-${Date.now()}`,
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
      // Decrement product inventory safely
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

  const addReview = useCallback(
    (reviewData: Omit<Review, 'id' | 'createdAt' | 'verified'>) => {
      const newReview: Review = {
        ...reviewData,
        id: `rev-${Date.now()}`,
        createdAt: new Date().toISOString().slice(0, 10),
        verified: true,
      };
      setReviews((prev) => [newReview, ...prev]);
      setProducts((prev) =>
        prev.map((p) => {
          if (p.id !== reviewData.productId) return p;
          const totalRating = p.rating * p.reviewCount + reviewData.rating;
          const nextCount = p.reviewCount + 1;
          return {
            ...p,
            reviewCount: nextCount,
            rating: Number((totalRating / nextCount).toFixed(1)),
          };
        })
      );
      addToast('Thank you for reviewing this product');
      return newReview;
    },
    [addToast]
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

  const subscribeNewsletter = useCallback(
    (rawEmail: string) => {
      const email = rawEmail.trim().toLowerCase();
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        return { ok: false, message: 'Please enter a valid email address.' };
      }
      if (newsletterEmails.includes(email)) {
        return { ok: true, message: 'You are already subscribed to SPORTIFY Club updates.' };
      }
      setNewsletterEmails((prev) => [email, ...prev]);
      addToast('Welcome to SPORTIFY Club');
      return { ok: true, message: 'Subscribed! Welcome to SPORTIFY Club updates and early drops.' };
    },
    [addToast, newsletterEmails]
  );

  return (
    <StoreContext.Provider
      value={{
        products,
        orders,
        reviews,
        newsletterEmails,
        toasts,
        dataSource,
        isLoadingCatalog,
        addToast,
        removeToast,
        addProduct,
        updateProduct,
        deleteProduct,
        createOrder,
        createOrderAsync,
        updateOrderStatus,
        addReview,
        addReviewAsync,
        loadProductReviews,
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
