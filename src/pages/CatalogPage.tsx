import React, { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { SlidersHorizontal, X, ChevronLeft, ChevronRight, Search } from 'lucide-react';
import { ProductCard } from '../components/ProductCard';
import { useStore } from '../context/StoreContext';
import type { Gender, ProductCategory, SportSlug } from '../types/store';
import { extractCatalogFacets } from '../utils/storeAnalytics';

const CATEGORIES: { value: ProductCategory; label: string }[] = [
  { value: 'running-shoes', label: 'Running Shoes' },
  { value: 'basketball-shoes', label: 'Basketball & Court' },
  { value: 'lifestyle-sneakers', label: 'Lifestyle Sneakers' },
  { value: 'sportswear', label: 'Sportswear' },
  { value: 'training-clothes', label: 'Training Clothes' },
  { value: 'accessories', label: 'Accessories' },
];

const SPORTS: { value: SportSlug; label: string }[] = [
  { value: 'running', label: 'Running' },
  { value: 'basketball', label: 'Basketball' },
  { value: 'football', label: 'Football' },
  { value: 'gym-training', label: 'Gym & Training' },
  { value: 'tennis', label: 'Tennis' },
  { value: 'outdoor', label: 'Outdoor' },
];

const GENDERS: { value: Gender; label: string }[] = [
  { value: 'men', label: 'Men' },
  { value: 'women', label: 'Women' },
  { value: 'kids', label: 'Kids' },
  { value: 'unisex', label: 'Unisex' },
];

const PAGE_SIZE = 8;

export const CatalogPage: React.FC = () => {
  const { products } = useStore();
  const [searchParams, setSearchParams] = useSearchParams();
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const facets = useMemo(() => extractCatalogFacets(products), [products]);

  const q = searchParams.get('q') ?? '';
  const gender = searchParams.get('gender') ?? '';
  const category = searchParams.get('category') ?? '';
  const sport = searchParams.get('sport') ?? '';
  const size = searchParams.get('size') ?? '';
  const color = searchParams.get('color') ?? '';
  const saleOnly = searchParams.get('sale') === 'true';
  const maxPrice = Number(searchParams.get('maxPrice') ?? '250');
  const sort = searchParams.get('sort') ?? 'featured';
  const page = Math.max(1, Number(searchParams.get('page') ?? '1'));

  const updateParam = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (!value) {
      next.delete(key);
    } else {
      next.set(key, value);
    }
    if (key !== 'page') next.delete('page');
    setSearchParams(next);
  };

  const clearAll = () => {
    setSearchParams({});
  };

  const filtered = useMemo(() => {
    const qLower = q.trim().toLowerCase();
    const list = products.filter((p) => {
      if (qLower) {
        const colorsText = p.colors.map((c) => c.name).join(' ');
        const hay = `${p.name} ${p.subtitle} ${p.categoryLabel} ${p.sportLabel} ${p.sku} ${colorsText} ${p.description}`.toLowerCase();
        if (!hay.includes(qLower)) return false;
      }
      if (gender && p.gender !== gender && p.gender !== 'unisex') return false;
      if (category && p.category !== category) return false;
      if (sport && p.sport !== sport) return false;
      if (size && !p.sizes.includes(size)) return false;
      if (
        color &&
        !p.colors.some((c) => c.name.toLowerCase().includes(color.toLowerCase()))
      ) {
        return false;
      }
      if (saleOnly && (!p.discountPercent || p.discountPercent <= 0)) return false;
      if (p.price > maxPrice) return false;
      return true;
    });

    const sorted = [...list];
    switch (sort) {
      case 'price-asc':
        sorted.sort((a, b) => a.price - b.price);
        break;
      case 'price-desc':
        sorted.sort((a, b) => b.price - a.price);
        break;
      case 'newest':
        sorted.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        break;
      case 'popular':
        sorted.sort((a, b) => b.reviewCount - a.reviewCount);
        break;
      default:
        sorted.sort((a, b) => Number(Boolean(b.isFeatured)) - Number(Boolean(a.isFeatured)));
    }
    return sorted;
  }, [category, color, gender, maxPrice, products, q, saleOnly, size, sort, sport]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paginated = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const hasFilters = Boolean(q || gender || category || sport || size || color || saleOnly || maxPrice < 250);

  const activeChips: { key: string; label: string }[] = [];
  if (q) activeChips.push({ key: 'q', label: `Search: "${q}"` });
  if (gender) {
    activeChips.push({
      key: 'gender',
      label: GENDERS.find((g) => g.value === gender)?.label ?? gender,
    });
  }
  if (category) {
    activeChips.push({
      key: 'category',
      label: CATEGORIES.find((c) => c.value === category)?.label ?? category,
    });
  }
  if (sport) {
    activeChips.push({
      key: 'sport',
      label: SPORTS.find((s) => s.value === sport)?.label ?? sport,
    });
  }
  if (size) activeChips.push({ key: 'size', label: `Size: ${size}` });
  if (color) activeChips.push({ key: 'color', label: `Color: ${color}` });
  if (saleOnly) activeChips.push({ key: 'sale', label: 'On Sale' });
  if (maxPrice < 250) activeChips.push({ key: 'maxPrice', label: `Up to $${maxPrice}` });

  const headingTitle = saleOnly
    ? 'End of Year Sale'
    : gender
      ? `${gender.charAt(0).toUpperCase() + gender.slice(1)} Collection`
      : sport
        ? SPORTS.find((s) => s.value === sport)?.label ?? 'All Products'
        : category
          ? CATEGORIES.find((c) => c.value === category)?.label ?? 'All Products'
          : 'All Sportswear & Footwear';

  const FilterPanel = (
    <div className="space-y-7">
      {/* Gender */}
      <div>
        <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-black mb-3">Gender</h3>
        <div className="flex flex-wrap gap-1.5">
          {GENDERS.map((g) => (
            <button
              key={g.value}
              type="button"
              onClick={() => updateParam('gender', gender === g.value ? '' : g.value)}
              className={`border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                gender === g.value
                  ? 'border-black bg-black text-white'
                  : 'border-[#D4D4D4] text-[#333333] hover:border-black'
              }`}
            >
              {g.label}
            </button>
          ))}
        </div>
      </div>

      {/* Category */}
      <div className="border-t border-[#EFEFEF] pt-6">
        <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-black mb-3">Category</h3>
        <ul className="space-y-1.5">
          {CATEGORIES.map((c) => (
            <li key={c.value}>
              <button
                type="button"
                onClick={() => updateParam('category', category === c.value ? '' : c.value)}
                className={`text-sm transition-colors cursor-pointer ${
                  category === c.value
                    ? 'font-bold text-black underline underline-offset-4'
                    : 'text-[#555555] hover:text-black'
                }`}
              >
                {c.label}
              </button>
            </li>
          ))}
        </ul>
      </div>

      {/* Sport */}
      <div className="border-t border-[#EFEFEF] pt-6">
        <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-black mb-3">Sport</h3>
        <ul className="space-y-1.5">
          {SPORTS.map((s) => (
            <li key={s.value}>
              <button
                type="button"
                onClick={() => updateParam('sport', sport === s.value ? '' : s.value)}
                className={`text-sm transition-colors cursor-pointer ${
                  sport === s.value
                    ? 'font-bold text-black underline underline-offset-4'
                    : 'text-[#555555] hover:text-black'
                }`}
              >
                {s.label}
              </button>
            </li>
          ))}
        </ul>
      </div>

      {/* Max Price */}
      <div className="border-t border-[#EFEFEF] pt-6">
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-black">Max Price</h3>
          <span className="text-xs font-semibold text-black tabular-nums">${maxPrice}</span>
        </div>
        <input
          type="range"
          min={50}
          max={250}
          step={10}
          value={maxPrice}
          onChange={(e) => updateParam('maxPrice', e.target.value)}
          className="w-full accent-black cursor-pointer"
        />
        <div className="mt-1 flex justify-between text-[11px] text-[#767677] tabular-nums">
          <span>$50</span>
          <span>$250</span>
        </div>
      </div>

      {/* Size */}
      <div className="border-t border-[#EFEFEF] pt-6">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-black">Size</h3>
          {size && (
            <button
              type="button"
              onClick={() => updateParam('size', '')}
              className="text-[11px] text-[#666666] hover:text-black underline cursor-pointer"
            >
              Reset
            </button>
          )}
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {facets.sizes.map((sz) => (
            <button
              key={sz}
              type="button"
              onClick={() => updateParam('size', size === sz ? '' : sz)}
              className={`border py-1.5 px-1 text-xs font-medium transition-colors cursor-pointer truncate ${
                size === sz
                  ? 'border-black bg-black text-white'
                  : 'border-[#D4D4D4] text-[#333333] hover:border-black'
              }`}
              title={sz}
            >
              {sz}
            </button>
          ))}
        </div>
      </div>

      {/* Color */}
      <div className="border-t border-[#EFEFEF] pt-6">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-black">Color</h3>
          {color && (
            <button
              type="button"
              onClick={() => updateParam('color', '')}
              className="text-[11px] text-[#666666] hover:text-black underline cursor-pointer"
            >
              Reset
            </button>
          )}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {facets.colors.map((ck) => (
            <button
              key={ck}
              type="button"
              onClick={() => updateParam('color', color === ck ? '' : ck)}
              className={`border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                color === ck
                  ? 'border-black bg-black text-white'
                  : 'border-[#D4D4D4] text-[#333333] hover:border-black'
              }`}
            >
              {ck}
            </button>
          ))}
        </div>
      </div>

      {/* Sale Only */}
      <div className="border-t border-[#EFEFEF] pt-6">
        <label className="flex items-center gap-2.5 text-sm text-[#111111] cursor-pointer">
          <input
            type="checkbox"
            checked={saleOnly}
            onChange={(e) => updateParam('sale', e.target.checked ? 'true' : '')}
            className="h-4 w-4 accent-black"
          />
          <span>On sale only</span>
        </label>
      </div>

      {hasFilters && (
        <button
          type="button"
          onClick={clearAll}
          className="w-full border border-black py-2.5 text-xs font-bold uppercase tracking-[0.12em] text-black hover:bg-black hover:text-white transition-colors cursor-pointer"
        >
          Clear All Filters
        </button>
      )}
    </div>
  );

  return (
    <main className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6 lg:px-10">
      {/* Header row */}
      <div className="flex flex-col gap-4 border-b border-[#E5E5E5] pb-6 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs font-medium text-[#666666] tabular-nums">
            Catalog · {filtered.length} {filtered.length === 1 ? 'item' : 'items'}
          </p>
          <h1 className="mt-1 font-display text-4xl sm:text-5xl font-extrabold uppercase tracking-tight text-black leading-none">
            {headingTitle}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Inline search */}
          <div className="flex h-10 items-center border border-[#D4D4D4] bg-white px-3 focus-within:border-black">
            <Search className="h-4 w-4 text-[#666666] mr-2 shrink-0" />
            <input
              type="search"
              value={q}
              onChange={(e) => updateParam('q', e.target.value)}
              placeholder="Search catalog..."
              aria-label="Filter by keyword"
              className="w-40 sm:w-48 bg-transparent text-xs text-[#111111] outline-none"
            />
          </div>

          {/* Mobile Filter Trigger */}
          <button
            type="button"
            onClick={() => setMobileFiltersOpen(true)}
            className="inline-flex h-10 items-center gap-2 border border-black px-4 text-xs font-bold uppercase tracking-wider text-black lg:hidden cursor-pointer"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Filters
          </button>

          {/* Sort dropdown */}
          <select
            value={sort}
            onChange={(e) => updateParam('sort', e.target.value)}
            aria-label="Sort products"
            className="h-10 border border-[#D4D4D4] bg-white px-3 text-xs font-semibold text-[#111111] outline-none focus:border-black cursor-pointer"
          >
            <option value="featured">Sort: Featured</option>
            <option value="newest">Sort: Newest</option>
            <option value="popular">Sort: Popular</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
          </select>
        </div>
      </div>

      {/* Main layout: sidebar + grid */}
      <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-[240px_1fr]">
        <aside className="hidden lg:block">{FilterPanel}</aside>

        <div>
          {activeChips.length > 0 && (
            <div className="mb-6 flex flex-wrap items-center gap-2 border-b border-[#EFEFEF] pb-4">
              {activeChips.map((chip) => (
                <button
                  key={chip.key}
                  type="button"
                  onClick={() => updateParam(chip.key, '')}
                  className="inline-flex items-center gap-1.5 border border-[#111111] bg-[#F5F5F5] px-2.5 py-1 text-xs font-semibold text-black hover:bg-black hover:text-white transition-colors cursor-pointer"
                >
                  <span>{chip.label}</span>
                  <X className="h-3 w-3" />
                </button>
              ))}
              <button
                type="button"
                onClick={clearAll}
                className="ml-1 text-xs font-semibold text-[#666666] underline underline-offset-4 hover:text-black cursor-pointer"
              >
                Clear all
              </button>
            </div>
          )}

          {paginated.length === 0 ? (
            <div className="flex flex-col items-center justify-center border border-[#E5E5E5] bg-[#F5F5F5] px-6 py-20 text-center">
              <p className="font-display text-3xl font-bold uppercase text-black">
                No matching gear found
              </p>
              <p className="mt-2 text-sm text-[#666666] max-w-md">
                Try adjusting your price range, clearing active size or color filters, or searching
                for a broader term.
              </p>
              <button
                type="button"
                onClick={clearAll}
                className="mt-6 bg-black px-6 py-3 text-xs font-bold uppercase tracking-[0.12em] text-white hover:bg-neutral-800 transition-colors cursor-pointer"
              >
                Reset All Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-x-5 gap-y-10 sm:grid-cols-2 xl:grid-cols-4">
              {paginated.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="mt-12 flex items-center justify-center gap-2 border-t border-[#E5E5E5] pt-8 tabular-nums">
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => updateParam('page', String(currentPage - 1))}
                className="inline-flex h-10 items-center gap-1 border border-[#D4D4D4] px-3 text-xs font-semibold text-black disabled:opacity-40 hover:border-black cursor-pointer disabled:cursor-not-allowed"
              >
                <ChevronLeft className="h-4 w-4" /> Prev
              </button>
              {Array.from({ length: totalPages }).map((_, idx) => {
                const num = idx + 1;
                return (
                  <button
                    key={num}
                    type="button"
                    onClick={() => updateParam('page', String(num))}
                    className={`h-10 w-10 border text-xs font-semibold transition-colors cursor-pointer ${
                      num === currentPage
                        ? 'border-black bg-black text-white'
                        : 'border-[#D4D4D4] text-black hover:border-black'
                    }`}
                  >
                    {num}
                  </button>
                );
              })}
              <button
                type="button"
                disabled={currentPage >= totalPages}
                onClick={() => updateParam('page', String(currentPage + 1))}
                className="inline-flex h-10 items-center gap-1 border border-[#D4D4D4] px-3 text-xs font-semibold text-black disabled:opacity-40 hover:border-black cursor-pointer disabled:cursor-not-allowed"
              >
                Next <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 flex justify-end lg:hidden">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setMobileFiltersOpen(false)}
          />
          <aside className="relative z-10 flex h-full w-full max-w-xs flex-col bg-white shadow-2xl">
            <div className="flex h-14 items-center justify-between border-b border-[#E5E5E5] px-5">
              <span className="font-display text-xl font-bold uppercase">Filters</span>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="p-2 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5">{FilterPanel}</div>
            <div className="border-t border-[#E5E5E5] p-4">
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="h-11 w-full bg-black text-xs font-bold uppercase tracking-[0.12em] text-white cursor-pointer"
              >
                Show {filtered.length} Results
              </button>
            </div>
          </aside>
        </div>
      )}
    </main>
  );
};
