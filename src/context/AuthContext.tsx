import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { getAccessToken, isApiEnabled } from '../services/api';
import { authService } from '../services/authService';
import { wishlistService } from '../services/wishlistService';
import type { Address, User } from '../types/store';
import { isNumericApiId } from '../utils/apiMappers';
import { useStore } from './StoreContext';

interface StoredAccount {
  user: User;
  password: string;
}

interface AuthContextValue {
  user: User | null;
  allUsers: User[];
  wishlist: string[];
  login: (email: string, password: string) => { ok: boolean; message: string };
  loginAsync: (email: string, password: string) => Promise<{ ok: boolean; message: string }>;
  register: (payload: {
    firstName: string;
    lastName: string;
    email: string;
    password: string;
  }) => { ok: boolean; message: string };
  registerAsync: (payload: {
    firstName: string;
    lastName: string;
    email: string;
    password: string;
  }) => Promise<{ ok: boolean; message: string }>;
  logout: () => void;
  updateProfile: (updates: Partial<Pick<User, 'firstName' | 'lastName' | 'phone'>>) => void;
  addAddress: (address: Omit<Address, 'id'>) => void;
  removeAddress: (id: string) => void;
  setDefaultAddress: (id: string) => void;
  awardClubPoints: (points: number) => void;
  deductClubPoints: (points: number) => void;
  toggleWishlist: (productId: string, productName?: string) => void;
  isWishlisted: (productId: string) => boolean;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const STORAGE_KEYS = {
  accounts: 'sportify_accounts_v1',
  session: 'sportify_session_v1',
  wishlist: 'sportify_wishlist_v1',
};

const DEFAULT_ACCOUNTS: StoredAccount[] = [
  {
    password: 'password123',
    user: {
      id: 'usr-customer-1',
      firstName: 'Alex',
      lastName: 'Mercer',
      email: 'alex.mercer@example.com',
      phone: '+1 503-555-0194',
      role: 'customer',
      memberSince: '2025-04-12',
      clubPoints: 1420,
      addresses: [
        {
          id: 'addr-1',
          label: 'Home',
          fullName: 'Alex Mercer',
          street: '742 Evergreen Terrace',
          city: 'Portland',
          state: 'OR',
          postalCode: '97205',
          country: 'United States',
          phone: '+1 503-555-0194',
          isDefault: true,
        },
      ],
    },
  },
  {
    password: 'admin123',
    user: {
      id: 'usr-admin-1',
      firstName: 'Jordan',
      lastName: 'Hayes',
      email: 'admin@sportify.store',
      phone: '+1 503-555-0100',
      role: 'admin',
      memberSince: '2024-01-01',
      clubPoints: 4850,
      addresses: [],
    },
  },
];

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { addToast } = useStore();
  const [accounts, setAccounts] = useState<StoredAccount[]>(() =>
    loadJson(STORAGE_KEYS.accounts, DEFAULT_ACCOUNTS)
  );
  const [currentUserId, setCurrentUserId] = useState<string | null>(() =>
    loadJson(STORAGE_KEYS.session, null)
  );
  const [wishlist, setWishlist] = useState<string[]>(() =>
    loadJson(STORAGE_KEYS.wishlist, ['prod-01'])
  );
  const [wishlistItemIds, setWishlistItemIds] = useState<Record<string, number>>({});

  // Restore JWT session from Django backend when VITE_API_URL is configured
  useEffect(() => {
    if (!isApiEnabled() || !getAccessToken()) return;
    authService
      .getMe()
      .then((apiUser) => {
        setAccounts((prev) => {
          const exists = prev.some((acc) => acc.user.id === apiUser.id);
          return exists
            ? prev.map((acc) => (acc.user.id === apiUser.id ? { ...acc, user: apiUser } : acc))
            : [{ user: apiUser, password: '' }, ...prev];
        });
        setCurrentUserId(apiUser.id);
        wishlistService
          .list()
          .then(({ items, productIds }) => {
            setWishlist(productIds);
            const map: Record<string, number> = {};
            items.forEach((item) => {
              map[String(item.product)] = item.id;
            });
            setWishlistItemIds(map);
          })
          .catch(() => {
            // keep local wishlist fallback
          });
      })
      .catch(() => {
        authService.logout();
      });
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.accounts, JSON.stringify(accounts));
    } catch {
      // ignore
    }
  }, [accounts]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.session, JSON.stringify(currentUserId));
    } catch {
      // ignore
    }
  }, [currentUserId]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.wishlist, JSON.stringify(wishlist));
    } catch {
      // ignore
    }
  }, [wishlist]);

  const user = accounts.find((acc) => acc.user.id === currentUserId)?.user ?? null;
  const allUsers = accounts.map((acc) => acc.user);

  const login = useCallback(
    (email: string, password: string) => {
      const normalized = email.trim().toLowerCase();
      const match = accounts.find(
        (acc) => acc.user.email.toLowerCase() === normalized && acc.password === password
      );
      if (!match) {
        return { ok: false, message: 'Invalid email or password.' };
      }
      setCurrentUserId(match.user.id);
      addToast(`Signed in as ${match.user.firstName}`);
      return { ok: true, message: 'Signed in successfully.' };
    },
    [accounts, addToast]
  );

  const register = useCallback(
    (payload: { firstName: string; lastName: string; email: string; password: string }) => {
      const normalized = payload.email.trim().toLowerCase();
      if (accounts.some((acc) => acc.user.email.toLowerCase() === normalized)) {
        return { ok: false, message: 'An account with this email already exists.' };
      }
      if (payload.password.length < 6) {
        return { ok: false, message: 'Password must be at least 6 characters.' };
      }
      const newUser: User = {
        id: `usr-${Date.now()}`,
        firstName: payload.firstName.trim(),
        lastName: payload.lastName.trim(),
        email: normalized,
        role: 'customer',
        memberSince: new Date().toISOString().slice(0, 10),
        clubPoints: 250,
        addresses: [],
      };
      setAccounts((prev) => [{ user: newUser, password: payload.password }, ...prev]);
      setCurrentUserId(newUser.id);
      addToast(`Welcome to SPORTIFY Club, ${newUser.firstName}!`);
      return { ok: true, message: 'Account created successfully.' };
    },
    [accounts, addToast]
  );

  const loginAsync = useCallback(
    async (email: string, password: string) => {
      if (!isApiEnabled()) {
        return login(email, password);
      }
      try {
        const apiUser = await authService.login(email.trim(), password);
        setAccounts((prev) => {
          const exists = prev.some((acc) => acc.user.id === apiUser.id);
          return exists
            ? prev.map((acc) => (acc.user.id === apiUser.id ? { ...acc, user: apiUser } : acc))
            : [{ user: apiUser, password: '' }, ...prev];
        });
        setCurrentUserId(apiUser.id);
        addToast(`Signed in as ${apiUser.firstName}`);
        return { ok: true, message: 'Signed in via Django JWT API.' };
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Unable to sign in.';
        return { ok: false, message };
      }
    },
    [addToast, login]
  );

  const registerAsync = useCallback(
    async (payload: { firstName: string; lastName: string; email: string; password: string }) => {
      if (!isApiEnabled()) {
        return register(payload);
      }
      try {
        const apiUser = await authService.register(payload);
        setAccounts((prev) => [{ user: apiUser, password: '' }, ...prev]);
        setCurrentUserId(apiUser.id);
        addToast(`Welcome to SPORTIFY Club, ${apiUser.firstName}!`);
        return { ok: true, message: 'Account created via Django JWT API.' };
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Registration failed.';
        return { ok: false, message };
      }
    },
    [addToast, register]
  );

  const logout = useCallback(() => {
    authService.logout();
    setCurrentUserId(null);
    addToast('You have been signed out', 'info');
  }, [addToast]);

  const updateProfile = useCallback(
    (updates: Partial<Pick<User, 'firstName' | 'lastName' | 'phone'>>) => {
      if (!currentUserId) return;
      setAccounts((prev) =>
        prev.map((acc) =>
          acc.user.id === currentUserId ? { ...acc, user: { ...acc.user, ...updates } } : acc
        )
      );
      addToast('Profile updated');
    },
    [addToast, currentUserId]
  );

  const addAddress = useCallback(
    (address: Omit<Address, 'id'>) => {
      if (!currentUserId) return;
      const newAddress: Address = { ...address, id: `addr-${Date.now()}` };
      setAccounts((prev) =>
        prev.map((acc) => {
          if (acc.user.id !== currentUserId) return acc;
          const shouldBeDefault = Boolean(address.isDefault) || acc.user.addresses.length === 0;
          const existing = shouldBeDefault
            ? acc.user.addresses.map((a) => ({ ...a, isDefault: false }))
            : acc.user.addresses;
          return {
            ...acc,
            user: {
              ...acc.user,
              addresses: [{ ...newAddress, isDefault: shouldBeDefault }, ...existing],
            },
          };
        })
      );
      addToast('Address saved');
    },
    [addToast, currentUserId]
  );

  const removeAddress = useCallback(
    (id: string) => {
      if (!currentUserId) return;
      setAccounts((prev) =>
        prev.map((acc) => {
          if (acc.user.id !== currentUserId) return acc;
          const remaining = acc.user.addresses.filter((a) => a.id !== id);
          if (remaining.length > 0 && !remaining.some((a) => a.isDefault)) {
            remaining[0] = { ...remaining[0], isDefault: true };
          }
          return {
            ...acc,
            user: { ...acc.user, addresses: remaining },
          };
        })
      );
      addToast('Address removed', 'info');
    },
    [addToast, currentUserId]
  );

  const setDefaultAddress = useCallback(
    (id: string) => {
      if (!currentUserId) return;
      setAccounts((prev) =>
        prev.map((acc) =>
          acc.user.id === currentUserId
            ? {
                ...acc,
                user: {
                  ...acc.user,
                  addresses: acc.user.addresses.map((a) => ({ ...a, isDefault: a.id === id })),
                },
              }
            : acc
        )
      );
      addToast('Default shipping address updated');
    },
    [addToast, currentUserId]
  );

  const awardClubPoints = useCallback(
    (points: number) => {
      const safe = Math.max(0, Math.floor(points));
      if (!currentUserId || safe === 0) return;
      setAccounts((prev) =>
        prev.map((acc) =>
          acc.user.id === currentUserId
            ? { ...acc, user: { ...acc.user, clubPoints: acc.user.clubPoints + safe } }
            : acc
        )
      );
    },
    [currentUserId]
  );

  const deductClubPoints = useCallback(
    (points: number) => {
      const safe = Math.max(0, Math.floor(points));
      if (!currentUserId || safe === 0) return;
      setAccounts((prev) =>
        prev.map((acc) =>
          acc.user.id === currentUserId
            ? {
                ...acc,
                user: { ...acc.user, clubPoints: Math.max(0, acc.user.clubPoints - safe) },
              }
            : acc
        )
      );
    },
    [currentUserId]
  );

  const toggleWishlist = useCallback(
    (productId: string, productName?: string) => {
      const exists = wishlist.includes(productId);
      if (exists) {
        const backendItemId = wishlistItemIds[productId];
        if (isApiEnabled() && getAccessToken() && backendItemId) {
          wishlistService
            .remove(backendItemId)
            .then(() => {
              setWishlistItemIds((cur) => {
                const next = { ...cur };
                delete next[productId];
                return next;
              });
            })
            .catch(() => {
              // keep optimistic local state
            });
        }
        setWishlist((prev) => prev.filter((id) => id !== productId));
        addToast(
          productName ? `Removed ${productName} from wishlist` : 'Removed from wishlist',
          'info'
        );
        return;
      }
      if (isApiEnabled() && getAccessToken() && isNumericApiId(productId)) {
        wishlistService
          .add(Number(productId))
          .then((record) => {
            setWishlistItemIds((cur) => ({ ...cur, [productId]: record.id }));
          })
          .catch(() => {
            // keep optimistic local state
          });
      }
      setWishlist((prev) => (prev.includes(productId) ? prev : [productId, ...prev]));
      addToast(productName ? `Saved ${productName} to wishlist` : 'Saved to wishlist');
    },
    [addToast, wishlist, wishlistItemIds]
  );

  const isWishlisted = useCallback((productId: string) => wishlist.includes(productId), [wishlist]);

  return (
    <AuthContext.Provider
      value={{
        user,
        allUsers,
        wishlist,
        login,
        loginAsync,
        register,
        registerAsync,
        logout,
        updateProfile,
        addAddress,
        removeAddress,
        setDefaultAddress,
        awardClubPoints,
        deductClubPoints,
        toggleWishlist,
        isWishlisted,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
