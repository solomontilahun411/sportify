import React, { useMemo, useState } from 'react';
import { RefreshCcw, X } from 'lucide-react';
import { useCurrency } from '../context/CurrencyContext';
import { useLanguage } from '../context/LanguageContext';
import { useStore } from '../context/StoreContext';
import type { Order } from '../types/store';
import {
  RETURN_REASONS,
  type ReturnRequest,
  type ReturnRequestType,
  createReturnRequest,
} from '../utils/returnsAndGiftCards';
import { returnsSyncService } from '../services/syncServices';
import { SafeImage } from './SafeImage';

interface ReturnExchangeModalProps {
  order: Order | null;
  existingRequests: ReturnRequest[];
  onClose: () => void;
  onSubmitted: (updated: ReturnRequest[], created: ReturnRequest) => void;
}

const DEFAULT_APPAREL_SIZES = ['XS', 'S', 'M', 'L', 'XL'];
const DEFAULT_SHOE_SIZES = ['US 6', 'US 7', 'US 8', 'US 9', 'US 10', 'US 11', 'US 12', 'US 13'];

export const ReturnExchangeModal: React.FC<ReturnExchangeModalProps> = ({
  order,
  existingRequests,
  onClose,
  onSubmitted,
}) => {
  const { products, addToast } = useStore();
  const { formatPrice } = useCurrency();
  const { t } = useLanguage();

  const [itemIndex, setItemIndex] = useState(0);
  const [type, setType] = useState<ReturnRequestType>('exchange');
  const [exchangeSize, setExchangeSize] = useState('');
  const [reason, setReason] = useState<string>(RETURN_REASONS[0]);
  const [note, setNote] = useState('');
  const [error, setError] = useState('');

  const selectedItem = order ? order.items[itemIndex] ?? order.items[0] : null;

  const sizeOptions = useMemo(() => {
    if (!selectedItem) return [];
    const product = products.find((p) => p.id === selectedItem.productId);
    const candidates = product?.sizes?.length
      ? product.sizes
      : selectedItem.size.toUpperCase().startsWith('US')
        ? DEFAULT_SHOE_SIZES
        : DEFAULT_APPAREL_SIZES;
    return candidates.filter((s) => s !== selectedItem.size);
  }, [products, selectedItem]);

  if (!order || !selectedItem) return null;

  const effectiveExchangeSize =
    exchangeSize && sizeOptions.includes(exchangeSize)
      ? exchangeSize
      : sizeOptions[0] ?? '';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = createReturnRequest(existingRequests, {
      orderId: order.id,
      customerName: order.customerName,
      customerEmail: order.customerEmail,
      productId: selectedItem.productId,
      productName: selectedItem.name,
      productImage: selectedItem.image,
      color: selectedItem.color,
      originalSize: selectedItem.size,
      quantity: selectedItem.quantity,
      unitPrice: selectedItem.price,
      type,
      exchangeSize: type === 'exchange' ? effectiveExchangeSize : undefined,
      reason,
      note,
    });

    if (!res.ok) {
      const msg =
        res.reason === 'duplicate_open'
          ? 'An open return or exchange request already exists for this item.'
          : res.reason === 'missing_exchange_size'
            ? 'Please choose a replacement size for your exchange.'
            : 'Please complete all required fields.';
      setError(msg);
      return;
    }

    setError('');
    void returnsSyncService.create(res.added!).catch(() => {
      // local record retained cleanly if offline or backend unavailable
    });
    addToast(
      `Request ${res.added!.id} submitted for ${order.id} (${type === 'exchange' ? 'Exchange' : 'Return'})`,
      'success'
    );
    onSubmitted(res.requests, res.added!);
    setNote('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="return-modal-title"
    >
      <div className="fixed inset-0 bg-black/60" onClick={onClose} aria-hidden="true" />
      <form
        onSubmit={handleSubmit}
        className="relative z-10 w-full max-w-lg max-h-[90vh] overflow-y-auto bg-white p-6 sm:p-8 shadow-2xl space-y-5"
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#E5E5E5] pb-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#467867]">
              Order {order.id}
            </p>
            <h2
              id="return-modal-title"
              className="mt-1 font-display text-2xl sm:text-3xl font-extrabold uppercase text-black"
            >
              {t('returns.title')}
            </h2>
            <p className="mt-1 text-xs text-[#666666]">{t('returns.subtitle')}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close return request modal"
            className="p-1 text-[#666666] hover:text-black cursor-pointer shrink-0"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Item Selector */}
        <div>
          <label
            htmlFor="return-item-select"
            className="block text-xs font-bold uppercase tracking-wider text-black mb-1.5"
          >
            Select Item
          </label>
          {order.items.length > 1 ? (
            <select
              id="return-item-select"
              value={itemIndex}
              onChange={(e) => {
                setItemIndex(Number(e.target.value));
                setExchangeSize('');
                setError('');
              }}
              className="h-11 w-full border border-[#D4D4D4] bg-white px-3 text-sm outline-none focus:border-black"
            >
              {order.items.map((item, idx) => (
                <option key={`${item.productId}-${idx}`} value={idx}>
                  {item.name} — {item.color} · {item.size} (Qty {item.quantity})
                </option>
              ))}
            </select>
          ) : (
            <div className="flex items-center gap-3 border border-[#E5E5E5] bg-[#FAFAFA] p-3">
              <div className="h-12 w-14 shrink-0 overflow-hidden bg-white">
                <SafeImage
                  src={selectedItem.image}
                  alt={selectedItem.name}
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-black truncate">{selectedItem.name}</p>
                <p className="text-xs text-[#666666]">
                  {selectedItem.color} · {selectedItem.size} · Qty {selectedItem.quantity}
                </p>
              </div>
              <p className="text-sm font-bold text-black tabular-nums">
                {formatPrice(selectedItem.price * selectedItem.quantity)}
              </p>
            </div>
          )}
        </div>

        {/* Request Type Toggle */}
        <div>
          <p className="block text-xs font-bold uppercase tracking-wider text-black mb-1.5">
            Request Type
          </p>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                { id: 'exchange', label: 'Size Exchange', desc: 'Swap for another size' },
                { id: 'return', label: 'Return & Refund', desc: 'Send back for store credit' },
              ] as const
            ).map((opt) => {
              const active = type === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setType(opt.id);
                    setError('');
                  }}
                  className={`border p-3 text-left transition-colors cursor-pointer ${
                    active
                      ? 'border-black bg-black text-white'
                      : 'border-[#D4D4D4] bg-white text-black hover:border-black'
                  }`}
                >
                  <span className="block text-xs font-bold uppercase tracking-wider">
                    {opt.label}
                  </span>
                  <span
                    className={`mt-0.5 block text-[11px] ${
                      active ? 'text-neutral-300' : 'text-[#666666]'
                    }`}
                  >
                    {opt.desc}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Exchange Size */}
        {type === 'exchange' && (
          <div>
            <label
              htmlFor="exchange-size-select"
              className="block text-xs font-bold uppercase tracking-wider text-black mb-1.5"
            >
              Replacement Size (Current: {selectedItem.size})
            </label>
            <select
              id="exchange-size-select"
              value={effectiveExchangeSize}
              onChange={(e) => setExchangeSize(e.target.value)}
              className="h-11 w-full border border-[#D4D4D4] bg-white px-3 text-sm outline-none focus:border-black"
            >
              {sizeOptions.map((sz) => (
                <option key={sz} value={sz}>
                  {sz}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Reason */}
        <div>
          <label
            htmlFor="return-reason-select"
            className="block text-xs font-bold uppercase tracking-wider text-black mb-1.5"
          >
            Reason
          </label>
          <select
            id="return-reason-select"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className="h-11 w-full border border-[#D4D4D4] bg-white px-3 text-sm outline-none focus:border-black"
          >
            {RETURN_REASONS.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </div>

        {/* Optional Note */}
        <div>
          <label
            htmlFor="return-note"
            className="block text-xs font-bold uppercase tracking-wider text-black mb-1.5"
          >
            Additional Details (Optional)
          </label>
          <textarea
            id="return-note"
            rows={3}
            maxLength={300}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Share fit feedback or delivery notes..."
            className="w-full border border-[#D4D4D4] p-3 text-sm outline-none focus:border-black resize-none"
          />
        </div>

        {error && (
          <p className="text-xs font-medium text-red-600" role="alert">
            {error}
          </p>
        )}

        <div className="flex flex-wrap justify-end gap-2.5 border-t border-[#E5E5E5] pt-4">
          <button
            type="button"
            onClick={onClose}
            className="h-10 border border-[#D4D4D4] px-5 text-xs font-bold uppercase tracking-wider text-black hover:border-black cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="inline-flex h-10 items-center gap-2 bg-black px-6 text-xs font-bold uppercase tracking-[0.12em] text-white hover:bg-neutral-800 cursor-pointer"
          >
            <RefreshCcw className="h-3.5 w-3.5" />
            <span>{t('returns.submit')}</span>
          </button>
        </div>
      </form>
    </div>
  );
};
