import type { Review } from '../types/store';
import { type ApiReviewRecord, mapApiReviewRecord } from '../utils/apiMappers';
import { apiRequest } from './api';

export const reviewService = {
  async listByProduct(productId: string): Promise<Review[]> {
    const data = await apiRequest<{ results: ApiReviewRecord[] } | ApiReviewRecord[]>(
      `/reviews/?product=${encodeURIComponent(productId)}`,
      { auth: false }
    );
    const list = Array.isArray(data) ? data : data.results;
    return list.map(mapApiReviewRecord);
  },

  async listAll(includeHidden = true): Promise<Review[]> {
    const suffix = includeHidden ? '?include_hidden=true' : '';
    const data = await apiRequest<{ results: ApiReviewRecord[] } | ApiReviewRecord[]>(
      `/reviews/${suffix}`
    );
    const list = Array.isArray(data) ? data : data.results;
    return list.map(mapApiReviewRecord);
  },

  async create(payload: {
    productId: string;
    rating: number;
    title: string;
    comment: string;
  }): Promise<Review> {
    const data = await apiRequest<ApiReviewRecord>('/reviews/', {
      method: 'POST',
      body: {
        product: Number(payload.productId),
        rating: payload.rating,
        title: payload.title,
        comment: payload.comment,
      },
    });
    return mapApiReviewRecord(data);
  },

  async updateModeration(
    id: string,
    updates: Partial<{ status: 'approved' | 'hidden'; verified_purchase: boolean }>
  ): Promise<Review> {
    const data = await apiRequest<ApiReviewRecord>(`/reviews/${encodeURIComponent(id)}/`, {
      method: 'PATCH',
      body: updates,
    });
    return mapApiReviewRecord(data);
  },

  async remove(id: string): Promise<void> {
    await apiRequest(`/reviews/${encodeURIComponent(id)}/`, { method: 'DELETE' });
  },
};
