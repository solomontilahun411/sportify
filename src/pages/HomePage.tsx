import React, { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { ArticleModal } from '../components/ArticleModal';
import { ProductCard } from '../components/ProductCard';
import { SafeImage } from '../components/SafeImage';
import { useStore } from '../context/StoreContext';
import {
  ASSETS,
  EDITORIAL_ARTICLES,
  QUICK_DIRECTORY_COLUMNS,
  SPORTS_CATEGORIES,
} from '../data/catalogData';
import type { EditorialArticle, ProductCategory } from '../types/store';

const LATEST_TABS: { id: 'all' | ProductCategory; label: string }[] = [
  { id: 'all', label: 'All Drops' },
  { id: 'running-shoes', label: 'Running' },
  { id: 'basketball-shoes', label: 'Basketball' },
  { id: 'lifestyle-sneakers', label: 'Lifestyle' },
  { id: 'sportswear', label: 'Sportswear' },
  { id: 'training-clothes', label: 'Training' },
];


export const HomePage: React.FC = () => {
  const { products } = useStore();
  const [activeTab, setActiveTab] = useState<'all' | ProductCategory>('all');
  const [activeArticle, setActiveArticle] = useState<EditorialArticle | null>(null);
  const sportsScrollRef = useRef<HTMLDivElement>(null);

  const displayedProducts = useMemo(() => {
    const list =
      activeTab === 'all' ? products : products.filter((p) => p.category === activeTab);
    return list.slice(0, 8);
  }, [activeTab, products]);

  const scrollSports = (dir: 'left' | 'right') => {
    if (!sportsScrollRef.current) return;
    sportsScrollRef.current.scrollBy({
      left: dir === 'right' ? 320 : -320,
      behavior: 'smooth',
    });
  };

  return (
    <main className="w-full bg-white">
      {/* Slim Secondary Holiday Offer Strip (matches reference layout) */}
      <div className="w-full border-b border-[#E5E5E5] bg-[#F5F5F5]">
        <Link
          to="/catalog?sale=true"
          className="mx-auto flex h-10 max-w-[1440px] items-center justify-center px-6 text-xs font-medium text-[#111111] hover:underline underline-offset-4 relative"
        >
          <span>Holiday offer: Save up to 20% extra on orders over $120 with code WINTER20.</span>
          <ArrowRight className="ml-2 h-3.5 w-3.5 shrink-0" />
        </Link>
      </div>

      {/* HERO SECTION — Inspired by the Spezial full-bleed dark editorial hero */}
      <section className="relative w-full overflow-hidden bg-[#121210] min-h-[500px] sm:min-h-[560px] lg:min-h-[620px] flex items-end">
        <div className="absolute inset-0 flex items-center justify-center overflow-hidden">
          <SafeImage
            src={ASSETS.heroSneaker}
            alt="Apex Retro Low suede sneakers in warm taupe and chalk"
            loading="eager"
            className="h-full w-full object-cover object-center scale-[1.08]"
          />
          {/* Measured contrast scrims so left copy and right display mark maintain crisp WCAG contrast */}
          <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/25 to-black/70" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/20" />
        </div>

        <div className="relative z-10 mx-auto flex w-full max-w-[1440px] flex-col justify-between gap-10 px-6 pb-12 pt-20 sm:px-8 lg:flex-row lg:items-end lg:px-12 lg:pb-16">
          {/* Left Headline Stack + Gender CTAs */}
          <div className="max-w-lg">
            <p className="inline-block bg-white px-2.5 py-1 text-xs font-bold tracking-[0.14em] uppercase text-black">
              Winter Campaign
            </p>
            <h1 className="mt-3 font-display text-5xl sm:text-6xl lg:text-7xl font-extrabold uppercase tracking-tight text-white leading-[0.96] headline-balance">
              Built For Every Stride
            </h1>
            <p className="mt-3 max-w-md text-[15px] sm:text-base text-neutral-100 leading-relaxed bg-black/50 px-3 py-2 backdrop-blur-[2px]">
              Minimalist suede icons, carbon-plate runners, and heavyweight knit layers crafted for
              daily movement.
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                to="/catalog?gender=men"
                className="inline-flex h-11 items-center gap-3 bg-white px-5 text-xs font-bold tracking-[0.12em] uppercase text-black transition-colors hover:bg-neutral-200 whitespace-nowrap"
              >
                <span>Men</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/catalog?gender=women"
                className="inline-flex h-11 items-center gap-3 bg-white px-5 text-xs font-bold tracking-[0.12em] uppercase text-black transition-colors hover:bg-neutral-200 whitespace-nowrap"
              >
                <span>Women</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/catalog?gender=kids"
                className="inline-flex h-11 items-center gap-3 bg-white px-5 text-xs font-bold tracking-[0.12em] uppercase text-black transition-colors hover:bg-neutral-200 whitespace-nowrap"
              >
                <span>Kids</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          {/* Right Signature Display Label echoing "SPEZIAL" */}
          <div className="hidden sm:block text-right">
            <p className="font-display text-6xl lg:text-8xl font-extrabold uppercase tracking-tight text-white leading-none select-none">
              APEX
            </p>
            <Link
              to="/product/apex-retro-low"
              className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold tracking-[0.12em] uppercase text-white underline underline-offset-4 hover:text-neutral-300"
            >
              Explore Apex Retro Low <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </section>

      {/* PROMOTIONAL BANNER — Full-width crisp black UP TO 50% OFF band */}
      <section className="w-full bg-black text-white">
        <div className="mx-auto flex max-w-[1440px] flex-col items-center justify-center px-6 py-11 text-center">
          <h2 className="font-display text-4xl sm:text-5xl font-extrabold uppercase tracking-wide leading-none">
            Up to 50% Off
          </h2>
          <p className="mt-2 text-sm text-neutral-200">
            Save big during our End of Year Sale. No code needed.
          </p>
          <Link
            to="/catalog?sale=true"
            className="mt-6 inline-flex h-11 items-center gap-3 bg-white px-7 text-xs font-bold tracking-[0.14em] uppercase text-black transition-colors hover:bg-neutral-200"
          >
            <span>Shop Now</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* SHOP THE LATEST DROPS — 4-column editorial feature grid */}
      <section className="mx-auto max-w-[1440px] px-4 py-14 sm:px-6 lg:px-10">
        <div className="flex items-end justify-between gap-4 mb-7">
          <h2 className="font-display text-3xl sm:text-4xl font-extrabold uppercase tracking-tight text-black">
            Shop the Latest Drops
          </h2>
          <Link
            to="/catalog"
            className="text-xs font-bold uppercase tracking-[0.1em] text-black underline underline-offset-4 hover:opacity-70 whitespace-nowrap"
          >
            View All
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {/* Card 1: Playoff / Court Powerhouses typographic quadrant */}
          <Link to="/catalog?sport=basketball" className="group flex flex-col">
            <div className="grid aspect-[4/3] grid-cols-2 grid-rows-2 overflow-hidden bg-[#111111]">
              <div className="flex items-center justify-center bg-[#D96B27] text-white font-display text-4xl font-extrabold transition-transform duration-300 group-hover:scale-105">
                01
              </div>
              <div className="flex items-center justify-center bg-[#1F4F3F] text-white font-display text-4xl font-extrabold transition-transform duration-300 group-hover:scale-105">
                02
              </div>
              <div className="flex items-center justify-center bg-[#232323] text-white font-display text-4xl font-extrabold transition-transform duration-300 group-hover:scale-105">
                03
              </div>
              <div className="flex items-center justify-center bg-[#8A1F2B] text-white font-display text-4xl font-extrabold transition-transform duration-300 group-hover:scale-105">
                04
              </div>
            </div>
            <h3 className="mt-3.5 text-sm font-bold uppercase tracking-wider text-black">
              Playoff Powerhouses
            </h3>
            <p className="mt-1 text-[13px] text-[#555555] leading-snug">
              Court-ready silhouettes engineered for championship runs.
            </p>
            <span className="mt-3 text-xs font-bold uppercase tracking-wider text-black underline underline-offset-4 group-hover:opacity-70">
              Shop Now
            </span>
          </Link>

          {/* Card 2: New Year Knit Jacket */}
          <Link to="/product/meridian-knit-track-jacket" className="group flex flex-col">
            <div className="aspect-[4/3] w-full overflow-hidden bg-[#F5F5F5]">
              <SafeImage
                src={ASSETS.knitApparel}
                alt="Meridian Knit Track Jacket collection"
                className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-[1.04]"
              />
            </div>
            <h3 className="mt-3.5 text-sm font-bold uppercase tracking-wider text-black">
              Meridian Knit Jacket
            </h3>
            <p className="mt-1 text-[13px] text-[#555555] leading-snug">
              Heavyweight rib-knit layers for recovery and street travel.
            </p>
            <span className="mt-3 text-xs font-bold uppercase tracking-wider text-black underline underline-offset-4 group-hover:opacity-70">
              Shop Now
            </span>
          </Link>

          {/* Card 3: Surge Court XI */}
          <Link to="/product/surge-court-xi" className="group flex flex-col">
            <div className="aspect-[4/3] w-full overflow-hidden bg-[#F5F5F5]">
              <SafeImage
                src={ASSETS.basketballShoe}
                alt="Surge Court XI basketball sneaker"
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
              />
            </div>
            <h3 className="mt-3.5 text-sm font-bold uppercase tracking-wider text-black">
              Surge Court XI
            </h3>
            <p className="mt-1 text-[13px] text-[#555555] leading-snug">
              Unapologetic lateral grip with dual-chamber court bounce.
            </p>
            <span className="mt-3 text-xs font-bold uppercase tracking-wider text-black underline underline-offset-4 group-hover:opacity-70">
              Shop Now
            </span>
          </Link>

          {/* Card 4: Marathon Collection */}
          <Link to="/catalog?sport=running" className="group flex flex-col">
            <div className="aspect-[4/3] w-full overflow-hidden bg-[#F5F5F5]">
              <SafeImage
                src={ASSETS.marathonRunners}
                alt="2027 Marathon Collection outdoor runners"
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
              />
            </div>
            <h3 className="mt-3.5 text-sm font-bold uppercase tracking-wider text-black">
              2027 Marathon Collection
            </h3>
            <p className="mt-1 text-[13px] text-[#555555] leading-snug">
              Carbon-plate speed and breathable shells built for distance.
            </p>
            <span className="mt-3 text-xs font-bold uppercase tracking-wider text-black underline underline-offset-4 group-hover:opacity-70">
              Shop Now
            </span>
          </Link>
        </div>
      </section>

      {/* FEATURED & LATEST PRODUCTS GRID with interactive filter tabs */}
      <section className="mx-auto max-w-[1440px] border-t border-[#EFEFEF] px-4 py-14 sm:px-6 lg:px-10">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between mb-8">
          <div>
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold uppercase tracking-tight text-black">
              Trending &amp; Latest Products
            </h2>
            <p className="mt-1 text-sm text-[#666666]">
              Performance footwear and apparel filtered live by category.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Filter products by category"
            className="flex flex-wrap items-center gap-1 border border-[#E5E5E5] bg-[#F5F5F5] p-1"
          >
            {LATEST_TABS.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-3 py-1.5 text-xs font-semibold tracking-wide transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-black text-white'
                      : 'text-[#444444] hover:text-black'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-x-5 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
          {displayedProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>

        <div className="mt-12 flex justify-center">
          <Link
            to="/catalog"
            className="inline-flex h-12 items-center gap-3 border border-black bg-white px-8 text-xs font-bold tracking-[0.14em] uppercase text-black transition-colors hover:bg-black hover:text-white"
          >
            <span>Explore Full Catalog ({products.length})</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* SPORTS CATEGORIES — Clean horizontal strip echoing reference Fan Shop */}
      <section className="mx-auto max-w-[1440px] border-t border-[#EFEFEF] px-4 py-14 sm:px-6 lg:px-10">
        <div className="flex items-center justify-between gap-4 mb-7">
          <h2 className="font-display text-3xl sm:text-4xl font-extrabold uppercase tracking-tight text-black">
            Shop by Sport
          </h2>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => scrollSports('left')}
              aria-label="Scroll sports left"
              className="flex h-10 w-10 items-center justify-center border border-[#D4D4D4] text-black hover:bg-black hover:text-white hover:border-black transition-colors cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => scrollSports('right')}
              aria-label="Scroll sports right"
              className="flex h-10 w-10 items-center justify-center border border-[#D4D4D4] text-black hover:bg-black hover:text-white hover:border-black transition-colors cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div
          ref={sportsScrollRef}
          className="sport-scrollbar flex gap-4 overflow-x-auto pb-4 snap-x"
        >
          {SPORTS_CATEGORIES.map((sport) => (
            <Link
              key={sport.slug}
              to={`/catalog?sport=${sport.slug}`}
              className="group relative snap-start w-60 sm:w-64 shrink-0 aspect-[3/4] overflow-hidden bg-[#141414] flex flex-col justify-end"
            >
              <SafeImage
                src={sport.image}
                alt={sport.alt}
                className="absolute inset-0 h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.04]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent transition-opacity duration-300 group-hover:from-black/90" />
              <div className="relative z-10 p-5 text-white">
                <h3 className="font-display text-2xl font-extrabold uppercase tracking-wide leading-none">
                  {sport.name}
                </h3>
                <p className="mt-1.5 text-xs text-neutral-200">{sport.subtitle}</p>
                <span className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.12em] text-white opacity-90 transition-all duration-300 group-hover:translate-x-0.5 group-hover:opacity-100">
                  <span>Shop</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* EDITORIAL RESOURCES SECTION */}
      <section id="editorial" className="mx-auto max-w-[1440px] border-t border-[#EFEFEF] px-4 py-14 sm:px-6 lg:px-10">
        <div className="flex items-end justify-between gap-4 mb-7">
          <h2 className="font-display text-3xl sm:text-4xl font-extrabold uppercase tracking-tight text-black">
            Related Stories &amp; Guides
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {EDITORIAL_ARTICLES.map((article) => (
            <article key={article.id} className="group flex flex-col">
              <button
                type="button"
                onClick={() => setActiveArticle(article)}
                className="text-left flex flex-col h-full cursor-pointer"
              >
                <div className="aspect-[4/3] w-full overflow-hidden bg-[#F5F5F5]">
                  <SafeImage
                    src={article.image}
                    alt={article.title}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                  />
                </div>
                <p className="mt-3 text-[12px] text-[#666666]">
                  {article.category} · {article.readTime}
                </p>
                <h3 className="mt-1 text-[15px] font-bold text-[#111111] leading-snug group-hover:underline underline-offset-4">
                  {article.title}
                </h3>
                <p className="mt-1.5 text-[13px] text-[#555555] leading-relaxed line-clamp-3">
                  {article.excerpt}
                </p>
              </button>
            </article>
          ))}
        </div>
      </section>

      {/* QUICK DIRECTORY MATRIX — Echoing reference Seasonal Footwear / Winter Wardrobe columns */}
      <section className="mx-auto max-w-[1440px] border-t border-[#EFEFEF] px-4 py-14 sm:px-6 lg:px-10">
        <div className="grid grid-cols-2 gap-8 md:grid-cols-4">
          {QUICK_DIRECTORY_COLUMNS.map((col) => (
            <div key={col.heading}>
              <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-black mb-4">
                {col.heading}
              </h3>
              <ul className="space-y-2.5">
                {col.links.map((item) => (
                  <li key={item.label}>
                    <Link
                      to={item.to}
                      className="text-[13px] text-[#555555] hover:text-black hover:underline underline-offset-4 transition-colors"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* BRAND STORY BAND — Authoritative black monochrome section */}
      <section id="brand-story" className="w-full bg-black text-white">
        <div className="mx-auto max-w-4xl px-6 py-20 text-center">
          <h2 className="font-display text-3xl sm:text-5xl font-extrabold uppercase tracking-wide headline-balance">
            Sneakers, Activewear and Sporting Goods
          </h2>
          <p className="mt-6 text-[15px] leading-relaxed text-neutral-300">
            Built for athletes and everyday movers. From carbon-plated marathon runners and hardwood
            basketball shoes to heavyweight knit layers engineered for winter recovery, SPORTIFY
            pairs architectural restraint with dependable technical performance. Every silhouette is
            wear-tested for durability, breathability, and effortless transition from training floor
            to street.
          </p>
          <p className="mt-4 text-[15px] leading-relaxed text-neutral-300">
            Explore seasonal footwear, sweat-wicking training sets, and utility packs backed by
            free shipping over $100 and a 60-day wear guarantee.
          </p>
        </div>
      </section>

      <ArticleModal article={activeArticle} onClose={() => setActiveArticle(null)} />
    </main>
  );
};
