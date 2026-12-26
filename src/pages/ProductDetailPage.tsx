import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  ChevronDown,
  GitCompareArrows,
  Heart,
  Maximize2,
  Minus,
  Plus,
  RotateCcw,
  Ruler,
  Star,
  Truck,
} from 'lucide-react';
import { BackInStockAlertCard } from '../components/BackInStockAlertCard';
import { ImageLightboxModal } from '../components/ImageLightboxModal';
import { ProductCard } from '../components/ProductCard';
import { ProductQASection } from '../components/ProductQASection';
import { ProductReviewsSection } from '../components/ProductReviewsSection';
import { RecentlyViewedStrip } from '../components/RecentlyViewedStrip';
import { SafeImage } from '../components/SafeImage';
import { SizeGuideModal } from '../components/SizeGuideModal';
import { SmartSizeFinderModal } from '../components/SmartSizeFinderModal';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useCompare } from '../context/CompareContext';
import { useCurrency } from '../context/CurrencyContext';
import { useLanguage } from '../context/LanguageContext';
import { useStore } from '../context/StoreContext';
import {
  getCompleteTheLook,
  getRecentlyViewedProducts,
  saveRecentlyViewedId,
} from '../utils/adidasStorefront';
import { getSizeGuideTabForProduct } from '../utils/storeLogic';

export const ProductDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const { products, reviews, addReviewAsync, loadProductReviews } = useStore();
  const { addToCart } = useCart();
  const { isCompared, toggleCompare } = useCompare();
  const { formatPrice } = useCurrency();
  const { t } = useLanguage();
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
  const [sizeFinderOpen, setSizeFinderOpen] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [openAccordion, setOpenAccordion] = useState<'specs' | 'description' | 'delivery' | null>(
    'specs'
  );
  const [viewedIds, setViewedIds] = useState<string[]>([]);
  const [showStickyBar, setShowStickyBar] = useState(false);
  const primaryCtaRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setSelectedImg(0);
    setSelectedColor('');
    setSelectedSize('');
    setQuantity(1);
    setLightboxOpen(false);
  }, [slug]);

  useEffect(() => {
    if (product?.id) {
      const updated = saveRecentlyViewedId(product.id, 6);
      setViewedIds(updated);
    }
  }, [product?.id]);

  useEffect(() => {
    if (!product) return;
    const title = `${product.name} — ${product.categoryLabel} | SPORTIFY`;
    const desc = `${product.subtitle}. ${product.description}`.slice(0, 158);
    const url = `${window.location.origin}/product/${product.slug}`;

    document.title = title;
    const setMeta = (selector: string, attrs: Record<string, string>) => {
      let el = document.head.querySelector(selector);
      if (!el) {
        el = document.createElement('meta');
        document.head.appendChild(el);
      }
      Object.entries(attrs).forEach(([k, v]) => el!.setAttribute(k, v));
    };
    setMeta('meta[name="description"]', { name: 'description', content: desc });
    setMeta('meta[property="og:title"]', { property: 'og:title', content: title });
    setMeta('meta[property="og:description"]', { property: 'og:description', content: desc });
    setMeta('meta[property="og:url"]', { property: 'og:url', content: url });
    setMeta('meta[name="twitter:title"]', { name: 'twitter:title', content: title });
    setMeta('meta[name="twitter:description"]', { name: 'twitter:description', content: desc });

    let canonical = document.head.querySelector('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.setAttribute('rel', 'canonical');
      document.head.appendChild(canonical);
    }
    canonical.setAttribute('href', url);

    const scriptId = 'sportify-product-jsonld';
    let script = document.getElementById(scriptId) as HTMLScriptElement | null;
    if (!script) {
      script = document.createElement('script');
      script.id = scriptId;
      script.type = 'application/ld+json';
      document.head.appendChild(script);
    }
    script.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: product.name,
      description: product.description,
      sku: product.sku,
      brand: { '@type': 'Brand', name: 'SPORTIFY' },
      offers: {
        '@type': 'Offer',
        url,
        priceCurrency: 'USD',
        price: product.price,
        availability:
          product.stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
      },
      aggregateRating: {
        '@type': 'AggregateRating',
        ratingValue: product.rating,
        reviewCount: Math.max(1, product.reviewCount),
      },
    });

    return () => {
      const existing = document.getElementById(scriptId);
      if (existing) existing.remove();
    };
  }, [product]);

  useEffect(() => {
    const node = primaryCtaRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        setShowStickyBar(!entry.isIntersecting && entry.boundingClientRect.top < 0);
      },
      { threshold: 0.1 }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [product?.id]);

  const productReviews = useMemo(
    () =>
      product
        ? reviews.filter((r) => r.productId === product.id && r.status !== 'hidden')
        : [],
    [product, reviews]
  );

  const completeTheLook = useMemo(() => {
    if (!product) return [];
    return getCompleteTheLook(products, product, 4);
  }, [product, products]);

  const related = useMemo(() => {
    if (!product) return [];
    const completeIds = new Set(completeTheLook.map((p) => p.id));
    const preferred = products.filter(
      (p) =>
        p.id !== product.id &&
        !completeIds.has(p.id) &&
        (p.sport === product.sport || p.category === product.category)
    );
    if (preferred.length >= 4) return preferred.slice(0, 4);
    const fill = products.filter(
      (p) => p.id !== product.id && !completeIds.has(p.id) && !preferred.some((r) => r.id === p.id)
    );
    return [...preferred, ...fill].slice(0, 4);
  }, [completeTheLook, product, products]);

  const recentlyViewed = useMemo(() => {
    if (!product) return [];
    return getRecentlyViewedProducts(products, viewedIds, product.id, 4);
  }, [product, products, viewedIds]);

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
  const compared = isCompared(product.id);

  const handleAddToBag = () => {
    addToCart(product, {
      size: activeSize,
      color: activeColor,
      quantity,
      openDrawer: true,
    });
  };

  const handleReviewSubmit = async (data: {
    productId: string;
    authorName: string;
    title: string;
    comment: string;
    rating: number;
    fitRating: 'small' | 'true' | 'large';
  }) => {
    await addReviewAsync(data);
  };

  return (
    <main
      className={`mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-10 ${
        showStickyBar ? 'pb-24' : ''
      }`}
    >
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
          <button
            type="button"
            onClick={() => setLightboxOpen(true)}
            aria-label={`Open fullscreen gallery for ${product.name}`}
            className="group relative block aspect-[4/3] w-full overflow-hidden bg-[#F5F5F5] cursor-zoom-in text-left"
          >
            <SafeImage
              src={product.images[selectedImg] ?? product.images[0]}
              alt={product.name}
              loading="eager"
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            />
            <span className="absolute right-3 bottom-3 inline-flex items-center gap-1.5 bg-white/95 px-2.5 py-1.5 text-[11px] font-bold uppercase tracking-wider text-black border border-[#E5E5E5]">
              <Maximize2 className="h-3.5 w-3.5" />
              <span>Zoom</span>
            </span>
          </button>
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
            <span className="text-2xl font-bold text-black">
              {formatPrice(product.price, { compact: true })}
            </span>
            {product.originalPrice && product.originalPrice > product.price && (
              <>
                <span className="text-base text-[#767677] line-through">
                  {formatPrice(product.originalPrice, { compact: true })}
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
              <div className="flex flex-wrap items-center gap-3 sm:gap-4">
                <button
                  type="button"
                  onClick={() => setSizeFinderOpen(true)}
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#467867] underline underline-offset-4 hover:text-black cursor-pointer"
                >
                  <Ruler className="h-3.5 w-3.5" />
                  <span>{t('sizeFinder.openButton')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSizeGuideOpen(true)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-black underline underline-offset-4 hover:opacity-70 cursor-pointer"
                >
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
          <div ref={primaryCtaRef} className="mt-7 flex flex-col gap-3 sm:flex-row">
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
              {product.stock === 0
                ? 'Out of Stock'
                : `Add to Bag — ${formatPrice(product.price * quantity, { compact: true })}`}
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

            <button
              type="button"
              onClick={() => toggleCompare(product.id, product.name)}
              aria-pressed={compared}
              aria-label={compared ? 'Remove from compare' : 'Add to compare'}
              title={compared ? 'Remove from compare' : 'Add to compare'}
              className={`flex h-12 w-full sm:w-12 items-center justify-center border border-black transition-colors cursor-pointer shrink-0 ${
                compared ? 'bg-black text-white' : 'bg-white text-black hover:bg-[#F5F5F5]'
              }`}
            >
              <GitCompareArrows className="h-5 w-5" />
            </button>
          </div>

          <BackInStockAlertCard
            product={product}
            selectedSize={activeSize}
            defaultEmail={user?.email ?? ''}
          />

          {/* Delivery trust lines */}
          <div className="mt-7 space-y-3 border-t border-[#E5E5E5] py-5 text-xs text-[#333333]">
            <div className="flex items-center gap-3">
              <Truck className="h-4 w-4 text-black shrink-0" />
              <span>Free standard shipping on orders over $100. Express options at checkout.</span>
            </div>
            <div className="flex items-center gap-3">
              <RotateCcw className="h-4 w-4 text-black shrink-0" />
              <span>Extended 60-day free returns and size exchanges on unworn gear.</span>
            </div>
          </div>

          {/* Collapsible Accordion Details (adidas-style) */}
          <div className="border-t border-[#E5E5E5] divide-y divide-[#E5E5E5]">
            <div>
              <button
                type="button"
                aria-expanded={openAccordion === 'specs'}
                onClick={() => setOpenAccordion((prev) => (prev === 'specs' ? null : 'specs'))}
                className="flex w-full items-center justify-between py-4 text-left text-xs font-bold uppercase tracking-[0.12em] text-black cursor-pointer"
              >
                <span>Specifications</span>
                <ChevronDown
                  className={`h-4 w-4 transition-transform duration-200 ${
                    openAccordion === 'specs' ? 'rotate-180' : ''
                  }`}
                />
              </button>
              {openAccordion === 'specs' && (
                <div className="pb-5">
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
              )}
            </div>

            <div>
              <button
                type="button"
                aria-expanded={openAccordion === 'description'}
                onClick={() =>
                  setOpenAccordion((prev) => (prev === 'description' ? null : 'description'))
                }
                className="flex w-full items-center justify-between py-4 text-left text-xs font-bold uppercase tracking-[0.12em] text-black cursor-pointer"
              >
                <span>Description &amp; Craft</span>
                <ChevronDown
                  className={`h-4 w-4 transition-transform duration-200 ${
                    openAccordion === 'description' ? 'rotate-180' : ''
                  }`}
                />
              </button>
              {openAccordion === 'description' && (
                <div className="pb-5 text-sm leading-relaxed text-[#333333] space-y-2">
                  <p>{product.description}</p>
                  <p className="text-xs text-[#666666]">
                    Designed for {product.sportLabel} · {product.gender.toUpperCase()} fit profile.
                  </p>
                </div>
              )}
            </div>

            <div>
              <button
                type="button"
                aria-expanded={openAccordion === 'delivery'}
                onClick={() => setOpenAccordion((prev) => (prev === 'delivery' ? null : 'delivery'))}
                className="flex w-full items-center justify-between py-4 text-left text-xs font-bold uppercase tracking-[0.12em] text-black cursor-pointer"
              >
                <span>Delivery &amp; Returns</span>
                <ChevronDown
                  className={`h-4 w-4 transition-transform duration-200 ${
                    openAccordion === 'delivery' ? 'rotate-180' : ''
                  }`}
                />
              </button>
              {openAccordion === 'delivery' && (
                <div className="pb-5 text-sm leading-relaxed text-[#333333] space-y-2">
                  <p>
                    Orders placed before 2 PM ship the same business day. Standard shipping is free
                    over $100 (or with code <strong>FREESHIP</strong>).
                  </p>
                  <p>
                    Returns and size exchanges are complimentary within 60 days on unworn items in
                    original packaging.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Complete the Look — Cross-category outfit pairing */}
      {completeTheLook.length > 0 && (
        <section className="mt-20 border-t border-[#E5E5E5] pt-14">
          <div className="flex items-end justify-between gap-4 mb-7">
            <div>
              <h2 className="font-display text-3xl sm:text-4xl font-extrabold uppercase tracking-tight text-black">
                Complete the Look
              </h2>
              <p className="mt-1 text-sm text-[#666666]">
                Pair {product.name} with complementary apparel and carry gear.
              </p>
            </div>
            <Link
              to={`/catalog?sport=${product.sport}`}
              className="text-xs font-bold uppercase tracking-[0.1em] text-black underline underline-offset-4 hover:opacity-70 whitespace-nowrap"
            >
              Shop {product.sportLabel}
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-x-5 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
            {completeTheLook.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}

      {/* adidas-style Ratings Breakdown, Fit Meter & Reviews */}
      <ProductReviewsSection
        product={product}
        reviews={productReviews}
        defaultAuthorName={user ? `${user.firstName} ${user.lastName}` : ''}
        onSubmitReview={handleReviewSubmit}
      />

      {/* Product Q&A */}
      <ProductQASection
        productId={product.slug}
        productName={product.name}
        defaultName={user ? `${user.firstName} ${user.lastName}` : ''}
        defaultEmail={user?.email ?? ''}
      />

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

      {/* Recently Viewed */}
      <div className="mt-12 -mx-4 sm:-mx-6 lg:-mx-10">
        <RecentlyViewedStrip products={recentlyViewed} />
      </div>

      {/* Sticky Bottom Add-to-Bag Bar */}
      {showStickyBar && (
        <div
          role="region"
          aria-label="Quick add to bag"
          className="fixed bottom-0 left-0 right-0 z-30 border-t border-[#E5E5E5] bg-white/98 backdrop-blur-sm shadow-[0_-4px_20px_rgba(0,0,0,0.06)] print:hidden"
        >
          <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-10">
            <div className="flex items-center gap-3 min-w-0">
              <div className="hidden sm:block h-11 w-14 shrink-0 overflow-hidden bg-[#F5F5F5]">
                <SafeImage
                  src={product.images[0]}
                  alt={product.name}
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-bold uppercase tracking-wide text-black truncate">
                  {product.name}
                </p>
                <p className="text-[11px] text-[#666666] truncate tabular-nums">
                  {activeColor} · {activeSize} · {formatPrice(product.price, { compact: true })}
                </p>
              </div>
            </div>
            <button
              type="button"
              disabled={product.stock === 0}
              onClick={handleAddToBag}
              className="h-10 shrink-0 bg-black px-5 sm:px-7 text-xs font-bold uppercase tracking-[0.12em] text-white hover:bg-neutral-800 disabled:bg-neutral-400 transition-colors cursor-pointer whitespace-nowrap"
            >
              {product.stock === 0
                ? 'Sold Out'
                : `Add to Bag · ${formatPrice(product.price * quantity, { compact: true })}`}
            </button>
          </div>
        </div>
      )}

      <ImageLightboxModal
        isOpen={lightboxOpen}
        images={product.images}
        initialIndex={selectedImg}
        productName={product.name}
        onClose={() => setLightboxOpen(false)}
        onSelectIndex={(idx) => setSelectedImg(idx)}
      />

      <SizeGuideModal
        isOpen={sizeGuideOpen}
        onClose={() => setSizeGuideOpen(false)}
        initialTab={getSizeGuideTabForProduct(product.category, product.gender)}
      />

      <SmartSizeFinderModal
        isOpen={sizeFinderOpen}
        onClose={() => setSizeFinderOpen(false)}
        product={product}
        onSelectSize={(size) => setSelectedSize(size)}
      />
    </main>
  );
};
