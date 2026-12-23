import React, { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { buildSeoMetaForRoute } from '../utils/bagAndSeoLogic';

function upsertMeta(selector: string, attrs: Record<string, string>) {
  let el = document.head.querySelector(selector);
  if (!el) {
    el = document.createElement('meta');
    document.head.appendChild(el);
  }
  Object.entries(attrs).forEach(([k, v]) => el!.setAttribute(k, v));
}

function upsertCanonical(href: string) {
  let link = document.head.querySelector('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

export const RouteSeo: React.FC = () => {
  const { pathname, search } = useLocation();

  useEffect(() => {
    if (pathname.startsWith('/product/')) {
      // ProductDetailPage applies product-specific title, description, and JSON-LD schema
      return;
    }
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const meta = buildSeoMetaForRoute(pathname, search, origin);

    document.title = meta.title;
    upsertMeta('meta[name="description"]', { name: 'description', content: meta.description });
    upsertMeta('meta[property="og:title"]', { property: 'og:title', content: meta.title });
    upsertMeta('meta[property="og:description"]', {
      property: 'og:description',
      content: meta.description,
    });
    upsertMeta('meta[property="og:url"]', { property: 'og:url', content: meta.canonicalUrl });
    upsertMeta('meta[name="twitter:title"]', { name: 'twitter:title', content: meta.title });
    upsertMeta('meta[name="twitter:description"]', {
      name: 'twitter:description',
      content: meta.description,
    });
    upsertCanonical(meta.canonicalUrl);
  }, [pathname, search]);

  return null;
};
