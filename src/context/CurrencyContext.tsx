import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { isApiEnabled } from '../services/api';
import { storeSettingsSyncService } from '../services/syncServices';
import {
  convertPrice as convertPriceHelper,
  formatPrice as formatPriceHelper,
  isCurrencyCode,
  type CurrencyCode,
} from '../utils/orderAndCurrency';
import {
  loadStoreSettings,
  saveStoreSettings,
  STORE_SETTINGS_EVENT,
  type StoreSettings,
} from '../utils/storeSettingsAndNewsletter';

const STORAGE_KEY = 'sportify_currency';

interface CurrencyContextValue {
  currency: CurrencyCode;
  setCurrency: (next: CurrencyCode) => void;
  storeSettings: StoreSettings;
  updateStoreSettings: (next: StoreSettings) => void;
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

  const [storeSettings, setStoreSettings] = useState<StoreSettings>(() => loadStoreSettings());

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, currency);
    } catch {
      // ignore storage errors
    }
  }, [currency]);

  useEffect(() => {
    const onSettingsUpdated = (event: Event) => {
      const detail = (event as CustomEvent<StoreSettings>).detail;
      if (detail) {
        setStoreSettings(detail);
      } else {
        setStoreSettings(loadStoreSettings());
      }
    };
    window.addEventListener(STORE_SETTINGS_EVENT, onSettingsUpdated);
    return () => window.removeEventListener(STORE_SETTINGS_EVENT, onSettingsUpdated);
  }, []);

  useEffect(() => {
    if (!isApiEnabled()) return;
    let active = true;
    storeSettingsSyncService
      .get()
      .then((remote) => {
        if (!active || !remote) return;
        const saved = saveStoreSettings(remote);
        setStoreSettings(saved);
      })
      .catch(() => {
        // Keep cached/default store settings if backend is unavailable
      });
    return () => {
      active = false;
    };
  }, []);

  const setCurrency = useCallback((next: CurrencyCode) => {
    setCurrencyState(next);
  }, []);

  const updateStoreSettings = useCallback((next: StoreSettings) => {
    const saved = saveStoreSettings(next);
    setStoreSettings(saved);
  }, []);

  const activeRateOverride = useMemo(() => {
    if (currency === 'ETB') return storeSettings.usdToEtbRate;
    if (currency === 'EUR') return storeSettings.usdToEurRate;
    return undefined;
  }, [currency, storeSettings.usdToEtbRate, storeSettings.usdToEurRate]);

  const formatPrice = useCallback(
    (amountUsd: number, options?: { compact?: boolean }) =>
      formatPriceHelper(amountUsd, currency, {
        ...options,
        rateOverride: activeRateOverride,
      }),
    [activeRateOverride, currency]
  );

  const convertPrice = useCallback(
    (amountUsd: number) => convertPriceHelper(amountUsd, currency, activeRateOverride),
    [activeRateOverride, currency]
  );

  const value = useMemo(
    () => ({
      currency,
      setCurrency,
      storeSettings,
      updateStoreSettings,
      formatPrice,
      convertPrice,
    }),
    [currency, setCurrency, storeSettings, updateStoreSettings, formatPrice, convertPrice]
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
