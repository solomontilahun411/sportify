import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, Heart, ShoppingBag } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import type { Product } from '../types/store';
import { QuickViewModal } from './QuickViewModal';
import { SafeImage } from './SafeImage';

interface ProductCardProps {
  product: Product;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product }) => {
  const { addToCart } = useCart();
  const { isWishlisted, toggleWishlist } = useAuth();
  const [quickViewOpen, setQuickViewOpen] = useState(false);
  const wishlisted = isWishlisted(product.id);

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    addToCart(product, {
      size: product.sizes[0] ?? 'One Size',
      color: product.colors[0]?.name ?? 'Default',
      quantity: 1,
      openDrawer: false,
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
    setQuickViewOpen(true);
  };

  return (
    <>
      <article className="group flex flex-col h-full bg-white transition-transform duration-200 hover:-translate-y-0.5">
        <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#F5F5F5]">
          <Link to={`/product/${product.slug}`} className="block h-full w-full">
            <SafeImage
              src={product.images[0]}
              alt={product.name}
              className="h-full w-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-[1.04]"
            />
          </Link>

          {/* Top-right action icons: Quick View + Wishlist */}
          <div className="absolute top-3 right-3 flex flex-col gap-1.5">
            <button
              type="button"
              onClick={handleWishlist}
              aria-label={wishlisted ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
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
          </div>

          {/* Single quiet sale text indicator */}
          {product.discountPercent && product.discountPercent > 0 ? (
            <span className="absolute bottom-3 left-3 bg-white px-2 py-0.5 text-[11px] font-semibold tracking-wide text-[#111111] tabular-nums">
              -{product.discountPercent}%
            </span>
          ) : product.isNew ? (
            <span className="absolute bottom-3 left-3 bg-black px-2 py-0.5 text-[11px] font-semibold tracking-wide text-white">
              New
            </span>
          ) : null}

          {/* Hover quick-add button */}
          <button
            type="button"
            onClick={handleQuickAdd}
            disabled={product.stock === 0}
            className="absolute bottom-3 right-3 flex items-center gap-1.5 bg-black px-3 py-1.5 text-xs font-semibold text-white transition-all duration-200 hover:bg-neutral-800 disabled:bg-neutral-500 cursor-pointer md:opacity-0 md:translate-y-1 md:group-hover:opacity-100 md:group-hover:translate-y-0"
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            <span className="whitespace-nowrap">{product.stock === 0 ? 'Sold Out' : 'Add to Bag'}</span>
          </button>
        </div>

        <div className="flex flex-1 flex-col pt-3.5 pb-1">
          <div className="flex items-baseline justify-between gap-2">
            <div className="flex items-baseline gap-2 tabular-nums">
              <span className="text-[15px] font-semibold text-[#111111]">
                ${product.price}
              </span>
              {product.originalPrice && product.originalPrice > product.price && (
                <span className="text-xs text-[#767677] line-through">
                  ${product.originalPrice}
                </span>
              )}
            </div>
            <span className="text-[12px] text-[#767677] truncate">
              {product.colors.length} {product.colors.length === 1 ? 'color' : 'colors'}
            </span>
          </div>

          <Link
            to={`/product/${product.slug}`}
            className="mt-1 text-[15px] font-semibold text-[#111111] leading-snug hover:underline underline-offset-4 line-clamp-1"
          >
            {product.name}
          </Link>

          <p className="mt-0.5 text-[13px] text-[#666666] leading-normal">
            {product.categoryLabel} · {product.sportLabel}
          </p>

          <div className="mt-auto pt-3 flex gap-2">
            <button
              type="button"
              disabled={product.stock === 0}
              onClick={handleQuickAdd}
              className="flex-1 border border-[#111111] bg-white py-2 text-xs font-semibold tracking-wide text-[#111111] transition-colors hover:bg-[#111111] hover:text-white disabled:opacity-45 cursor-pointer whitespace-nowrap"
            >
              {product.stock === 0 ? 'Out of Stock' : 'Add to Bag'}
            </button>
            <button
              type="button"
              onClick={handleQuickView}
              className="border border-[#D4D4D4] bg-white px-3 py-2 text-xs font-semibold text-[#111111] transition-colors hover:border-[#111111] cursor-pointer whitespace-nowrap"
            >
              Quick View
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
