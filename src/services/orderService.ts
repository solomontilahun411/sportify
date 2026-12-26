import type { Order, OrderStatus } from '../types/store';
import { apiRequest } from './api';

interface ApiOrderItem {
  id: number;
  product_name: string;
  unit_price: string;
  quantity: number;
}

interface ApiOrder {
  id: number;
  order_number: string;
  customer_email: string;
  customer_name: string;
  shipping_address: Order['shippingAddress'];
  delivery_method: Order['deliveryMethod'];
  status: string;
  coupon_code: string;
  subtotal: string;
  discount: string;
  shipping_cost: string;
  total: string;
  tracking_number: string;
  created_at: string;
  items: ApiOrderItem[];
}

const STATUS_TO_UI: Record<string, OrderStatus> = {
  pending_payment: 'Pending Payment',
  processing: 'Processing',
  shipped: 'Shipped',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

const STATUS_TO_API: Record<OrderStatus, string> = {
  'Pending Payment': 'pending_payment',
  Processing: 'processing',
  Shipped: 'shipped',
  Delivered: 'delivered',
  Cancelled: 'cancelled',
};

function mapApiOrder(o: ApiOrder): Order {
  return {
    id: o.order_number,
    customerEmail: o.customer_email,
    customerName: o.customer_name,
    shippingAddress: o.shipping_address,
    deliveryMethod: o.delivery_method,
    paymentMethod: 'stripe_sandbox',
    paymentStatus:
      o.status === 'pending_payment' ? 'Awaiting Provider Verification' : 'Verified',
    status: STATUS_TO_UI[o.status] ?? 'Processing',
    items: o.items.map((item) => ({
      productId: String(item.id),
      name: item.product_name,
      image: '',
      price: Number(item.unit_price),
      size: '',
      color: '',
      quantity: item.quantity,
    })),
    subtotal: Number(o.subtotal),
    discount: Number(o.discount),
    shipping: Number(o.shipping_cost),
    total: Number(o.total),
    couponCode: o.coupon_code || undefined,
    createdAt: o.created_at.slice(0, 10),
    trackingNumber: o.tracking_number,
  };
}

export const orderService = {
  async list(): Promise<Order[]> {
    const data = await apiRequest<{ results: ApiOrder[] } | ApiOrder[]>('/orders/');
    const list = Array.isArray(data) ? data : data.results;
    return list.map(mapApiOrder);
  },

  async createFromCart(payload: {
    shippingAddress: Order['shippingAddress'];
    deliveryMethod: Order['deliveryMethod'];
    couponCode?: string;
  }): Promise<Order> {
    const data = await apiRequest<ApiOrder>('/orders/', {
      method: 'POST',
      body: {
        shipping_address: payload.shippingAddress,
        delivery_method: payload.deliveryMethod,
        coupon_code: payload.couponCode ?? '',
      },
    });
    return mapApiOrder(data);
  },

  async updateStatus(orderId: number, status: OrderStatus): Promise<Order> {
    const data = await apiRequest<ApiOrder>(`/orders/${orderId}/`, {
      method: 'PATCH',
      body: { status: STATUS_TO_API[status] },
    });
    return mapApiOrder(data);
  },

  createStripeIntent(orderNumber: string): Promise<{ client_secret: string }> {
    return apiRequest<{ client_secret: string }>('/payments/create-intent/', {
      method: 'POST',
      body: { order_number: orderNumber },
    });
  },

  createChapaSession(
    orderNumber: string,
    returnUrl: string
  ): Promise<{ tx_ref: string; amount_etb: number; currency: string; checkout_url: string }> {
    return apiRequest('/payments/chapa/initialize/', {
      method: 'POST',
      body: { order_number: orderNumber, return_url: returnUrl },
    });
  },

  verifyChapaPayment(
    txRef: string
  ): Promise<{ order_number: string; payment_status: string; verified: boolean; currency: string }> {
    return apiRequest(`/payments/chapa/verify/${encodeURIComponent(txRef)}/`);
  },

  submitManualPaymentRef(
    orderNumber: string,
    provider: 'telebirr' | 'cbe_birr',
    reference: string
  ): Promise<{ order_number: string; provider: string; reference: string; payment_status: string }> {
    return apiRequest('/payments/manual-reference/', {
      method: 'POST',
      body: { order_number: orderNumber, provider, reference },
    });
  },

  createPayPalSession(
    orderNumber: string
  ): Promise<{ order_number: string; payment_status: string; detail: string }> {
    return apiRequest('/payments/paypal/initialize/', {
      method: 'POST',
      body: { order_number: orderNumber },
    });
  },

  validateCoupon(code: string, subtotal: number) {
    return apiRequest<{
      valid: boolean;
      code?: string;
      discount_type?: 'percent' | 'fixed' | 'shipping';
      value?: string;
      detail?: string;
    }>('/coupons/validate/', {
      method: 'POST',
      auth: false,
      body: { code, subtotal },
    });
  },
};
