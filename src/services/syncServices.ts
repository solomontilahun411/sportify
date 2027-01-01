import type { StockAlertEntry } from '../utils/adminReportsAndFit';
import type {
  SupportMessageEntry,
  SupportTicketStatus,
} from '../utils/ethiopiaDeliveryAndClub';
import type { ProductQuestion } from '../utils/productQaAndPayments';
import type {
  GiftCard,
  ReturnRequest,
  ReturnRequestStatus,
  ReturnRequestType,
} from '../utils/returnsAndGiftCards';
import type {
  NewsletterSubscriberEntry,
  StoreSettings,
} from '../utils/storeSettingsAndNewsletter';
import type {
  BulkOrderInquiry,
  BulkOrderStatus,
} from '../utils/wholesaleAndBulkImport';
import { apiRequest, isApiEnabled } from './api';

export { isAllowedChapaCheckoutUrl } from '../utils/paymentGuards';

interface ApiReturnRequest {
  id: number;
  rma_code: string;
  order_number: string;
  customer_name: string;
  customer_email: string;
  product_id: string;
  product_name: string;
  product_image: string;
  color: string;
  original_size: string;
  exchange_size: string;
  quantity: number;
  unit_price: string;
  request_type: ReturnRequestType;
  reason: string;
  note: string;
  status: ReturnRequestStatus;
  created_at: string;
  updated_at: string;
}

interface ApiGiftCardRedemption {
  order_number: string;
  amount: string;
  created_at: string;
}

interface ApiGiftCard {
  id: number;
  code: string;
  initial_amount: string;
  balance: string;
  recipient_name: string;
  recipient_email: string;
  sender_name: string;
  message: string;
  active: boolean;
  created_at: string;
  redemptions: ApiGiftCardRedemption[];
}

interface ApiStockAlert {
  id: number;
  product_id: string;
  product_name: string;
  product_sku: string;
  size: string;
  email: string;
  notified: boolean;
  created_at: string;
}

function mapApiReturn(r: ApiReturnRequest): ReturnRequest {
  return {
    id: r.rma_code,
    orderId: r.order_number,
    customerName: r.customer_name,
    customerEmail: r.customer_email,
    productId: r.product_id,
    productName: r.product_name,
    productImage: r.product_image,
    color: r.color,
    originalSize: r.original_size,
    exchangeSize: r.exchange_size || undefined,
    quantity: r.quantity,
    unitPrice: Number(r.unit_price),
    type: r.request_type,
    reason: r.reason,
    note: r.note || undefined,
    status: r.status,
    createdAt: r.created_at.slice(0, 10),
    updatedAt: r.updated_at.slice(0, 10),
  };
}

function mapApiGiftCard(c: ApiGiftCard): GiftCard {
  return {
    id: String(c.id),
    code: c.code,
    initialAmount: Number(c.initial_amount),
    balance: Number(c.balance),
    recipientName: c.recipient_name,
    recipientEmail: c.recipient_email,
    senderName: c.sender_name,
    message: c.message || undefined,
    active: c.active,
    createdAt: c.created_at.slice(0, 10),
    redemptions: (c.redemptions ?? []).map((rd) => ({
      orderId: rd.order_number,
      amount: Number(rd.amount),
      date: rd.created_at.slice(0, 10),
    })),
  };
}

function mapApiAlert(a: ApiStockAlert): StockAlertEntry {
  return {
    id: String(a.id),
    productId: a.product_id,
    productName: a.product_name,
    productSku: a.product_sku,
    size: a.size,
    email: a.email,
    createdAt: a.created_at.slice(0, 10),
  };
}

export const returnsSyncService = {
  async list(): Promise<ReturnRequest[] | null> {
    if (!isApiEnabled()) return null;
    const data = await apiRequest<{ results: ApiReturnRequest[] } | ApiReturnRequest[]>(
      '/orders/returns/'
    );
    const list = Array.isArray(data) ? data : data.results;
    return list.map(mapApiReturn);
  },

  async create(req: ReturnRequest): Promise<ReturnRequest | null> {
    if (!isApiEnabled()) return null;
    const data = await apiRequest<ApiReturnRequest>('/orders/returns/', {
      method: 'POST',
      body: {
        order_number: req.orderId,
        customer_name: req.customerName,
        customer_email: req.customerEmail,
        product_id: req.productId,
        product_name: req.productName,
        product_image: req.productImage,
        color: req.color,
        original_size: req.originalSize,
        exchange_size: req.exchangeSize ?? '',
        quantity: req.quantity,
        unit_price: req.unitPrice.toFixed(2),
        request_type: req.type,
        reason: req.reason,
        note: req.note ?? '',
      },
    });
    return mapApiReturn(data);
  },

  async updateStatusByCode(rmaCode: string, status: ReturnRequestStatus): Promise<boolean> {
    if (!isApiEnabled()) return false;
    const data = await apiRequest<{ results: ApiReturnRequest[] } | ApiReturnRequest[]>(
      '/orders/returns/'
    );
    const list = Array.isArray(data) ? data : data.results;
    const match = list.find((item) => item.rma_code === rmaCode);
    if (!match) return false;
    await apiRequest(`/orders/returns/${match.id}/`, {
      method: 'PATCH',
      body: { status },
    });
    return true;
  },

  async removeByCode(rmaCode: string): Promise<boolean> {
    if (!isApiEnabled()) return false;
    const data = await apiRequest<{ results: ApiReturnRequest[] } | ApiReturnRequest[]>(
      '/orders/returns/'
    );
    const list = Array.isArray(data) ? data : data.results;
    const match = list.find((item) => item.rma_code === rmaCode);
    if (!match) return false;
    await apiRequest(`/orders/returns/${match.id}/`, { method: 'DELETE' });
    return true;
  },
};

export const giftCardSyncService = {
  async list(): Promise<GiftCard[] | null> {
    if (!isApiEnabled()) return null;
    const data = await apiRequest<{ results: ApiGiftCard[] } | ApiGiftCard[]>(
      '/orders/gift-cards/'
    );
    const list = Array.isArray(data) ? data : data.results;
    return list.map(mapApiGiftCard);
  },

  async create(input: {
    amount: number;
    recipientName: string;
    recipientEmail: string;
    senderName: string;
    message?: string;
  }): Promise<GiftCard | null> {
    if (!isApiEnabled()) return null;
    const data = await apiRequest<ApiGiftCard>('/orders/gift-cards/', {
      method: 'POST',
      body: {
        amount: input.amount.toFixed(2),
        recipient_name: input.recipientName,
        recipient_email: input.recipientEmail,
        sender_name: input.senderName,
        message: input.message ?? '',
      },
    });
    return mapApiGiftCard(data);
  },

  async lookup(code: string): Promise<{
    code: string;
    initialAmount: number;
    balance: number;
    active: boolean;
  } | null> {
    if (!isApiEnabled()) return null;
    const data = await apiRequest<{
      code: string;
      initial_amount: string;
      balance: string;
      active: boolean;
    }>('/orders/gift-cards/lookup/', {
      method: 'POST',
      auth: false,
      body: { code },
    });
    return {
      code: data.code,
      initialAmount: Number(data.initial_amount),
      balance: Number(data.balance),
      active: data.active,
    };
  },

  async redeem(code: string, orderNumber: string, amount: number): Promise<boolean> {
    if (!isApiEnabled()) return false;
    await apiRequest('/orders/gift-cards/redeem/', {
      method: 'POST',
      body: {
        code,
        order_number: orderNumber,
        amount: amount.toFixed(2),
      },
    });
    return true;
  },

  async toggle(id: string): Promise<GiftCard | null> {
    if (!isApiEnabled() || !/^\d+$/.test(id)) return null;
    const data = await apiRequest<ApiGiftCard>(`/orders/gift-cards/${id}/toggle/`, {
      method: 'POST',
    });
    return mapApiGiftCard(data);
  },
};

export const stockAlertSyncService = {
  async list(): Promise<StockAlertEntry[] | null> {
    if (!isApiEnabled()) return null;
    const data = await apiRequest<{ results: ApiStockAlert[] } | ApiStockAlert[]>(
      '/inventory/stock-alerts/'
    );
    const list = Array.isArray(data) ? data : data.results;
    return list.map(mapApiAlert);
  },

  async subscribe(input: {
    productId: string;
    productName: string;
    productSku: string;
    size: string;
    email: string;
  }): Promise<StockAlertEntry | null> {
    if (!isApiEnabled()) return null;
    const data = await apiRequest<ApiStockAlert>('/inventory/stock-alerts/', {
      method: 'POST',
      auth: false,
      body: {
        product_id: input.productId,
        product_name: input.productName,
        product_sku: input.productSku,
        size: input.size,
        email: input.email,
      },
    });
    return mapApiAlert(data);
  },
};

interface ApiProductQuestion {
  id: number;
  product_id: string;
  author_name: string;
  question: string;
  answer: string;
  answered_by: string;
  is_published: boolean;
  created_at: string;
  answered_at: string | null;
}

function mapApiQuestion(q: ApiProductQuestion): ProductQuestion {
  return {
    id: String(q.id),
    productId: q.product_id,
    authorName: q.author_name,
    question: q.question,
    answer: q.answer || undefined,
    answeredBy: q.answered_by || undefined,
    isPublished: q.is_published,
    createdAt: q.created_at.slice(0, 10),
    answeredAt: q.answered_at ? q.answered_at.slice(0, 10) : undefined,
  };
}

export const questionsSyncService = {
  async list(productId?: string): Promise<ProductQuestion[] | null> {
    if (!isApiEnabled()) return null;
    const qs = productId ? `?product_id=${encodeURIComponent(productId)}` : '';
    const data = await apiRequest<{ results: ApiProductQuestion[] } | ApiProductQuestion[]>(
      `/products/questions/${qs}`,
      { auth: !productId }
    );
    const list = Array.isArray(data) ? data : data.results;
    return list.map(mapApiQuestion);
  },

  async create(input: {
    productId: string;
    authorName: string;
    authorEmail?: string;
    question: string;
  }): Promise<ProductQuestion | null> {
    if (!isApiEnabled()) return null;
    const data = await apiRequest<ApiProductQuestion>('/products/questions/', {
      method: 'POST',
      auth: false,
      body: {
        product_id: input.productId,
        author_name: input.authorName,
        author_email: input.authorEmail ?? '',
        question: input.question,
      },
    });
    return mapApiQuestion(data);
  },

  async update(
    id: string,
    patch: { answer?: string; isPublished?: boolean }
  ): Promise<ProductQuestion | null> {
    if (!isApiEnabled() || !/^\d+$/.test(id)) return null;
    const body: Record<string, unknown> = {};
    if (patch.answer !== undefined) body.answer = patch.answer;
    if (patch.isPublished !== undefined) body.is_published = patch.isPublished;
    const data = await apiRequest<ApiProductQuestion>(`/products/questions/${id}/`, {
      method: 'PATCH',
      body,
    });
    return mapApiQuestion(data);
  },

  async remove(id: string): Promise<boolean> {
    if (!isApiEnabled() || !/^\d+$/.test(id)) return false;
    await apiRequest(`/products/questions/${id}/`, { method: 'DELETE' });
    return true;
  },
};

interface ApiSupportMessage {
  id: number;
  name: string;
  email: string;
  topic: string;
  order_number: string;
  message: string;
  status: SupportTicketStatus;
  admin_reply: string;
  replied_at: string | null;
  created_at: string;
}

function mapApiSupport(m: ApiSupportMessage): SupportMessageEntry {
  return {
    id: String(m.id),
    name: m.name,
    email: m.email,
    topic: m.topic,
    orderNumber: m.order_number || undefined,
    message: m.message,
    status: m.status,
    adminReply: m.admin_reply || undefined,
    repliedAt: m.replied_at ? m.replied_at.slice(0, 10) : undefined,
    createdAt: m.created_at.slice(0, 10),
  };
}

export const supportSyncService = {
  async list(): Promise<SupportMessageEntry[] | null> {
    if (!isApiEnabled()) return null;
    const data = await apiRequest<{ results: ApiSupportMessage[] } | ApiSupportMessage[]>(
      '/accounts/support/'
    );
    const list = Array.isArray(data) ? data : data.results;
    return list.map(mapApiSupport);
  },

  async submit(input: {
    name: string;
    email: string;
    topic: string;
    orderNumber?: string;
    message: string;
  }): Promise<SupportMessageEntry | null> {
    if (!isApiEnabled()) return null;
    const data = await apiRequest<ApiSupportMessage>('/accounts/support/', {
      method: 'POST',
      auth: false,
      body: {
        name: input.name,
        email: input.email,
        topic: input.topic,
        order_number: input.orderNumber ?? '',
        message: input.message,
      },
    });
    return mapApiSupport(data);
  },

  async update(
    id: string,
    patch: { status?: SupportTicketStatus; adminReply?: string }
  ): Promise<SupportMessageEntry | null> {
    if (!isApiEnabled() || !/^\d+$/.test(id)) return null;
    const body: Record<string, unknown> = {};
    if (patch.status !== undefined) body.status = patch.status;
    if (patch.adminReply !== undefined) body.admin_reply = patch.adminReply;
    const data = await apiRequest<ApiSupportMessage>(`/accounts/support/${id}/`, {
      method: 'PATCH',
      body,
    });
    return mapApiSupport(data);
  },

  async remove(id: string): Promise<boolean> {
    if (!isApiEnabled() || !/^\d+$/.test(id)) return false;
    await apiRequest(`/accounts/support/${id}/`, { method: 'DELETE' });
    return true;
  },
};

interface ApiStoreSettings {
  id: number;
  usd_to_etb_rate: string | number;
  usd_to_eur_rate: string | number;
  telebirr_name: string;
  telebirr_phone: string;
  cbe_account_name: string;
  cbe_account_number: string;
  pickup_address: string;
  pickup_hours: string;
  free_shipping_threshold_usd: string | number;
  updated_at?: string;
}

function mapApiSettings(s: ApiStoreSettings): StoreSettings {
  return {
    usdToEtbRate: Number(s.usd_to_etb_rate),
    usdToEurRate: Number(s.usd_to_eur_rate),
    telebirrName: s.telebirr_name,
    telebirrPhone: s.telebirr_phone,
    cbeAccountName: s.cbe_account_name,
    cbeAccountNumber: s.cbe_account_number,
    pickupAddress: s.pickup_address,
    pickupHours: s.pickup_hours,
    freeShippingThresholdUsd: Number(s.free_shipping_threshold_usd),
    updatedAt: s.updated_at ? s.updated_at.slice(0, 10) : undefined,
  };
}

export const storeSettingsSyncService = {
  async get(): Promise<StoreSettings | null> {
    if (!isApiEnabled()) return null;
    const data = await apiRequest<ApiStoreSettings>('/accounts/settings/', { auth: false });
    return mapApiSettings(data);
  },

  async update(patch: Partial<StoreSettings>): Promise<StoreSettings | null> {
    if (!isApiEnabled()) return null;
    const body: Record<string, unknown> = {};
    if (patch.usdToEtbRate !== undefined) body.usd_to_etb_rate = patch.usdToEtbRate.toFixed(2);
    if (patch.usdToEurRate !== undefined) body.usd_to_eur_rate = patch.usdToEurRate.toFixed(4);
    if (patch.telebirrName !== undefined) body.telebirr_name = patch.telebirrName;
    if (patch.telebirrPhone !== undefined) body.telebirr_phone = patch.telebirrPhone;
    if (patch.cbeAccountName !== undefined) body.cbe_account_name = patch.cbeAccountName;
    if (patch.cbeAccountNumber !== undefined) body.cbe_account_number = patch.cbeAccountNumber;
    if (patch.pickupAddress !== undefined) body.pickup_address = patch.pickupAddress;
    if (patch.pickupHours !== undefined) body.pickup_hours = patch.pickupHours;
    if (patch.freeShippingThresholdUsd !== undefined) {
      body.free_shipping_threshold_usd = patch.freeShippingThresholdUsd.toFixed(2);
    }
    const data = await apiRequest<ApiStoreSettings>('/accounts/settings/', {
      method: 'PATCH',
      body,
    });
    return mapApiSettings(data);
  },
};

interface ApiNewsletterSubscriber {
  id: number;
  email: string;
  source: string;
  is_active: boolean;
  created_at: string;
}

function mapApiSubscriber(sub: ApiNewsletterSubscriber): NewsletterSubscriberEntry {
  return {
    id: String(sub.id),
    email: sub.email,
    source: sub.source,
    isActive: sub.is_active,
    createdAt: sub.created_at.slice(0, 10),
  };
}

export const newsletterSyncService = {
  async list(): Promise<NewsletterSubscriberEntry[] | null> {
    if (!isApiEnabled()) return null;
    const data = await apiRequest<{ results: ApiNewsletterSubscriber[] } | ApiNewsletterSubscriber[]>(
      '/accounts/newsletter/'
    );
    const list = Array.isArray(data) ? data : data.results;
    return list.map(mapApiSubscriber);
  },

  async subscribe(email: string, source = 'footer'): Promise<boolean> {
    if (!isApiEnabled()) return false;
    await apiRequest('/accounts/newsletter/', {
      method: 'POST',
      auth: false,
      body: { email, source },
    });
    return true;
  },

  async toggleActive(id: string, isActive: boolean): Promise<NewsletterSubscriberEntry | null> {
    if (!isApiEnabled() || !/^\d+$/.test(id)) return null;
    const data = await apiRequest<ApiNewsletterSubscriber>(`/accounts/newsletter/${id}/`, {
      method: 'PATCH',
      body: { is_active: isActive },
    });
    return mapApiSubscriber(data);
  },

  async remove(id: string): Promise<boolean> {
    if (!isApiEnabled() || !/^\d+$/.test(id)) return false;
    await apiRequest(`/accounts/newsletter/${id}/`, { method: 'DELETE' });
    return true;
  },
};

interface ApiBulkOrderInquiry {
  id: number;
  reference_code: string;
  organization_name: string;
  contact_name: string;
  contact_email: string;
  contact_phone: string;
  city: string;
  product_category: string;
  quantity: number;
  unit_price_estimate: string | number;
  discount_percent: number;
  estimated_total: string | number;
  quoted_total: string | number | null;
  size_breakdown: string;
  customization_notes: string;
  target_date: string;
  status: BulkOrderStatus;
  admin_notes: string;
  created_at: string;
}

function mapApiBulkInquiry(b: ApiBulkOrderInquiry): BulkOrderInquiry {
  return {
    id: String(b.id),
    referenceCode: b.reference_code,
    organizationName: b.organization_name,
    contactName: b.contact_name,
    contactEmail: b.contact_email,
    contactPhone: b.contact_phone,
    city: b.city,
    productCategory: b.product_category,
    quantity: b.quantity,
    unitPriceEstimate: Number(b.unit_price_estimate),
    discountPercent: b.discount_percent,
    estimatedTotal: Number(b.estimated_total),
    quotedTotal: b.quoted_total !== null && b.quoted_total !== undefined ? Number(b.quoted_total) : undefined,
    sizeBreakdown: b.size_breakdown,
    customizationNotes: b.customization_notes,
    targetDate: b.target_date,
    status: b.status,
    adminNotes: b.admin_notes,
    createdAt: b.created_at.slice(0, 10),
  };
}

export const bulkInquirySyncService = {
  async list(): Promise<BulkOrderInquiry[] | null> {
    if (!isApiEnabled()) return null;
    const data = await apiRequest<{ results: ApiBulkOrderInquiry[] } | ApiBulkOrderInquiry[]>(
      '/orders/bulk-inquiries/'
    );
    const list = Array.isArray(data) ? data : data.results;
    return list.map(mapApiBulkInquiry);
  },

  async submit(input: {
    organizationName: string;
    contactName: string;
    contactEmail: string;
    contactPhone: string;
    city: string;
    productCategory: string;
    quantity: number;
    unitPriceEstimate: number;
    sizeBreakdown: string;
    customizationNotes: string;
    targetDate: string;
  }): Promise<BulkOrderInquiry | null> {
    if (!isApiEnabled()) return null;
    const data = await apiRequest<ApiBulkOrderInquiry>('/orders/bulk-inquiries/', {
      method: 'POST',
      auth: false,
      body: {
        organization_name: input.organizationName,
        contact_name: input.contactName,
        contact_email: input.contactEmail,
        contact_phone: input.contactPhone,
        city: input.city,
        product_category: input.productCategory,
        quantity: input.quantity,
        unit_price_estimate: input.unitPriceEstimate.toFixed(2),
        size_breakdown: input.sizeBreakdown,
        customization_notes: input.customizationNotes,
        target_date: input.targetDate,
      },
    });
    return mapApiBulkInquiry(data);
  },

  async update(
    id: string,
    patch: { status?: BulkOrderStatus; quotedTotal?: number | null; adminNotes?: string }
  ): Promise<BulkOrderInquiry | null> {
    if (!isApiEnabled() || !/^\d+$/.test(id)) return null;
    const body: Record<string, unknown> = {};
    if (patch.status !== undefined) body.status = patch.status;
    if (patch.adminNotes !== undefined) body.admin_notes = patch.adminNotes;
    if (patch.quotedTotal !== undefined) {
      body.quoted_total = patch.quotedTotal === null ? null : patch.quotedTotal.toFixed(2);
    }
    const data = await apiRequest<ApiBulkOrderInquiry>(`/orders/bulk-inquiries/${id}/`, {
      method: 'PATCH',
      body,
    });
    return mapApiBulkInquiry(data);
  },

  async remove(id: string): Promise<boolean> {
    if (!isApiEnabled() || !/^\d+$/.test(id)) return false;
    await apiRequest(`/orders/bulk-inquiries/${id}/`, { method: 'DELETE' });
    return true;
  },
};


