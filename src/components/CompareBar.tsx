import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowRight, GitCompareArrows, X } from 'lucide-react';
import { useCompare } from '../context/CompareContext';
import { useLanguage } from '../context/LanguageContext';
import { SafeImage } from './SafeImage';

export const CompareBar: React.FC = () => {
  const { compareProducts, removeFromCompare, clearCompare, maxItems } = useCompare();
  const { t } = useLanguage();
  const location = useLocation();

  if (compareProducts.length === 0 || location.pathname === '/compare') {
    return null;
  }

  return (
    <div
      role="region"
      aria-label={t('compare.barLabel')}
      className="fixed bottom-0 inset-x-0 z-30 border-t border-black bg-white shadow-2xl print:hidden"
    >
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6 lg:px-10">
        <div className="flex items-center gap-3 min-w-0">
          <span className="hidden sm:inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-black whitespace-nowrap">
            <GitCompareArrows className="h-4 w-4 text-[#467867]" />
            <span>
              {t('header.compare')} ({compareProducts.length}/{maxItems})
            </span>
          </span>

          <div className="flex items-center gap-2 overflow-x-auto">
            {compareProducts.map((product) => (
              <div
                key={product.id}
                className="relative flex items-center gap-2 border border-[#D4D4D4] bg-[#F5F5F5] pl-1 pr-2 py-1 shrink-0"
              >
                <div className="h-8 w-10 overflow-hidden bg-white shrink-0">
                  <SafeImage
                    src={product.images[0]}
                    alt={product.name}
                    className="h-full w-full object-cover"
                  />
                </div>
                <span className="max-w-[110px] truncate text-xs font-semibold text-black">
                  {product.name}
                </span>
                <button
                  type="button"
                  onClick={() => removeFromCompare(product.id)}
                  aria-label={`${t('compare.remove')} ${product.name}`}
                  className="text-[#666666] hover:text-black cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={clearCompare}
            className="h-9 border border-[#D4D4D4] px-3 text-xs font-semibold uppercase tracking-wider text-[#555555] hover:border-black hover:text-black transition-colors cursor-pointer whitespace-nowrap"
          >
            {t('compare.clear')}
          </button>
          <Link
            to="/compare"
            className="inline-flex h-9 items-center gap-1.5 bg-black px-4 text-xs font-bold uppercase tracking-[0.12em] text-white hover:bg-neutral-800 transition-colors whitespace-nowrap"
          >
            <span>{t('compare.button')}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
};
