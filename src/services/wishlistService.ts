import { type ApiWishlistRecord, mapApiWishlistProductIds } from '../utils/apiMappers';
import { apiRequest } from './api';

export const wishlistService = {
  async list(): Promise<{ items: ApiWishlistRecord[]; productIds: string[] }> {
    const data = await apiRequest<{ results: ApiWishlistRecord[] } | ApiWishlistRecord[]>('/wishlist/');
    const items = Array.isArray(data) ? data : data.results;
    return { items, productIds: mapApiWishlistProductIds(items) };
  },

  async add(productId: number): Promise<ApiWishlistRecord> {
    return apiRequest<ApiWishlistRecord>('/wishlist/', {
      method: 'POST',
      body: { product: productId },
    });
  },

  async remove(wishlistItemId: number): Promise<void> {
    await apiRequest(`/wishlist/${wishlistItemId}/`, { method: 'DELETE' });
  },
};
