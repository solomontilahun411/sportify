import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { HERO_SLIDES } from '../data/megaMenuData';
import { SafeImage } from './SafeImage';

export const HeroCarousel: React.FC = () => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const slideCount = HERO_SLIDES.length;
  const activeSlide = HERO_SLIDES[activeIndex] ?? HERO_SLIDES[0];

  const goPrev = () => setActiveIndex((prev) => (prev - 1 + slideCount) % slideCount);
  const goNext = () => setActiveIndex((prev) => (prev + 1) % slideCount);

  useEffect(() => {
    if (isPaused) return;
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % slideCount);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [isPaused, slideCount]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLElement>) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      goPrev();
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      goNext();
    }
  };

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Featured seasonal campaigns"
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)}
      onBlur={() => setIsPaused(false)}
      className="relative w-full overflow-hidden bg-[#121210] min-h-[500px] sm:min-h-[560px] lg:min-h-[620px] flex items-end outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-inset"
    >
      {/* Background images crossfade (compositor-only opacity/transform) */}
      {HERO_SLIDES.map((slide, idx) => {
        const isActive = idx === activeIndex;
        return (
          <div
            key={slide.id}
            aria-hidden={!isActive}
            className={`absolute inset-0 flex items-center justify-center overflow-hidden transition-opacity duration-700 ${
              isActive ? 'opacity-100 z-0' : 'opacity-0 pointer-events-none'
            }`}
          >
            <SafeImage
              src={slide.image}
              alt={slide.imageAlt}
              loading={idx === 0 ? 'eager' : 'lazy'}
              className={`h-full w-full object-cover object-center transition-transform duration-700 ${
                isActive ? 'scale-[1.04]' : 'scale-[1.08]'
              }`}
            />
            <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/30 to-black/70" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-black/20" />
          </div>
        );
      })}

      {/* Slide Content */}
      <div className="relative z-10 mx-auto flex w-full max-w-[1440px] flex-col justify-between gap-10 px-6 pb-16 pt-20 sm:px-8 lg:flex-row lg:items-end lg:px-12 lg:pb-20">
        <div className="max-w-lg">
          <p className="inline-block bg-white px-2.5 py-1 text-xs font-bold tracking-[0.14em] uppercase text-black">
            {activeSlide.eyebrow}
          </p>
          <h1 className="mt-3 font-display text-5xl sm:text-6xl lg:text-7xl font-extrabold uppercase tracking-tight text-white leading-[0.96] headline-balance">
            {activeSlide.headline}
          </h1>
          <p className="mt-3 max-w-md text-[15px] sm:text-base text-neutral-100 leading-relaxed bg-black/50 px-3 py-2 backdrop-blur-[2px]">
            {activeSlide.subtitle}
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            {activeSlide.ctas.map((cta) => (
              <Link
                key={cta.label}
                to={cta.to}
                className="inline-flex h-11 items-center gap-3 bg-white px-5 text-xs font-bold tracking-[0.12em] uppercase text-black transition-colors hover:bg-neutral-200 whitespace-nowrap"
              >
                <span>{cta.label}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            ))}
          </div>
        </div>

        <div className="hidden sm:block text-right">
          <p className="font-display text-6xl lg:text-8xl font-extrabold uppercase tracking-tight text-white leading-none select-none">
            {activeSlide.displayWord}
          </p>
          <Link
            to={activeSlide.exploreTo}
            className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold tracking-[0.12em] uppercase text-white underline underline-offset-4 hover:text-neutral-300"
          >
            {activeSlide.exploreLabel} <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {/* Bottom Controls: Indicator bars left, Prev/Next arrows right */}
      <div className="absolute bottom-5 left-0 right-0 z-20 mx-auto flex max-w-[1440px] items-center justify-between px-6 sm:px-8 lg:px-12">
        <div className="flex items-center gap-2" role="tablist" aria-label="Choose campaign slide">
          {HERO_SLIDES.map((slide, idx) => {
            const active = idx === activeIndex;
            return (
              <button
                key={slide.id}
                type="button"
                role="tab"
                aria-selected={active}
                aria-label={`Slide ${idx + 1}: ${slide.headline}`}
                onClick={() => setActiveIndex(idx)}
                className={`h-1 transition-all cursor-pointer ${
                  active ? 'w-12 bg-white' : 'w-6 bg-white/40 hover:bg-white/70'
                }`}
              />
            );
          })}
          <span className="ml-2 text-[11px] font-semibold tracking-widest text-white/80 tabular-nums">
            0{activeIndex + 1} / 0{slideCount}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={goPrev}
            aria-label="Previous campaign slide"
            className="flex h-10 w-10 items-center justify-center border border-white/40 bg-black/40 text-white hover:bg-white hover:text-black hover:border-white transition-colors cursor-pointer backdrop-blur-[2px]"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={goNext}
            aria-label="Next campaign slide"
            className="flex h-10 w-10 items-center justify-center border border-white/40 bg-black/40 text-white hover:bg-white hover:text-black hover:border-white transition-colors cursor-pointer backdrop-blur-[2px]"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </section>
  );
};
