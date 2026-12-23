import React, { useMemo, useState } from 'react';
import { Check, Star } from 'lucide-react';
import type { Product, Review } from '../types/store';
import {
  computeFitSummary,
  computeRatingBreakdown,
  filterAndSortReviews,
  type ReviewSortOption,
} from '../utils/adidasStorefront';

interface ProductReviewsSectionProps {
  product: Product;
  reviews: Review[];
  defaultAuthorName?: string;
  onSubmitReview: (data: {
    productId: string;
    authorName: string;
    title: string;
    comment: string;
    rating: number;
    fitRating: 'small' | 'true' | 'large';
  }) => Promise<void>;
}

const FIT_OPTIONS: { value: 'small' | 'true' | 'large'; label: string }[] = [
  { value: 'small', label: 'Runs Small' },
  { value: 'true', label: 'True to Size' },
  { value: 'large', label: 'Runs Large' },
];

export const ProductReviewsSection: React.FC<ProductReviewsSectionProps> = ({
  product,
  reviews,
  defaultAuthorName = '',
  onSubmitReview,
}) => {
  const [ratingFilter, setRatingFilter] = useState<number | null>(null);
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [sortBy, setSortBy] = useState<ReviewSortOption>('newest');

  const [reviewName, setReviewName] = useState(defaultAuthorName);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewFit, setReviewFit] = useState<'small' | 'true' | 'large'>('true');
  const [reviewError, setReviewError] = useState('');

  const breakdown = useMemo(() => computeRatingBreakdown(reviews), [reviews]);
  const fitSummary = useMemo(
    () => computeFitSummary(reviews, product.category),
    [reviews, product.category]
  );

  const visibleReviews = useMemo(
    () => filterAndSortReviews(reviews, { ratingFilter, verifiedOnly, sortBy }),
    [reviews, ratingFilter, verifiedOnly, sortBy]
  );

  const displayAverage = breakdown.total > 0 ? breakdown.average : product.rating;
  const displayCount = breakdown.total > 0 ? breakdown.total : product.reviewCount;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewName.trim() || !reviewTitle.trim() || !reviewComment.trim()) {
      setReviewError('Please fill in your name, review headline, and comment.');
      return;
    }
    setReviewError('');
    await onSubmitReview({
      productId: product.id,
      authorName: reviewName.trim(),
      title: reviewTitle.trim(),
      comment: reviewComment.trim(),
      rating: reviewRating,
      fitRating: reviewFit,
    });
    setReviewTitle('');
    setReviewComment('');
    setReviewRating(5);
    setReviewFit('true');
  };

  return (
    <section id="reviews" className="mt-20 border-t border-[#E5E5E5] pt-14">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between mb-10">
        <div>
          <h2 className="font-display text-3xl sm:text-4xl font-extrabold uppercase tracking-tight text-black">
            Ratings &amp; Reviews
          </h2>
          <p className="mt-1 text-sm text-[#666666]">
            Verified feedback and sizing consensus for {product.name}.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="font-display text-5xl font-extrabold leading-none text-black tabular-nums">
            {displayAverage.toFixed(1)}
          </span>
          <div>
            <div className="flex items-center gap-0.5">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star
                  key={i}
                  className={`h-4 w-4 ${
                    i < Math.round(displayAverage) ? 'fill-black text-black' : 'text-[#D4D4D4]'
                  }`}
                />
              ))}
            </div>
            <p className="mt-1 text-xs text-[#666666] tabular-nums">
              {reviews.length} written {reviews.length === 1 ? 'review' : 'reviews'} ·{' '}
              {displayCount} ratings
            </p>
          </div>
        </div>
      </div>

      {/* adidas-style Summary Strip: 5★-1★ Histogram + Fit Meter */}
      <div className="grid grid-cols-1 gap-8 md:grid-cols-2 border-y border-[#E5E5E5] py-8 mb-10">
        {/* Rating Breakdown Histogram */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-black">
              Rating Breakdown
            </h3>
            {ratingFilter !== null && (
              <button
                type="button"
                onClick={() => setRatingFilter(null)}
                className="text-xs font-semibold text-black underline underline-offset-4 cursor-pointer"
              >
                Clear {ratingFilter}★ filter
              </button>
            )}
          </div>
          <div className="space-y-2.5">
            {breakdown.buckets.map((bucket) => {
              const active = ratingFilter === bucket.stars;
              return (
                <button
                  key={bucket.stars}
                  type="button"
                  onClick={() => setRatingFilter(active ? null : bucket.stars)}
                  aria-pressed={active}
                  className={`group flex w-full items-center gap-3 text-left text-xs transition-opacity cursor-pointer ${
                    ratingFilter !== null && !active ? 'opacity-50 hover:opacity-100' : ''
                  }`}
                >
                  <span className="w-10 shrink-0 font-semibold text-black tabular-nums whitespace-nowrap">
                    {bucket.stars} Star
                  </span>
                  <div className="h-2 flex-1 bg-[#EFEFEF] overflow-hidden">
                    <div
                      className={`h-full transition-all duration-300 ${
                        active ? 'bg-[#467867]' : 'bg-black group-hover:bg-[#333333]'
                      }`}
                      style={{ width: `${bucket.percent}%` }}
                    />
                  </div>
                  <span className="w-16 shrink-0 text-right text-[#555555] tabular-nums whitespace-nowrap">
                    {bucket.count} ({bucket.percent}%)
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Fit Meter */}
        <div className="flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-black">
                Fit Guide Feedback
              </h3>
              <span className="text-xs font-bold text-[#467867]">{fitSummary.label}</span>
            </div>
            <p className="text-xs text-[#666666] mb-6">
              {fitSummary.isEstimated
                ? `Based on ${product.categoryLabel.toLowerCase()} sizing standard.`
                : `Based on ${fitSummary.sampleCount} reviewer fit ${
                    fitSummary.sampleCount === 1 ? 'report' : 'reports'
                  }.`}
            </p>

            {/* Segmented Track with Marker */}
            <div className="relative pt-2 pb-1">
              <div className="grid grid-cols-3 gap-1">
                <div className="h-2 bg-[#E5E5E5]" />
                <div className="h-2 bg-[#D4D4D4]" />
                <div className="h-2 bg-[#E5E5E5]" />
              </div>
              <div
                aria-label={`Fit score ${fitSummary.score} out of 100: ${fitSummary.label}`}
                className="absolute top-0 h-5 w-2 -translate-x-1/2 bg-black transition-all duration-300"
                style={{ left: `${Math.min(96, Math.max(4, fitSummary.score))}%` }}
              />
            </div>
            <div className="mt-2 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-[#666666]">
              <span>Runs Small</span>
              <span>True to Size</span>
              <span>Runs Large</span>
            </div>
          </div>

          <div className="mt-6 flex items-center gap-2 text-xs text-[#333333]">
            <Check className="h-4 w-4 text-[#467867] shrink-0" />
            <span>Free 60-day size exchanges on all unworn footwear and apparel.</span>
          </div>
        </div>
      </div>

      {/* Review List + Form */}
      <div className="grid grid-cols-1 gap-12 lg:grid-cols-[1.2fr_1fr]">
        <div>
          {/* Filter & Sort Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#EFEFEF]">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setVerifiedOnly((v) => !v)}
                aria-pressed={verifiedOnly}
                className={`h-9 border px-3 text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer whitespace-nowrap ${
                  verifiedOnly
                    ? 'border-black bg-black text-white'
                    : 'border-[#D4D4D4] text-black hover:border-black'
                }`}
              >
                Verified Buyers Only
              </button>
              {(ratingFilter !== null || verifiedOnly) && (
                <button
                  type="button"
                  onClick={() => {
                    setRatingFilter(null);
                    setVerifiedOnly(false);
                  }}
                  className="text-xs text-[#555555] underline underline-offset-4 hover:text-black cursor-pointer"
                >
                  Reset filters
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <label htmlFor="review-sort" className="text-xs text-[#666666] whitespace-nowrap">
                Sort by
              </label>
              <select
                id="review-sort"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as ReviewSortOption)}
                className="h-9 border border-[#D4D4D4] bg-white px-2.5 text-xs font-semibold text-black outline-none focus:border-black cursor-pointer"
              >
                <option value="newest">Newest</option>
                <option value="highest">Highest Rated</option>
                <option value="lowest">Lowest Rated</option>
              </select>
            </div>
          </div>

          {visibleReviews.length === 0 ? (
            <p className="py-10 text-sm text-[#666666]">
              {reviews.length === 0
                ? `No written reviews yet. Be the first athlete to share feedback on ${product.name}.`
                : 'No reviews match your selected filters.'}
            </p>
          ) : (
            <ul className="divide-y divide-[#EFEFEF]">
              {visibleReviews.map((rev) => (
                <li key={rev.id} className="py-5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className={`h-3.5 w-3.5 ${
                            i < rev.rating ? 'fill-black text-black' : 'text-[#D4D4D4]'
                          }`}
                        />
                      ))}
                    </div>
                    <span className="text-xs text-[#767677] tabular-nums">{rev.createdAt}</span>
                  </div>
                  <h3 className="mt-2 text-sm font-bold text-[#111111]">{rev.title}</h3>
                  <p className="mt-1 text-sm text-[#444444] leading-relaxed">{rev.comment}</p>
                  <p className="mt-2 text-xs text-[#767677]">
                    {rev.authorName}
                    {rev.verified ? ' · Verified Buyer' : ''}
                    {rev.fitRating
                      ? ` · Fit: ${
                          rev.fitRating === 'small'
                            ? 'Runs Small'
                            : rev.fitRating === 'large'
                              ? 'Runs Large'
                              : 'True to Size'
                        }`
                      : ''}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Write a review form */}
        <form onSubmit={handleSubmit} className="bg-[#F5F5F5] p-6 sm:p-8 space-y-4 self-start">
          <h3 className="font-display text-2xl font-bold uppercase text-black">Write a Review</h3>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-black mb-1.5">
              Rating
            </label>
            <div className="flex items-center gap-1.5">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setReviewRating(star)}
                  aria-label={`Rate ${star} stars`}
                  className="p-1 cursor-pointer"
                >
                  <Star
                    className={`h-5 w-5 ${
                      star <= reviewRating ? 'fill-black text-black' : 'text-[#BDBDBD]'
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-black mb-1.5">
              How did it fit?
            </label>
            <div className="grid grid-cols-3 gap-1.5">
              {FIT_OPTIONS.map((opt) => {
                const active = reviewFit === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setReviewFit(opt.value)}
                    aria-pressed={active}
                    className={`h-9 border text-[11px] font-semibold uppercase tracking-wider transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'border-black bg-black text-white'
                        : 'border-[#D4D4D4] bg-white text-black hover:border-black'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-black mb-1.5">
              Your Name
            </label>
            <input
              type="text"
              value={reviewName}
              onChange={(e) => setReviewName(e.target.value)}
              placeholder="Alex M."
              className="h-10 w-full border border-[#D4D4D4] bg-white px-3 text-sm outline-none focus:border-black"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-black mb-1.5">
              Headline
            </label>
            <input
              type="text"
              value={reviewTitle}
              onChange={(e) => setReviewTitle(e.target.value)}
              placeholder="Great fit and cushion"
              className="h-10 w-full border border-[#D4D4D4] bg-white px-3 text-sm outline-none focus:border-black"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-black mb-1.5">
              Review
            </label>
            <textarea
              rows={4}
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
              placeholder="Share fit, comfort, and performance notes..."
              className="w-full border border-[#D4D4D4] bg-white p-3 text-sm outline-none focus:border-black resize-none"
            />
          </div>

          {reviewError && <p className="text-xs text-red-600">{reviewError}</p>}

          <button
            type="submit"
            className="h-11 w-full bg-black text-xs font-bold uppercase tracking-[0.14em] text-white hover:bg-neutral-800 transition-colors cursor-pointer"
          >
            Submit Review
          </button>
        </form>
      </div>
    </section>
  );
};
