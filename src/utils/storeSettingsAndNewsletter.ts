import { buildCsvDocument } from './adminReportsAndFit';

export interface StoreSettings {
  usdToEtbRate: number;
  usdToEurRate: number;
  telebirrName: string;
  telebirrPhone: string;
  cbeAccountName: string;
  cbeAccountNumber: string;
  pickupAddress: string;
  pickupHours: string;
  freeShippingThresholdUsd: number;
  updatedAt?: string;
}

export const DEFAULT_STORE_SETTINGS: StoreSettings = {
  usdToEtbRate: 128,
  usdToEurRate: 0.92,
  telebirrName: 'SPORTIFY Athletics',
  telebirrPhone: '+251 911 234 567',
  cbeAccountName: 'SPORTIFY Athletics PLC',
  cbeAccountNumber: '1000123456789',
  pickupAddress: 'SPORTIFY Flagship Store, Bole Medhanialem, Edna Mall Road, Addis Ababa',
  pickupHours: 'Mon–Sat 9:00 AM – 8:00 PM · Sun 11:00 AM – 6:00 PM',
  freeShippingThresholdUsd: 100,
};

export const STORE_SETTINGS_STORAGE_KEY = 'sportify_store_settings_v1';
export const STORE_SETTINGS_EVENT = 'sportify:settings-updated';

export function sanitizeStoreSettings(input: Partial<StoreSettings>): StoreSettings {
  const etbRaw = Number(input.usdToEtbRate);
  const eurRaw = Number(input.usdToEurRate);
  const freeRaw = Number(input.freeShippingThresholdUsd);

  return {
    usdToEtbRate:
      Number.isFinite(etbRaw) && etbRaw >= 1 && etbRaw <= 5000
        ? Math.round(etbRaw * 100) / 100
        : DEFAULT_STORE_SETTINGS.usdToEtbRate,
    usdToEurRate:
      Number.isFinite(eurRaw) && eurRaw >= 0.1 && eurRaw <= 20
        ? Math.round(eurRaw * 10000) / 10000
        : DEFAULT_STORE_SETTINGS.usdToEurRate,
    telebirrName:
      String(input.telebirrName ?? '').trim().slice(0, 120) ||
      DEFAULT_STORE_SETTINGS.telebirrName,
    telebirrPhone:
      String(input.telebirrPhone ?? '').trim().slice(0, 40) ||
      DEFAULT_STORE_SETTINGS.telebirrPhone,
    cbeAccountName:
      String(input.cbeAccountName ?? '').trim().slice(0, 120) ||
      DEFAULT_STORE_SETTINGS.cbeAccountName,
    cbeAccountNumber:
      String(input.cbeAccountNumber ?? '').trim().slice(0, 60) ||
      DEFAULT_STORE_SETTINGS.cbeAccountNumber,
    pickupAddress:
      String(input.pickupAddress ?? '').trim().slice(0, 255) ||
      DEFAULT_STORE_SETTINGS.pickupAddress,
    pickupHours:
      String(input.pickupHours ?? '').trim().slice(0, 160) ||
      DEFAULT_STORE_SETTINGS.pickupHours,
    freeShippingThresholdUsd:
      Number.isFinite(freeRaw) && freeRaw >= 0 && freeRaw <= 10000
        ? Math.round(freeRaw * 100) / 100
        : DEFAULT_STORE_SETTINGS.freeShippingThresholdUsd,
    updatedAt: input.updatedAt,
  };
}

export function validateStoreSettingsPatch(
  patch: Partial<StoreSettings>
): { ok: true; settings: StoreSettings } | { ok: false; error: string } {
  if (patch.usdToEtbRate !== undefined) {
    const val = Number(patch.usdToEtbRate);
    if (!Number.isFinite(val) || val < 1 || val > 5000) {
      return { ok: false, error: 'USD → ETB rate must be between 1 and 5000.' };
    }
  }
  if (patch.usdToEurRate !== undefined) {
    const val = Number(patch.usdToEurRate);
    if (!Number.isFinite(val) || val < 0.1 || val > 20) {
      return { ok: false, error: 'USD → EUR rate must be between 0.1 and 20.' };
    }
  }
  if (patch.freeShippingThresholdUsd !== undefined) {
    const val = Number(patch.freeShippingThresholdUsd);
    if (!Number.isFinite(val) || val < 0 || val > 10000) {
      return { ok: false, error: 'Free shipping threshold must be between $0 and $10,000.' };
    }
  }
  if (patch.telebirrPhone !== undefined && String(patch.telebirrPhone).trim().length < 6) {
    return { ok: false, error: 'Please enter a valid Telebirr receiver phone number.' };
  }
  if (patch.cbeAccountNumber !== undefined && String(patch.cbeAccountNumber).trim().length < 6) {
    return { ok: false, error: 'Please enter a valid CBE account number.' };
  }
  if (patch.pickupAddress !== undefined && String(patch.pickupAddress).trim().length < 5) {
    return { ok: false, error: 'Store pickup address must be at least 5 characters.' };
  }

  return { ok: true, settings: sanitizeStoreSettings(patch) };
}

export function loadStoreSettings(): StoreSettings {
  if (typeof window === 'undefined') return { ...DEFAULT_STORE_SETTINGS };
  try {
    const raw = window.localStorage.getItem(STORE_SETTINGS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_STORE_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<StoreSettings>;
    return sanitizeStoreSettings(parsed);
  } catch {
    return { ...DEFAULT_STORE_SETTINGS };
  }
}

export function saveStoreSettings(settings: StoreSettings): StoreSettings {
  const clean = sanitizeStoreSettings({
    ...settings,
    updatedAt: settings.updatedAt ?? new Date().toISOString().slice(0, 10),
  });
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORE_SETTINGS_STORAGE_KEY, JSON.stringify(clean));
      window.dispatchEvent(new CustomEvent<StoreSettings>(STORE_SETTINGS_EVENT, { detail: clean }));
    } catch {
      // Ignore storage quota errors
    }
  }
  return clean;
}

export interface NewsletterSubscriberEntry {
  id: string;
  email: string;
  source: string;
  isActive: boolean;
  createdAt: string;
}

export const NEWSLETTER_SUBSCRIBERS_STORAGE_KEY = 'sportify_subscribers_v1';
export const LEGACY_NEWSLETTER_STORAGE_KEY = 'sportify_newsletter_v1';

export function loadSubscribers(): NewsletterSubscriberEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(NEWSLETTER_SUBSCRIBERS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as unknown;
      if (Array.isArray(parsed)) return parsed as NewsletterSubscriberEntry[];
    }
    const legacyRaw = window.localStorage.getItem(LEGACY_NEWSLETTER_STORAGE_KEY);
    if (legacyRaw) {
      const legacyEmails = JSON.parse(legacyRaw) as unknown;
      if (Array.isArray(legacyEmails)) {
        const migrated: NewsletterSubscriberEntry[] = legacyEmails
          .filter((item): item is string => typeof item === 'string' && item.includes('@'))
          .map((email, idx) => ({
            id: `sub-legacy-${idx}`,
            email: email.trim().toLowerCase(),
            source: 'footer',
            isActive: true,
            createdAt: new Date().toISOString().slice(0, 10),
          }));
        return migrated;
      }
    }
    return [];
  } catch {
    return [];
  }
}

export function saveSubscribers(entries: NewsletterSubscriberEntry[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(NEWSLETTER_SUBSCRIBERS_STORAGE_KEY, JSON.stringify(entries));
    const activeEmails = entries.filter((e) => e.isActive).map((e) => e.email);
    window.localStorage.setItem(LEGACY_NEWSLETTER_STORAGE_KEY, JSON.stringify(activeEmails));
  } catch {
    // Ignore storage quota errors
  }
}

export function upsertSubscriber(
  existing: NewsletterSubscriberEntry[],
  rawEmail: string,
  source = 'footer'
):
  | { ok: true; entries: NewsletterSubscriberEntry[]; added: NewsletterSubscriberEntry; duplicate: boolean }
  | { ok: false; error: string } {
  const email = rawEmail.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
    return { ok: false, error: 'Please enter a valid email address.' };
  }
  const cleanSource = source.trim().slice(0, 60) || 'footer';
  const found = existing.find((entry) => entry.email.toLowerCase() === email);
  if (found) {
    const updated: NewsletterSubscriberEntry = {
      ...found,
      isActive: true,
      source: cleanSource,
    };
    const next = existing.map((entry) =>
      entry.email.toLowerCase() === email ? updated : entry
    );
    return { ok: true, entries: next, added: updated, duplicate: found.isActive };
  }

  const created: NewsletterSubscriberEntry = {
    id: `sub-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    email,
    source: cleanSource,
    isActive: true,
    createdAt: new Date().toISOString().slice(0, 10),
  };
  return { ok: true, entries: [created, ...existing], added: created, duplicate: false };
}

export function buildSubscribersCsv(entries: NewsletterSubscriberEntry[]): string {
  const headers = ['Email', 'Status', 'Source', 'Subscribed Date'];
  const rows = entries.map((entry) => [
    entry.email,
    entry.isActive ? 'Active' : 'Unsubscribed',
    entry.source,
    entry.createdAt,
  ]);
  return buildCsvDocument(headers, rows);
}
