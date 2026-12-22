import type { Coupon } from '../types/store';
import { type ApiCouponRecord, mapApiCoupon } from '../utils/apiMappers';
import { apiRequest } from './api';

interface PaginatedResponse<T> {
  results: T[];
}

export interface CouponValidationResponse {
  valid: boolean;
  code?: string;
  discount_type?: 'percent' | 'fixed' | 'shipping';
  value?: string;
  min_subtotal?: string;
  detail?: string;
}

export const couponService = {
  async list(): Promise<{ coupons: Coupon[]; records: ApiCouponRecord[] }> {
    const data = await apiRequest<PaginatedResponse<ApiCouponRecord> | ApiCouponRecord[]>('/coupons/');
    const records = Array.isArray(data) ? data : data.results;
    return {
      coupons: records.map(mapApiCoupon),
      records,
    };
  },

  async create(coupon: Coupon): Promise<ApiCouponRecord> {
    return apiRequest<ApiCouponRecord>('/coupons/', {
      method: 'POST',
      body: {
        code: coupon.code.trim().toUpperCase(),
        discount_type: coupon.type,
        value: coupon.type === 'shipping' ? '0.00' : String(coupon.value),
        min_subtotal: String(coupon.minSubtotal),
        active: coupon.active !== false,
      },
    });
  },

  async update(
    id: number,
    updates: Partial<{ active: boolean; value: number; min_subtotal: number }>
  ): Promise<ApiCouponRecord> {
    return apiRequest<ApiCouponRecord>(`/coupons/${id}/`, {
      method: 'PATCH',
      body: updates,
    });
  },

  async remove(id: number): Promise<void> {
    await apiRequest(`/coupons/${id}/`, { method: 'DELETE' });
  },

  async validate(code: string, subtotal: number): Promise<CouponValidationResponse> {
    return apiRequest<CouponValidationResponse>('/coupons/validate/', {
      method: 'POST',
      auth: false,
      body: { code: code.trim().toUpperCase(), subtotal: subtotal.toFixed(2) },
    });
  },
};
