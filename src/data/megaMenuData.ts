import { ASSETS } from './catalogData';

export interface MegaMenuColumn {
  heading: string;
  links: { label: string; to: string; highlight?: boolean }[];
}

export interface MegaMenuConfig {
  id: string;
  label: string;
  to: string;
  columns: MegaMenuColumn[];
  featured: {
    eyebrow: string;
    title: string;
    subtitle: string;
    image: string;
    to: string;
  };
}

export const MEGA_MENUS: MegaMenuConfig[] = [
  {
    id: 'men',
    label: 'Men',
    to: '/catalog?gender=men',
    columns: [
      {
        heading: 'Footwear',
        links: [
          { label: 'All Men’s Shoes', to: '/catalog?gender=men' },
          { label: 'Running Shoes', to: '/catalog?gender=men&category=running-shoes' },
          { label: 'Basketball & Court', to: '/catalog?gender=men&category=basketball-shoes' },
          { label: 'Terrace & Lifestyle', to: '/catalog?gender=men&category=lifestyle-sneakers' },
          { label: 'Football Cleats', to: '/catalog?sport=football' },
        ],
      },
      {
        heading: 'Apparel',
        links: [
          { label: 'Track Jackets & Shells', to: '/catalog?gender=men&category=sportswear' },
          { label: 'Training Layers', to: '/catalog?gender=men&category=training-clothes' },
          { label: 'Heavy Fleece Hoodies', to: '/catalog?q=hoodie' },
          { label: 'Wide-Leg Warm-Up Pants', to: '/catalog?q=pant' },
        ],
      },
      {
        heading: 'Featured',
        links: [
          { label: 'New Arrivals', to: '/catalog?gender=men&sort=newest' },
          { label: 'Best Sellers', to: '/catalog?gender=men&sort=popular' },
          { label: 'End of Year Sale', to: '/catalog?gender=men&sale=true', highlight: true },
        ],
      },
    ],
    featured: {
      eyebrow: 'Featured Drop',
      title: 'Terra Ridge Trail GTX',
      subtitle: 'All-weather grip built for steep, wet winter miles.',
      image: ASSETS.trailRunner,
      to: '/product/terra-ridge-trail-gtx',
    },
  },
  {
    id: 'women',
    label: 'Women',
    to: '/catalog?gender=women',
    columns: [
      {
        heading: 'Footwear',
        links: [
          { label: 'All Women’s Gear', to: '/catalog?gender=women' },
          { label: 'Trail & Road Running', to: '/catalog?gender=women&category=running-shoes' },
          { label: 'Lifestyle Icons', to: '/catalog?category=lifestyle-sneakers' },
          { label: 'Studio & Lifting Shoes', to: '/catalog?sport=gym-training' },
        ],
      },
      {
        heading: 'Apparel',
        links: [
          { label: 'Meridian Knitwear', to: '/catalog?gender=women&category=sportswear' },
          { label: 'Compression Sets', to: '/catalog?gender=women&category=training-clothes' },
          { label: 'Hoodies & Pullovers', to: '/catalog?q=hoodie' },
          { label: 'Bags & Accessories', to: '/catalog?category=accessories' },
        ],
      },
      {
        heading: 'Featured',
        links: [
          { label: 'New Drops', to: '/catalog?gender=women&sort=newest' },
          { label: 'Top Rated', to: '/catalog?gender=women&sort=rating' },
          { label: 'Sale — Up to 40% Off', to: '/catalog?gender=women&sale=true', highlight: true },
        ],
      },
    ],
    featured: {
      eyebrow: 'Studio to Street',
      title: 'Meridian Knit Track Jacket',
      subtitle: '420 GSM architectural rib knit in chalk cream.',
      image: ASSETS.knitApparel,
      to: '/product/meridian-knit-track-jacket',
    },
  },
  {
    id: 'kids',
    label: 'Kids',
    to: '/catalog?gender=kids',
    columns: [
      {
        heading: 'Youth Gear',
        links: [
          { label: 'All Kids’ Collection', to: '/catalog?gender=kids' },
          { label: 'Everyday Runners', to: '/catalog?gender=kids&category=running-shoes' },
          { label: 'Unisex Backpacks', to: '/catalog?category=accessories' },
          { label: 'Training Essentials', to: '/catalog?sport=gym-training' },
        ],
      },
      {
        heading: 'Shop By Price',
        links: [
          { label: 'Under $75 Picks', to: '/catalog?maxPrice=75' },
          { label: 'Gift Favorites', to: '/catalog?sort=popular' },
          { label: 'Sale Deals', to: '/catalog?sale=true', highlight: true },
        ],
      },
    ],
    featured: {
      eyebrow: 'Youth Performance',
      title: 'AeroStrike Junior Runner',
      subtitle: 'Lightweight cushioning with quick pull-on lace lock.',
      image: ASSETS.runningShoe,
      to: '/product/aerostrike-junior-runner',
    },
  },
  {
    id: 'sale',
    label: 'Sale',
    to: '/catalog?sale=true',
    columns: [
      {
        heading: 'End of Year Sale',
        links: [
          { label: 'Shop All Sale', to: '/catalog?sale=true', highlight: true },
          { label: 'Running Deals', to: '/catalog?sale=true&category=running-shoes' },
          { label: 'Sportswear Markdowns', to: '/catalog?sale=true&category=sportswear' },
          { label: 'Under $100', to: '/catalog?sale=true&maxPrice=100' },
        ],
      },
      {
        heading: 'Promo Highlights',
        links: [
          { label: 'Save 20% Over $120 (WINTER20)', to: '/catalog?sale=true' },
          { label: '10% Off Over $50 (SPORTIFY10)', to: '/catalog' },
          { label: 'Free Standard Shipping ($100+)', to: '/catalog' },
        ],
      },
    ],
    featured: {
      eyebrow: 'Limited Markdown',
      title: 'Up to 40% Off Select Gear',
      subtitle: 'No code needed on marked seasonal footwear and apparel.',
      image: ASSETS.trackJacketBlack,
      to: '/catalog?sale=true',
    },
  },
  {
    id: 'sports',
    label: 'Sports',
    to: '/catalog?sort=popular',
    columns: [
      {
        heading: 'Disciplines',
        links: [
          { label: 'Running & Marathon', to: '/catalog?sport=running' },
          { label: 'Football', to: '/catalog?sport=football' },
          { label: 'Basketball', to: '/catalog?sport=basketball' },
          { label: 'Gym & Training', to: '/catalog?sport=gym-training' },
          { label: 'Tennis', to: '/catalog?sport=tennis' },
          { label: 'Outdoor & Trail', to: '/catalog?sport=outdoor' },
        ],
      },
      {
        heading: 'Equipment & Packs',
        links: [
          { label: 'Home Gym Essential Kit', to: '/product/core-home-gym-essential-kit' },
          { label: 'Transit Ballistic Pack 28L', to: '/product/transit-ballistic-pack-28l' },
          { label: 'Utility Duffel 35L', to: '/product/sportify-crew-grip-bag' },
        ],
      },
    ],
    featured: {
      eyebrow: 'Match Ready',
      title: 'Striker Pro FG Cleat',
      subtitle: 'Split-torsion firm-ground plate for explosive cuts.',
      image: ASSETS.footballCleat,
      to: '/product/striker-pro-fg-cleat',
    },
  },
];

export interface HeroSlide {
  id: string;
  eyebrow: string;
  headline: string;
  subtitle: string;
  displayWord: string;
  image: string;
  imageAlt: string;
  exploreLabel: string;
  exploreTo: string;
  ctas: { label: string; to: string }[];
}

export const HERO_SLIDES: HeroSlide[] = [
  {
    id: 'apex-winter',
    eyebrow: 'Winter Campaign',
    headline: 'Built For Every Stride',
    subtitle:
      'Minimalist suede icons, carbon-plate runners, and heavyweight knit layers crafted for daily movement.',
    displayWord: 'APEX',
    image: ASSETS.heroSneaker,
    imageAlt: 'Apex Retro Low suede sneakers in warm taupe and chalk',
    exploreLabel: 'Explore Apex Retro Low',
    exploreTo: '/product/apex-retro-low',
    ctas: [
      { label: 'Men', to: '/catalog?gender=men' },
      { label: 'Women', to: '/catalog?gender=women' },
      { label: 'Kids', to: '/catalog?gender=kids' },
    ],
  },
  {
    id: 'velocity-race',
    eyebrow: 'Race Day Series',
    headline: 'Speed Without Compromise',
    subtitle:
      'Full-length carbon propulsion paired with ultralight nitrogen foam built for marathon personal bests.',
    displayWord: 'RUN',
    image: ASSETS.marathonRunners,
    imageAlt: 'Distance runners pushing pace along an open dawn road',
    exploreLabel: 'Shop Velocity Carbon Pro',
    exploreTo: '/product/velocity-carbon-pro',
    ctas: [
      { label: 'Shop Running', to: '/catalog?sport=running' },
      { label: 'Men', to: '/catalog?gender=men&category=running-shoes' },
      { label: 'Women', to: '/catalog?gender=women&category=running-shoes' },
    ],
  },
  {
    id: 'meridian-studio',
    eyebrow: 'Training & Recovery',
    headline: 'Engineered For The Floor',
    subtitle:
      'Dense 420 GSM ribbed outerwear and flat-heel studio trainers designed to move from barbell sets to street.',
    displayWord: 'CORE',
    image: ASSETS.gymTraining,
    imageAlt: 'Athlete in minimalist dark training space preparing for a lift',
    exploreLabel: 'Shop Meridian Knitwear',
    exploreTo: '/product/meridian-knit-track-jacket',
    ctas: [
      { label: 'Shop Training', to: '/catalog?sport=gym-training' },
      { label: 'Gear & Bags', to: '/catalog?category=accessories' },
    ],
  },
];
