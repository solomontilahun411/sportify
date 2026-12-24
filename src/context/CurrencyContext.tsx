import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  convertPrice as convertPriceHelper,
  formatPrice as formatPriceHelper,
  isCurrencyCode,
  type CurrencyCode,
} from '../utils/orderAndCurrency';

const STORAGE_KEY = 'sportify_currency';

interface CurrencyContextValue {
  currency: CurrencyCode;
  setCurrency: (next: CurrencyCode) => void;
  formatPrice: (amountUsd: number, options?: { compact?: boolean }) => string;
  convertPrice: (amountUsd: number) => number;
}

const CurrencyContext = createContext<CurrencyContextValue | null>(null);

export const CurrencyProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currency, setCurrencyState] = useState<CurrencyCode>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved && isCurrencyCode(saved)) return saved;
    } catch {
      // ignore storage errors
    }
    return 'USD';
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, currency);
    } catch {
      // ignore storage errors
    }
  }, [currency]);

  const setCurrency = useCallback((next: CurrencyCode) => {
    setCurrencyState(next);
  }, []);

  const formatPrice = useCallback(
    (amountUsd: number, options?: { compact?: boolean }) =>
      formatPriceHelper(amountUsd, currency, options),
    [currency]
  );

  const convertPrice = useCallback(
    (amountUsd: number) => convertPriceHelper(amountUsd, currency),
    [currency]
  );

  const value = useMemo(
    () => ({ currency, setCurrency, formatPrice, convertPrice }),
    [currency, setCurrency, formatPrice, convertPrice]
  );

  return <CurrencyContext.Provider value={value}>{children}</CurrencyContext.Provider>;
};

export function useCurrency(): CurrencyContextValue {
  const ctx = useContext(CurrencyContext);
  if (!ctx) {
    throw new Error('useCurrency must be used within a CurrencyProvider');
  }
  return ctx;
}
