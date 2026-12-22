import React, { useEffect, useState } from 'react';
import { Ruler, X } from 'lucide-react';

export type SizeGuideTab = 'footwear' | 'apparel' | 'kids';

interface SizeGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab?: SizeGuideTab;
}

const FOOTWEAR_ROWS = [
  { us: '6', uk: '5.5', eu: '38.5', cm: '24.0' },
  { us: '7', uk: '6', eu: '40', cm: '25.0' },
  { us: '8', uk: '7', eu: '41', cm: '26.0' },
  { us: '9', uk: '8', eu: '42.5', cm: '27.0' },
  { us: '10', uk: '9', eu: '44', cm: '28.0' },
  { us: '11', uk: '10', eu: '45', cm: '29.0' },
  { us: '12', uk: '11', eu: '46', cm: '30.0' },
  { us: '13', uk: '12', eu: '47.5', cm: '31.0' },
];

const APPAREL_ROWS = [
  { size: 'XS', chest: '33–35"', waist: '26–28"', hips: '34–36"' },
  { size: 'S', chest: '35–38"', waist: '29–31"', hips: '36–39"' },
  { size: 'M', chest: '38–41"', waist: '32–34"', hips: '39–42"' },
  { size: 'L', chest: '41–44"', waist: '35–37"', hips: '42–45"' },
  { size: 'XL', chest: '44–48"', waist: '38–41"', hips: '45–48"' },
];

const KIDS_ROWS = [
  { us: '1Y', uk: '13', eu: '32', cm: '20.0' },
  { us: '2Y', uk: '1', eu: '33.5', cm: '21.0' },
  { us: '3Y', uk: '2', eu: '35', cm: '22.0' },
  { us: '4Y', uk: '3', eu: '36', cm: '23.0' },
  { us: '5Y', uk: '4', eu: '37.5', cm: '23.5' },
  { us: '6Y', uk: '5', eu: '38.5', cm: '24.0' },
];

export const SizeGuideModal: React.FC<SizeGuideModalProps> = ({
  isOpen,
  onClose,
  initialTab = 'footwear',
}) => {
  const [tab, setTab] = useState<SizeGuideTab>(initialTab);

  useEffect(() => {
    if (isOpen) setTab(initialTab);
  }, [initialTab, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Size Guide"
    >
      <div className="fixed inset-0 bg-black/60" onClick={onClose} aria-hidden="true" />
      <div className="relative z-10 w-full max-w-2xl bg-white p-6 sm:p-8 shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-4 border-b border-[#E5E5E5] pb-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-[#467867]">
              <Ruler className="h-4 w-4" />
              <span>SPORTIFY Fit Chart</span>
            </div>
            <h2 className="mt-1 font-display text-3xl font-extrabold uppercase tracking-tight text-black">
              Size Guide
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close size guide"
            className="flex h-10 w-10 items-center justify-center text-black hover:bg-[#F5F5F5] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Category Tabs */}
        <div
          role="tablist"
          aria-label="Size guide categories"
          className="mt-5 flex gap-1 bg-[#F5F5F5] p-1 border border-[#E5E5E5]"
        >
          {(
            [
              { id: 'footwear', label: 'Footwear' },
              { id: 'apparel', label: 'Apparel' },
              { id: 'kids', label: 'Kids Footwear' },
            ] as { id: SizeGuideTab; label: string }[]
          ).map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(item.id)}
                className={`flex-1 py-2 text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer whitespace-nowrap ${
                  active ? 'bg-black text-white' : 'text-[#444444] hover:text-black'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Table */}
        <div className="mt-6 overflow-x-auto border border-[#E5E5E5]">
          {tab === 'apparel' ? (
            <table className="w-full text-left text-sm tabular-nums">
              <thead className="bg-[#F5F5F5] text-xs font-bold uppercase tracking-wider text-black">
                <tr>
                  <th className="px-4 py-3">Size</th>
                  <th className="px-4 py-3">Chest</th>
                  <th className="px-4 py-3">Waist</th>
                  <th className="px-4 py-3">Hips</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFEFEF]">
                {APPAREL_ROWS.map((row) => (
                  <tr key={row.size} className="hover:bg-[#FAFAFA]">
                    <td className="px-4 py-2.5 font-bold text-black">{row.size}</td>
                    <td className="px-4 py-2.5 text-[#333333]">{row.chest}</td>
                    <td className="px-4 py-2.5 text-[#333333]">{row.waist}</td>
                    <td className="px-4 py-2.5 text-[#333333]">{row.hips}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <table className="w-full text-left text-sm tabular-nums">
              <thead className="bg-[#F5F5F5] text-xs font-bold uppercase tracking-wider text-black">
                <tr>
                  <th className="px-4 py-3">US</th>
                  <th className="px-4 py-3">UK</th>
                  <th className="px-4 py-3">EU</th>
                  <th className="px-4 py-3">Foot Length (cm)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFEFEF]">
                {(tab === 'kids' ? KIDS_ROWS : FOOTWEAR_ROWS).map((row) => (
                  <tr key={row.us} className="hover:bg-[#FAFAFA]">
                    <td className="px-4 py-2.5 font-bold text-black">{row.us}</td>
                    <td className="px-4 py-2.5 text-[#333333]">{row.uk}</td>
                    <td className="px-4 py-2.5 text-[#333333]">{row.eu}</td>
                    <td className="px-4 py-2.5 text-[#333333]">{row.cm}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Fit Tips */}
        <div className="mt-5 border-t border-[#E5E5E5] pt-4 text-xs text-[#555555] space-y-1.5 leading-relaxed">
          <p className="font-bold uppercase tracking-wider text-black">How to measure</p>
          {tab === 'apparel' ? (
            <p>
              Measure horizontally around the fullest part of your chest, natural waistline, and hips.
              Heavyweight knit jackets and fleece hoodies feature a relaxed athletic fit — size down
              for a closer silhouette.
            </p>
          ) : (
            <p>
              Stand with your heel against a wall and measure straight to the tip of your longest toe
              in centimeters. Between sizes or pairing with thick athletic socks? Go half a size up.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
