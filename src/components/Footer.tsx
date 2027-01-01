import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useStore } from '../context/StoreContext';
import type { TranslationKey } from '../utils/compareAndI18n';
import { BrandLogo } from './BrandLogo';
import { CurrencySwitcher } from './CurrencySwitcher';
import { LanguageSwitcher } from './LanguageSwitcher';
import { PWAInstallButton } from './PWAInstallButton';

const FOOTER_GROUPS: {
  titleKey: TranslationKey;
  title: string;
  links: { label: string; labelKey?: TranslationKey; to: string }[];
}[] = [
  {
    titleKey: 'footer.products',
    title: 'Products',
    links: [
      { label: 'Running Shoes', labelKey: 'footer.link.runningShoes', to: '/catalog?category=running-shoes' },
      { label: 'Basketball Shoes', labelKey: 'footer.link.basketballShoes', to: '/catalog?category=basketball-shoes' },
      { label: 'Lifestyle Sneakers', labelKey: 'footer.link.lifestyleSneakers', to: '/catalog?category=lifestyle-sneakers' },
      { label: 'Sportswear', labelKey: 'footer.link.sportswear', to: '/catalog?category=sportswear' },
      { label: 'Training Clothes', labelKey: 'footer.link.trainingClothes', to: '/catalog?category=training-clothes' },
      { label: 'Accessories', labelKey: 'footer.link.accessories', to: '/catalog?category=accessories' },
      { label: 'End of Year Sale', labelKey: 'footer.link.sale', to: '/catalog?sale=true' },
    ],
  },
  {
    titleKey: 'footer.sports',
    title: 'Sports',
    links: [
      { label: 'Running', labelKey: 'footer.link.running', to: '/catalog?sport=running' },
      { label: 'Basketball', labelKey: 'footer.link.basketball', to: '/catalog?sport=basketball' },
      { label: 'Football', labelKey: 'footer.link.football', to: '/catalog?sport=football' },
      { label: 'Gym & Training', labelKey: 'footer.link.gymTraining', to: '/catalog?sport=gym-training' },
      { label: 'Tennis', labelKey: 'footer.link.tennis', to: '/catalog?sport=tennis' },
      { label: 'Outdoor', labelKey: 'footer.link.outdoor', to: '/catalog?sport=outdoor' },
    ],
  },
  {
    titleKey: 'footer.collections',
    title: 'Collections',
    links: [
      { label: 'Apex Retro', to: '/product/apex-retro-low' },
      { label: 'Velocity Carbon', to: '/product/velocity-carbon-pro' },
      { label: 'Surge Court XI', to: '/product/surge-court-xi' },
      { label: 'Meridian Knit', to: '/product/meridian-knit-track-jacket' },
      { label: 'New Arrivals', labelKey: 'footer.link.newArrivals', to: '/catalog?sort=newest' },
      { label: 'Most Popular', labelKey: 'footer.link.mostPopular', to: '/catalog?sort=popular' },
    ],
  },
  {
    titleKey: 'footer.support',
    title: 'Support',
    links: [
      { label: 'Order Tracking', labelKey: 'footer.link.orderTracking', to: '/orders' },
      { label: 'Returns & Exchanges', labelKey: 'footer.link.returnsExchanges', to: '/orders' },
      { label: 'Gift Cards', labelKey: 'footer.link.giftCards', to: '/gift-cards' },
      { label: 'Shipping Info', labelKey: 'footer.link.shippingInfo', to: '/checkout' },
      { label: 'My Account', labelKey: 'footer.link.myAccount', to: '/account' },
      { label: 'Saved Wishlist', labelKey: 'footer.link.savedWishlist', to: '/wishlist' },
      { label: 'Admin Console', labelKey: 'footer.link.adminConsole', to: '/admin' },
    ],
  },
  {
    titleKey: 'footer.companyInfo',
    title: 'Company Info',
    links: [
      { label: 'About SPORTIFY', labelKey: 'footer.link.about', to: '/about' },
      { label: 'Editorial Stories', labelKey: 'footer.link.editorial', to: '/#editorial' },
      { label: 'Club Rewards', labelKey: 'footer.link.clubRewards', to: '/account' },
      { label: 'Team & Wholesale', labelKey: 'footer.link.wholesale', to: '/wholesale' },
      { label: 'Sustainability', labelKey: 'footer.link.sustainability', to: '/about' },
      { label: 'Contact Us', labelKey: 'footer.link.contact', to: '/contact' },
    ],
  },
];

export const Footer: React.FC = () => {
  const { subscribeNewsletter } = useStore();
  const { t } = useLanguage();
  const [email, setEmail] = useState('');
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const result = subscribeNewsletter(email);
    setFeedback(result);
    if (result.ok) {
      setEmail('');
    }
  };

  return (
    <footer className="mt-auto w-full print:hidden">
      {/* Membership & Newsletter CTA Band (echoing reference slate-pine band) */}
      <section className="w-full bg-[#467867] text-white">
        <div className="mx-auto flex max-w-[1200px] flex-col items-center justify-between gap-6 px-6 py-9 md:flex-row">
          <div className="text-center md:text-left">
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold tracking-wide uppercase leading-none">
              {t('footer.clubHeading')}
            </h2>
            <p className="mt-2 text-sm text-white/90">
              {t('footer.clubSub')}
            </p>
          </div>

          <div className="w-full max-w-md">
            <form onSubmit={handleSubmit} className="flex flex-col gap-2 sm:flex-row" noValidate>
              <input
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (feedback) setFeedback(null);
                }}
                placeholder={t('footer.emailPlaceholder')}
                aria-label="Email address for newsletter"
                className="h-11 flex-1 bg-white px-4 text-sm text-[#111111] placeholder-[#6B6B6B] outline-none focus:ring-2 focus:ring-black"
              />
              <button
                type="submit"
                className="inline-flex h-11 items-center justify-center gap-2 bg-white px-6 text-xs font-bold tracking-[0.12em] uppercase text-black transition-colors hover:bg-black hover:text-white border border-black/15 cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>{t('footer.signUp')}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
            {feedback && (
              <p
                className={`mt-2 flex items-center gap-1.5 text-xs font-medium ${
                  feedback.ok ? 'text-white' : 'text-amber-100'
                }`}
                role="status"
              >
                {feedback.ok && <Check className="h-3.5 w-3.5 shrink-0" />}
                <span>{feedback.message}</span>
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Main Black Multi-Column Footer */}
      <div className="bg-black text-white">
        <div className="mx-auto max-w-[1440px] px-6 py-14 lg:px-10">
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:grid-cols-6">
            {FOOTER_GROUPS.map((group) => (
              <div key={group.title}>
                <h3 className="text-xs font-bold tracking-[0.12em] uppercase text-white mb-4">
                  {t(group.titleKey)}
                </h3>
                <ul className="space-y-2.5">
                  {group.links.map((link) => (
                    <li key={link.label}>
                      <Link
                        to={link.to}
                        className="text-[13px] text-neutral-400 hover:text-white transition-colors"
                      >
                        {link.labelKey ? t(link.labelKey) : link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}

            {/* Follow Us & Brand Column */}
            <div>
              <h3 className="text-xs font-bold tracking-[0.12em] uppercase text-white mb-4">
                {t('footer.followUs')}
              </h3>
              <ul className="space-y-2.5 text-[13px] text-neutral-400">
                {['Instagram', 'X (Twitter)', 'YouTube', 'TikTok', 'Strava Club'].map((platform) => (
                  <li key={platform}>
                    <a
                      href={`https://${platform.toLowerCase().replace(/[^a-z]/g, '')}.com`}
                      target="_blank"
                      rel="noreferrer"
                      className="hover:text-white transition-colors"
                    >
                      {platform}
                    </a>
                  </li>
                ))}
              </ul>
              <div className="mt-7">
                <BrandLogo inverted size="sm" />
                <div>
                  <PWAInstallButton variant="footer" />
                </div>
              </div>
            </div>
          </div>

          <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-white/15 pt-8 text-xs text-neutral-400 sm:flex-row">
            <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
              <Link to="/orders" className="hover:text-white transition-colors">
                {t('footer.privacy')}
              </Link>
              <Link to="/orders" className="hover:text-white transition-colors">
                {t('footer.terms')}
              </Link>
              <Link to="/orders" className="hover:text-white transition-colors">
                {t('footer.accessibility')}
              </Link>
              <Link to="/orders" className="hover:text-white transition-colors">
                {t('footer.shippingReturns')}
              </Link>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <LanguageSwitcher variant="footer" />
              <CurrencySwitcher variant="footer" />
              <p className="tabular-nums">
                &copy; {new Date().getFullYear()} SPORTIFY Athletics. {t('footer.rights')}
              </p>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};
