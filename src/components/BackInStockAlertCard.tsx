import React, { useState } from 'react';
import { Bell, Check } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useStore } from '../context/StoreContext';
import type { Product } from '../types/store';
import {
  addStockAlertEntry,
  loadStockAlerts,
  saveStockAlerts,
} from '../utils/adminReportsAndFit';
import { stockAlertSyncService } from '../services/syncServices';

interface BackInStockAlertCardProps {
  product: Product;
  selectedSize: string;
  defaultEmail?: string;
}

export const BackInStockAlertCard: React.FC<BackInStockAlertCardProps> = ({
  product,
  selectedSize,
  defaultEmail = '',
}) => {
  const { t } = useLanguage();
  const { addToast } = useStore();
  const [email, setEmail] = useState(defaultEmail);
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [expanded, setExpanded] = useState(product.stock === 0);

  if (product.stock > 10) return null;

  const isOut = product.stock === 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const existing = loadStockAlerts();
    const res = addStockAlertEntry(existing, {
      productId: product.id,
      productName: product.name,
      productSku: product.sku,
      size: selectedSize,
      email,
    });
    if (!res.ok) {
      setFeedback({
        ok: false,
        message:
          res.reason === 'duplicate'
            ? t('stockAlert.duplicate')
            : t('stockAlert.invalidEmail'),
      });
      return;
    }
    saveStockAlerts(res.entries);
    void stockAlertSyncService
      .subscribe({
        productId: product.id,
        productName: product.name,
        productSku: product.sku,
        size: selectedSize,
        email,
      })
      .catch(() => {
        // local copy retained cleanly when offline or API unreachable
      });
    setFeedback({ ok: true, message: t('stockAlert.subscribed') });
    addToast(`${product.name} (${selectedSize}) — ${t('stockAlert.subscribed')}`, 'success');
    setEmail('');
  };

  if (!isOut && !expanded) {
    return (
      <div className="mt-4">
        <button
          type="button"
          onClick={() => setExpanded(true)}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#444444] hover:text-black underline underline-offset-4 cursor-pointer"
        >
          <Bell className="h-3.5 w-3.5" />
          <span>{t('stockAlert.lowHint')}</span>
        </button>
      </div>
    );
  }

  return (
    <div
      className={`mt-5 border p-4 ${
        isOut ? 'border-black bg-[#F5F5F5]' : 'border-[#D4D4D4] bg-[#FAFAFA]'
      }`}
    >
      <div className="flex items-start gap-2.5">
        <Bell className="h-4 w-4 text-black shrink-0 mt-0.5" />
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold uppercase tracking-wider text-black">
            {t('stockAlert.heading')} ({selectedSize})
          </p>
          <p className="mt-1 text-xs text-[#555555]">{t('stockAlert.sub')}</p>

          <form onSubmit={handleSubmit} className="mt-3 flex flex-col gap-2 sm:flex-row" noValidate>
            <input
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (feedback) setFeedback(null);
              }}
              placeholder={t('stockAlert.emailPlaceholder')}
              aria-label="Email for back-in-stock alert"
              className="h-10 flex-1 border border-[#D4D4D4] bg-white px-3 text-xs text-[#111111] outline-none focus:border-black"
            />
            <button
              type="submit"
              className="h-10 shrink-0 bg-black px-5 text-xs font-bold uppercase tracking-wider text-white hover:bg-neutral-800 transition-colors cursor-pointer whitespace-nowrap"
            >
              {t('stockAlert.submit')}
            </button>
          </form>

          {feedback && (
            <p
              role="status"
              className={`mt-2 flex items-center gap-1.5 text-xs font-medium ${
                feedback.ok ? 'text-[#467867]' : 'text-red-600'
              }`}
            >
              {feedback.ok && <Check className="h-3.5 w-3.5 shrink-0" />}
              <span>{feedback.message}</span>
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
