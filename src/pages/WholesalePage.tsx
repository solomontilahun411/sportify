import React, { useMemo, useState } from 'react';
import { ArrowRight, Building2, CheckCircle2, PackageCheck, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useCurrency } from '../context/CurrencyContext';
import { useLanguage } from '../context/LanguageContext';
import { useStore } from '../context/StoreContext';
import { isApiEnabled } from '../services/api';
import { bulkInquirySyncService } from '../services/syncServices';
import {
  BULK_DISCOUNT_TIERS,
  BULK_MIN_QUANTITY,
  computeBulkQuote,
  createBulkInquiry,
  loadBulkInquiries,
  saveBulkInquiries,
  type BulkOrderInquiry,
} from '../utils/wholesaleAndBulkImport';

const CATEGORY_OPTIONS = [
  'Team Apparel & Jerseys',
  'Running Shoes',
  'Football Cleats & Kits',
  'Basketball Gear',
  'Gym & Training Equipment',
  'Mixed Wholesale Order',
];

export const WholesalePage: React.FC = () => {
  const { formatPrice } = useCurrency();
  const { t } = useLanguage();
  const { addToast } = useStore();

  const [organizationName, setOrganizationName] = useState('');
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [city, setCity] = useState('Addis Ababa');
  const [productCategory, setProductCategory] = useState(CATEGORY_OPTIONS[0]);
  const [quantity, setQuantity] = useState('30');
  const [unitPrice, setUnitPrice] = useState('45');
  const [sizeBreakdown, setSizeBreakdown] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const [customizationNotes, setCustomizationNotes] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmed, setConfirmed] = useState<BulkOrderInquiry | null>(null);
  const [syncedRemote, setSyncedRemote] = useState(false);

  const quote = useMemo(
    () => computeBulkQuote(Number(quantity) || 0, Number(unitPrice) || 0),
    [quantity, unitPrice]
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError('');

    const existing = loadBulkInquiries();
    const localResult = createBulkInquiry(existing, {
      organizationName,
      contactName,
      contactEmail,
      contactPhone,
      city,
      productCategory,
      quantity: Number(quantity),
      unitPriceEstimate: Number(unitPrice),
      sizeBreakdown,
      targetDate,
      customizationNotes,
    });

    if (!localResult.ok) {
      setError(localResult.error);
      return;
    }

    setSubmitting(true);
    let saved = localResult.added;
    let remoteOk = false;
    try {
      if (isApiEnabled()) {
        try {
          const remote = await bulkInquirySyncService.submit({
            organizationName: saved.organizationName,
            contactName: saved.contactName,
            contactEmail: saved.contactEmail,
            contactPhone: saved.contactPhone,
            city: saved.city,
            productCategory: saved.productCategory,
            quantity: saved.quantity,
            unitPriceEstimate: saved.unitPriceEstimate,
            sizeBreakdown: saved.sizeBreakdown,
            customizationNotes: saved.customizationNotes,
            targetDate: saved.targetDate,
          });
          if (remote) {
            saved = remote;
            remoteOk = true;
          }
        } catch {
          // Persist locally if backend is unreachable
        }
      }
      saveBulkInquiries([saved, ...existing]);
      setSyncedRemote(remoteOk);
      setConfirmed(saved);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      addToast(`Wholesale request ${saved.referenceCode} submitted`, 'success');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="mx-auto max-w-[1320px] px-4 py-12 sm:px-6 lg:px-10">
      <div className="border-b border-[#E5E5E5] pb-7">
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#467867]">
          {t('wholesale.kicker')}
        </p>
        <h1 className="mt-1 font-display text-4xl sm:text-5xl font-extrabold uppercase tracking-tight text-black">
          {t('wholesale.title')}
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-[#555555] leading-relaxed">
          {t('wholesale.subtitle')}
        </p>
      </div>

      {/* Volume discount tiers */}
      <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {BULK_DISCOUNT_TIERS.map((tier) => {
          const active =
            quote.discountPercent === tier.discountPercent && quote.quantity >= BULK_MIN_QUANTITY;
          return (
            <div
              key={tier.minQty}
              className={`border p-4 transition-colors ${
                active ? 'border-black bg-black text-white' : 'border-[#E5E5E5] bg-white text-black'
              }`}
            >
              <p
                className={`text-[11px] font-bold uppercase tracking-wider ${
                  active ? 'text-neutral-300' : 'text-[#666666]'
                }`}
              >
                {tier.label}
              </p>
              <p className="mt-1 font-display text-3xl font-extrabold tabular-nums">
                {tier.discountPercent}% OFF
              </p>
            </div>
          );
        })}
      </div>

      {confirmed ? (
        <div className="mt-10 border border-[#E5E5E5] bg-white p-8 sm:p-10 max-w-3xl">
          <div className="flex items-center gap-3 text-[#467867]">
            <CheckCircle2 className="h-7 w-7" />
            <p className="text-xs font-bold uppercase tracking-[0.14em]">
              {t('wholesale.submittedKicker')}
            </p>
          </div>
          <h2 className="mt-3 font-display text-4xl font-extrabold uppercase text-black">
            {confirmed.referenceCode}
          </h2>
          <p className="mt-2 text-sm text-[#555555] leading-relaxed">
            Thank you, <span className="font-semibold text-black">{confirmed.contactName}</span>.
            We logged the bulk request for{' '}
            <span className="font-semibold text-black">{confirmed.organizationName}</span> (
            {confirmed.quantity} items · {confirmed.discountPercent}% tier discount). Our team will
            follow up at <span className="font-semibold text-black">{confirmed.contactEmail}</span>.
          </p>

          <div className="mt-6 grid grid-cols-1 gap-4 border-t border-b border-[#E5E5E5] py-5 sm:grid-cols-3 text-sm tabular-nums">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#666666]">
                Quantity
              </p>
              <p className="mt-1 font-bold text-black">{confirmed.quantity} pcs</p>
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#666666]">
                Volume Discount
              </p>
              <p className="mt-1 font-bold text-[#467867]">{confirmed.discountPercent}% OFF</p>
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#666666]">
                Estimated Total
              </p>
              <p className="mt-1 font-bold text-black">{formatPrice(confirmed.estimatedTotal)}</p>
            </div>
          </div>

          <p className="mt-4 text-xs text-[#767677]">
            {syncedRemote
              ? 'Synced directly to the Admin Bulk Orders queue.'
              : 'Saved to the Admin Bulk Orders queue in this browser session.'}
          </p>

          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => {
                setConfirmed(null);
                setOrganizationName('');
                setSizeBreakdown('');
                setCustomizationNotes('');
              }}
              className="inline-flex h-11 items-center border border-black px-5 text-xs font-bold uppercase tracking-wider text-black hover:bg-[#F5F5F5] cursor-pointer"
            >
              Submit Another Request
            </button>
            <Link
              to="/catalog"
              className="inline-flex h-11 items-center gap-2 bg-black px-6 text-xs font-bold uppercase tracking-wider text-white hover:bg-neutral-800"
            >
              Browse Catalog <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      ) : (
        <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-[1.45fr_1fr] items-start">
          <form onSubmit={handleSubmit} className="space-y-5 border border-[#E5E5E5] bg-white p-6 sm:p-8">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label
                  htmlFor="bulk-org"
                  className="block text-[11px] font-bold uppercase tracking-wider text-[#444444] mb-1"
                >
                  {t('wholesale.orgLabel')} *
                </label>
                <input
                  id="bulk-org"
                  type="text"
                  required
                  value={organizationName}
                  onChange={(e) => setOrganizationName(e.target.value)}
                  placeholder="e.g. Addis Athletics Academy"
                  className="h-11 w-full border border-[#D4D4D4] px-3 text-sm outline-none focus:border-black"
                />
              </div>
              <div>
                <label
                  htmlFor="bulk-contact"
                  className="block text-[11px] font-bold uppercase tracking-wider text-[#444444] mb-1"
                >
                  Contact Name *
                </label>
                <input
                  id="bulk-contact"
                  type="text"
                  required
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  className="h-11 w-full border border-[#D4D4D4] px-3 text-sm outline-none focus:border-black"
                />
              </div>
              <div>
                <label
                  htmlFor="bulk-email"
                  className="block text-[11px] font-bold uppercase tracking-wider text-[#444444] mb-1"
                >
                  Email *
                </label>
                <input
                  id="bulk-email"
                  type="email"
                  required
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  className="h-11 w-full border border-[#D4D4D4] px-3 text-sm outline-none focus:border-black"
                />
              </div>
              <div>
                <label
                  htmlFor="bulk-phone"
                  className="block text-[11px] font-bold uppercase tracking-wider text-[#444444] mb-1"
                >
                  Phone
                </label>
                <input
                  id="bulk-phone"
                  type="tel"
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  placeholder="+251 911 000 000"
                  className="h-11 w-full border border-[#D4D4D4] px-3 text-sm tabular-nums outline-none focus:border-black"
                />
              </div>
              <div>
                <label
                  htmlFor="bulk-city"
                  className="block text-[11px] font-bold uppercase tracking-wider text-[#444444] mb-1"
                >
                  Delivery City
                </label>
                <input
                  id="bulk-city"
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="h-11 w-full border border-[#D4D4D4] px-3 text-sm outline-none focus:border-black"
                />
              </div>
              <div>
                <label
                  htmlFor="bulk-category"
                  className="block text-[11px] font-bold uppercase tracking-wider text-[#444444] mb-1"
                >
                  Gear Category
                </label>
                <select
                  id="bulk-category"
                  value={productCategory}
                  onChange={(e) => setProductCategory(e.target.value)}
                  className="h-11 w-full border border-[#D4D4D4] bg-white px-3 text-sm outline-none focus:border-black"
                >
                  {CATEGORY_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label
                  htmlFor="bulk-date"
                  className="block text-[11px] font-bold uppercase tracking-wider text-[#444444] mb-1"
                >
                  Target Delivery Date
                </label>
                <input
                  id="bulk-date"
                  type="date"
                  value={targetDate}
                  onChange={(e) => setTargetDate(e.target.value)}
                  className="h-11 w-full border border-[#D4D4D4] px-3 text-sm outline-none focus:border-black"
                />
              </div>
              <div>
                <label
                  htmlFor="bulk-qty"
                  className="block text-[11px] font-bold uppercase tracking-wider text-[#444444] mb-1"
                >
                  Estimated Quantity (min 10) *
                </label>
                <input
                  id="bulk-qty"
                  type="number"
                  min={BULK_MIN_QUANTITY}
                  max={10000}
                  required
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  className="h-11 w-full border border-[#D4D4D4] px-3 text-sm tabular-nums outline-none focus:border-black"
                />
              </div>
              <div>
                <label
                  htmlFor="bulk-unit-price"
                  className="block text-[11px] font-bold uppercase tracking-wider text-[#444444] mb-1"
                >
                  Avg. Unit Budget (USD) *
                </label>
                <input
                  id="bulk-unit-price"
                  type="number"
                  min="1"
                  max="5000"
                  step="0.5"
                  required
                  value={unitPrice}
                  onChange={(e) => setUnitPrice(e.target.value)}
                  className="h-11 w-full border border-[#D4D4D4] px-3 text-sm tabular-nums outline-none focus:border-black"
                />
              </div>
              <div className="sm:col-span-2">
                <label
                  htmlFor="bulk-sizes"
                  className="block text-[11px] font-bold uppercase tracking-wider text-[#444444] mb-1"
                >
                  Size Breakdown (Optional)
                </label>
                <input
                  id="bulk-sizes"
                  type="text"
                  value={sizeBreakdown}
                  onChange={(e) => setSizeBreakdown(e.target.value)}
                  placeholder="e.g. S: 6, M: 12, L: 8, XL: 4"
                  className="h-11 w-full border border-[#D4D4D4] px-3 text-sm outline-none focus:border-black"
                />
              </div>
              <div className="sm:col-span-2">
                <label
                  htmlFor="bulk-notes"
                  className="block text-[11px] font-bold uppercase tracking-wider text-[#444444] mb-1"
                >
                  Customization / Printing Notes (Optional)
                </label>
                <textarea
                  id="bulk-notes"
                  rows={4}
                  value={customizationNotes}
                  onChange={(e) => setCustomizationNotes(e.target.value)}
                  placeholder="Club crest printing, player numbers, color preferences, invoice requirements..."
                  className="w-full border border-[#D4D4D4] p-3 text-sm outline-none focus:border-black resize-none"
                />
              </div>
            </div>

            {error && <p className="text-xs font-medium text-red-600">{error}</p>}

            <button
              type="submit"
              disabled={submitting}
              className="flex h-12 w-full items-center justify-between bg-black px-6 text-xs font-bold uppercase tracking-[0.14em] text-white hover:bg-neutral-800 disabled:opacity-60 cursor-pointer"
            >
              <span>{submitting ? 'Submitting...' : t('wholesale.submit')}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          {/* Live estimate summary card */}
          <aside className="border border-[#E5E5E5] bg-[#F5F5F5] p-6 sm:p-7 space-y-5 lg:sticky lg:top-24">
            <h2 className="font-display text-2xl font-extrabold uppercase text-black">
              {t('wholesale.estimatorTitle')}
            </h2>

            <div className="space-y-3 border-t border-b border-[#DCDCDC] py-4 text-sm tabular-nums">
              <div className="flex justify-between">
                <span className="text-[#555555]">Quantity</span>
                <span className="font-semibold text-black">{quote.quantity} pcs</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#555555]">Retail Subtotal</span>
                <span className="font-semibold text-black">{formatPrice(quote.subtotalUsd)}</span>
              </div>
              <div className="flex justify-between text-[#467867]">
                <span>Volume Discount ({quote.discountPercent}%)</span>
                <span className="font-bold">-{formatPrice(quote.savingsUsd)}</span>
              </div>
            </div>

            <div className="flex items-baseline justify-between tabular-nums">
              <span className="text-xs font-bold uppercase tracking-wider text-black">
                Estimated Total
              </span>
              <span className="font-display text-3xl font-extrabold text-black">
                {formatPrice(quote.estimatedTotalUsd)}
              </span>
            </div>

            <ul className="space-y-3 pt-2 border-t border-[#DCDCDC] text-xs text-[#444444]">
              <li className="flex items-start gap-2.5">
                <Users className="h-4 w-4 text-[#467867] shrink-0 mt-0.5" />
                <span>Dedicated pricing for Ethiopian athletics clubs, schools, gyms, and corporate teams.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Building2 className="h-4 w-4 text-[#467867] shrink-0 mt-0.5" />
                <span>Official VAT / commercial proforma invoices available via CBE transfer or Telebirr.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <PackageCheck className="h-4 w-4 text-[#467867] shrink-0 mt-0.5" />
                <span>Free Addis Ababa delivery or pickup at our Bole Medhanialem flagship store.</span>
              </li>
            </ul>
          </aside>
        </div>
      )}
    </main>
  );
};
