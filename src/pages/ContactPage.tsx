import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, Mail, MapPin, Phone } from 'lucide-react';
import { useCurrency } from '../context/CurrencyContext';
import { useLanguage } from '../context/LanguageContext';
import { useStore } from '../context/StoreContext';
import { isApiEnabled } from '../services/api';
import { supportSyncService } from '../services/syncServices';
import {
  createSupportMessage,
  loadSupportMessages,
  saveSupportMessages,
} from '../utils/ethiopiaDeliveryAndClub';

export const ContactPage: React.FC = () => {
  const { addToast } = useStore();
  const { storeSettings } = useCurrency();
  const { t } = useLanguage();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState('Order Support');
  const [orderNumber, setOrderNumber] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [syncedRemote, setSyncedRemote] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError('');
    const existing = loadSupportMessages();
    const localResult = createSupportMessage(existing, {
      name,
      email,
      topic,
      orderNumber: orderNumber.trim() || undefined,
      message,
    });
    if (!localResult.ok) {
      setError(localResult.error);
      return;
    }

    setSubmitting(true);
    let savedRemotely = false;
    try {
      if (isApiEnabled()) {
        try {
          const remote = await supportSyncService.submit({
            name: localResult.added.name,
            email: localResult.added.email,
            topic: localResult.added.topic,
            orderNumber: localResult.added.orderNumber,
            message: localResult.added.message,
          });
          if (remote) {
            saveSupportMessages([remote, ...existing]);
            savedRemotely = true;
          } else {
            saveSupportMessages(localResult.entries);
          }
        } catch {
          saveSupportMessages(localResult.entries);
        }
      } else {
        saveSupportMessages(localResult.entries);
      }

      setSyncedRemote(savedRemotely);
      setSubmitted(true);
      addToast(t('contact.receivedToast'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="mx-auto max-w-[1200px] px-4 py-14 sm:px-6 lg:px-10">
      <div className="border-b border-[#E5E5E5] pb-6">
        <p className="text-xs font-medium text-[#666666]">{t('contact.kicker')}</p>
        <h1 className="mt-1 font-display text-4xl sm:text-5xl font-extrabold uppercase tracking-tight text-black">
          {t('contact.title')}
        </h1>
      </div>

      <div className="mt-10 grid grid-cols-1 gap-12 lg:grid-cols-[1fr_1.3fr]">
        <div className="space-y-6">
          <p className="text-[15px] leading-relaxed text-[#333333]">
            {t('contact.subtitle')}
          </p>
          <div className="space-y-4 border-t border-[#EFEFEF] pt-6 text-sm text-[#222222]">
            <div className="flex items-start gap-3">
              <Mail className="h-5 w-5 text-black shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">{t('contact.emailLabel')}</p>
                <p className="text-[#666666]">support@sportify.store</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Phone className="h-5 w-5 text-black shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">{t('contact.phoneLabel')}</p>
                <p className="text-[#666666] tabular-nums">+251 11 662 4090</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <MapPin className="h-5 w-5 text-black shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">{t('contact.storeLabel')}</p>
                <p className="text-[#666666]">{storeSettings.pickupAddress}</p>
                <p className="mt-0.5 text-xs text-[#767677]">
                  {t('checkout.hoursLabel')}: {storeSettings.pickupHours}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-[#F5F5F5] p-6 sm:p-8">
          {submitted ? (
            <div className="py-12 text-center space-y-3">
              <CheckCircle2 className="mx-auto h-10 w-10 text-[#467867]" />
              <h2 className="font-display text-3xl font-bold uppercase text-black">
                {t('contact.sentTitle')}
              </h2>
              <p className="text-sm text-[#555555]">
                Thank you, {name}. We logged your inquiry about {topic} and will respond to{' '}
                {email}.
              </p>
              <p className="text-xs text-[#767677]">
                {syncedRemote
                  ? 'Saved to the Admin Support Inbox for follow-up.'
                  : 'Saved to the Support Inbox on this browser session.'}
              </p>
              <button
                type="button"
                onClick={() => {
                  setSubmitted(false);
                  setMessage('');
                  setOrderNumber('');
                }}
                className="mt-4 h-10 border border-black bg-white px-5 text-xs font-bold uppercase tracking-wider cursor-pointer"
              >
                {t('contact.sendAnother')}
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider mb-1">
                    {t('contact.fullName')}
                  </label>
                  <input
                    required
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="h-11 w-full border border-[#D4D4D4] bg-white px-3 text-sm outline-none focus:border-black"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider mb-1">
                    {t('contact.emailField')}
                  </label>
                  <input
                    required
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="h-11 w-full border border-[#D4D4D4] bg-white px-3 text-sm outline-none focus:border-black"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider mb-1">
                    {t('contact.topic')}
                  </label>
                  <select
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    className="h-11 w-full border border-[#D4D4D4] bg-white px-3 text-sm outline-none focus:border-black"
                  >
                    <option>Order Support</option>
                    <option>Returns &amp; Exchanges</option>
                    <option>Sizing Advice</option>
                    <option>Addis Ababa Delivery / Pickup</option>
                    <option>Team / Wholesale Orders</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider mb-1">
                    {t('contact.orderNumber')}
                  </label>
                  <input
                    type="text"
                    value={orderNumber}
                    onChange={(e) => setOrderNumber(e.target.value)}
                    placeholder="SP-10042"
                    className="h-11 w-full border border-[#D4D4D4] bg-white px-3 text-sm outline-none focus:border-black"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider mb-1">
                  {t('contact.message')}
                </label>
                <textarea
                  required
                  rows={5}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="w-full border border-[#D4D4D4] bg-white p-3 text-sm outline-none focus:border-black resize-none"
                />
              </div>
              {error && <p className="text-xs text-red-600">{error}</p>}
              <button
                type="submit"
                disabled={submitting}
                className="flex h-12 w-full items-center justify-between bg-black px-5 text-xs font-bold uppercase tracking-[0.14em] text-white hover:bg-neutral-800 disabled:opacity-60 cursor-pointer"
              >
                <span>{submitting ? t('contact.sending') : t('contact.submit')}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          )}
        </div>
      </div>
    </main>
  );
};
