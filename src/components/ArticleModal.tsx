import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, X } from 'lucide-react';
import type { EditorialArticle } from '../types/store';
import { SafeImage } from './SafeImage';

interface ArticleModalProps {
  article: EditorialArticle | null;
  onClose: () => void;
}

export const ArticleModal: React.FC<ArticleModalProps> = ({ article, onClose }) => {
  if (!article) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={article.title}
    >
      <div className="fixed inset-0 bg-black/65" onClick={onClose} aria-hidden="true" />
      <article className="relative z-10 flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden bg-white shadow-2xl">
        <div className="relative aspect-[16/9] w-full bg-[#111111] shrink-0">
          <SafeImage
            src={article.image}
            alt={article.title}
            className="h-full w-full object-cover"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close article"
            className="absolute top-4 right-4 flex h-10 w-10 items-center justify-center bg-white text-black hover:bg-black hover:text-white transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="overflow-y-auto p-6 sm:p-8">
          <p className="text-xs font-medium text-[#666666]">
            {article.category} · {article.publishedAt} · {article.readTime}
          </p>
          <h2 className="mt-2 font-display text-3xl sm:text-4xl font-extrabold uppercase tracking-tight text-black leading-tight headline-balance">
            {article.title}
          </h2>
          <div className="mt-5 space-y-4 text-[15px] leading-relaxed text-[#2A2A2A]">
            {article.body.map((para, i) => (
              <p key={i}>{para}</p>
            ))}
          </div>
          <div className="mt-8 flex flex-wrap items-center gap-4 border-t border-[#E5E5E5] pt-6">
            <Link
              to="/catalog"
              onClick={onClose}
              className="inline-flex items-center gap-2 bg-black px-6 py-3 text-xs font-bold tracking-[0.12em] uppercase text-white hover:bg-neutral-800 transition-colors"
            >
              Shop Featured Gear <ArrowRight className="h-4 w-4" />
            </Link>
            <button
              type="button"
              onClick={onClose}
              className="text-xs font-semibold uppercase tracking-wider text-[#555555] hover:text-black underline underline-offset-4 cursor-pointer"
            >
              Back to Home
            </button>
          </div>
        </div>
      </article>
    </div>
  );
};
