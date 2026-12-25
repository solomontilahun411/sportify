import React, { useEffect, useMemo, useState } from 'react';
import { Check, Ruler, X } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import type { Product } from '../types/store';
import {
  convertInchesToCm,
  type FitPreference,
  recommendApparelSize,
  recommendFootwearSize,
} from '../utils/adminReportsAndFit';

interface SmartSizeFinderModalProps {
  isOpen: boolean;
  onClose: () => void;
  product: Product;
  onSelectSize: (size: string) => void;
}

export const SmartSizeFinderModal: React.FC<SmartSizeFinderModalProps> = ({
  isOpen,
  onClose,
  product,
  onSelectSize,
}) => {
  const { t } = useLanguage();
  const isFootwear =
    product.category === 'running-shoes' ||
    product.category === 'basketball-shoes' ||
    product.category === 'lifestyle-sneakers';
  const isKids = product.gender === 'kids';

  const [mode, setMode] = useState<'footwear' | 'apparel'>(isFootwear ? 'footwear' : 'apparel');
  const [unit, setUnit] = useState<'cm' | 'in'>('cm');
  const [footInput, setFootInput] = useState(isKids ? '22.0' : '27.0');
  const [heightCm, setHeightCm] = useState('175');
  const [weightKg, setWeightKg] = useState('72');
  const [fitPreference, setFitPreference] = useState<FitPreference>('regular');

  useEffect(() => {
    if (!isOpen) return;
    setMode(isFootwear ? 'footwear' : 'apparel');
    setFootInput(unit === 'in' ? (isKids ? '8.7' : '10.6') : isKids ? '22.0' : '27.0');
  }, [isFootwear, isKids, isOpen, unit]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const recommendation = useMemo(() => {
    if (mode === 'footwear') {
      const raw = Number(footInput);
      const cm = unit === 'in' ? convertInchesToCm(raw) : raw;
      return recommendFootwearSize(cm, isKids, product.sizes);
    }
    return recommendApparelSize(
      Number(heightCm),
      Number(weightKg),
      fitPreference,
      product.sizes
    );
  }, [fitPreference, footInput, heightCm, isKids, mode, product.sizes, unit, weightKg]);

  if (!isOpen) return null;

  const handleApply = () => {
    if (!recommendation.matchedInProduct) return;
    onSelectSize(recommendation.recommended);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={t('sizeFinder.title')}
    >
      <div className="fixed inset-0 bg-black/60" onClick={onClose} aria-hidden="true" />
      <div className="relative z-10 w-full max-w-lg bg-white p-6 sm:p-8 shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-4 border-b border-[#E5E5E5] pb-4">
          <div>
            <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[#467867]">
              <Ruler className="h-3.5 w-3.5" />
              <span>SPORTIFY</span>
            </p>
            <h2 className="mt-1 font-display text-3xl font-extrabold uppercase tracking-tight text-black">
              {t('sizeFinder.title')}
            </h2>
            <p className="mt-1 text-xs text-[#666666]">{t('sizeFinder.subtitle')}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close smart size finder"
            className="flex h-10 w-10 items-center justify-center text-black hover:bg-[#F5F5F5] cursor-pointer shrink-0"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Mode Switcher */}
        <div
          role="tablist"
          aria-label="Size finder mode"
          className="mt-5 grid grid-cols-2 gap-1 border border-[#E5E5E5] bg-[#F5F5F5] p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'footwear'}
            onClick={() => setMode('footwear')}
            className={`py-2 text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer ${
              mode === 'footwear' ? 'bg-black text-white' : 'text-[#555555] hover:text-black'
            }`}
          >
            {t('sizeFinder.footwearTab')}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'apparel'}
            onClick={() => setMode('apparel')}
            className={`py-2 text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer ${
              mode === 'apparel' ? 'bg-black text-white' : 'text-[#555555] hover:text-black'
            }`}
          >
            {t('sizeFinder.apparelTab')}
          </button>
        </div>

        {/* Inputs */}
        <div className="mt-6 space-y-5">
          {mode === 'footwear' ? (
            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <label
                  htmlFor="smart-foot-length"
                  className="text-xs font-bold uppercase tracking-wider text-black"
                >
                  {t('sizeFinder.footLength')}
                </label>
                <div className="inline-flex border border-[#D4D4D4]">
                  {(['cm', 'in'] as const).map((u) => (
                    <button
                      key={u}
                      type="button"
                      onClick={() => setUnit(u)}
                      className={`px-2.5 py-1 text-[11px] font-bold uppercase cursor-pointer ${
                        unit === u ? 'bg-black text-white' : 'bg-white text-[#555555]'
                      }`}
                    >
                      {u}
                    </button>
                  ))}
                </div>
              </div>
              <input
                id="smart-foot-length"
                type="number"
                step="0.1"
                min={unit === 'in' ? 7 : 18}
                max={unit === 'in' ? 13 : 33}
                value={footInput}
                onChange={(e) => setFootInput(e.target.value)}
                className="h-11 w-full border border-[#D4D4D4] px-3 text-sm font-semibold tabular-nums outline-none focus:border-black"
              />
              <p className="mt-1.5 text-[11px] text-[#666666]">
                {unit === 'cm'
                  ? 'Typical adult range: 24.0 – 31.0 cm.'
                  : 'Typical adult range: 9.4 – 12.2 in.'}
              </p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="smart-height"
                    className="block text-xs font-bold uppercase tracking-wider text-black mb-2"
                  >
                    {t('sizeFinder.height')}
                  </label>
                  <input
                    id="smart-height"
                    type="number"
                    min={130}
                    max={220}
                    value={heightCm}
                    onChange={(e) => setHeightCm(e.target.value)}
                    className="h-11 w-full border border-[#D4D4D4] px-3 text-sm font-semibold tabular-nums outline-none focus:border-black"
                  />
                </div>
                <div>
                  <label
                    htmlFor="smart-weight"
                    className="block text-xs font-bold uppercase tracking-wider text-black mb-2"
                  >
                    {t('sizeFinder.weight')}
                  </label>
                  <input
                    id="smart-weight"
                    type="number"
                    min={35}
                    max={160}
                    value={weightKg}
                    onChange={(e) => setWeightKg(e.target.value)}
                    className="h-11 w-full border border-[#D4D4D4] px-3 text-sm font-semibold tabular-nums outline-none focus:border-black"
                  />
                </div>
              </div>

              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-black mb-2">
                  {t('sizeFinder.fitPref')}
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'slim', label: t('sizeFinder.fitSlim') },
                      { id: 'regular', label: t('sizeFinder.fitRegular') },
                      { id: 'relaxed', label: t('sizeFinder.fitRelaxed') },
                    ] as { id: FitPreference; label: string }[]
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setFitPreference(opt.id)}
                      className={`h-10 border text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer ${
                        fitPreference === opt.id
                          ? 'border-black bg-black text-white'
                          : 'border-[#D4D4D4] bg-white text-black hover:border-black'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>

        {/* Recommendation Result */}
        <div className="mt-6 border border-black bg-[#F5F5F5] p-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#555555]">
                {t('sizeFinder.recommendedLabel')}
              </p>
              <p className="mt-1 font-display text-4xl font-extrabold uppercase text-black leading-none tabular-nums">
                {recommendation.recommended}
                {recommendation.euEstimate && (
                  <span className="ml-2 font-sans text-sm font-semibold text-[#555555]">
                    (EU {recommendation.euEstimate})
                  </span>
                )}
              </p>
              <p className="mt-2 text-xs text-[#444444] leading-relaxed">{recommendation.note}</p>
            </div>
            {recommendation.matchedInProduct && (
              <span className="flex h-8 w-8 items-center justify-center bg-[#467867] text-white shrink-0">
                <Check className="h-4 w-4" />
              </span>
            )}
          </div>

          <button
            type="button"
            disabled={!recommendation.matchedInProduct}
            onClick={handleApply}
            className="mt-4 h-11 w-full bg-black text-xs font-bold uppercase tracking-[0.14em] text-white hover:bg-neutral-800 disabled:bg-[#BDBDBD] disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            {recommendation.matchedInProduct
              ? `${t('sizeFinder.selectSize')} (${recommendation.recommended})`
              : t('sizeFinder.notListed')}
          </button>
        </div>
      </div>
    </div>
  );
};
