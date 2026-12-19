import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { SafeImage } from '../components/SafeImage';
import { ASSETS } from '../data/catalogData';

export const AboutPage: React.FC = () => {
  return (
    <main className="w-full bg-white">
      <section className="bg-black text-white">
        <div className="mx-auto max-w-[1440px] px-6 py-20 lg:px-10">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-neutral-400">
            About SPORTIFY
          </p>
          <h1 className="mt-3 max-w-3xl font-display text-5xl sm:text-6xl font-extrabold uppercase tracking-tight leading-[0.95] headline-balance">
            Built for Athletes, Engineered for Everyday Movement
          </h1>
          <p className="mt-5 max-w-2xl text-[15px] leading-relaxed text-neutral-300">
            SPORTIFY designs minimalist monochrome footwear, technical running gear, and heavyweight
            training apparel stripped of clutter. Every piece balances architectural proportion with
            wear-tested performance.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-[1440px] px-6 py-16 lg:px-10">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-2 items-center">
          <div className="aspect-[4/3] w-full overflow-hidden bg-[#F5F5F5]">
            <SafeImage
              src={ASSETS.marathonRunners}
              alt="SPORTIFY athletes running along a mountain pass"
              className="h-full w-full object-cover"
            />
          </div>
          <div className="space-y-5">
            <h2 className="font-display text-4xl font-extrabold uppercase text-black">
              Material First Design
            </h2>
            <p className="text-[15px] leading-relaxed text-[#333333]">
              From dual-density nitrogen midsoles and articulated carbon plates to 420 GSM organic
              cotton rib knits, we select fabrics for longevity, breathability, and clean structure.
            </p>
            <div className="grid grid-cols-3 gap-4 border-t border-[#E5E5E5] pt-6 tabular-nums">
              <div>
                <p className="font-display text-4xl font-extrabold text-black">60</p>
                <p className="text-xs text-[#666666] mt-1">Day wear guarantee</p>
              </div>
              <div>
                <p className="font-display text-4xl font-extrabold text-black">6</p>
                <p className="text-xs text-[#666666] mt-1">Core sport lines</p>
              </div>
              <div>
                <p className="font-display text-4xl font-extrabold text-black">4.8</p>
                <p className="text-xs text-[#666666] mt-1">Avg customer rating</p>
              </div>
            </div>
            <Link
              to="/catalog"
              className="mt-2 inline-flex h-11 items-center gap-2 bg-black px-6 text-xs font-bold uppercase tracking-[0.12em] text-white hover:bg-neutral-800 transition-colors"
            >
              Shop Collection <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
};
