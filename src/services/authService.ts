import type { Address, User } from '../types/store';
import { apiRequest, clearTokens, setTokens } from './api';

interface ApiAddress {
  id: number;
  label: string;
  full_name: string;
  street: string;
  city: string;
  state: string;
  postal_code: string;
  country: string;
  phone: string;
  is_default: boolean;
}

interface ApiUser {
  id: number;
  email: string;
  username: string;
  first_name: string;
  last_name: string;
  phone: string;
  role: 'customer' | 'admin';
  profile?: { club_points?: number };
  addresses?: ApiAddress[];
}

export function mapApiAddress(addr: ApiAddress): Address {
  return {
    id: String(addr.id),
    label: addr.label,
    fullName: addr.full_name,
    street: addr.street,
    city: addr.city,
    state: addr.state,
    postalCode: addr.postal_code,
    country: addr.country,
    phone: addr.phone,
    isDefault: addr.is_default,
  };
}

export function mapApiUser(u: ApiUser): User {
  return {
    id: String(u.id),
    firstName: u.first_name || u.username,
    lastName: u.last_name || '',
    email: u.email,
    phone: u.phone || undefined,
    role: u.role,
    memberSince: new Date().toISOString().slice(0, 10),
    clubPoints: u.profile?.club_points ?? 0,
    addresses: (u.addresses ?? []).map(mapApiAddress),
  };
}

export const authService = {
  async login(email: string, password: string): Promise<User> {
    const tokens = await apiRequest<{ access: string; refresh: string }>('/accounts/login/', {
      method: 'POST',
      auth: false,
      body: { email, password },
    });
    setTokens(tokens.access, tokens.refresh);
    return authService.getMe();
  },

  async register(payload: {
    firstName: string;
    lastName: string;
    email: string;
    password: string;
  }): Promise<User> {
    const username = payload.email.split('@')[0].replace(/[^a-zA-Z0-9_]/g, '') + Math.floor(Math.random() * 999);
    await apiRequest('/accounts/register/', {
      method: 'POST',
      auth: false,
      body: {
        email: payload.email,
        username,
        first_name: payload.firstName,
        last_name: payload.lastName,
        password: payload.password,
      },
    });
    return authService.login(payload.email, payload.password);
  },

  async getMe(): Promise<User> {
    const data = await apiRequest<ApiUser>('/accounts/me/');
    return mapApiUser(data);
  },

  async updateMe(updates: { firstName?: string; lastName?: string; phone?: string }): Promise<User> {
    const data = await apiRequest<ApiUser>('/accounts/me/', {
      method: 'PATCH',
      body: {
        first_name: updates.firstName,
        last_name: updates.lastName,
        phone: updates.phone,
      },
    });
    return mapApiUser(data);
  },

  async addAddress(address: Omit<Address, 'id'>): Promise<Address> {
    const data = await apiRequest<ApiAddress>('/accounts/addresses/', {
      method: 'POST',
      body: {
        label: address.label,
        full_name: address.fullName,
        street: address.street,
        city: address.city,
        state: address.state,
        postal_code: address.postalCode,
        country: address.country,
        phone: address.phone,
        is_default: Boolean(address.isDefault),
      },
    });
    return mapApiAddress(data);
  },

  async removeAddress(id: string): Promise<void> {
    await apiRequest(`/accounts/addresses/${id}/`, { method: 'DELETE' });
  },

  requestPasswordReset(email: string): Promise<{ detail: string }> {
    return apiRequest<{ detail: string }>('/accounts/password-reset/', {
      method: 'POST',
      auth: false,
      body: { email },
    });
  },

  confirmPasswordReset(
    uid: string,
    token: string,
    newPassword: string
  ): Promise<{ detail: string }> {
    return apiRequest<{ detail: string }>('/accounts/password-reset/confirm/', {
      method: 'POST',
      auth: false,
      body: { uid, token, new_password: newPassword },
    });
  },

  redeemClubPoints(
    points: number,
    orderAmount: number
  ): Promise<{ redeemed_points: number; discount_amount: string; remaining_points: number }> {
    return apiRequest('/accounts/redeem-points/', {
      method: 'POST',
      body: { points, order_amount: orderAmount.toFixed(2) },
    });
  },

  logout(): void {
    clearTokens();
  },
};
