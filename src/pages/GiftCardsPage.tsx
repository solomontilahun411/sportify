import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, Copy, CreditCard, Gift, Search } from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { useAuth } from '../context/AuthContext';
import { useCurrency } from '../context/CurrencyContext';
import { useLanguage } from '../context/LanguageContext';
import { useStore } from '../context/StoreContext';
import { isApiEnabled } from '../services/api';
import { giftCardSyncService } from '../services/syncServices';
import {
  createGiftCard,
  GIFT_CARD_PRESETS,
  getGiftCardStatusLabel,
  type GiftCard,
  loadGiftCards,
  lookupGiftCard,
  MAX_GIFT_CARD_AMOUNT,
  MIN_GIFT_CARD_AMOUNT,
  saveGiftCards,
} from '../utils/returnsAndGiftCards';

export const GiftCardsPage: React.FC = () => {
  const { user } = useAuth();
  const { formatPrice } = useCurrency();
  const { t } = useLanguage();
  const { addToast } = useStore();

  const [cards, setCards] = useState<GiftCard[]>(() => loadGiftCards());
  const [selectedAmount, setSelectedAmount] = useState<number>(100);
  const [customAmount, setCustomAmount] = useState('');
  const [recipientName, setRecipientName] = useState('');
  const [recipientEmail, setRecipientEmail] = useState('');
  const [senderName, setSenderName] = useState(
    user ? `${user.firstName} ${user.lastName}` : ''
  );
  const [message, setMessage] = useState('');
  const [formError, setFormError] = useState('');
  const [creating, setCreating] = useState(false);
  const [latestCard, setLatestCard] = useState<GiftCard | null>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  // Balance Checker
  const [balanceQuery, setBalanceQuery] = useState('');
  const [checkedCard, setCheckedCard] = useState<GiftCard | null>(null);
  const [balanceSearched, setBalanceSearched] = useState(false);

  useEffect(() => {
    if (!isApiEnabled() || user?.role !== 'admin') return;
    let active = true;
    giftCardSyncService
      .list()
      .then((remote) => {
        if (!active || !remote) return;
        setCards((prev) => {
          const remoteCodes = new Set(remote.map((c) => c.code.toUpperCase()));
          const merged = [...remote, ...prev.filter((c) => !remoteCodes.has(c.code.toUpperCase()))];
          saveGiftCards(merged);
          return merged;
        });
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [user?.role]);

  const effectiveAmount = customAmount.trim() ? Number(customAmount) : selectedAmount;

  const copyCode = async (code: string) => {
    let copied = false;
    try {
      await navigator.clipboard.writeText(code);
      copied = true;
    } catch {
      try {
        const helper = document.createElement('textarea');
        helper.value = code;
        helper.setAttribute('readonly', '');
        helper.style.position = 'fixed';
        helper.style.opacity = '0';
        document.body.appendChild(helper);
        helper.select();
        copied = document.execCommand('copy');
        document.body.removeChild(helper);
      } catch {
        copied = false;
      }
    }

    if (copied) {
      setCopiedCode(code);
      addToast(`Copied gift card code ${code}`, 'success');
      window.setTimeout(() => {
        setCopiedCode((prev) => (prev === code ? null : prev));
      }, 2000);
    } else {
      addToast(`Gift card code: ${code}`, 'info');
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (creating) return;
    const res = createGiftCard(cards, {
      amount: effectiveAmount,
      recipientName,
      recipientEmail,
      senderName,
      message,
    });

    if (!res.ok) {
      const msg =
        res.reason === 'invalid_amount'
          ? `Please enter an amount between $${MIN_GIFT_CARD_AMOUNT} and $${MAX_GIFT_CARD_AMOUNT}.`
          : res.reason === 'missing_recipient'
            ? 'Please enter the recipient name.'
            : res.reason === 'invalid_email'
              ? 'Please enter a valid recipient email address.'
              : 'Could not generate a unique code. Please try again.';
      setFormError(msg);
      return;
    }

    setFormError('');
    setCreating(true);
    try {
      let issuedCard = res.added!;
      if (isApiEnabled() && user) {
        try {
          const remote = await giftCardSyncService.create({
            amount: effectiveAmount,
            recipientName: recipientName.trim(),
            recipientEmail: recipientEmail.trim(),
            senderName: senderName.trim(),
            message: message.trim() || undefined,
          });
          if (remote) issuedCard = remote;
        } catch {
          // Keep locally created card when backend is offline or unavailable.
        }
      }

      const nextCards = [
        issuedCard,
        ...cards.filter((c) => c.code.toUpperCase() !== issuedCard.code.toUpperCase()),
      ];
      setCards(nextCards);
      saveGiftCards(nextCards);
      setLatestCard(issuedCard);
      setRecipientName('');
      setRecipientEmail('');
      setMessage('');
      setCustomAmount('');
      addToast(`Gift card ${issuedCard.code} created`, 'success');
    } finally {
      setCreating(false);
    }
  };

  const handleCheckBalance = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = balanceQuery.trim().toUpperCase();
    if (!cleanCode) return;

    const localMatch = lookupGiftCard(cards, cleanCode);
    if (isApiEnabled()) {
      try {
        const remote = await giftCardSyncService.lookup(cleanCode);
        if (remote) {
          setCheckedCard({
            id: localMatch?.id ?? remote.code,
            code: remote.code,
            initialAmount: remote.initialAmount,
            balance: remote.balance,
            recipientName: localMatch?.recipientName ?? 'Verified Holder',
            recipientEmail: localMatch?.recipientEmail ?? '',
            senderName: localMatch?.senderName ?? '',
            message: localMatch?.message,
            active: remote.active,
            createdAt: localMatch?.createdAt ?? new Date().toISOString().slice(0, 10),
            redemptions: localMatch?.redemptions ?? [],
          });
          setBalanceSearched(true);
          return;
        }
      } catch {
        // Fall back to local card lookup below.
      }
    }

    setCheckedCard(localMatch);
    setBalanceSearched(true);
  };

  const previewAmount =
    Number.isFinite(effectiveAmount) && effectiveAmount > 0 ? effectiveAmount : selectedAmount;

  return (
    <main className="mx-auto max-w-[1200px] px-4 py-12 sm:px-6 lg:px-10">
      <div className="border-b border-[#E5E5E5] pb-6">
        <p className="text-xs font-medium text-[#666666]">{t('giftCard.kicker')}</p>
        <h1 className="mt-1 font-display text-4xl sm:text-5xl font-extrabold uppercase tracking-tight text-black">
          {t('giftCard.title')}
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-[#555555]">{t('giftCard.subtitle')}</p>
      </div>

      {/* Main Split: Form + Live Card Preview */}
      <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-[1.15fr_1fr] items-start">
        <form onSubmit={handleCreate} className="space-y-6">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-black mb-2.5">
              {t('giftCard.selectValue')}
            </p>
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
              {GIFT_CARD_PRESETS.map((amt) => {
                const active = !customAmount.trim() && selectedAmount === amt;
                return (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => {
                      setSelectedAmount(amt);
                      setCustomAmount('');
                      setFormError('');
                    }}
                    className={`h-11 border text-xs font-bold tabular-nums transition-colors cursor-pointer ${
                      active
                        ? 'border-black bg-black text-white'
                        : 'border-[#D4D4D4] bg-white text-black hover:border-black'
                    }`}
                  >
                    {formatPrice(amt, { compact: true })}
                  </button>
                );
              })}
            </div>
            <div className="mt-3">
              <label htmlFor="gc-custom-amount" className="sr-only">
                Custom amount in USD
              </label>
              <input
                id="gc-custom-amount"
                type="number"
                min={MIN_GIFT_CARD_AMOUNT}
                max={MAX_GIFT_CARD_AMOUNT}
                step="1"
                value={customAmount}
                onChange={(e) => {
                  setCustomAmount(e.target.value);
                  setFormError('');
                }}
                placeholder={`Or enter custom USD amount ($${MIN_GIFT_CARD_AMOUNT}–$${MAX_GIFT_CARD_AMOUNT})`}
                className="h-11 w-full border border-[#D4D4D4] px-3 text-sm outline-none focus:border-black tabular-nums"
              />
            </div>
          </div>

          <div className="space-y-4 border-t border-[#E5E5E5] pt-6">
            <p className="text-xs font-bold uppercase tracking-wider text-black">
              {t('giftCard.recipientDetails')}
            </p>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="gc-recipient-name"
                  className="block text-xs font-semibold uppercase tracking-wider mb-1"
                >
                  {t('giftCard.recipientName')}
                </label>
                <input
                  id="gc-recipient-name"
                  type="text"
                  required
                  value={recipientName}
                  onChange={(e) => setRecipientName(e.target.value)}
                  placeholder="e.g. Hana Tesfaye"
                  className="h-11 w-full border border-[#D4D4D4] px-3 text-sm outline-none focus:border-black"
                />
              </div>
              <div>
                <label
                  htmlFor="gc-recipient-email"
                  className="block text-xs font-semibold uppercase tracking-wider mb-1"
                >
                  {t('giftCard.recipientEmail')}
                </label>
                <input
                  id="gc-recipient-email"
                  type="email"
                  required
                  value={recipientEmail}
                  onChange={(e) => setRecipientEmail(e.target.value)}
                  placeholder="hana@example.com"
                  className="h-11 w-full border border-[#D4D4D4] px-3 text-sm outline-none focus:border-black"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="gc-sender-name"
                className="block text-xs font-semibold uppercase tracking-wider mb-1"
              >
                {t('giftCard.senderName')}
              </label>
              <input
                id="gc-sender-name"
                type="text"
                value={senderName}
                onChange={(e) => setSenderName(e.target.value)}
                placeholder="Your name"
                className="h-11 w-full border border-[#D4D4D4] px-3 text-sm outline-none focus:border-black"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label
                  htmlFor="gc-message"
                  className="text-xs font-semibold uppercase tracking-wider"
                >
                  {t('giftCard.message')}
                </label>
                <span className="text-[11px] text-[#767677] tabular-nums">{message.length}/220</span>
              </div>
              <textarea
                id="gc-message"
                rows={3}
                maxLength={220}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Write a note to accompany this digital gift card..."
                className="w-full border border-[#D4D4D4] p-3 text-sm outline-none focus:border-black resize-none"
              />
            </div>
          </div>

          {formError && (
            <p className="text-xs font-medium text-red-600" role="alert">
              {formError}
            </p>
          )}

          <button
            type="submit"
            disabled={creating}
            className="inline-flex h-12 w-full sm:w-auto items-center justify-center gap-2 bg-black px-8 text-xs font-bold uppercase tracking-[0.14em] text-white hover:bg-neutral-800 disabled:opacity-60 transition-colors cursor-pointer"
          >
            <Gift className="h-4 w-4" />
            <span>
              {t('giftCard.createButton')} · {formatPrice(previewAmount, { compact: true })}
            </span>
          </button>
          <p className="text-[11px] text-[#767677]">
            Demo storefront mode: gift cards are created locally with no real payment charged.
          </p>
        </form>

        {/* Live Editorial Card Preview + Issued Pass */}
        <div className="space-y-6">
          <div className="bg-[#111111] text-white p-7 sm:p-8 flex flex-col justify-between min-h-[240px] border border-black">
            <div className="flex items-start justify-between gap-4">
              <BrandLogo inverted size="sm" />
              <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-400">
                Digital Gift Card
              </span>
            </div>

            <div className="my-6">
              <p className="text-[11px] uppercase tracking-[0.12em] text-neutral-400">
                Store Credit Value
              </p>
              <p className="mt-1 font-display text-4xl sm:text-5xl font-extrabold tabular-nums">
                {formatPrice(latestCard ? latestCard.balance : previewAmount, { compact: true })}
              </p>
            </div>

            <div className="flex flex-wrap items-end justify-between gap-3 border-t border-white/15 pt-4 text-xs">
              <div>
                <p className="text-[10px] uppercase tracking-wider text-neutral-400">Recipient</p>
                <p className="mt-0.5 font-semibold text-white">
                  {latestCard ? latestCard.recipientName : recipientName.trim() || 'Your Recipient'}
                </p>
              </div>
              <div className="text-right">
                <p className="text-[10px] uppercase tracking-wider text-neutral-400">Code</p>
                <p className="mt-0.5 font-mono text-xs font-bold tracking-wider text-white">
                  {latestCard ? latestCard.code : 'SPT-XXXX-XXXX-XXXX'}
                </p>
              </div>
            </div>
          </div>

          {latestCard && (
            <div className="border border-[#467867] bg-[#F5F9F7] p-5 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <p className="text-xs font-bold uppercase tracking-wider text-[#467867]">
                  {t('giftCard.issuedHeading')}
                </p>
                <button
                  type="button"
                  onClick={() => void copyCode(latestCard.code)}
                  className="inline-flex h-8 items-center gap-1.5 border border-black bg-white px-3 text-[11px] font-bold uppercase tracking-wider text-black hover:bg-black hover:text-white transition-colors cursor-pointer"
                >
                  {copiedCode === latestCard.code ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[#467867]" /> {t('giftCard.copied')}
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" /> {t('giftCard.copyCode')}
                    </>
                  )}
                </button>
              </div>
              <p className="font-mono text-lg font-bold tracking-wider text-black">
                {latestCard.code}
              </p>
              <p className="text-xs text-[#444444]">
                For <strong>{latestCard.recipientName}</strong> ({latestCard.recipientEmail}). Enter
                this code inside Checkout to deduct up to{' '}
                <strong className="tabular-nums">{formatPrice(latestCard.balance)}</strong>.
              </p>
              <Link
                to="/checkout"
                className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-black underline underline-offset-4 hover:text-[#467867]"
              >
                {t('giftCard.goToCheckout')} <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          )}

          {/* Balance Checker */}
          <div className="border border-[#E5E5E5] bg-[#FAFAFA] p-5 sm:p-6 space-y-4">
            <h2 className="flex items-center gap-2 font-display text-xl font-bold uppercase text-black">
              <CreditCard className="h-4 w-4 text-[#467867]" />
              {t('giftCard.checkBalance')}
            </h2>
            <form onSubmit={handleCheckBalance} className="flex gap-2">
              <div className="flex h-10 flex-1 items-center border border-[#D4D4D4] bg-white px-3 focus-within:border-black">
                <Search className="h-4 w-4 text-[#666666] mr-2 shrink-0" />
                <input
                  type="text"
                  value={balanceQuery}
                  onChange={(e) => {
                    setBalanceQuery(e.target.value);
                    setBalanceSearched(false);
                  }}
                  placeholder="Enter code (e.g. SPT-GIFT-2026-SAVE)"
                  aria-label="Gift card code to check balance"
                  className="w-full bg-transparent text-xs font-mono uppercase outline-none"
                />
              </div>
              <button
                type="submit"
                className="h-10 bg-black px-4 text-xs font-bold uppercase tracking-wider text-white hover:bg-neutral-800 cursor-pointer whitespace-nowrap"
              >
                {t('giftCard.checkButton')}
              </button>
            </form>

            {balanceSearched && !checkedCard && (
              <p className="text-xs text-red-600" role="status">
                No gift card matched that code. Check spelling and try again.
              </p>
            )}

            {checkedCard && (
              <div className="border border-[#E5E5E5] bg-white p-4 space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono font-bold text-black">{checkedCard.code}</span>
                  <span
                    className={`font-bold uppercase tracking-wider ${
                      checkedCard.active && checkedCard.balance > 0
                        ? 'text-[#467867]'
                        : 'text-red-600'
                    }`}
                  >
                    {getGiftCardStatusLabel(checkedCard)}
                  </span>
                </div>
                <div className="flex items-baseline justify-between border-t border-[#EFEFEF] pt-2 tabular-nums">
                  <span className="text-[#666666]">{t('giftCard.remainingBalance')}</span>
                  <span className="text-lg font-bold text-black">
                    {formatPrice(checkedCard.balance)}
                  </span>
                </div>
                <p className="text-[11px] text-[#666666] tabular-nums">
                  Initial value: {formatPrice(checkedCard.initialAmount)} · Used:{' '}
                  {checkedCard.redemptions.length} time(s)
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Recent Active Cards (including starter demo card) */}
      <section className="mt-14 border-t border-[#E5E5E5] pt-10">
        <div className="flex flex-wrap items-end justify-between gap-3 mb-5">
          <div>
            <h2 className="font-display text-2xl font-bold uppercase text-black">
              {t('giftCard.savedHeading')} ({cards.length})
            </h2>
            <p className="text-xs text-[#666666] mt-0.5">{t('giftCard.demoHint')}</p>
          </div>
        </div>
        <div className="overflow-x-auto border border-[#E5E5E5]">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F5F5F5] font-bold uppercase tracking-wider text-black">
              <tr>
                <th className="px-4 py-3">{t('giftCard.colCode')}</th>
                <th className="px-4 py-3">{t('giftCard.colRecipient')}</th>
                <th className="px-4 py-3">{t('giftCard.colStatus')}</th>
                <th className="px-4 py-3 text-right">{t('giftCard.colBalance')}</th>
                <th className="px-4 py-3 text-right">{t('giftCard.colAction')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFEFEF]">
              {cards.map((card) => (
                <tr key={card.id} className="hover:bg-[#FAFAFA]">
                  <td className="px-4 py-3 font-mono font-semibold text-black whitespace-nowrap">
                    {card.code}
                  </td>
                  <td className="px-4 py-3 text-[#444444]">
                    {card.recipientName}
                    <span className="hidden sm:inline text-[#888888]">
                      {' '}
                      · {card.recipientEmail}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`font-bold uppercase tracking-wider ${
                        card.active && card.balance > 0 ? 'text-[#467867]' : 'text-[#666666]'
                      }`}
                    >
                      {getGiftCardStatusLabel(card)}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right font-bold tabular-nums text-black whitespace-nowrap">
                    {formatPrice(card.balance)}
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => void copyCode(card.code)}
                      className="inline-flex items-center gap-1 border border-[#D4D4D4] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-black hover:border-black cursor-pointer"
                    >
                      {copiedCode === card.code ? (
                        <>
                          <Check className="h-3 w-3 text-[#467867]" /> Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" /> Copy
                        </>
                      )}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
};
