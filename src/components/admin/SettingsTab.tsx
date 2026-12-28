import React, { useEffect, useState } from 'react';
import { Banknote, MapPin, RotateCcw, Save, Smartphone, Truck } from 'lucide-react';
import { useCurrency } from '../../context/CurrencyContext';
import { useStore } from '../../context/StoreContext';
import { isApiEnabled } from '../../services/api';
import { storeSettingsSyncService } from '../../services/syncServices';
import {
  DEFAULT_STORE_SETTINGS,
  validateStoreSettingsPatch,
} from '../../utils/storeSettingsAndNewsletter';

export const SettingsTab: React.FC = () => {
  const { storeSettings, updateStoreSettings } = useCurrency();
  const { addToast } = useStore();

  const [etbRate, setEtbRate] = useState(String(storeSettings.usdToEtbRate));
  const [eurRate, setEurRate] = useState(String(storeSettings.usdToEurRate));
  const [telebirrName, setTelebirrName] = useState(storeSettings.telebirrName);
  const [telebirrPhone, setTelebirrPhone] = useState(storeSettings.telebirrPhone);
  const [cbeAccountName, setCbeAccountName] = useState(storeSettings.cbeAccountName);
  const [cbeAccountNumber, setCbeAccountNumber] = useState(storeSettings.cbeAccountNumber);
  const [pickupAddress, setPickupAddress] = useState(storeSettings.pickupAddress);
  const [pickupHours, setPickupHours] = useState(storeSettings.pickupHours);
  const [freeThreshold, setFreeThreshold] = useState(
    String(storeSettings.freeShippingThresholdUsd)
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setEtbRate(String(storeSettings.usdToEtbRate));
    setEurRate(String(storeSettings.usdToEurRate));
    setTelebirrName(storeSettings.telebirrName);
    setTelebirrPhone(storeSettings.telebirrPhone);
    setCbeAccountName(storeSettings.cbeAccountName);
    setCbeAccountNumber(storeSettings.cbeAccountNumber);
    setPickupAddress(storeSettings.pickupAddress);
    setPickupHours(storeSettings.pickupHours);
    setFreeThreshold(String(storeSettings.freeShippingThresholdUsd));
  }, [storeSettings]);

  const parsedEtb = Number(etbRate);
  const parsedEur = Number(eurRate);
  const previewEtb =
    Number.isFinite(parsedEtb) && parsedEtb > 0
      ? `Br ${Math.round(100 * parsedEtb).toLocaleString('en-US')}`
      : '—';
  const previewEur =
    Number.isFinite(parsedEur) && parsedEur > 0
      ? `€${(100 * parsedEur).toLocaleString('en-US', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })}`
      : '—';

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const validation = validateStoreSettingsPatch({
      usdToEtbRate: Number(etbRate),
      usdToEurRate: Number(eurRate),
      telebirrName,
      telebirrPhone,
      cbeAccountName,
      cbeAccountNumber,
      pickupAddress,
      pickupHours,
      freeShippingThresholdUsd: Number(freeThreshold),
    });

    if (!validation.ok) {
      setError(validation.error);
      return;
    }

    setSaving(true);
    try {
      let next = validation.settings;
      if (isApiEnabled()) {
        try {
          const remote = await storeSettingsSyncService.update(next);
          if (remote) next = remote;
        } catch {
          addToast('Saved locally — backend settings sync failed.', 'info');
        }
      }
      updateStoreSettings(next);
      addToast('Store settings saved and applied live.', 'success');
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    setError('');
    setEtbRate(String(DEFAULT_STORE_SETTINGS.usdToEtbRate));
    setEurRate(String(DEFAULT_STORE_SETTINGS.usdToEurRate));
    setTelebirrName(DEFAULT_STORE_SETTINGS.telebirrName);
    setTelebirrPhone(DEFAULT_STORE_SETTINGS.telebirrPhone);
    setCbeAccountName(DEFAULT_STORE_SETTINGS.cbeAccountName);
    setCbeAccountNumber(DEFAULT_STORE_SETTINGS.cbeAccountNumber);
    setPickupAddress(DEFAULT_STORE_SETTINGS.pickupAddress);
    setPickupHours(DEFAULT_STORE_SETTINGS.pickupHours);
    setFreeThreshold(String(DEFAULT_STORE_SETTINGS.freeShippingThresholdUsd));
    addToast('Loaded default settings — click Save to apply.', 'info');
  };

  return (
    <form onSubmit={handleSave} className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E5E5E5] pb-5">
        <div>
          <h2 className="font-display text-3xl font-extrabold uppercase tracking-tight text-black">
            Store Settings
          </h2>
          <p className="mt-1 text-xs text-[#666666]">
            Live exchange rates, Telebirr &amp; CBE receiver accounts, Bole Medhanialem pickup
            hours, and free-shipping threshold.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex h-10 items-center gap-2 border border-[#D4D4D4] px-4 text-xs font-bold uppercase tracking-wider text-[#444444] hover:border-black hover:text-black cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Defaults
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex h-10 items-center gap-2 bg-black px-5 text-xs font-bold uppercase tracking-wider text-white hover:bg-neutral-800 disabled:opacity-60 cursor-pointer"
          >
            <Save className="h-3.5 w-3.5" /> {saving ? 'Saving...' : 'Save Settings'}
          </button>
        </div>
      </div>

      {error && (
        <div className="border border-red-300 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Exchange Rates */}
        <section className="border border-[#E5E5E5] bg-white p-6 space-y-5">
          <div className="flex items-center gap-2 border-b border-[#EFEFEF] pb-3">
            <Banknote className="h-4 w-4 text-[#467867]" />
            <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-black">
              Currency Exchange Rates
            </h3>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="settings-etb-rate"
                className="block text-[11px] font-bold uppercase tracking-wider text-[#444444] mb-1"
              >
                USD → ETB Rate
              </label>
              <input
                id="settings-etb-rate"
                type="number"
                step="0.01"
                min="1"
                max="5000"
                required
                value={etbRate}
                onChange={(e) => setEtbRate(e.target.value)}
                className="h-11 w-full border border-[#D4D4D4] px-3 text-sm tabular-nums outline-none focus:border-black"
              />
              <p className="mt-1.5 text-[11px] text-[#666666] tabular-nums">
                $100 preview: <span className="font-semibold text-black">{previewEtb}</span>
              </p>
            </div>
            <div>
              <label
                htmlFor="settings-eur-rate"
                className="block text-[11px] font-bold uppercase tracking-wider text-[#444444] mb-1"
              >
                USD → EUR Rate
              </label>
              <input
                id="settings-eur-rate"
                type="number"
                step="0.0001"
                min="0.1"
                max="20"
                required
                value={eurRate}
                onChange={(e) => setEurRate(e.target.value)}
                className="h-11 w-full border border-[#D4D4D4] px-3 text-sm tabular-nums outline-none focus:border-black"
              />
              <p className="mt-1.5 text-[11px] text-[#666666] tabular-nums">
                $100 preview: <span className="font-semibold text-black">{previewEur}</span>
              </p>
            </div>
          </div>
        </section>

        {/* Free Shipping Threshold */}
        <section className="border border-[#E5E5E5] bg-white p-6 space-y-5">
          <div className="flex items-center gap-2 border-b border-[#EFEFEF] pb-3">
            <Truck className="h-4 w-4 text-[#467867]" />
            <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-black">
              Free Delivery Threshold
            </h3>
          </div>
          <div>
            <label
              htmlFor="settings-free-shipping"
              className="block text-[11px] font-bold uppercase tracking-wider text-[#444444] mb-1"
            >
              Addis Ababa Free Shipping Threshold (USD)
            </label>
            <input
              id="settings-free-shipping"
              type="number"
              step="1"
              min="0"
              max="10000"
              required
              value={freeThreshold}
              onChange={(e) => setFreeThreshold(e.target.value)}
              className="h-11 w-full border border-[#D4D4D4] px-3 text-sm tabular-nums outline-none focus:border-black"
            />
            <p className="mt-1.5 text-[11px] text-[#666666]">
              Orders at or above this amount receive free courier delivery inside Addis Ababa
              zones. Store pickup is always free.
            </p>
          </div>
        </section>

        {/* Payment Receiver Accounts */}
        <section className="border border-[#E5E5E5] bg-white p-6 space-y-5">
          <div className="flex items-center gap-2 border-b border-[#EFEFEF] pb-3">
            <Smartphone className="h-4 w-4 text-[#467867]" />
            <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-black">
              Telebirr &amp; CBE Birr Accounts
            </h3>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="settings-telebirr-name"
                className="block text-[11px] font-bold uppercase tracking-wider text-[#444444] mb-1"
              >
                Telebirr Receiver Name
              </label>
              <input
                id="settings-telebirr-name"
                type="text"
                required
                value={telebirrName}
                onChange={(e) => setTelebirrName(e.target.value)}
                className="h-11 w-full border border-[#D4D4D4] px-3 text-sm outline-none focus:border-black"
              />
            </div>
            <div>
              <label
                htmlFor="settings-telebirr-phone"
                className="block text-[11px] font-bold uppercase tracking-wider text-[#444444] mb-1"
              >
                Telebirr Receiver Phone
              </label>
              <input
                id="settings-telebirr-phone"
                type="text"
                required
                value={telebirrPhone}
                onChange={(e) => setTelebirrPhone(e.target.value)}
                className="h-11 w-full border border-[#D4D4D4] px-3 text-sm font-mono tabular-nums outline-none focus:border-black"
              />
            </div>
            <div>
              <label
                htmlFor="settings-cbe-name"
                className="block text-[11px] font-bold uppercase tracking-wider text-[#444444] mb-1"
              >
                CBE Account Holder Name
              </label>
              <input
                id="settings-cbe-name"
                type="text"
                required
                value={cbeAccountName}
                onChange={(e) => setCbeAccountName(e.target.value)}
                className="h-11 w-full border border-[#D4D4D4] px-3 text-sm outline-none focus:border-black"
              />
            </div>
            <div>
              <label
                htmlFor="settings-cbe-account"
                className="block text-[11px] font-bold uppercase tracking-wider text-[#444444] mb-1"
              >
                CBE Account Number
              </label>
              <input
                id="settings-cbe-account"
                type="text"
                required
                value={cbeAccountNumber}
                onChange={(e) => setCbeAccountNumber(e.target.value)}
                className="h-11 w-full border border-[#D4D4D4] px-3 text-sm font-mono tabular-nums outline-none focus:border-black"
              />
            </div>
          </div>
        </section>

        {/* Bole Medhanialem Pickup Info */}
        <section className="border border-[#E5E5E5] bg-white p-6 space-y-5">
          <div className="flex items-center gap-2 border-b border-[#EFEFEF] pb-3">
            <MapPin className="h-4 w-4 text-[#467867]" />
            <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-black">
              Bole Medhanialem Store Pickup
            </h3>
          </div>
          <div className="space-y-4">
            <div>
              <label
                htmlFor="settings-pickup-address"
                className="block text-[11px] font-bold uppercase tracking-wider text-[#444444] mb-1"
              >
                Flagship Store Address
              </label>
              <input
                id="settings-pickup-address"
                type="text"
                required
                value={pickupAddress}
                onChange={(e) => setPickupAddress(e.target.value)}
                className="h-11 w-full border border-[#D4D4D4] px-3 text-sm outline-none focus:border-black"
              />
            </div>
            <div>
              <label
                htmlFor="settings-pickup-hours"
                className="block text-[11px] font-bold uppercase tracking-wider text-[#444444] mb-1"
              >
                Pickup Hours
              </label>
              <input
                id="settings-pickup-hours"
                type="text"
                required
                value={pickupHours}
                onChange={(e) => setPickupHours(e.target.value)}
                className="h-11 w-full border border-[#D4D4D4] px-3 text-sm outline-none focus:border-black"
              />
            </div>
          </div>
        </section>
      </div>
    </form>
  );
};
