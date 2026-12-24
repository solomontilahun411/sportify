import React from 'react';
import { Languages } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { isLanguageCode, SUPPORTED_LANGUAGES } from '../utils/compareAndI18n';

interface LanguageSwitcherProps {
  variant?: 'header' | 'footer' | 'menu';
}

export const LanguageSwitcher: React.FC<LanguageSwitcherProps> = ({ variant = 'header' }) => {
  const { language, setLanguage } = useLanguage();

  const handleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const next = e.target.value;
    if (isLanguageCode(next)) {
      setLanguage(next);
    }
  };

  if (variant === 'footer') {
    return (
      <label className="inline-flex items-center gap-2 border border-white/25 bg-black px-2.5 py-1.5 text-xs text-white cursor-pointer hover:border-white transition-colors">
        <Languages className="h-3.5 w-3.5 text-neutral-300 shrink-0" aria-hidden="true" />
        <span className="sr-only">Select language</span>
        <select
          value={language}
          onChange={handleChange}
          aria-label="Select language"
          className="bg-black text-xs font-semibold text-white outline-none cursor-pointer"
        >
          {SUPPORTED_LANGUAGES.map((item) => (
            <option key={item.code} value={item.code}>
              {item.nativeLabel}
            </option>
          ))}
        </select>
      </label>
    );
  }

  if (variant === 'menu') {
    return (
      <div className="flex items-center justify-between py-2">
        <span className="inline-flex items-center gap-2 text-sm text-[#333333]">
          <Languages className="h-4 w-4" aria-hidden="true" />
          Language / ቋንቋ
        </span>
        <div className="flex border border-[#D4D4D4]">
          {SUPPORTED_LANGUAGES.map((item) => {
            const active = language === item.code;
            return (
              <button
                key={item.code}
                type="button"
                onClick={() => setLanguage(item.code)}
                aria-pressed={active}
                className={`px-2.5 py-1 text-xs font-bold transition-colors cursor-pointer ${
                  active ? 'bg-black text-white' : 'bg-white text-[#333333] hover:bg-[#F5F5F5]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <label className="inline-flex items-center gap-1 text-[11px] font-medium text-[#555555] hover:text-black transition-colors cursor-pointer">
      <Languages className="h-3 w-3 shrink-0" aria-hidden="true" />
      <span className="sr-only">Select language</span>
      <select
        value={language}
        onChange={handleChange}
        aria-label="Select language"
        className="bg-transparent text-[11px] font-semibold text-inherit outline-none cursor-pointer"
      >
        {SUPPORTED_LANGUAGES.map((item) => (
          <option key={item.code} value={item.code}>
            {item.label}
          </option>
        ))}
      </select>
    </label>
  );
};
