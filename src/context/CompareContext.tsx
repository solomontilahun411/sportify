import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { Product } from '../types/store';
import {
  MAX_COMPARE_ITEMS,
  sanitizeCompareIds,
  toggleCompareId,
} from '../utils/compareAndI18n';
import { useLanguage } from './LanguageContext';
import { useStore } from './StoreContext';

interface CompareContextValue {
  compareIds: string[];
  compareProducts: Product[];
  isCompared: (productId: string) => boolean;
  toggleCompare: (productId: string, productName?: string) => void;
  removeFromCompare: (productId: string) => void;
  clearCompare: () => void;
  maxItems: number;
}

const CompareContext = createContext<CompareContextValue | undefined>(undefined);
const STORAGE_KEY = 'sportify_compare_v1';

function loadInitialCompare(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? sanitizeCompareIds(JSON.parse(raw), MAX_COMPARE_ITEMS) : [];
  } catch {
    return [];
  }
}

export const CompareProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { products, addToast } = useStore();
  const { t } = useLanguage();
  const [compareIds, setCompareIds] = useState<string[]>(loadInitialCompare);
  const compareIdsRef = useRef<string[]>(compareIds);
  compareIdsRef.current = compareIds;

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(compareIds));
    } catch {
      // ignore storage errors
    }
  }, [compareIds]);

  const compareProducts = useMemo(() => {
    const byId = new Map(products.map((p) => [p.id, p]));
    return compareIds
      .map((id) => byId.get(id))
      .filter((p): p is Product => Boolean(p));
  }, [compareIds, products]);

  const isCompared = useCallback(
    (productId: string) => compareIds.includes(productId),
    [compareIds]
  );

  const toggleCompare = useCallback(
    (productId: string, productName?: string) => {
      const res = toggleCompareId(compareIdsRef.current, productId, MAX_COMPARE_ITEMS);
      if (res.action !== 'limit_reached') {
        compareIdsRef.current = res.ids;
        setCompareIds(res.ids);
      }
      if (res.action === 'added') {
        addToast(
          productName ? `${productName} — ${t('compare.addedToast')}` : t('compare.addedToast'),
          'success'
        );
      } else if (res.action === 'removed') {
        addToast(
          productName ? `${productName} — ${t('compare.removedToast')}` : t('compare.removedToast'),
          'info'
        );
      } else {
        addToast(t('compare.limitToast'), 'info');
      }
    },
    [addToast, t]
  );

  const removeFromCompare = useCallback((productId: string) => {
    const next = compareIdsRef.current.filter((id) => id !== productId);
    compareIdsRef.current = next;
    setCompareIds(next);
  }, []);

  const clearCompare = useCallback(() => {
    compareIdsRef.current = [];
    setCompareIds([]);
  }, []);

  const value = useMemo(
    () => ({
      compareIds,
      compareProducts,
      isCompared,
      toggleCompare,
      removeFromCompare,
      clearCompare,
      maxItems: MAX_COMPARE_ITEMS,
    }),
    [compareIds, compareProducts, isCompared, toggleCompare, removeFromCompare, clearCompare]
  );

  return <CompareContext.Provider value={value}>{children}</CompareContext.Provider>;
};

export function useCompare(): CompareContextValue {
  const ctx = useContext(CompareContext);
  if (!ctx) {
    throw new Error('useCompare must be used within a CompareProvider');
  }
  return ctx;
}
