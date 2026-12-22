import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Heart, Minus, Plus, Ruler, Star, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import type { Product } from '../types/store';
import { getSizeGuideTabForProduct } from '../utils/storeLogic';
import { SafeImage } from './SafeImage';
import { SizeGuideModal } from './SizeGuideModal';

interface QuickViewModalProps {
  product: Product | null;
  onClose: () => void;
}

export const QuickViewModal: React.FC<QuickViewModalProps> = ({ product, onClose }) => {
  const { addToCart } = useCart();
  const { isWishlisted, toggleWishlist } = useAuth();

  const [selectedImg, setSelectedImg] = useState(0);
  const [selectedColor, setSelectedColor] = useState('');
  const [selectedSize, setSelectedSize] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);

  useEffect(() => {
    if (!product) return;
    setSelectedImg(0);
    setSelectedColor(product.colors[0]?.name ?? 'Default');
    setSelectedSize(product.sizes[0] ?? 'One Size');
    setQuantity(1);
  }, [product]);

  useEffect(() => {
    if (!product) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !sizeGuideOpen) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, product, sizeGuideOpen]);

  if (!product) return null;

  const activeColor = selectedColor || product.colors[0]?.name || 'Default';
  const activeSize = selectedSize || product.sizes[0] || 'One Size';
  const wishlisted = isWishlisted(product.id);

  const handleAdd = () => {
    addToCart(product, {
      size: activeSize,
      color: activeColor,
      quantity,
      openDrawer: true,
    });
    onClose();
  };

  return (
    <>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-4"
        role="dialog"
        aria-modal="true"
        aria-label={`Quick view ${product.name}`}
      >
        <div className="fixed inset-0 bg-black/60" onClick={onClose} aria-hidden="true" />
        <div className="relative z-10 grid w-full max-w-4xl grid-cols-1 overflow-y-auto bg-white shadow-2xl max-h-[90vh] md:grid-cols-2">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close quick view"
            className="absolute right-3 top-3 z-20 flex h-10 w-10 items-center justify-center bg-white/95 text-black hover:bg-black hover:text-white transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>

          {/* Left: Image & thumbnails */}
          <div className="bg-[#F5F5F5] p-4 sm:p-5 flex flex-col gap-3">
            <div className="aspect-[4/3] w-full overflow-hidden bg-white">
              <SafeImage
                src={product.images[selectedImg] ?? product.images[0]}
                alt={product.name}
                loading="eager"
                className="h-full w-full object-cover"
              />
            </div>
            {product.images.length > 1 && (
              <div className="grid grid-cols-3 gap-2">
                {product.images.slice(0, 3).map((img, idx) => (
                  <button
                    key={`${img}-${idx}`}
                    type="button"
                    onClick={() => setSelectedImg(idx)}
                    aria-label={`View photo ${idx + 1}`}
                    className={`aspect-[4/3] overflow-hidden border-2 cursor-pointer ${
                      selectedImg === idx ? 'border-black' : 'border-transparent hover:border-[#BDBDBD]'
                    }`}
                  >
                    <SafeImage src={img} alt={`${product.name} angle ${idx + 1}`} className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right: Options & Actions */}
          <div className="flex flex-col p-6 sm:p-7">
            <div className="flex items-center justify-between gap-2 pr-8 text-xs text-[#666666]">
              <span>
                {product.categoryLabel} · {product.sportLabel}
              </span>
              <span className="inline-flex items-center gap-1 font-semibold text-black tabular-nums">
                <Star className="h-3.5 w-3.5 fill-black text-black" />
                {product.rating}
              </span>
            </div>

            <h2 className="mt-2 font-display text-3xl sm:text-4xl font-extrabold uppercase tracking-tight text-black leading-none">
              {product.name}
            </h2>
            <p className="mt-1 text-sm text-[#555555]">{product.subtitle}</p>

            <div className="mt-4 flex items-baseline gap-2.5 tabular-nums">
              <span className="text-xl font-bold text-black">${product.price}</span>
              {product.originalPrice && product.originalPrice > product.price && (
                <>
                  <span className="text-sm text-[#767677] line-through">
                    ${product.originalPrice}
                  </span>
                  <span className="text-xs font-bold uppercase tracking-wider text-[#467867]">
                    Save {product.discountPercent}%
                  </span>
                </>
              )}
            </div>

            <p className="mt-3 text-sm text-[#333333] leading-relaxed line-clamp-3">
              {product.description}
            </p>

            {/* Colors */}
            <div className="mt-5">
              <p className="text-xs font-bold uppercase tracking-wider text-black mb-2">
                Color: <span className="font-normal text-[#555555]">{activeColor}</span>
              </p>
              <div className="flex flex-wrap gap-2">
                {product.colors.map((c) => {
                  const active = activeColor === c.name;
                  return (
                    <button
                      key={c.name}
                      type="button"
                      onClick={() => setSelectedColor(c.name)}
                      className={`flex h-9 items-center gap-2 border px-2.5 text-xs font-medium cursor-pointer ${
                        active ? 'border-black bg-[#F5F5F5]' : 'border-[#D4D4D4] hover:border-black'
                      }`}
                    >
                      <span
                        className="h-3.5 w-3.5 border border-black/20 shrink-0"
                        style={{ backgroundColor: c.hex }}
                      />
                      <span>{c.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Sizes + Size Guide Trigger */}
            <div className="mt-5">
              <div className="flex items-center justify-between gap-2 mb-2">
                <p className="text-xs font-bold uppercase tracking-wider text-black">
                  Select Size
                </p>
                <button
                  type="button"
                  onClick={() => setSizeGuideOpen(true)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-black underline underline-offset-4 hover:opacity-70 cursor-pointer"
                >
                  <Ruler className="h-3.5 w-3.5" />
                  <span>Size Guide</span>
                </button>
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {product.sizes.map((sz) => {
                  const active = activeSize === sz;
                  return (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => setSelectedSize(sz)}
                      className={`h-10 border text-xs font-semibold cursor-pointer ${
                        active
                          ? 'border-black bg-black text-white'
                          : 'border-[#D4D4D4] text-[#111111] hover:border-black'
                      }`}
                    >
                      {sz}
                    </button>
                  );
                })}
              </div>
              <p className="mt-2 text-xs text-[#666666] tabular-nums">
                {product.stock === 0
                  ? 'Currently out of stock'
                  : product.stock <= 10
                    ? `Low stock — only ${product.stock} left`
                    : `${product.stock} units in stock`}
              </p>
            </div>

            {/* Actions */}
            <div className="mt-auto pt-6 space-y-3">
              <div className="flex gap-2.5">
                <div className="flex h-11 items-center border border-black shrink-0">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    aria-label="Decrease quantity"
                    className="flex h-full w-9 items-center justify-center hover:bg-[#F5F5F5] cursor-pointer"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="w-8 text-center text-xs font-bold tabular-nums">{quantity}</span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.min(product.stock || 10, q + 1))}
                    aria-label="Increase quantity"
                    className="flex h-full w-9 items-center justify-center hover:bg-[#F5F5F5] cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>

                <button
                  type="button"
                  disabled={product.stock === 0}
                  onClick={handleAdd}
                  className="flex-1 h-11 bg-black px-4 text-xs font-bold uppercase tracking-[0.12em] text-white hover:bg-neutral-800 disabled:bg-neutral-400 cursor-pointer"
                >
                  {product.stock === 0 ? 'Out of Stock' : `Add to Bag — $${product.price * quantity}`}
                </button>

                <button
                  type="button"
                  onClick={() => toggleWishlist(product.id, product.name)}
                  aria-label={wishlisted ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
                  className={`flex h-11 w-11 items-center justify-center border border-black cursor-pointer shrink-0 ${
                    wishlisted ? 'bg-black text-white' : 'bg-white text-black hover:bg-[#F5F5F5]'
                  }`}
                >
                  <Heart className={`h-4 w-4 ${wishlisted ? 'fill-current' : ''}`} />
                </button>
              </div>

              <Link
                to={`/product/${product.slug}`}
                onClick={onClose}
                className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-black underline underline-offset-4 hover:opacity-70"
              >
                <span>View Full Product Details</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </div>

      <SizeGuideModal
        isOpen={sizeGuideOpen}
        onClose={() => setSizeGuideOpen(false)}
        initialTab={getSizeGuideTabForProduct(product.category, product.gender)}
      />
    </>
  );
};
