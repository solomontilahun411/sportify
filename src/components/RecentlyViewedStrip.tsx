import React from 'react';
import { Link } from 'react-router-dom';
import type { Product } from '../types/store';
import { ProductCard } from './ProductCard';

interface RecentlyViewedStripProps {
  products: Product[];
  heading?: string;
}

export const RecentlyViewedStrip: React.FC<RecentlyViewedStripProps> = ({
  products,
  heading = 'Recently Viewed',
}) => {
  if (products.length === 0) return null;

  return (
    <section className="mx-auto max-w-[1440px] border-t border-[#EFEFEF] px-4 py-14 sm:px-6 lg:px-10">
      <div className="flex items-end justify-between gap-4 mb-7">
        <h2 className="font-display text-3xl sm:text-4xl font-extrabold uppercase tracking-tight text-black">
          {heading}
        </h2>
        <Link
          to="/catalog"
          className="text-xs font-bold uppercase tracking-[0.1em] text-black underline underline-offset-4 hover:opacity-70 whitespace-nowrap"
        >
          View Catalog
        </Link>
      </div>
      <div className="grid grid-cols-1 gap-x-5 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
        {products.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>
    </section>
  );
};
