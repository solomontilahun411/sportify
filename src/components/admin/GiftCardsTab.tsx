import React, { useEffect, useState } from 'react';
import { Download, Gift, Plus, Power } from 'lucide-react';
import { useCurrency } from '../../context/CurrencyContext';
import { useStore } from '../../context/StoreContext';
import { giftCardSyncService } from '../../services/syncServices';
import { downloadCsvFile } from '../../utils/adminReportsAndFit';
import {
  buildGiftCardsCsv,
  createGiftCard,
  getGiftCardStatusLabel,
  type GiftCard,
  loadGiftCards,
  MAX_GIFT_CARD_AMOUNT,
  MIN_GIFT_CARD_AMOUNT,
  saveGiftCards,
  toggleGiftCardActive,
} from '../../utils/returnsAndGiftCards';

export const GiftCardsTab: React.FC = () => {
  const { addToast } = useStore();
  const { formatPrice } = useCurrency();
  const [cards, setCards] = useState<GiftCard[]>(() => loadGiftCards());
  const [recipientName, setRecipientName] = useState('');
  const [recipientEmail, setRecipientEmail] = useState('');
  const [amount, setAmount] = useState('50');
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    void giftCardSyncService
      .list()
      .then((remote) => {
        if (!active || !remote) return;
        setCards(remote);
        saveGiftCards(remote);
      })
      .catch(() => {
        // retain local cache when offline or unauthenticated
      });
    return () => {
      active = false;
    };
  }, []);

  const syncCards = (next: GiftCard[]) => {
    setCards(next);
    saveGiftCards(next);
  };

  const handleIssue = (e: React.FormEvent) => {
    e.preventDefault();
    const res = createGiftCard(cards, {
      amount: Number(amount),
      recipientName,
      recipientEmail,
      senderName: 'SPORTIFY Admin',
      message: 'Complimentary store credit issued by SPORTIFY.',
    });
    if (!res.ok) {
      setError(
        res.reason === 'invalid_amount'
          ? `Amount must be between $${MIN_GIFT_CARD_AMOUNT} and $${MAX_GIFT_CARD_AMOUNT}.`
          : 'Please enter a valid recipient name and email.'
      );
      return;
    }
    setError('');
    syncCards(res.cards);
    void giftCardSyncService
      .create({
        amount: Number(amount),
        recipientName,
        recipientEmail,
        senderName: 'SPORTIFY Admin',
        message: 'Complimentary store credit issued by SPORTIFY.',
      })
      .then((remoteCard) => {
        if (!remoteCard) return;
        setCards((prev) => {
          const next = [remoteCard, ...prev.filter((c) => c.id !== res.added!.id)];
          saveGiftCards(next);
          return next;
        });
      })
      .catch(() => {});
    setRecipientName('');
    setRecipientEmail('');
    setAmount('50');
    addToast(`Gift card ${res.added!.code} issued`, 'success');
  };

  const handleToggle = (id: string) => {
    const next = toggleGiftCardActive(cards, id);
    syncCards(next);
    void giftCardSyncService.toggle(id).catch(() => {});
    addToast('Gift card status updated', 'info');
  };

  const handleExport = () => {
    const stamp = new Date().toISOString().slice(0, 10);
    downloadCsvFile(`sportify-gift-cards-${stamp}.csv`, buildGiftCardsCsv(cards));
    addToast('Gift Cards CSV downloaded', 'success');
  };

  const activeCount = cards.filter((c) => c.active && c.balance > 0).length;
  const issuedValue = cards.reduce((sum, c) => sum + c.initialAmount, 0);
  const outstandingBalance = cards
    .filter((c) => c.active)
    .reduce((sum, c) => sum + c.balance, 0);
  const redemptionCount = cards.reduce((sum, c) => sum + c.redemptions.length, 0);

  return (
    <div className="space-y-6">
      {/* KPI Row */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { label: 'Active Cards', value: String(activeCount) },
          { label: 'Total Issued', value: formatPrice(issuedValue) },
          { label: 'Outstanding Credit', value: formatPrice(outstandingBalance) },
          { label: 'Redemptions', value: String(redemptionCount) },
        ].map((kpi) => (
          <div key={kpi.label} className="border border-[#E5E5E5] bg-white p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#666666]">
              {kpi.label}
            </p>
            <p className="mt-1 font-display text-3xl font-extrabold text-black tabular-nums">
              {kpi.value}
            </p>
          </div>
        ))}
      </div>

      {/* Quick Issue Form */}
      <form
        onSubmit={handleIssue}
        className="border border-[#E5E5E5] bg-[#FAFAFA] p-5 space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-black">
            <Gift className="h-4 w-4 text-[#467867]" />
            Issue New Digital Gift Card
          </p>
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex h-8 items-center gap-1.5 border border-black bg-white px-3 text-[11px] font-bold uppercase tracking-wider text-black hover:bg-black hover:text-white cursor-pointer whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" />
            Gift Cards CSV
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_1fr_120px_auto]">
          <input
            type="text"
            required
            value={recipientName}
            onChange={(e) => setRecipientName(e.target.value)}
            placeholder="Recipient name"
            aria-label="Gift card recipient name"
            className="h-10 border border-[#D4D4D4] bg-white px-3 text-xs outline-none focus:border-black"
          />
          <input
            type="email"
            required
            value={recipientEmail}
            onChange={(e) => setRecipientEmail(e.target.value)}
            placeholder="recipient@example.com"
            aria-label="Gift card recipient email"
            className="h-10 border border-[#D4D4D4] bg-white px-3 text-xs outline-none focus:border-black"
          />
          <input
            type="number"
            required
            min={MIN_GIFT_CARD_AMOUNT}
            max={MAX_GIFT_CARD_AMOUNT}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            aria-label="Gift card amount USD"
            className="h-10 border border-[#D4D4D4] bg-white px-3 text-xs outline-none focus:border-black tabular-nums"
          />
          <button
            type="submit"
            className="inline-flex h-10 items-center justify-center gap-1.5 bg-black px-4 text-xs font-bold uppercase tracking-wider text-white hover:bg-neutral-800 cursor-pointer whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" />
            Issue Card
          </button>
        </div>
        {error && <p className="text-xs text-red-600">{error}</p>}
      </form>

      {/* Cards Table */}
      <div className="overflow-x-auto border border-[#E5E5E5]">
        <table className="w-full text-left text-xs">
          <thead className="bg-[#F5F5F5] font-bold uppercase tracking-wider text-black">
            <tr>
              <th className="px-4 py-3">Code</th>
              <th className="px-4 py-3">Recipient</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Initial</th>
              <th className="px-4 py-3 text-right">Remaining</th>
              <th className="px-4 py-3 text-center">Uses</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EFEFEF]">
            {cards.map((card) => {
              const status = getGiftCardStatusLabel(card);
              return (
                <tr key={card.id} className="hover:bg-[#FAFAFA]">
                  <td className="px-4 py-3 font-mono font-bold text-black whitespace-nowrap">
                    {card.code}
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-black">{card.recipientName}</p>
                    <p className="text-[#666666]">{card.recipientEmail}</p>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <span
                      className={`font-bold uppercase tracking-wider ${
                        status === 'Active' || status === 'Partially Used'
                          ? 'text-[#467867]'
                          : 'text-red-600'
                      }`}
                    >
                      {status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums text-[#555555] whitespace-nowrap">
                    {formatPrice(card.initialAmount)}
                  </td>
                  <td className="px-4 py-3 text-right font-bold tabular-nums text-black whitespace-nowrap">
                    {formatPrice(card.balance)}
                  </td>
                  <td className="px-4 py-3 text-center tabular-nums text-[#444444]">
                    {card.redemptions.length}
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => handleToggle(card.id)}
                      className="inline-flex h-8 items-center gap-1 border border-[#D4D4D4] px-2.5 text-[10px] font-bold uppercase tracking-wider text-black hover:border-black cursor-pointer"
                    >
                      <Power className="h-3 w-3" />
                      {card.active ? 'Disable' : 'Enable'}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
