import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  ChevronDown,
  ChevronRight,
  Heart,
  Menu,
  Search,
  ShoppingBag,
  User,
  X,
  ArrowRight,
  Clock,
  GitCompareArrows,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useCompare } from '../context/CompareContext';
import { useCurrency } from '../context/CurrencyContext';
import { useLanguage } from '../context/LanguageContext';
import { useStore } from '../context/StoreContext';
import { MEGA_MENUS } from '../data/megaMenuData';
import type { TranslationKey } from '../utils/compareAndI18n';
import {
  addRecentSearch,
  loadRecentSearches,
  POPULAR_SEARCH_TERMS,
  removeRecentSearch,
  saveRecentSearches,
} from '../utils/smartSearchLogic';
import { BrandLogo } from './BrandLogo';
import { CurrencySwitcher } from './CurrencySwitcher';
import { LanguageSwitcher } from './LanguageSwitcher';
import { PWAInstallButton } from './PWAInstallButton';
import { SafeImage } from './SafeImage';
import { searchProducts } from '../utils/storeAnalytics';

const NAV_KEY_MAP: Record<string, TranslationKey> = {
  men: 'nav.men',
  women: 'nav.women',
  kids: 'nav.kids',
  sale: 'nav.sale',
  sports: 'nav.sports',
};

const NAV_LINKS = MEGA_MENUS.map((m) => ({ id: m.id, label: m.label, to: m.to }));

export const Header: React.FC = () => {
  const { products } = useStore();
  const { user, wishlist } = useAuth();
  const { itemCount, openCart } = useCart();
  const { compareIds } = useCompare();
  const { formatPrice } = useCurrency();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();

  const [bannerOpen, setBannerOpen] = useState(false);
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [activeMegaId, setActiveMegaId] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [recentSearches, setRecentSearches] = useState<string[]>(() => loadRecentSearches());
  const [activeIndex, setActiveIndex] = useState(-1);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const mobileSearchInputRef = useRef<HTMLInputElement>(null);
  const searchWrapRef = useRef<HTMLDivElement>(null);
  const megaWrapRef = useRef<HTMLElement>(null);
  const megaCloseTimerRef = useRef<number | null>(null);

  const activeMega = useMemo(
    () => MEGA_MENUS.find((m) => m.id === activeMegaId) ?? null,
    [activeMegaId]
  );

  const scheduleMegaClose = () => {
    if (megaCloseTimerRef.current) window.clearTimeout(megaCloseTimerRef.current);
    megaCloseTimerRef.current = window.setTimeout(() => setActiveMegaId(null), 160);
  };

  const openMegaMenu = (id: string) => {
    if (megaCloseTimerRef.current) window.clearTimeout(megaCloseTimerRef.current);
    setActiveMegaId(id);
  };

  useEffect(() => {
    setMobileMenuOpen(false);
    setMobileSearchOpen(false);
    setSearchOpen(false);
    setBannerOpen(false);
    setActiveMegaId(null);
    setActiveIndex(-1);
  }, [location.pathname, location.search]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActiveMegaId(null);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => {
      window.removeEventListener('keydown', handleKey);
      if (megaCloseTimerRef.current) window.clearTimeout(megaCloseTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (searchOpen) {
      window.setTimeout(() => searchInputRef.current?.focus(), 40);
    }
  }, [searchOpen]);

  useEffect(() => {
    if (mobileSearchOpen) {
      window.setTimeout(() => mobileSearchInputRef.current?.focus(), 40);
    }
  }, [mobileSearchOpen]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (searchWrapRef.current && !searchWrapRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
        setActiveIndex(-1);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const searchData = useMemo(() => searchProducts(products, query, 5), [products, query]);
  const mobileSearchData = useMemo(() => searchProducts(products, query, 6), [products, query]);
  const searchResults = searchData.matches;

  const persistSearchTerm = (rawTerm: string) => {
    const next = addRecentSearch(recentSearches, rawTerm);
    if (next !== recentSearches) {
      setRecentSearches(next);
      saveRecentSearches(next);
    }
  };

  const handleRemoveRecent = (term: string) => {
    const next = removeRecentSearch(recentSearches, term);
    setRecentSearches(next);
    saveRecentSearches(next);
  };

  const handleClearRecent = () => {
    setRecentSearches([]);
    saveRecentSearches([]);
  };

  const runQuickSearch = (term: string) => {
    setQuery(term);
    persistSearchTerm(term);
    setSearchOpen(false);
    setMobileSearchOpen(false);
    setActiveIndex(-1);
    navigate(`/catalog?q=${encodeURIComponent(term)}`);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (trimmed) persistSearchTerm(trimmed);
    setSearchOpen(false);
    setMobileSearchOpen(false);
    setActiveIndex(-1);
    navigate(trimmed ? `/catalog?q=${encodeURIComponent(trimmed)}` : '/catalog');
  };

  const handleDesktopSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      setSearchOpen(false);
      setActiveIndex(-1);
      searchInputRef.current?.blur();
      return;
    }
    if (!searchOpen && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      setSearchOpen(true);
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (searchResults.length > 0) {
        setActiveIndex((prev) => (prev + 1) % searchResults.length);
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (searchResults.length > 0) {
        setActiveIndex((prev) => (prev <= 0 ? searchResults.length - 1 : prev - 1));
      }
    } else if (e.key === 'Enter' && activeIndex >= 0 && searchResults[activeIndex]) {
      e.preventDefault();
      const target = searchResults[activeIndex];
      setSearchOpen(false);
      setActiveIndex(-1);
      navigate(`/product/${target.slug}`);
    }
  };

  return (
    <header
      ref={megaWrapRef}
      onMouseLeave={scheduleMegaClose}
      className="sticky top-0 z-40 w-full bg-white border-b border-[#E5E5E5] print:hidden"
    >
      {/* Slim Announcement Bar (hidden on narrow mobile scroll via compact height) */}
      {!bannerDismissed && (
        <div className="relative hidden sm:block bg-black text-white">
          <div className="mx-auto flex h-8 max-w-[1440px] items-center justify-center px-10">
            <button
              type="button"
              onClick={() => setBannerOpen((prev) => !prev)}
              className="inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.12em] uppercase hover:text-neutral-300 transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>{t('header.announcement')}</span>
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
            {t('header.ordersReturns')}
          </Link>
          <Link to="/gift-cards" className="hover:text-black transition-colors whitespace-nowrap">
            {t('header.giftCards')}
          </Link>
          <Link to="/catalog?sale=true" className="hover:text-black transition-colors whitespace-nowrap">
            {t('header.endOfYearSale')}
          </Link>
          {compareIds.length > 0 && (
            <Link
              to="/compare"
              className="inline-flex items-center gap-1 font-semibold text-black hover:underline underline-offset-4 whitespace-nowrap tabular-nums"
            >
              <GitCompareArrows className="h-3 w-3" />
              {t('header.compare')} ({compareIds.length})
            </Link>
          )}
          <Link
            to="/admin"
            className="inline-flex items-center gap-1 hover:text-black transition-colors whitespace-nowrap"
          >
            <ShieldCheck className="h-3 w-3" />
            {t('header.adminConsole')}
          </Link>
          <PWAInstallButton variant="utility" />
          <LanguageSwitcher variant="header" />
          <CurrencySwitcher variant="header" />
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

        {/* Center: Primary navigation links (5 concise single-line links with desktop Mega Menu) */}
        <nav aria-label="Primary" className="hidden lg:flex items-center gap-7 h-full">
          {NAV_LINKS.map((link) => {
            const isOpen = activeMegaId === link.id;
            return (
              <div
                key={link.id}
                onMouseEnter={() => openMegaMenu(link.id)}
                className="relative flex items-center h-full"
              >
                <Link
                  to={link.to}
                  aria-expanded={isOpen}
                  aria-haspopup="true"
                  onFocus={() => openMegaMenu(link.id)}
                  onClick={() => setActiveMegaId(null)}
                  className={`inline-flex items-center gap-1 text-[13px] font-semibold tracking-[0.08em] uppercase text-[#111111] whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                    isOpen ? 'border-black' : 'border-transparent hover:border-black'
                  }`}
                >
                  <span>{NAV_KEY_MAP[link.id] ? t(NAV_KEY_MAP[link.id]) : link.label}</span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 transition-transform duration-150 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </Link>
              </div>
            );
          })}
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
                type="text"
                role="searchbox"
                value={query}
                onFocus={() => setSearchOpen(true)}
                onKeyDown={handleDesktopSearchKeyDown}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setSearchOpen(true);
                  setActiveIndex(-1);
                }}
                placeholder={t('header.searchPlaceholder')}
                aria-label="Search products"
                aria-expanded={searchOpen}
                aria-controls="header-live-search-results"
                aria-autocomplete="list"
                className="w-full bg-transparent text-[13px] text-[#111111] placeholder-[#6B6B6B] outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    setActiveIndex(-1);
                    searchInputRef.current?.focus();
                  }}
                  aria-label="Clear search query"
                  className="text-[#767677] hover:text-black cursor-pointer shrink-0 mr-1"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
              <button
                type="submit"
                aria-label="Submit search"
                className="text-[#111111] hover:opacity-70 cursor-pointer shrink-0 ml-1"
              >
                <Search className="h-4 w-4" />
              </button>
            </form>

            {searchOpen && (
              <div
                id="header-live-search-results"
                role="listbox"
                className="absolute right-0 top-11 w-[380px] bg-white border border-[#E5E5E5] shadow-xl p-3.5 z-50"
              >
                {!query.trim() && (
                  <div className="mb-3 space-y-3 border-b border-[#EFEFEF] pb-3">
                    {recentSearches.length > 0 && (
                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#666666]">
                            <Clock className="h-3 w-3" />
                            {t('search.recentSearches')}
                          </span>
                          <button
                            type="button"
                            onClick={handleClearRecent}
                            className="text-[10px] font-semibold text-[#666666] underline underline-offset-2 hover:text-black cursor-pointer"
                          >
                            {t('search.clearAll')}
                          </button>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {recentSearches.map((term) => (
                            <span
                              key={term}
                              className="inline-flex items-center border border-[#D4D4D4] bg-[#FAFAFA] text-[11px] text-black"
                            >
                              <button
                                type="button"
                                onClick={() => runQuickSearch(term)}
                                className="px-2 py-1 hover:bg-black hover:text-white transition-colors cursor-pointer"
                              >
                                {term}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleRemoveRecent(term)}
                                aria-label={`Remove ${term} from recent searches`}
                                className="px-1 py-1 text-[#767677] hover:text-black cursor-pointer"
                              >
                                <X className="h-3 w-3" />
                              </button>
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-[#666666] mb-1.5">
                        {t('search.popularSearches')}
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {POPULAR_SEARCH_TERMS.map((term) => (
                          <button
                            key={term}
                            type="button"
                            onClick={() => runQuickSearch(term)}
                            className="border border-[#E0E0E0] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#333333] hover:border-black hover:bg-black hover:text-white transition-colors cursor-pointer"
                          >
                            {term}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-between pb-2 mb-2 border-b border-[#EFEFEF]">
                  <span className="text-[11px] font-semibold tracking-wider uppercase text-[#666666]">
                    {query.trim()
                      ? `${searchData.totalMatches} ${
                          searchData.totalMatches === 1 ? t('search.result') : t('search.results')
                        }`
                      : t('search.popularRightNow')}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchOpen(false);
                      setActiveIndex(-1);
                    }}
                    className="text-xs text-[#666666] hover:text-black cursor-pointer"
                  >
                    {t('search.close')}
                  </button>
                </div>
                {searchResults.length === 0 ? (
                  <p className="py-5 text-center text-xs text-[#666666]">
                    {t('search.noMatches')} &ldquo;{query}&rdquo;.
                  </p>
                ) : (
                  <ul className="space-y-1">
                    {searchResults.map((product, idx) => {
                      const isActive = idx === activeIndex;
                      return (
                        <li key={product.id} role="option" aria-selected={isActive}>
                          <Link
                            to={`/product/${product.slug}`}
                            onMouseEnter={() => setActiveIndex(idx)}
                            onClick={() => {
                              if (query.trim()) persistSearchTerm(query.trim());
                              setSearchOpen(false);
                              setActiveIndex(-1);
                            }}
                            className={`flex items-center gap-3 p-1.5 transition-colors ${
                              isActive ? 'bg-[#EFEFEF]' : 'hover:bg-[#F5F5F5]'
                            }`}
                          >
                            <div className="h-12 w-14 shrink-0 overflow-hidden bg-[#F5F5F5]">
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
                              <p className="text-[11px] text-[#666666] truncate">
                                {product.sportLabel} · {product.categoryLabel}
                              </p>
                              <div className="mt-0.5 flex items-center gap-2 text-xs tabular-nums">
                                <span className="font-semibold text-black">
                                  {formatPrice(product.price, { compact: true })}
                                </span>
                                {product.originalPrice && product.originalPrice > product.price && (
                                  <>
                                    <span className="text-[#888888] line-through">
                                      {formatPrice(product.originalPrice, { compact: true })}
                                    </span>
                                    {product.discountPercent && (
                                      <span className="text-[10px] font-bold text-[#467867]">
                                        -{product.discountPercent}%
                                      </span>
                                    )}
                                  </>
                                )}
                              </div>
                            </div>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                )}
                <button
                  type="button"
                  onClick={handleSearchSubmit}
                  className="mt-2 flex w-full items-center justify-center gap-1.5 border-t border-[#EFEFEF] pt-2.5 text-xs font-semibold text-black hover:underline cursor-pointer"
                >
                  {t('search.viewAll')} {searchData.totalMatches} {t('search.results')}{' '}
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>

          {/* Mobile search toggle */}
          <button
            type="button"
            onClick={() => setMobileSearchOpen(true)}
            aria-label="Open live search"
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

      {/* Desktop Mega Menu Panel */}
      {activeMega && (
        <div
          role="region"
          aria-label={`${activeMega.label} category menu`}
          onMouseEnter={() => openMegaMenu(activeMega.id)}
          onMouseLeave={scheduleMegaClose}
          className="hidden lg:block absolute left-0 right-0 top-full z-40 border-b border-[#E5E5E5] bg-white shadow-xl"
        >
          <div className="mx-auto grid max-w-[1440px] grid-cols-[1fr_320px] gap-10 px-10 py-8">
            <div className="grid grid-cols-3 gap-8">
              {activeMega.columns.map((col) => (
                <div key={col.heading}>
                  <p className="text-xs font-bold uppercase tracking-[0.12em] text-black mb-3.5">
                    {col.heading}
                  </p>
                  <ul className="space-y-2.5">
                    {col.links.map((item) => (
                      <li key={item.label}>
                        <Link
                          to={item.to}
                          onClick={() => setActiveMegaId(null)}
                          className={`inline-flex items-center gap-1 text-[13px] hover:underline underline-offset-4 transition-colors ${
                            item.highlight
                              ? 'font-bold text-[#467867]'
                              : 'text-[#444444] hover:text-black'
                          }`}
                        >
                          <span>{item.label}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>

            <Link
              to={activeMega.featured.to}
              onClick={() => setActiveMegaId(null)}
              className="group flex flex-col bg-[#F5F5F5] border border-[#E5E5E5] hover:border-black transition-colors"
            >
              <div className="aspect-[16/10] w-full overflow-hidden bg-[#EAEAEA]">
                <SafeImage
                  src={activeMega.featured.image}
                  alt={activeMega.featured.title}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                />
              </div>
              <div className="p-4">
                <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#666666]">
                  {activeMega.featured.eyebrow}
                </p>
                <p className="mt-1 text-sm font-bold text-black">{activeMega.featured.title}</p>
                <p className="mt-1 text-xs text-[#555555] leading-snug">
                  {activeMega.featured.subtitle}
                </p>
                <span className="mt-3 inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-black">
                  Explore <ChevronRight className="h-3.5 w-3.5" />
                </span>
              </div>
            </Link>
          </div>
          <div className="border-t border-[#F0F0F0] bg-[#FAFAFA]">
            <div className="mx-auto flex max-w-[1440px] items-center justify-between px-10 py-2.5 text-xs">
              <Link
                to={activeMega.to}
                onClick={() => setActiveMegaId(null)}
                className="inline-flex items-center gap-1.5 font-bold uppercase tracking-wider text-black hover:underline underline-offset-4"
              >
                Shop All {activeMega.label} <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <button
                type="button"
                onClick={() => setActiveMegaId(null)}
                className="text-[#666666] hover:text-black cursor-pointer"
              >
                Close menu
              </button>
            </div>
          </div>
        </div>
      )}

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
                  <li key={link.id}>
                    <Link
                      to={link.to}
                      className="flex items-center justify-between py-3 text-base font-semibold tracking-wide uppercase text-[#111111] hover:pl-1 transition-all"
                    >
                      {NAV_KEY_MAP[link.id] ? t(NAV_KEY_MAP[link.id]) : link.label}
                      <ArrowRight className="h-4 w-4 text-[#767677]" />
                    </Link>
                  </li>
                ))}
                <li>
                  <Link
                    to="/catalog"
                    className="flex items-center justify-between py-3 text-base font-semibold tracking-wide uppercase text-[#111111]"
                  >
                    {t('header.shopAll')}
                    <ArrowRight className="h-4 w-4 text-[#767677]" />
                  </Link>
                </li>
              </ul>
              <ul className="space-y-2 pt-5 text-sm text-[#333333]">
                <li>
                  <Link to="/account" className="block py-2 hover:text-black">
                    {user ? `${user.firstName}` : t('header.signInRegister')}
                  </Link>
                </li>
                <li>
                  <Link to="/wishlist" className="block py-2 hover:text-black">
                    {t('header.wishlist')} ({wishlist.length})
                  </Link>
                </li>
                <li>
                  <Link to="/compare" className="flex items-center gap-2 py-2 hover:text-black">
                    <GitCompareArrows className="h-4 w-4" />
                    <span>
                      {t('header.compare')} ({compareIds.length})
                    </span>
                  </Link>
                </li>
                <li>
                  <Link to="/orders" className="block py-2 hover:text-black">
                    {t('header.ordersTracking')}
                  </Link>
                </li>
                <li>
                  <Link to="/gift-cards" className="block py-2 hover:text-black">
                    {t('header.giftCards')}
                  </Link>
                </li>
                <li>
                  <Link to="/admin" className="block py-2 font-medium text-black">
                    {t('header.adminConsole')}
                  </Link>
                </li>
                <li className="pt-2">
                  <LanguageSwitcher variant="menu" />
                </li>
                <li>
                  <PWAInstallButton variant="menu" />
                </li>
              </ul>
            </nav>
          </aside>
        </div>
      )}
      {/* Mobile Live Search Overlay */}
      {mobileSearchOpen && (
        <div className="fixed inset-0 z-50 md:hidden bg-white flex flex-col">
          <form
            onSubmit={handleSearchSubmit}
            className="flex h-14 shrink-0 items-center gap-2 border-b border-[#E5E5E5] px-4"
          >
            <Search className="h-4 w-4 text-[#666666] shrink-0" />
            <input
              ref={mobileSearchInputRef}
              type="text"
              role="searchbox"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') setMobileSearchOpen(false);
              }}
              placeholder={t('header.searchPlaceholder')}
              aria-label="Search products on mobile"
              className="flex-1 bg-transparent text-sm text-[#111111] outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="p-1 text-[#767677] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            )}
            <button
              type="button"
              onClick={() => setMobileSearchOpen(false)}
              className="text-xs font-semibold uppercase tracking-wider text-black px-2 py-1 cursor-pointer"
            >
              {t('search.cancel')}
            </button>
          </form>
          <div className="flex-1 overflow-y-auto p-4">
            {!query.trim() && (
              <div className="mb-4 space-y-3 border-b border-[#EFEFEF] pb-3.5">
                {recentSearches.length > 0 && (
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#666666]">
                        <Clock className="h-3 w-3" />
                        {t('search.recentSearches')}
                      </span>
                      <button
                        type="button"
                        onClick={handleClearRecent}
                        className="text-[10px] font-semibold text-[#666666] underline cursor-pointer"
                      >
                        {t('search.clearAll')}
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {recentSearches.map((term) => (
                        <span
                          key={term}
                          className="inline-flex items-center border border-[#D4D4D4] bg-[#FAFAFA] text-xs text-black"
                        >
                          <button
                            type="button"
                            onClick={() => runQuickSearch(term)}
                            className="px-2.5 py-1.5 cursor-pointer"
                          >
                            {term}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveRecent(term)}
                            aria-label={`Remove ${term} from recent searches`}
                            className="px-1.5 py-1.5 text-[#767677] cursor-pointer"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  </div>
                )}
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#666666] mb-1.5">
                    {t('search.popularSearches')}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {POPULAR_SEARCH_TERMS.map((term) => (
                      <button
                        key={term}
                        type="button"
                        onClick={() => runQuickSearch(term)}
                        className="border border-[#E0E0E0] bg-white px-3 py-1.5 text-xs font-semibold text-[#333333] cursor-pointer"
                      >
                        {term}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#666666] mb-2">
              {query.trim()
                ? `${mobileSearchData.totalMatches} ${
                    mobileSearchData.totalMatches === 1
                      ? t('search.result')
                      : t('search.results')
                  }`
                : t('search.popularRightNow')}
            </p>
            {mobileSearchData.matches.length === 0 ? (
              <p className="py-8 text-center text-xs text-[#666666]">
                {t('search.noMatches')} &ldquo;{query}&rdquo;.
              </p>
            ) : (
              <ul className="divide-y divide-[#F0F0F0]">
                {mobileSearchData.matches.map((product) => (
                  <li key={product.id}>
                    <Link
                      to={`/product/${product.slug}`}
                      onClick={() => {
                        if (query.trim()) persistSearchTerm(query.trim());
                        setMobileSearchOpen(false);
                      }}
                      className="flex items-center gap-3 py-2.5"
                    >
                      <div className="h-12 w-14 shrink-0 overflow-hidden bg-[#F5F5F5]">
                        <SafeImage
                          src={product.images[0]}
                          alt={product.name}
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-[#111111] truncate">
                          {product.name}
                        </p>
                        <p className="text-[11px] text-[#666666] truncate">
                          {product.sportLabel} · {product.categoryLabel}
                        </p>
                      </div>
                      <div className="text-right tabular-nums shrink-0">
                        <p className="text-sm font-semibold text-black">
                          {formatPrice(product.price, { compact: true })}
                        </p>
                        {product.originalPrice && product.originalPrice > product.price && (
                          <p className="text-[11px] text-[#888888] line-through">
                            {formatPrice(product.originalPrice, { compact: true })}
                          </p>
                        )}
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="shrink-0 border-t border-[#E5E5E5] bg-white p-3">
            <button
              type="button"
              onClick={handleSearchSubmit}
              className="flex h-11 w-full items-center justify-center gap-2 bg-black text-xs font-bold uppercase tracking-wider text-white cursor-pointer"
            >
              {t('search.viewAll')} {mobileSearchData.totalMatches} {t('search.results')}{' '}
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
