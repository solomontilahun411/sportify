import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  ChevronDown,
  Heart,
  Menu,
  Search,
  ShoppingBag,
  User,
  X,
  ArrowRight,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useStore } from '../context/StoreContext';
import { BrandLogo } from './BrandLogo';
import { SafeImage } from './SafeImage';

const NAV_LINKS = [
  { label: 'Men', to: '/catalog?gender=men' },
  { label: 'Women', to: '/catalog?gender=women' },
  { label: 'Kids', to: '/catalog?gender=kids' },
  { label: 'Sale', to: '/catalog?sale=true' },
  { label: 'Sports', to: '/catalog?sort=popular' },
];

export const Header: React.FC = () => {
  const { products } = useStore();
  const { user, wishlist } = useAuth();
  const { itemCount, openCart } = useCart();
  const navigate = useNavigate();
  const location = useLocation();

  const [bannerOpen, setBannerOpen] = useState(false);
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const searchInputRef = useRef<HTMLInputElement>(null);
  const searchWrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMobileMenuOpen(false);
    setSearchOpen(false);
    setBannerOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (searchOpen) {
      window.setTimeout(() => searchInputRef.current?.focus(), 40);
    }
  }, [searchOpen]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (searchWrapRef.current && !searchWrapRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const searchResults = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    if (!trimmed) return products.slice(0, 4);
    return products
      .filter(
        (p) =>
          p.name.toLowerCase().includes(trimmed) ||
          p.categoryLabel.toLowerCase().includes(trimmed) ||
          p.sportLabel.toLowerCase().includes(trimmed) ||
          p.subtitle.toLowerCase().includes(trimmed)
      )
      .slice(0, 5);
  }, [products, query]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    setSearchOpen(false);
    navigate(trimmed ? `/catalog?q=${encodeURIComponent(trimmed)}` : '/catalog');
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-white border-b border-[#E5E5E5]">
      {/* Slim Announcement Bar (hidden on narrow mobile scroll via compact height) */}
      {!bannerDismissed && (
        <div className="relative hidden sm:block bg-black text-white">
          <div className="mx-auto flex h-8 max-w-[1440px] items-center justify-center px-10">
            <button
              type="button"
              onClick={() => setBannerOpen((prev) => !prev)}
              className="inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.12em] uppercase hover:text-neutral-300 transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>Free standard shipping over $100 &amp; extended returns</span>
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform ${bannerOpen ? 'rotate-180' : ''}`}
              />
            </button>
            <button
              type="button"
              onClick={() => setBannerDismissed(true)}
              aria-label="Dismiss announcement"
              className="absolute right-4 text-neutral-400 hover:text-white transition-colors p-1 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          {bannerOpen && (
            <div className="border-t border-white/15 bg-[#111111] px-6 py-4 text-center text-xs text-neutral-200">
              <p className="mx-auto max-w-2xl leading-relaxed">
                Enjoy complimentary standard delivery on orders over $100 (or use code{' '}
                <strong className="text-white">FREESHIP</strong>). Unworn gear may be returned or
                exchanged within 60 days.
              </p>
              <Link
                to="/orders"
                className="mt-2 inline-flex items-center gap-1 font-semibold text-white underline underline-offset-4 hover:text-neutral-300"
              >
                Track an order <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
          )}
        </div>
      )}

      {/* Utility sub-row (desktop only, crisp hairline) */}
      <div className="hidden lg:block border-b border-[#F0F0F0] bg-white">
        <div className="mx-auto flex h-7 max-w-[1440px] items-center justify-end gap-5 px-8 text-[11px] text-[#555555]">
          <Link to="/orders" className="hover:text-black transition-colors whitespace-nowrap">
            Orders &amp; returns
          </Link>
          <Link to="/catalog?sale=true" className="hover:text-black transition-colors whitespace-nowrap">
            End of year sale
          </Link>
          <Link
            to="/admin"
            className="inline-flex items-center gap-1 hover:text-black transition-colors whitespace-nowrap"
          >
            <ShieldCheck className="h-3 w-3" />
            Admin Console
          </Link>
        </div>
      </div>

      {/* Main Navigation Row */}
      <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Left: Mobile toggle + Brand logo */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open navigation menu"
            className="flex h-10 w-10 items-center justify-center text-[#111111] hover:bg-[#F5F5F5] lg:hidden cursor-pointer"
          >
            <Menu className="h-5 w-5" />
          </button>
          <Link to="/" aria-label="SPORTIFY Home" className="inline-flex items-center">
            <BrandLogo size="md" />
          </Link>
        </div>

        {/* Center: Primary navigation links (5 concise single-line links) */}
        <nav aria-label="Primary" className="hidden lg:flex items-center gap-7">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.label}
              to={link.to}
              className="text-[13px] font-semibold tracking-[0.08em] uppercase text-[#111111] hover:underline underline-offset-[18px] decoration-2 whitespace-nowrap shrink-0 py-1"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        {/* Right: Search, Account, Wishlist, Shopping Bag */}
        <div className="flex items-center gap-1 sm:gap-2 shrink-0" ref={searchWrapRef}>
          {/* Desktop search field */}
          <div className="relative hidden md:block">
            <form
              onSubmit={handleSearchSubmit}
              className="flex h-9 w-48 xl:w-56 items-center border border-[#D4D4D4] bg-[#F5F5F5] px-3 focus-within:border-black focus-within:bg-white transition-colors"
            >
              <input
                ref={searchInputRef}
                type="search"
                value={query}
                onFocus={() => setSearchOpen(true)}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setSearchOpen(true);
                }}
                placeholder="Search gear"
                aria-label="Search products"
                className="w-full bg-transparent text-[13px] text-[#111111] placeholder-[#6B6B6B] outline-none"
              />
              <button
                type="submit"
                aria-label="Submit search"
                className="text-[#111111] hover:opacity-70 cursor-pointer shrink-0 ml-1"
              >
                <Search className="h-4 w-4" />
              </button>
            </form>

            {searchOpen && (
              <div className="absolute right-0 top-11 w-80 bg-white border border-[#E5E5E5] shadow-xl p-3 z-50">
                <div className="flex items-center justify-between pb-2 mb-2 border-b border-[#EFEFEF]">
                  <span className="text-[11px] font-semibold tracking-wider uppercase text-[#666666]">
                    {query.trim() ? 'Matching Products' : 'Popular Right Now'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSearchOpen(false)}
                    className="text-xs text-[#666666] hover:text-black cursor-pointer"
                  >
                    Close
                  </button>
                </div>
                {searchResults.length === 0 ? (
                  <p className="py-4 text-center text-xs text-[#666666]">
                    No products matched &ldquo;{query}&rdquo;.
                  </p>
                ) : (
                  <ul className="space-y-1">
                    {searchResults.map((product) => (
                      <li key={product.id}>
                        <Link
                          to={`/product/${product.slug}`}
                          onClick={() => setSearchOpen(false)}
                          className="flex items-center gap-3 p-1.5 hover:bg-[#F5F5F5] transition-colors"
                        >
                          <div className="h-11 w-14 shrink-0 overflow-hidden bg-[#F5F5F5]">
                            <SafeImage
                              src={product.images[0]}
                              alt={product.name}
                              className="h-full w-full object-cover"
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-[13px] font-semibold text-[#111111] truncate">
                              {product.name}
                            </p>
                            <p className="text-xs text-[#666666] tabular-nums">
                              ${product.price} · {product.categoryLabel}
                            </p>
                          </div>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
                <button
                  type="button"
                  onClick={handleSearchSubmit}
                  className="mt-2 flex w-full items-center justify-center gap-1.5 border-t border-[#EFEFEF] pt-2.5 text-xs font-semibold text-black hover:underline cursor-pointer"
                >
                  View all results <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>

          {/* Mobile search toggle */}
          <button
            type="button"
            onClick={() => navigate('/catalog')}
            aria-label="Search catalog"
            className="flex h-10 w-10 items-center justify-center text-[#111111] hover:bg-[#F5F5F5] md:hidden cursor-pointer"
          >
            <Search className="h-5 w-5" />
          </button>

          {/* Account */}
          <Link
            to="/account"
            aria-label={user ? 'My account' : 'Sign in'}
            className="relative flex h-10 w-10 items-center justify-center text-[#111111] hover:bg-[#F5F5F5] transition-colors"
            title={user ? `${user.firstName} ${user.lastName}` : 'Account'}
          >
            <User className="h-5 w-5" />
            {user && (
              <span className="absolute top-1.5 right-1.5 flex h-4 min-w-4 items-center justify-center bg-[#467867] px-1 text-[9px] font-bold text-white leading-none">
                {user.role === 'admin' ? 'A' : '1'}
              </span>
            )}
          </Link>

          {/* Wishlist */}
          <Link
            to="/wishlist"
            aria-label="Wishlist"
            className="relative flex h-10 w-10 items-center justify-center text-[#111111] hover:bg-[#F5F5F5] transition-colors"
          >
            <Heart className="h-5 w-5" />
            {wishlist.length > 0 && (
              <span className="absolute top-1.5 right-1.5 flex h-4 min-w-4 items-center justify-center bg-black px-1 text-[10px] font-semibold text-white tabular-nums leading-none">
                {wishlist.length}
              </span>
            )}
          </Link>

          {/* Shopping Bag */}
          <button
            type="button"
            onClick={openCart}
            aria-label={`Shopping bag with ${itemCount} items`}
            className="relative flex h-10 w-10 items-center justify-center text-[#111111] hover:bg-[#F5F5F5] transition-colors cursor-pointer"
          >
            <ShoppingBag className="h-5 w-5" />
            {itemCount > 0 && (
              <span className="absolute top-1.5 right-1.5 flex h-4 min-w-4 items-center justify-center bg-black px-1 text-[10px] font-semibold text-white tabular-nums leading-none">
                {itemCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="fixed inset-y-0 left-0 flex w-full max-w-xs flex-col bg-white shadow-2xl">
            <div className="flex h-14 items-center justify-between border-b border-[#E5E5E5] px-5">
              <BrandLogo size="sm" />
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="flex h-10 w-10 items-center justify-center text-black hover:bg-[#F5F5F5] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto px-5 py-6">
              <form
                onSubmit={handleSearchSubmit}
                className="mb-6 flex h-11 items-center border border-[#D4D4D4] bg-[#F5F5F5] px-3"
              >
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search footwear, apparel..."
                  className="w-full bg-transparent text-sm text-[#111111] outline-none"
                />
                <button type="submit" aria-label="Search" className="p-1 cursor-pointer">
                  <Search className="h-4 w-4" />
                </button>
              </form>
              <ul className="space-y-1 border-b border-[#E5E5E5] pb-5">
                {NAV_LINKS.map((link) => (
                  <li key={link.label}>
                    <Link
                      to={link.to}
                      className="flex items-center justify-between py-3 text-base font-semibold tracking-wide uppercase text-[#111111] hover:pl-1 transition-all"
                    >
                      {link.label}
                      <ArrowRight className="h-4 w-4 text-[#767677]" />
                    </Link>
                  </li>
                ))}
                <li>
                  <Link
                    to="/catalog"
                    className="flex items-center justify-between py-3 text-base font-semibold tracking-wide uppercase text-[#111111]"
                  >
                    Shop All
                    <ArrowRight className="h-4 w-4 text-[#767677]" />
                  </Link>
                </li>
              </ul>
              <ul className="space-y-2 pt-5 text-sm text-[#333333]">
                <li>
                  <Link to="/account" className="block py-2 hover:text-black">
                    {user ? `Account (${user.firstName})` : 'Sign In / Register'}
                  </Link>
                </li>
                <li>
                  <Link to="/wishlist" className="block py-2 hover:text-black">
                    Wishlist ({wishlist.length})
                  </Link>
                </li>
                <li>
                  <Link to="/orders" className="block py-2 hover:text-black">
                    Orders &amp; Tracking
                  </Link>
                </li>
                <li>
                  <Link to="/admin" className="block py-2 font-medium text-black">
                    Admin Console
                  </Link>
                </li>
              </ul>
            </nav>
          </aside>
        </div>
      )}
    </header>
  );
};
