import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

export const NotFoundPage: React.FC = () => {
  return (
    <main className="mx-auto flex max-w-2xl flex-col items-center justify-center px-6 py-28 text-center">
      <p className="font-display text-7xl sm:text-8xl font-extrabold text-black leading-none tabular-nums">
        404
      </p>
      <h1 className="mt-3 font-display text-3xl sm:text-4xl font-extrabold uppercase text-black">
        Page Not Found
      </h1>
      <p className="mt-3 text-sm text-[#666666]">
        The page you requested could not be found. Browse our latest sportswear and footwear drops
        instead.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link
          to="/"
          className="inline-flex h-11 items-center gap-2 bg-black px-6 text-xs font-bold uppercase tracking-[0.12em] text-white hover:bg-neutral-800"
        >
          Back Home <ArrowRight className="h-4 w-4" />
        </Link>
        <Link
          to="/catalog"
          className="inline-flex h-11 items-center border border-black px-6 text-xs font-bold uppercase tracking-[0.12em] text-black hover:bg-[#F5F5F5]"
        >
          Shop Catalog
        </Link>
      </div>
    </main>
  );
};
