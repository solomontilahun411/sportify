import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Heart } from 'lucide-react';
import { ProductCard } from '../components/ProductCard';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useStore } from '../context/StoreContext';

export const WishlistPage: React.FC = () => {
  const { products } = useStore();
  const { wishlist } = useAuth();
  const { t } = useLanguage();

  const savedProducts = products.filter((p) => wishlist.includes(p.id));

  return (
    <main className="mx-auto max-w-[1440px] px-4 py-12 sm:px-6 lg:px-10">
      <div className="border-b border-[#E5E5E5] pb-6">
        <p className="text-xs font-medium text-[#666666] tabular-nums">
          {t('wishlist.kicker')} · {savedProducts.length}
        </p>
        <h1 className="mt-1 font-display text-4xl sm:text-5xl font-extrabold uppercase tracking-tight text-black">
          {t('wishlist.title')}
        </h1>
      </div>

      {savedProducts.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <Heart className="h-10 w-10 text-[#BDBDBD] mb-4" />
          <p className="font-display text-3xl font-bold uppercase text-black">
            {t('wishlist.emptyTitle')}
          </p>
          <p className="mt-2 text-sm text-[#666666] max-w-sm">
            {t('wishlist.emptySub')}
          </p>
          <Link
            to="/catalog"
            className="mt-6 inline-flex items-center gap-2 bg-black px-6 py-3 text-xs font-bold uppercase tracking-[0.12em] text-white hover:bg-neutral-800 transition-colors"
          >
            {t('wishlist.explore')} <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-x-5 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
          {savedProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </main>
  );
};
