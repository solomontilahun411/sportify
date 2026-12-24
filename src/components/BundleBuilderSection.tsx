import React, { useMemo, useState } from 'react';
import { ArrowRight, Check, Package, X } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useCurrency } from '../context/CurrencyContext';
import { useLanguage } from '../context/LanguageContext';
import type { Product } from '../types/store';
import {
  BUNDLE_COUPON_CODE,
  BUNDLE_DISCOUNT_PERCENT,
  BUNDLE_MIN_ITEMS,
  BUNDLE_SLOTS,
  type BundleSlotId,
  computeBundleSummary,
  getProductsForBundleSlot,
} from '../utils/bundleAndCountdown';
import { SafeImage } from './SafeImage';

interface BundleBuilderSectionProps {
  products: Product[];
}

interface SlotSelection {
  product: Product;
  size: string;
}

export const BundleBuilderSection: React.FC<BundleBuilderSectionProps> = ({ products }) => {
  const { addBundleToCart } = useCart();
  const { formatPrice } = useCurrency();
  const { t } = useLanguage();

  const [selections, setSelections] = useState<Partial<Record<BundleSlotId, SlotSelection>>>({});

  const slotProducts = useMemo(
    () => ({
      footwear: getProductsForBundleSlot(products, 'footwear', 4),
      apparel: getProductsForBundleSlot(products, 'apparel', 4),
      gear: getProductsForBundleSlot(products, 'gear', 4),
    }),
    [products]
  );

  const selectedList = useMemo(
    () =>
      BUNDLE_SLOTS.map((slot) => selections[slot.id])
        .filter((entry): entry is SlotSelection => Boolean(entry)),
    [selections]
  );

  const summary = useMemo(
    () => computeBundleSummary(selectedList.map((entry) => entry.product)),
    [selectedList]
  );

  const toggleProduct = (slotId: BundleSlotId, product: Product) => {
    setSelections((prev) => {
      if (prev[slotId]?.product.id === product.id) {
        const next = { ...prev };
        delete next[slotId];
        return next;
      }
      return {
        ...prev,
        [slotId]: {
          product,
          size: product.sizes[0] ?? 'One Size',
        },
      };
    });
  };

  const updateSlotSize = (slotId: BundleSlotId, size: string) => {
    setSelections((prev) => {
      const current = prev[slotId];
      if (!current) return prev;
      return {
        ...prev,
        [slotId]: { ...current, size },
      };
    });
  };

  const clearSlot = (slotId: BundleSlotId) => {
    setSelections((prev) => {
      const next = { ...prev };
      delete next[slotId];
      return next;
    });
  };

  const handleAddKit = () => {
    if (!summary.unlocked) return;
    addBundleToCart(
      selectedList.map((entry) => ({
        product: entry.product,
        size: entry.size,
        color: entry.product.colors[0]?.name ?? 'Default',
      }))
    );
    setSelections({});
  };

  const progressPercent = Math.min(100, Math.round((summary.itemCount / BUNDLE_MIN_ITEMS) * 100));

  return (
    <section
      id="bundle-builder"
      className="mx-auto max-w-[1440px] border-t border-[#EFEFEF] px-4 py-14 sm:px-6 lg:px-10 scroll-mt-24"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between mb-8">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#467867]">
            Bundle &amp; Save {BUNDLE_DISCOUNT_PERCENT}%
          </p>
          <h2 className="mt-1 font-display text-3xl sm:text-4xl font-extrabold uppercase tracking-tight text-black">
            {t('bundle.heading')}
          </h2>
          <p className="mt-1 text-sm text-[#555555] max-w-xl">
            Combine any 2 or 3 pieces across Footwear, Apparel, and Gear to unlock {BUNDLE_DISCOUNT_PERCENT}% off automatically with code{' '}
            <strong className="text-black">{BUNDLE_COUPON_CODE}</strong>.
          </p>
        </div>
        {summary.itemCount > 0 && (
          <button
            type="button"
            onClick={() => setSelections({})}
            className="self-start sm:self-auto text-xs font-bold uppercase tracking-[0.1em] text-[#555555] underline underline-offset-4 hover:text-black cursor-pointer"
          >
            {t('bundle.clearKit')}
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1.6fr_0.9fr] items-start">
        <div className="space-y-8">
          {BUNDLE_SLOTS.map((slot) => {
            const options = slotProducts[slot.id];
            const selected = selections[slot.id];
            if (options.length === 0) return null;

            return (
              <div key={slot.id} className="space-y-3">
                <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#E5E5E5] pb-2">
                  <div className="flex flex-wrap items-baseline gap-2.5">
                    <h3 className="font-display text-xl font-bold uppercase tracking-wide text-black">
                      {slot.label}
                    </h3>
                    <span className="text-xs text-[#666666]">{slot.subtitle}</span>
                  </div>
                  {selected && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#467867]">
                      <Check className="h-3.5 w-3.5" /> Selected
                    </span>
                  )}
                </div>

                <div
                  className={`grid grid-cols-2 gap-3 ${
                    options.length === 3 ? 'sm:grid-cols-3' : 'sm:grid-cols-4'
                  }`}
                >
                  {options.map((product) => {
                    const isSelected = selected?.product.id === product.id;
                    return (
                      <button
                        key={product.id}
                        type="button"
                        onClick={() => toggleProduct(slot.id, product)}
                        aria-pressed={isSelected}
                        className={`group flex flex-col text-left border bg-white transition-colors cursor-pointer ${
                          isSelected
                            ? 'border-black ring-1 ring-black'
                            : 'border-[#E5E5E5] hover:border-black'
                        }`}
                      >
                        <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#F5F5F5]">
                          <SafeImage
                            src={product.images[0]}
                            alt={product.name}
                            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                          />
                          {isSelected && (
                            <span
                              aria-hidden="true"
                              className="absolute top-2 right-2 flex h-6 w-6 items-center justify-center bg-black text-white"
                            >
                              <Check className="h-3.5 w-3.5" />
                            </span>
                          )}
                        </div>
                        <div className="flex flex-1 flex-col p-2.5">
                          <p className="text-xs font-semibold text-black line-clamp-1">
                            {product.name}
                          </p>
                          <p className="mt-1 text-xs font-bold text-[#333333] tabular-nums">
                            {formatPrice(product.price, { compact: true })}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {selected && selected.product.sizes.length > 1 && (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#555555]">
                      Size for {selected.product.name}:
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {selected.product.sizes.map((size) => (
                        <button
                          key={size}
                          type="button"
                          onClick={() => updateSlotSize(slot.id, size)}
                          className={`h-8 min-w-[40px] border px-2.5 text-[11px] font-bold transition-colors cursor-pointer ${
                            selected.size === size
                              ? 'border-black bg-black text-white'
                              : 'border-[#D4D4D4] bg-white text-black hover:border-black'
                          }`}
                        >
                          {size}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <aside className="border border-[#E5E5E5] bg-[#F5F5F5] p-6 lg:sticky lg:top-28 space-y-5">
          <div className="flex items-center justify-between border-b border-[#DCDCDC] pb-3">
            <h3 className="flex items-center gap-2 font-display text-2xl font-bold uppercase text-black">
              <Package className="h-5 w-5" /> {t('bundle.yourKit')}
            </h3>
            <span className="text-xs font-bold uppercase tracking-wider text-[#555555] tabular-nums">
              {summary.itemCount} / 3 items
            </span>
          </div>

          <div>
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-medium text-black">
                {summary.unlocked
                  ? `${BUNDLE_DISCOUNT_PERCENT}% bundle discount unlocked`
                  : `Add ${summary.itemsNeeded} more ${summary.itemsNeeded === 1 ? 'item' : 'items'} to unlock ${BUNDLE_DISCOUNT_PERCENT}% off`}
              </span>
              <span className="font-bold text-[#467867] tabular-nums">
                {summary.unlocked ? `-${BUNDLE_DISCOUNT_PERCENT}%` : `${progressPercent}%`}
              </span>
            </div>
            <div className="mt-2 h-1.5 w-full bg-[#DCDCDC] overflow-hidden">
              <div
                className={`h-full transition-all duration-300 ${
                  summary.unlocked ? 'bg-[#467867]' : 'bg-black'
                }`}
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>

          {selectedList.length === 0 ? (
            <p className="py-6 text-center text-xs text-[#666666]">
              Choose items from Footwear, Apparel, or Gear to assemble your custom kit.
            </p>
          ) : (
            <ul className="divide-y divide-[#E0E0E0]">
              {BUNDLE_SLOTS.map((slot) => {
                const entry = selections[slot.id];
                if (!entry) return null;
                return (
                  <li key={slot.id} className="flex items-center gap-3 py-3">
                    <div className="h-12 w-14 shrink-0 bg-white overflow-hidden">
                      <SafeImage
                        src={entry.product.images[0]}
                        alt={entry.product.name}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-black truncate">
                        {entry.product.name}
                      </p>
                      <p className="text-[11px] text-[#666666]">
                        {entry.size} · {formatPrice(entry.product.price, { compact: true })}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => clearSlot(slot.id)}
                      aria-label={`Remove ${entry.product.name} from kit`}
                      className="flex h-8 w-8 items-center justify-center text-[#666666] hover:text-black cursor-pointer"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}

          <div className="space-y-2 border-t border-[#DCDCDC] pt-4 text-sm tabular-nums">
            <div className="flex justify-between text-[#555555]">
              <span>{t('bundle.subtotal')}</span>
              <span>{formatPrice(summary.subtotal)}</span>
            </div>
            {summary.unlocked && (
              <div className="flex justify-between text-[#467867] font-semibold">
                <span>
                  {t('bundle.savings')} ({BUNDLE_DISCOUNT_PERCENT}%)
                </span>
                <span>-{formatPrice(summary.discountAmount)}</span>
              </div>
            )}
            <div className="flex justify-between border-t border-[#DCDCDC] pt-2.5 text-lg font-bold text-black">
              <span>{t('bundle.total')}</span>
              <span>{formatPrice(summary.total)}</span>
            </div>
          </div>

          <button
            type="button"
            disabled={!summary.unlocked}
            onClick={handleAddKit}
            className="flex h-12 w-full items-center justify-between bg-black px-5 text-xs font-bold uppercase tracking-[0.14em] text-white transition-colors hover:bg-neutral-800 disabled:bg-[#BDBDBD] disabled:cursor-not-allowed cursor-pointer"
          >
            <span>
              {summary.unlocked ? t('bundle.addKit') : t('bundle.selectTwo')}
            </span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </aside>
      </div>
    </section>
  );
};
