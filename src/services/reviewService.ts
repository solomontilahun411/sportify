import type { Review } from '../types/store';
import { apiRequest } from './api';

interface ApiReview {
  id: number;
  product: number;
  author_name: string;
  rating: number;
  title: string;
  comment: string;
  verified_purchase: boolean;
  created_at: string;
}

function mapApiReview(r: ApiReview): Review {
  return {
    id: String(r.id),
    productId: String(r.product),
    authorName: r.author_name || 'Verified Athlete',
    rating: r.rating,
    title: r.title,
    comment: r.comment,
    verified: r.verified_purchase,
    createdAt: r.created_at.slice(0, 10),
  };
}

export const reviewService = {
  async listByProduct(productId: string): Promise<Review[]> {
    const data = await apiRequest<{ results: ApiReview[] } | ApiReview[]>(
      `/reviews/?product=${encodeURIComponent(productId)}`,
      { auth: false }
    );
    const list = Array.isArray(data) ? data : data.results;
    return list.map(mapApiReview);
  },

  async create(payload: {
    productId: string;
    rating: number;
    title: string;
    comment: string;
  }): Promise<Review> {
    const data = await apiRequest<ApiReview>('/reviews/', {
      method: 'POST',
      body: {
        product: Number(payload.productId),
        rating: payload.rating,
        title: payload.title,
        comment: payload.comment,
      },
    });
    return mapApiReview(data);
  },
};
