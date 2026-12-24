import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, GitCompareArrows, Heart } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useCompare } from '../context/CompareContext';
import { useCurrency } from '../context/CurrencyContext';
import { useLanguage } from '../context/LanguageContext';
import type { Product } from '../types/store';
import { saveRecentlyViewedId } from '../utils/adidasStorefront';
import { getProductImageForColorIndex } from '../utils/bagAndSeoLogic';
import { QuickViewModal } from './QuickViewModal';
import { SafeImage } from './SafeImage';

interface ProductCardProps {
  product: Product;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product }) => {
  const { addToCart } = useCart();
  const { formatPrice } = useCurrency();
  const { isWishlisted, toggleWishlist } = useAuth();
  const { isCompared, toggleCompare } = useCompare();
  const { t } = useLanguage();
  const [quickViewOpen, setQuickViewOpen] = useState(false);
  const [activeColorIdx, setActiveColorIdx] = useState(0);
  const wishlisted = isWishlisted(product.id);
  const compared = isCompared(product.id);

  const activeColor = product.colors[activeColorIdx] ?? product.colors[0];
  const displayImage = getProductImageForColorIndex(product.images, activeColorIdx);

  const handleQuickAdd = (e: React.MouseEvent, chosenSize?: string) => {
    e.preventDefault();
    e.stopPropagation();
    addToCart(product, {
      size: chosenSize ?? product.sizes[0] ?? 'One Size',
      color: activeColor?.name ?? 'Default',
      quantity: 1,
      openDrawer: Boolean(chosenSize),
    });
  };

  const handleWishlist = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    toggleWishlist(product.id, product.name);
  };

  const handleQuickView = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    saveRecentlyViewedId(product.id, 6);
    setQuickViewOpen(true);
  };

  const handleCompare = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    toggleCompare(product.id, product.name);
  };

  const quickSizes = product.sizes.slice(0, 5);

  return (
    <>
      <article className="group flex flex-col h-full bg-white transition-transform duration-200 hover:-translate-y-0.5">
        <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#F5F5F5]">
          <Link to={`/product/${product.slug}`} className="block h-full w-full">
            <SafeImage
              src={displayImage}
              alt={`${product.name}${activeColor ? ` in ${activeColor.name}` : ''}`}
              className="h-full w-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-[1.04]"
            />
          </Link>

          {/* Top-right action icons: Quick View + Wishlist */}
          <div className="absolute top-3 right-3 flex flex-col gap-1.5 z-10">
            <button
              type="button"
              onClick={handleWishlist}
              aria-label={
                wishlisted
                  ? `Remove ${product.name} from wishlist`
                  : `Save ${product.name} to wishlist`
              }
              className="flex h-9 w-9 items-center justify-center bg-white/95 text-[#111111] transition-colors hover:bg-black hover:text-white cursor-pointer"
            >
              <Heart className={`h-4 w-4 ${wishlisted ? 'fill-current' : ''}`} />
            </button>
            <button
              type="button"
              onClick={handleQuickView}
              aria-label={`Quick view ${product.name}`}
              className="flex h-9 w-9 items-center justify-center bg-white/95 text-[#111111] transition-colors hover:bg-black hover:text-white cursor-pointer"
            >
              <Eye className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={handleCompare}
              aria-pressed={compared}
              aria-label={
                compared
                  ? `Remove ${product.name} from compare`
                  : `Add ${product.name} to compare`
              }
              className={`flex h-9 w-9 items-center justify-center transition-colors cursor-pointer ${
                compared
                  ? 'bg-black text-white'
                  : 'bg-white/95 text-[#111111] hover:bg-black hover:text-white'
              }`}
            >
              <GitCompareArrows className="h-4 w-4" />
            </button>
          </div>

          {/* Single quiet sale text indicator */}
          {product.discountPercent && product.discountPercent > 0 ? (
            <span className="absolute top-3 left-3 bg-white px-2 py-0.5 text-[11px] font-semibold tracking-wide text-[#111111] tabular-nums">
              -{product.discountPercent}%
            </span>
          ) : product.isNew ? (
            <span className="absolute top-3 left-3 bg-black px-2 py-0.5 text-[11px] font-semibold tracking-wide text-white">
              New
            </span>
          ) : null}

          {/* adidas-style Hover Quick Size Picker (desktop) */}
          {product.stock > 0 && quickSizes.length > 0 && (
            <div
              className="hidden md:block absolute inset-x-0 bottom-0 bg-white/96 backdrop-blur-[2px] border-t border-[#E5E5E5] p-2.5 opacity-0 translate-y-2 transition-all duration-200 group-hover:opacity-100 group-hover:translate-y-0 group-focus-within:opacity-100 group-focus-within:translate-y-0"
              aria-label={`Quick add size for ${product.name}`}
            >
              <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#555555] mb-1.5">
                {t('card.quickAddSize')}
              </p>
              <div className="flex flex-wrap gap-1">
                {quickSizes.map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={(e) => handleQuickAdd(e, sz)}
                    aria-label={`Add ${product.name} size ${sz} to bag`}
                    className="flex-1 min-w-[42px] h-7 border border-[#D4D4D4] bg-white px-1 text-[10px] font-bold text-black hover:bg-black hover:text-white hover:border-black transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {sz}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="flex flex-1 flex-col pt-3.5 pb-1">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-baseline gap-2 tabular-nums">
              <span className="text-[15px] font-semibold text-[#111111]">
                {formatPrice(product.price, { compact: true })}
              </span>
              {product.originalPrice && product.originalPrice > product.price && (
                <span className="text-xs text-[#767677] line-through">
                  {formatPrice(product.originalPrice, { compact: true })}
                </span>
              )}
            </div>

            {/* Interactive Color Swatches */}
            <div
              className="flex items-center gap-1.5"
              role="group"
              aria-label={`Choose color for ${product.name}`}
            >
              {product.colors.map((color, idx) => {
                const selected = idx === activeColorIdx;
                return (
                  <button
                    key={color.name}
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setActiveColorIdx(idx);
                    }}
                    title={color.name}
                    aria-label={`Select color ${color.name}`}
                    aria-pressed={selected}
                    className={`h-4 w-4 border transition-transform cursor-pointer ${
                      selected
                        ? 'border-black ring-1 ring-black ring-offset-1 scale-105'
                        : 'border-black/25 hover:border-black'
                    }`}
                    style={{ backgroundColor: color.hex }}
                  />
                );
              })}
            </div>
          </div>

          <Link
            to={`/product/${product.slug}`}
            className="mt-1.5 text-[15px] font-semibold text-[#111111] leading-snug hover:underline underline-offset-4 line-clamp-1"
          >
            {product.name}
          </Link>

          <p className="mt-0.5 text-[13px] text-[#666666] leading-normal truncate">
            {product.categoryLabel} · {activeColor?.name ?? product.sportLabel}
          </p>

          <div className="mt-auto pt-3 flex gap-2">
            <button
              type="button"
              disabled={product.stock === 0}
              onClick={(e) => handleQuickAdd(e)}
              className="flex-1 border border-[#111111] bg-white py-2 text-xs font-semibold tracking-wide text-[#111111] transition-colors hover:bg-[#111111] hover:text-white disabled:opacity-45 cursor-pointer whitespace-nowrap"
            >
              {product.stock === 0 ? t('card.outOfStock') : t('card.addToBag')}
            </button>
            <button
              type="button"
              onClick={handleQuickView}
              className="border border-[#D4D4D4] bg-white px-3 py-2 text-xs font-semibold text-[#111111] transition-colors hover:border-[#111111] cursor-pointer whitespace-nowrap"
            >
              {t('card.quickView')}
            </button>
          </div>
        </div>
      </article>

      {quickViewOpen && (
        <QuickViewModal product={product} onClose={() => setQuickViewOpen(false)} />
      )}
    </>
  );
};
