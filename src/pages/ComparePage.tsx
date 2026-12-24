import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, GitCompareArrows, ShoppingBag, Star, X } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useCompare } from '../context/CompareContext';
import { useCurrency } from '../context/CurrencyContext';
import { useLanguage } from '../context/LanguageContext';
import { SafeImage } from '../components/SafeImage';

export const ComparePage: React.FC = () => {
  const { compareProducts, removeFromCompare, clearCompare, maxItems } = useCompare();
  const { addToCart } = useCart();
  const { formatPrice } = useCurrency();
  const { t } = useLanguage();

  if (compareProducts.length === 0) {
    return (
      <main className="mx-auto max-w-2xl px-6 py-24 text-center">
        <GitCompareArrows className="mx-auto h-10 w-10 text-[#BDBDBD] mb-4" />
        <h1 className="font-display text-4xl font-extrabold uppercase text-black">
          {t('compare.emptyTitle')}
        </h1>
        <p className="mt-2 text-sm text-[#666666]">{t('compare.emptySub')}</p>
        <Link
          to="/catalog"
          className="mt-6 inline-flex h-11 items-center gap-2 bg-black px-6 text-xs font-bold uppercase tracking-[0.12em] text-white hover:bg-neutral-800 transition-colors"
        >
          <span>{t('compare.browseCatalog')}</span>
          <ArrowRight className="h-4 w-4" />
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6 lg:px-10">
      <div className="flex flex-col gap-4 border-b border-[#E5E5E5] pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-[#666666] tabular-nums">
            {compareProducts.length} / {maxItems}
          </p>
          <h1 className="mt-1 font-display text-4xl sm:text-5xl font-extrabold uppercase tracking-tight text-black">
            {t('compare.title')}
          </h1>
          <p className="mt-1 text-sm text-[#555555]">{t('compare.subtitle')}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {compareProducts.length < maxItems && (
            <Link
              to="/catalog"
              className="inline-flex h-10 items-center border border-black px-4 text-xs font-bold uppercase tracking-wider text-black hover:bg-black hover:text-white transition-colors whitespace-nowrap"
            >
              + {t('compare.addMore')}
            </Link>
          )}
          <button
            type="button"
            onClick={clearCompare}
            className="inline-flex h-10 items-center border border-[#D4D4D4] px-4 text-xs font-bold uppercase tracking-wider text-[#555555] hover:border-black hover:text-black transition-colors cursor-pointer whitespace-nowrap"
          >
            {t('compare.clear')}
          </button>
        </div>
      </div>

      <div className="mt-8 overflow-x-auto pb-2">
        <table className="table-fixed border-collapse text-left w-max min-w-full">
          <colgroup>
            <col className="w-[112px] sm:w-[168px]" />
            {compareProducts.map((product) => (
              <col key={product.id} className="w-[232px] sm:w-[290px] lg:w-[320px]" />
            ))}
            {Array.from({ length: Math.max(0, maxItems - compareProducts.length) }).map((_, idx) => (
              <col key={`empty-${idx}`} className="w-[180px] sm:w-[240px] lg:w-[280px]" />
            ))}
          </colgroup>
          <thead>
            <tr className="border-b border-[#E5E5E5] align-top">
              <th className="py-4 pr-3 text-xs font-bold uppercase tracking-wider text-[#666666] sticky left-0 bg-white z-10">
                &nbsp;
              </th>
              {compareProducts.map((product) => (
                <th key={product.id} className="px-2.5 sm:px-3 pb-6 align-top">
                  <div className="relative aspect-[4/3] max-h-[210px] w-full overflow-hidden bg-[#F5F5F5]">
                    <Link to={`/product/${product.slug}`} className="block h-full w-full">
                      <SafeImage
                        src={product.images[0]}
                        alt={product.name}
                        className="h-full w-full object-cover"
                      />
                    </Link>
                    <button
                      type="button"
                      onClick={() => removeFromCompare(product.id)}
                      aria-label={`${t('compare.remove')} ${product.name}`}
                      className="absolute top-2 right-2 flex h-8 w-8 items-center justify-center bg-white text-black hover:bg-black hover:text-white transition-colors cursor-pointer"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                  <Link
                    to={`/product/${product.slug}`}
                    className="mt-3 block text-sm sm:text-base font-bold text-black hover:underline underline-offset-4 line-clamp-1"
                  >
                    {product.name}
                  </Link>
                  <button
                    type="button"
                    disabled={product.stock === 0}
                    onClick={() =>
                      addToCart(product, {
                        size: product.sizes[0] ?? 'One Size',
                        color: product.colors[0]?.name ?? 'Default',
                        quantity: 1,
                        openDrawer: true,
                      })
                    }
                    className="mt-3 inline-flex h-10 w-full items-center justify-center gap-2 bg-black px-3 text-xs font-bold uppercase tracking-wider text-white hover:bg-neutral-800 disabled:opacity-45 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <ShoppingBag className="h-3.5 w-3.5" />
                    <span>{product.stock === 0 ? t('card.outOfStock') : t('card.addToBag')}</span>
                  </button>
                </th>
              ))}
              {Array.from({ length: Math.max(0, maxItems - compareProducts.length) }).map((_, idx) => (
                <th key={`empty-head-${idx}`} className="px-2.5 sm:px-3 pb-6 align-top">
                  <Link
                    to="/catalog"
                    className="flex aspect-[4/3] max-h-[210px] w-full flex-col items-center justify-center gap-2 border border-dashed border-[#D4D4D4] bg-[#FAFAFA] px-4 text-center text-xs font-semibold uppercase tracking-wider text-[#666666] hover:border-black hover:text-black transition-colors"
                  >
                    <GitCompareArrows className="h-5 w-5" />
                    <span>+ {t('compare.addMore')}</span>
                  </Link>
                </th>
              ))}
            </tr>
          </thead>

          <tbody className="divide-y divide-[#EFEFEF] text-sm">
            <tr>
              <th className="py-4 pr-3 text-xs font-bold uppercase tracking-wider text-[#555555] sticky left-0 bg-white">
                {t('compare.price')}
              </th>
              {compareProducts.map((product) => (
                <td key={product.id} className="px-2.5 sm:px-3 py-4 tabular-nums">
                  <span className="text-base font-bold text-black">
                    {formatPrice(product.price, { compact: true })}
                  </span>
                  {product.originalPrice && product.originalPrice > product.price && (
                    <span className="ml-2 text-xs text-[#767677] line-through">
                      {formatPrice(product.originalPrice, { compact: true })}
                    </span>
                  )}
                </td>
              ))}
              {Array.from({ length: Math.max(0, maxItems - compareProducts.length) }).map((_, idx) => (
                <td key={`empty-price-${idx}`} className="px-2.5 sm:px-3 py-4 text-[#BDBDBD]">—</td>
              ))}
            </tr>

            <tr>
              <th className="py-4 pr-3 text-xs font-bold uppercase tracking-wider text-[#555555] sticky left-0 bg-white">
                {t('compare.rating')}
              </th>
              {compareProducts.map((product) => (
                <td key={product.id} className="px-2.5 sm:px-3 py-4 tabular-nums">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-black">
                    <Star className="h-3.5 w-3.5 fill-black text-black" />
                    {product.rating.toFixed(1)}
                    <span className="text-xs font-normal text-[#666666]">
                      ({product.reviewCount})
                    </span>
                  </span>
                </td>
              ))}
              {Array.from({ length: Math.max(0, maxItems - compareProducts.length) }).map((_, idx) => (
                <td key={`empty-rating-${idx}`} className="px-2.5 sm:px-3 py-4 text-[#BDBDBD]">—</td>
              ))}
            </tr>

            <tr>
              <th className="py-4 pr-3 text-xs font-bold uppercase tracking-wider text-[#555555] sticky left-0 bg-white">
                {t('compare.category')}
              </th>
              {compareProducts.map((product) => (
                <td key={product.id} className="px-2.5 sm:px-3 py-4 text-[#222222]">
                  {product.categoryLabel}
                </td>
              ))}
              {Array.from({ length: Math.max(0, maxItems - compareProducts.length) }).map((_, idx) => (
                <td key={`empty-cat-${idx}`} className="px-2.5 sm:px-3 py-4 text-[#BDBDBD]">—</td>
              ))}
            </tr>

            <tr>
              <th className="py-4 pr-3 text-xs font-bold uppercase tracking-wider text-[#555555] sticky left-0 bg-white">
                {t('compare.sport')}
              </th>
              {compareProducts.map((product) => (
                <td key={product.id} className="px-2.5 sm:px-3 py-4 text-[#222222]">
                  {product.sportLabel}
                </td>
              ))}
              {Array.from({ length: Math.max(0, maxItems - compareProducts.length) }).map((_, idx) => (
                <td key={`empty-sport-${idx}`} className="px-2.5 sm:px-3 py-4 text-[#BDBDBD]">—</td>
              ))}
            </tr>

            <tr>
              <th className="py-4 pr-3 text-xs font-bold uppercase tracking-wider text-[#555555] sticky left-0 bg-white">
                {t('compare.stock')}
              </th>
              {compareProducts.map((product) => {
                const label =
                  product.stock === 0
                    ? t('card.outOfStock')
                    : product.stock <= 10
                      ? t('compare.lowStock')
                      : t('compare.inStock');
                return (
                  <td
                    key={product.id}
                    className={`px-2.5 sm:px-3 py-4 font-semibold ${
                      product.stock === 0
                        ? 'text-red-600'
                        : product.stock <= 10
                          ? 'text-amber-700'
                          : 'text-[#467867]'
                    }`}
                  >
                    {label} ({product.stock})
                  </td>
                );
              })}
              {Array.from({ length: Math.max(0, maxItems - compareProducts.length) }).map((_, idx) => (
                <td key={`empty-stock-${idx}`} className="px-2.5 sm:px-3 py-4 text-[#BDBDBD]">—</td>
              ))}
            </tr>

            <tr>
              <th className="py-4 pr-3 text-xs font-bold uppercase tracking-wider text-[#555555] sticky left-0 bg-white">
                {t('compare.colors')}
              </th>
              {compareProducts.map((product) => (
                <td key={product.id} className="px-2.5 sm:px-3 py-4">
                  <div className="flex flex-wrap items-center gap-2">
                    {product.colors.map((c) => (
                      <span key={c.name} className="inline-flex items-center gap-1.5 text-xs text-[#333333]">
                        <span
                          className="h-3.5 w-3.5 border border-black/25 shrink-0"
                          style={{ backgroundColor: c.hex }}
                        />
                        {c.name}
                      </span>
                    ))}
                  </div>
                </td>
              ))}
              {Array.from({ length: Math.max(0, maxItems - compareProducts.length) }).map((_, idx) => (
                <td key={`empty-color-${idx}`} className="px-2.5 sm:px-3 py-4 text-[#BDBDBD]">—</td>
              ))}
            </tr>

            <tr>
              <th className="py-4 pr-3 text-xs font-bold uppercase tracking-wider text-[#555555] sticky left-0 bg-white">
                {t('compare.sizes')}
              </th>
              {compareProducts.map((product) => (
                <td key={product.id} className="px-2.5 sm:px-3 py-4 text-xs text-[#333333] leading-relaxed">
                  {product.sizes.join(' · ')}
                </td>
              ))}
              {Array.from({ length: Math.max(0, maxItems - compareProducts.length) }).map((_, idx) => (
                <td key={`empty-size-${idx}`} className="px-2.5 sm:px-3 py-4 text-[#BDBDBD]">—</td>
              ))}
            </tr>

            <tr>
              <th className="py-4 pr-3 text-xs font-bold uppercase tracking-wider text-[#555555] align-top sticky left-0 bg-white">
                {t('compare.specs')}
              </th>
              {compareProducts.map((product) => (
                <td key={product.id} className="px-2.5 sm:px-3 py-4 align-top">
                  <ul className="space-y-1.5 text-xs text-[#333333] leading-snug">
                    {product.specs.slice(0, 4).map((spec, idx) => (
                      <li key={idx}>— {spec}</li>
                    ))}
                  </ul>
                </td>
              ))}
              {Array.from({ length: Math.max(0, maxItems - compareProducts.length) }).map((_, idx) => (
                <td key={`empty-spec-${idx}`} className="px-2.5 sm:px-3 py-4 text-[#BDBDBD]">—</td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </main>
  );
};
