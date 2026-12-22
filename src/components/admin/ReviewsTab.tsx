import React, { useMemo, useState } from 'react';
import { Eye, EyeOff, ShieldCheck, Star, Trash2 } from 'lucide-react';
import { useStore } from '../../context/StoreContext';

type ReviewFilter = 'all' | 'approved' | 'hidden';

export const ReviewsTab: React.FC = () => {
  const { reviews, products, toggleReviewStatus, toggleReviewVerified, deleteReview } = useStore();
  const [filter, setFilter] = useState<ReviewFilter>('all');

  const productNameById = useMemo(() => {
    const map = new Map<string, string>();
    for (const p of products) map.set(p.id, p.name);
    return map;
  }, [products]);

  const counts = useMemo(() => {
    const hidden = reviews.filter((r) => r.status === 'hidden').length;
    return { all: reviews.length, approved: reviews.length - hidden, hidden };
  }, [reviews]);

  const rows = useMemo(() => {
    return reviews.filter((r) => {
      const isHidden = r.status === 'hidden';
      if (filter === 'approved' && isHidden) return false;
      if (filter === 'hidden' && !isHidden) return false;
      return true;
    });
  }, [filter, reviews]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-1 border border-[#E5E5E5] bg-[#F5F5F5] p-1">
          {(
            [
              { id: 'all', label: `All (${counts.all})` },
              { id: 'approved', label: `Published (${counts.approved})` },
              { id: 'hidden', label: `Hidden (${counts.hidden})` },
            ] as { id: ReviewFilter; label: string }[]
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setFilter(item.id)}
              className={`px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                filter === item.id ? 'bg-black text-white' : 'text-[#444444] hover:text-black'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
        <p className="text-xs text-[#666666]">
          Hiding or deleting a review updates the live product page and rating immediately.
        </p>
      </div>

      <div className="overflow-x-auto border border-[#E5E5E5]">
        <table className="w-full text-left text-sm">
          <thead className="bg-[#F5F5F5] text-xs font-bold uppercase tracking-wider text-black">
            <tr>
              <th className="px-4 py-3">Product &amp; Review</th>
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">Rating</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EFEFEF]">
            {rows.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-12 text-center text-sm text-[#666666]">
                  No reviews in this filter.
                </td>
              </tr>
            ) : (
              rows.map((rev) => {
                const isHidden = rev.status === 'hidden';
                const productName = productNameById.get(rev.productId) ?? rev.productId;
                return (
                  <tr key={rev.id} className={isHidden ? 'bg-[#FAFAFA] opacity-75' : 'hover:bg-[#FAFAFA]'}>
                    <td className="px-4 py-3 max-w-md">
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#666666]">
                        {productName} · <span className="tabular-nums">{rev.createdAt}</span>
                      </p>
                      <p className="mt-0.5 font-semibold text-black">{rev.title}</p>
                      <p className="mt-0.5 text-xs text-[#555555] line-clamp-2">{rev.comment}</p>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <p className="font-medium text-black">{rev.authorName}</p>
                      <button
                        type="button"
                        onClick={() => toggleReviewVerified(rev.id)}
                        className={`mt-1 inline-flex items-center gap-1 text-[11px] font-semibold cursor-pointer ${
                          rev.verified ? 'text-[#467867]' : 'text-[#767677] hover:text-black'
                        }`}
                      >
                        <ShieldCheck className="h-3.5 w-3.5" />
                        {rev.verified ? 'Verified' : 'Unverified'}
                      </button>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1 font-bold text-black tabular-nums">
                        <Star className="h-3.5 w-3.5 fill-black text-black" />
                        {rev.rating}.0
                      </span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-xs font-semibold">
                      {isHidden ? (
                        <span className="text-[#767677]">Hidden</span>
                      ) : (
                        <span className="text-[#467867]">Published</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => toggleReviewStatus(rev.id)}
                          aria-label={isHidden ? `Show review by ${rev.authorName}` : `Hide review by ${rev.authorName}`}
                          className="inline-flex h-8 items-center gap-1 border border-[#D4D4D4] px-2.5 text-xs font-semibold text-black hover:border-black cursor-pointer"
                        >
                          {isHidden ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                          <span>{isHidden ? 'Publish' : 'Hide'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteReview(rev.id)}
                          aria-label={`Delete review by ${rev.authorName}`}
                          className="inline-flex p-2 text-[#767677] hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
