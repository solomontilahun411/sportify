import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  Heart,
  Minus,
  Plus,
  RotateCcw,
  Ruler,
  Star,
  Truck,
} from 'lucide-react';
import { ProductCard } from '../components/ProductCard';
import { SafeImage } from '../components/SafeImage';
import { SizeGuideModal } from '../components/SizeGuideModal';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useStore } from '../context/StoreContext';
import { getSizeGuideTabForProduct } from '../utils/storeLogic';

export const ProductDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const { products, reviews, addReviewAsync, loadProductReviews } = useStore();
  const { addToCart } = useCart();
  const { isWishlisted, toggleWishlist, user } = useAuth();

  const product = products.find((p) => p.slug === slug);

  useEffect(() => {
    if (product?.id) {
      loadProductReviews(product.id);
    }
  }, [loadProductReviews, product?.id]);

  const [selectedImg, setSelectedImg] = useState(0);
  const [selectedColor, setSelectedColor] = useState<string>('');
  const [selectedSize, setSelectedSize] = useState<string>('');
  const [quantity, setQuantity] = useState(1);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);

  useEffect(() => {
    setSelectedImg(0);
    setSelectedColor('');
    setSelectedSize('');
    setQuantity(1);
  }, [slug]);

  const [reviewName, setReviewName] = useState(user ? `${user.firstName} ${user.lastName}` : '');
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewError, setReviewError] = useState('');

  const productReviews = useMemo(
    () =>
      product
        ? reviews.filter((r) => r.productId === product.id && r.status !== 'hidden')
        : [],
    [product, reviews]
  );

  const related = useMemo(() => {
    if (!product) return [];
    return products
      .filter((p) => p.id !== product.id && (p.sport === product.sport || p.category === product.category))
      .slice(0, 4);
  }, [product, products]);

  if (!product) {
    return (
      <main className="mx-auto max-w-3xl px-6 py-24 text-center">
        <h1 className="font-display text-4xl font-extrabold uppercase text-black">
          Product Not Found
        </h1>
        <p className="mt-3 text-sm text-[#666666]">
          The item you are looking for may have moved or sold out.
        </p>
        <Link
          to="/catalog"
          className="mt-6 inline-flex items-center gap-2 bg-black px-6 py-3 text-xs font-bold uppercase tracking-[0.12em] text-white"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Catalog
        </Link>
      </main>
    );
  }

  const activeColor = selectedColor || product.colors[0]?.name || 'Default';
  const activeSize = selectedSize || product.sizes[0] || 'One Size';
  const wishlisted = isWishlisted(product.id);

  const handleAddToBag = () => {
    addToCart(product, {
      size: activeSize,
      color: activeColor,
      quantity,
      openDrawer: true,
    });
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewName.trim() || !reviewTitle.trim() || !reviewComment.trim()) {
      setReviewError('Please fill in your name, review headline, and comment.');
      return;
    }
    setReviewError('');
    await addReviewAsync({
      productId: product.id,
      authorName: reviewName.trim(),
      title: reviewTitle.trim(),
      comment: reviewComment.trim(),
      rating: reviewRating,
    });
    setReviewTitle('');
    setReviewComment('');
    setReviewRating(5);
  };

  return (
    <main className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-10">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-2 text-xs text-[#666666]">
        <Link to="/" className="hover:text-black">
          Home
        </Link>
        <span>/</span>
        <Link to="/catalog" className="hover:text-black">
          Catalog
        </Link>
        <span>/</span>
        <Link to={`/catalog?category=${product.category}`} className="hover:text-black">
          {product.categoryLabel}
        </Link>
        <span>/</span>
        <span className="text-black font-medium truncate">{product.name}</span>
      </nav>

      {/* Main Split: Sticky Gallery Left + Contiguous Purchase Module Right */}
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-[1.25fr_1fr] items-start">
        {/* Gallery */}
        <div className="space-y-3 lg:sticky lg:top-28">
          <div className="aspect-[4/3] w-full overflow-hidden bg-[#F5F5F5]">
            <SafeImage
              src={product.images[selectedImg] ?? product.images[0]}
              alt={product.name}
              loading="eager"
              className="h-full w-full object-cover"
            />
          </div>
          {product.images.length > 1 && (
            <div className="grid grid-cols-4 gap-3">
              {product.images.map((img, idx) => (
                <button
                  key={`${img}-${idx}`}
                  type="button"
                  onClick={() => setSelectedImg(idx)}
                  className={`aspect-[4/3] overflow-hidden bg-[#F5F5F5] border-2 transition-colors cursor-pointer ${
                    selectedImg === idx ? 'border-black' : 'border-transparent hover:border-[#BDBDBD]'
                  }`}
                >
                  <SafeImage src={img} alt={`${product.name} view ${idx + 1}`} className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Purchase Module */}
        <div className="flex flex-col">
          <div className="flex items-center justify-between gap-2 text-xs text-[#666666]">
            <span>
              {product.categoryLabel} · {product.sportLabel} · {product.gender.toUpperCase()}
            </span>
            <span className="inline-flex items-center gap-1 font-semibold text-black tabular-nums">
              <Star className="h-3.5 w-3.5 fill-black text-black" />
              {product.rating} ({product.reviewCount})
            </span>
          </div>

          <h1 className="mt-2 font-display text-4xl sm:text-5xl font-extrabold uppercase tracking-tight text-black leading-[0.98]">
            {product.name}
          </h1>
          <p className="mt-1.5 text-sm text-[#555555]">{product.subtitle}</p>

          <div className="mt-5 flex items-baseline gap-3 tabular-nums">
            <span className="text-2xl font-bold text-black">${product.price}</span>
            {product.originalPrice && product.originalPrice > product.price && (
              <>
                <span className="text-base text-[#767677] line-through">
                  ${product.originalPrice}
                </span>
                <span className="text-xs font-bold uppercase tracking-wider text-[#467867]">
                  Save {product.discountPercent}%
                </span>
              </>
            )}
          </div>

          <p className="mt-5 text-[15px] leading-relaxed text-[#2A2A2A]">{product.description}</p>

          {/* Color Selector */}
          <div className="mt-7">
            <p className="text-xs font-bold uppercase tracking-[0.12em] text-black mb-2.5">
              Color: <span className="font-normal text-[#555555]">{activeColor}</span>
            </p>
            <div className="flex flex-wrap gap-2.5">
              {product.colors.map((c) => {
                const active = activeColor === c.name;
                return (
                  <button
                    key={c.name}
                    type="button"
                    onClick={() => setSelectedColor(c.name)}
                    title={c.name}
                    className={`flex h-10 items-center gap-2 border px-3 text-xs font-medium transition-colors cursor-pointer ${
                      active ? 'border-black bg-[#F5F5F5]' : 'border-[#D4D4D4] hover:border-black'
                    }`}
                  >
                    <span
                      className="h-4 w-4 border border-black/20 shrink-0"
                      style={{ backgroundColor: c.hex }}
                    />
                    <span>{c.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Size Selector */}
          <div className="mt-7">
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <p className="text-xs font-bold uppercase tracking-[0.12em] text-black">Select Size</p>
              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={() => setSizeGuideOpen(true)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-black underline underline-offset-4 hover:opacity-70 cursor-pointer"
                >
                  <Ruler className="h-3.5 w-3.5" />
                  <span>Size Guide</span>
                </button>
                <span className="text-xs text-[#666666] tabular-nums">
                  {product.stock > 10
                    ? 'In stock'
                    : product.stock > 0
                      ? `Only ${product.stock} left`
                      : 'Out of stock'}
                </span>
              </div>
            </div>
            <div className="grid grid-cols-4 sm:grid-cols-5 gap-2">
              {product.sizes.map((sz) => {
                const active = activeSize === sz;
                return (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => setSelectedSize(sz)}
                    className={`h-11 border text-xs font-semibold transition-colors cursor-pointer ${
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
          </div>

          {/* Quantity + Actions */}
          <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            <div className="flex h-12 items-center border border-black shrink-0">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                aria-label="Decrease quantity"
                className="flex h-full w-11 items-center justify-center hover:bg-[#F5F5F5] cursor-pointer"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="w-10 text-center text-sm font-bold tabular-nums">{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(product.stock || 10, q + 1))}
                aria-label="Increase quantity"
                className="flex h-full w-11 items-center justify-center hover:bg-[#F5F5F5] cursor-pointer"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            <button
              type="button"
              disabled={product.stock === 0}
              onClick={handleAddToBag}
              className="flex-1 h-12 bg-black px-6 text-xs font-bold uppercase tracking-[0.14em] text-white transition-colors hover:bg-neutral-800 disabled:bg-neutral-400 cursor-pointer"
            >
              {product.stock === 0 ? 'Out of Stock' : `Add to Bag — $${product.price * quantity}`}
            </button>

            <button
              type="button"
              onClick={() => toggleWishlist(product.id, product.name)}
              aria-label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
              className={`flex h-12 w-full sm:w-12 items-center justify-center border border-black transition-colors cursor-pointer shrink-0 ${
                wishlisted ? 'bg-black text-white' : 'bg-white text-black hover:bg-[#F5F5F5]'
              }`}
            >
              <Heart className={`h-5 w-5 ${wishlisted ? 'fill-current' : ''}`} />
            </button>
          </div>

          {/* Delivery trust lines */}
          <div className="mt-7 space-y-3 border-t border-b border-[#E5E5E5] py-5 text-xs text-[#333333]">
            <div className="flex items-center gap-3">
              <Truck className="h-4 w-4 text-black shrink-0" />
              <span>Free standard shipping on orders over $100. Express options at checkout.</span>
            </div>
            <div className="flex items-center gap-3">
              <RotateCcw className="h-4 w-4 text-black shrink-0" />
              <span>Extended 60-day free returns and size exchanges on unworn gear.</span>
            </div>
          </div>

          {/* Highlights / Specifications */}
          <div className="mt-6">
            <h2 className="text-xs font-bold uppercase tracking-[0.12em] text-black mb-3">
              Specifications
            </h2>
            <ul className="space-y-2 text-sm text-[#333333]">
              {product.specs.map((spec) => (
                <li key={spec} className="flex items-start gap-2.5">
                  <Check className="h-4 w-4 text-[#467867] shrink-0 mt-0.5" />
                  <span>{spec}</span>
                </li>
              ))}
              <li className="pt-1 text-xs text-[#767677] tabular-nums">SKU: {product.sku}</li>
            </ul>
          </div>
        </div>
      </div>

      {/* Reviews Section */}
      <section className="mt-20 border-t border-[#E5E5E5] pt-14">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-[1.2fr_1fr]">
          <div>
            <h2 className="font-display text-3xl font-extrabold uppercase tracking-tight text-black">
              Customer Reviews ({productReviews.length})
            </h2>
            {productReviews.length === 0 ? (
              <p className="mt-4 text-sm text-[#666666]">
                No written reviews yet. Be the first athlete to share feedback on {product.name}.
              </p>
            ) : (
              <ul className="mt-6 divide-y divide-[#EFEFEF]">
                {productReviews.map((rev) => (
                  <li key={rev.id} className="py-5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star
                            key={i}
                            className={`h-3.5 w-3.5 ${
                              i < rev.rating ? 'fill-black text-black' : 'text-[#D4D4D4]'
                            }`}
                          />
                        ))}
                      </div>
                      <span className="text-xs text-[#767677] tabular-nums">{rev.createdAt}</span>
                    </div>
                    <h3 className="mt-2 text-sm font-bold text-[#111111]">{rev.title}</h3>
                    <p className="mt-1 text-sm text-[#444444] leading-relaxed">{rev.comment}</p>
                    <p className="mt-2 text-xs text-[#767677]">
                      {rev.authorName}
                      {rev.verified ? ' · Verified Buyer' : ''}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Write a review form */}
          <form
            onSubmit={handleReviewSubmit}
            className="bg-[#F5F5F5] p-6 sm:p-8 space-y-4 self-start"
          >
            <h3 className="font-display text-2xl font-bold uppercase text-black">
              Write a Review
            </h3>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-black mb-1.5">
                Rating
              </label>
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setReviewRating(star)}
                    aria-label={`Rate ${star} stars`}
                    className="p-1 cursor-pointer"
                  >
                    <Star
                      className={`h-5 w-5 ${
                        star <= reviewRating ? 'fill-black text-black' : 'text-[#BDBDBD]'
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-black mb-1.5">
                Your Name
              </label>
              <input
                type="text"
                value={reviewName}
                onChange={(e) => setReviewName(e.target.value)}
                placeholder="Alex M."
                className="h-10 w-full border border-[#D4D4D4] bg-white px-3 text-sm outline-none focus:border-black"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-black mb-1.5">
                Headline
              </label>
              <input
                type="text"
                value={reviewTitle}
                onChange={(e) => setReviewTitle(e.target.value)}
                placeholder="Great fit and cushion"
                className="h-10 w-full border border-[#D4D4D4] bg-white px-3 text-sm outline-none focus:border-black"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-black mb-1.5">
                Review
              </label>
              <textarea
                rows={4}
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder="Share fit, comfort, and performance notes..."
                className="w-full border border-[#D4D4D4] bg-white p-3 text-sm outline-none focus:border-black resize-none"
              />
            </div>

            {reviewError && <p className="text-xs text-red-600">{reviewError}</p>}

            <button
              type="submit"
              className="h-11 w-full bg-black text-xs font-bold uppercase tracking-[0.14em] text-white hover:bg-neutral-800 transition-colors cursor-pointer"
            >
              Submit Review
            </button>
          </form>
        </div>
      </section>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="mt-20 border-t border-[#E5E5E5] pt-14">
          <h2 className="font-display text-3xl font-extrabold uppercase tracking-tight text-black mb-7">
            You May Also Like
          </h2>
          <div className="grid grid-cols-1 gap-x-5 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
      <SizeGuideModal
        isOpen={sizeGuideOpen}
        onClose={() => setSizeGuideOpen(false)}
        initialTab={getSizeGuideTabForProduct(product.category, product.gender)}
      />
    </main>
  );
};
