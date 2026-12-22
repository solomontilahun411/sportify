import React, { useState } from 'react';
import { Plus, Tag, Trash2 } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import type { Coupon } from '../../types/store';

export const CouponsTab: React.FC = () => {
  const { coupons, addCoupon, toggleCouponActive, deleteCoupon } = useStore();

  const [code, setCode] = useState('');
  const [type, setType] = useState<Coupon['type']>('percent');
  const [value, setValue] = useState('15');
  const [minSubtotal, setMinSubtotal] = useState('50');
  const [description, setDescription] = useState('');
  const [formMsg, setFormMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numValue = type === 'shipping' ? 0 : Math.max(1, Number(value) || 0);
    const numMin = Math.max(0, Number(minSubtotal) || 0);
    const autoDesc =
      description.trim() ||
      (type === 'shipping'
        ? numMin > 0
          ? `Free standard shipping over $${numMin}`
          : 'Free standard shipping on any order'
        : type === 'percent'
          ? `${numValue}% off orders over $${numMin}`
          : `$${numValue} off orders over $${numMin}`);

    const res = addCoupon({
      code,
      type,
      value: numValue,
      minSubtotal: numMin,
      description: autoDesc,
      active: true,
    });

    setFormMsg({ ok: res.ok, text: res.message });
    if (res.ok) {
      setCode('');
      setValue('15');
      setMinSubtotal('50');
      setDescription('');
    }
  };

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1.4fr_1fr] items-start">
      {/* Existing coupons table */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl font-bold uppercase text-black">
            Active &amp; Paused Promo Codes
          </h2>
          <span className="text-xs text-[#666666] tabular-nums">
            {coupons.filter((c) => c.active !== false).length} active of {coupons.length}
          </span>
        </div>

        <div className="overflow-x-auto border border-[#E5E5E5]">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F5F5F5] text-xs font-bold uppercase tracking-wider text-black">
              <tr>
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Offer</th>
                <th className="px-4 py-3">Min Spend</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFEFEF]">
              {coupons.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-sm text-[#666666]">
                    No promo codes created yet. Add one using the form.
                  </td>
                </tr>
              ) : (
                coupons.map((c) => {
                  const isActive = c.active !== false;
                  return (
                    <tr key={c.code} className="hover:bg-[#FAFAFA]">
                      <td className="px-4 py-3 font-mono font-bold text-black whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5">
                          <Tag className="h-3.5 w-3.5 text-[#555555]" />
                          {c.code}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-black tabular-nums">
                          {c.type === 'shipping'
                            ? 'Free Shipping'
                            : c.type === 'percent'
                              ? `${c.value}% off`
                              : `$${c.value} off`}
                        </p>
                        <p className="text-xs text-[#666666]">{c.description}</p>
                      </td>
                      <td className="px-4 py-3 text-xs font-semibold tabular-nums text-[#333333]">
                        {c.minSubtotal > 0 ? `$${c.minSubtotal}` : 'None'}
                      </td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => toggleCouponActive(c.code)}
                          className={`border px-2.5 py-1 text-xs font-semibold cursor-pointer whitespace-nowrap ${
                            isActive
                              ? 'border-[#467867] text-[#467867] hover:bg-[#467867] hover:text-white'
                              : 'border-[#BDBDBD] text-[#666666] hover:border-black hover:text-black'
                          }`}
                        >
                          {isActive ? 'Active' : 'Paused'}
                        </button>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => deleteCoupon(c.code)}
                          aria-label={`Delete coupon ${c.code}`}
                          className="inline-flex p-2 text-[#767677] hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create coupon form */}
      <form
        onSubmit={handleSubmit}
        className="border border-[#E5E5E5] bg-[#F5F5F5] p-6 space-y-4"
      >
        <h2 className="font-display text-2xl font-bold uppercase text-black">
          Create Promo Code
        </h2>
        <p className="text-xs text-[#555555]">
          New codes work immediately in the shopping bag drawer and checkout page.
        </p>

        <div>
          <label
            htmlFor="coupon-code-input"
            className="block text-xs font-semibold uppercase tracking-wider mb-1"
          >
            Promo Code *
          </label>
          <input
            id="coupon-code-input"
            required
            type="text"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="e.g. RUN25"
            className="h-10 w-full border border-[#D4D4D4] bg-white px-3 text-sm font-mono uppercase outline-none focus:border-black"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="coupon-type-select"
              className="block text-xs font-semibold uppercase tracking-wider mb-1"
            >
              Discount Type
            </label>
            <select
              id="coupon-type-select"
              value={type}
              onChange={(e) => setType(e.target.value as Coupon['type'])}
              className="h-10 w-full border border-[#D4D4D4] bg-white px-2 text-xs font-medium outline-none focus:border-black"
            >
              <option value="percent">Percentage (%)</option>
              <option value="fixed">Fixed Amount ($)</option>
              <option value="shipping">Free Shipping</option>
            </select>
          </div>
          <div>
            <label
              htmlFor="coupon-value-input"
              className="block text-xs font-semibold uppercase tracking-wider mb-1"
            >
              {type === 'percent' ? 'Percent Off' : type === 'fixed' ? 'Amount ($)' : 'Value'}
            </label>
            <input
              id="coupon-value-input"
              type="number"
              min={type === 'shipping' ? 0 : 1}
              max={type === 'percent' ? 90 : undefined}
              disabled={type === 'shipping'}
              value={type === 'shipping' ? '0' : value}
              onChange={(e) => setValue(e.target.value)}
              className="h-10 w-full border border-[#D4D4D4] bg-white px-3 text-sm tabular-nums outline-none focus:border-black disabled:bg-[#EAEAEA]"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="coupon-min-input"
            className="block text-xs font-semibold uppercase tracking-wider mb-1"
          >
            Minimum Subtotal ($)
          </label>
          <input
            id="coupon-min-input"
            type="number"
            min={0}
            value={minSubtotal}
            onChange={(e) => setMinSubtotal(e.target.value)}
            className="h-10 w-full border border-[#D4D4D4] bg-white px-3 text-sm tabular-nums outline-none focus:border-black"
          />
        </div>

        <div>
          <label
            htmlFor="coupon-desc-input"
            className="block text-xs font-semibold uppercase tracking-wider mb-1"
          >
            Description (optional)
          </label>
          <input
            id="coupon-desc-input"
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Auto-generated if left blank"
            className="h-10 w-full border border-[#D4D4D4] bg-white px-3 text-sm outline-none focus:border-black"
          />
        </div>

        {formMsg && (
          <p className={`text-xs font-medium ${formMsg.ok ? 'text-[#467867]' : 'text-red-600'}`}>
            {formMsg.text}
          </p>
        )}

        <button
          type="submit"
          className="inline-flex h-11 w-full items-center justify-center gap-2 bg-black text-xs font-bold uppercase tracking-[0.14em] text-white hover:bg-neutral-800 cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          Create Promo Code
        </button>
      </form>
    </div>
  );
};
