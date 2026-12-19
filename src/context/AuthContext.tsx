import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { Address, User } from '../types/store';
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
  register: (payload: {
    firstName: string;
    lastName: string;
    email: string;
    password: string;
  }) => { ok: boolean; message: string };
  logout: () => void;
  updateProfile: (updates: Partial<Pick<User, 'firstName' | 'lastName' | 'phone'>>) => void;
  addAddress: (address: Omit<Address, 'id'>) => void;
  removeAddress: (id: string) => void;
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

  const logout = useCallback(() => {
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
        prev.map((acc) =>
          acc.user.id === currentUserId
            ? { ...acc, user: { ...acc.user, addresses: [newAddress, ...acc.user.addresses] } }
            : acc
        )
      );
      addToast('Address saved');
    },
    [addToast, currentUserId]
  );

  const removeAddress = useCallback(
    (id: string) => {
      if (!currentUserId) return;
      setAccounts((prev) =>
        prev.map((acc) =>
          acc.user.id === currentUserId
            ? {
                ...acc,
                user: { ...acc.user, addresses: acc.user.addresses.filter((a) => a.id !== id) },
              }
            : acc
        )
      );
      addToast('Address removed', 'info');
    },
    [addToast, currentUserId]
  );

  const toggleWishlist = useCallback(
    (productId: string, productName?: string) => {
      setWishlist((prev) => {
        const exists = prev.includes(productId);
        if (exists) {
          addToast(
            productName ? `Removed ${productName} from wishlist` : 'Removed from wishlist',
            'info'
          );
          return prev.filter((id) => id !== productId);
        }
        addToast(productName ? `Saved ${productName} to wishlist` : 'Saved to wishlist');
        return [productId, ...prev];
      });
    },
    [addToast]
  );

  const isWishlisted = useCallback((productId: string) => wishlist.includes(productId), [wishlist]);

  return (
    <AuthContext.Provider
      value={{
        user,
        allUsers,
        wishlist,
        login,
        register,
        logout,
        updateProfile,
        addAddress,
        removeAddress,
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
