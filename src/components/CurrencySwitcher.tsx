import React from 'react';
import { Globe } from 'lucide-react';
import { useCurrency } from '../context/CurrencyContext';
import { CURRENCY_LIST, isCurrencyCode } from '../utils/orderAndCurrency';

interface CurrencySwitcherProps {
  variant?: 'header' | 'footer';
}

export const CurrencySwitcher: React.FC<CurrencySwitcherProps> = ({ variant = 'header' }) => {
  const { currency, setCurrency } = useCurrency();

  const handleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    if (isCurrencyCode(e.target.value)) {
      setCurrency(e.target.value);
    }
  };

  if (variant === 'footer') {
    return (
      <label className="inline-flex items-center gap-2 border border-white/25 bg-black px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-white">
        <Globe className="h-3.5 w-3.5 text-neutral-400 shrink-0" />
        <span className="sr-only">Select currency</span>
        <select
          value={currency}
          onChange={handleChange}
          aria-label="Select currency"
          className="bg-black text-[11px] font-semibold uppercase tracking-wider text-white outline-none cursor-pointer"
        >
          {CURRENCY_LIST.map((c) => (
            <option key={c.code} value={c.code} className="bg-black text-white">
              {c.label}
            </option>
          ))}
        </select>
      </label>
    );
  }

  return (
    <label className="inline-flex items-center gap-1 text-[11px] text-[#555555] hover:text-black">
      <Globe className="h-3 w-3 shrink-0" />
      <span className="sr-only">Select currency</span>
      <select
        value={currency}
        onChange={handleChange}
        aria-label="Select currency"
        className="bg-transparent text-[11px] font-medium text-[#555555] hover:text-black outline-none cursor-pointer"
      >
        {CURRENCY_LIST.map((c) => (
          <option key={c.code} value={c.code} className="bg-white text-black">
            {c.code}
          </option>
        ))}
      </select>
    </label>
  );
};
