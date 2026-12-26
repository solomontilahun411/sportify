import type { Order } from '../types/store';

export interface ProductQuestion {
  id: string;
  productId: string;
  authorName: string;
  authorEmail?: string;
  question: string;
  answer?: string;
  answeredBy?: string;
  isPublished: boolean;
  createdAt: string;
  answeredAt?: string;
}

const QA_STORAGE_KEY = 'sportify_product_qa_v1';

const STARTER_QUESTIONS: ProductQuestion[] = [
  {
    id: 'qa-seed-1',
    productId: 'apex-retro-low',
    authorName: 'Mekdes A.',
    question: 'Does the Apex Retro Low fit true to size or should I size up?',
    answer: 'It fits true to size for standard feet. If you have wide feet, we recommend going up half a size.',
    answeredBy: 'SPORTIFY Team',
    isPublished: true,
    createdAt: '2026-12-18',
    answeredAt: '2026-12-18',
  },
  {
    id: 'qa-seed-2',
    productId: 'velocity-carbon-pro',
    authorName: 'Yonas K.',
    question: 'Is this carbon shoe suitable for asphalt half-marathons?',
    answer: 'Yes — the full-length carbon plate and high-rebound foam are tuned specifically for road 10K, half-marathon, and marathon distances.',
    answeredBy: 'SPORTIFY Team',
    isPublished: true,
    createdAt: '2026-12-20',
    answeredAt: '2026-12-21',
  },
];

export function loadProductQuestions(): ProductQuestion[] {
  if (typeof window === 'undefined') return STARTER_QUESTIONS;
  try {
    const raw = window.localStorage.getItem(QA_STORAGE_KEY);
    if (!raw) return STARTER_QUESTIONS;
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as ProductQuestion[]) : STARTER_QUESTIONS;
  } catch {
    return STARTER_QUESTIONS;
  }
}

export function saveProductQuestions(questions: ProductQuestion[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(QA_STORAGE_KEY, JSON.stringify(questions));
  } catch {
    // Ignore storage quota errors
  }
}

export function createProductQuestion(
  existing: ProductQuestion[],
  input: { productId: string; authorName: string; authorEmail?: string; question: string }
): { ok: true; questions: ProductQuestion[]; added: ProductQuestion } | { ok: false; error: string } {
  const productId = input.productId.trim();
  const authorName = input.authorName.trim();
  const question = input.question.trim();

  if (!productId) return { ok: false, error: 'Product ID is required.' };
  if (authorName.length < 2) return { ok: false, error: 'Please enter your name.' };
  if (question.length < 5) {
    return { ok: false, error: 'Question must be at least 5 characters long.' };
  }
  if (question.length > 500) {
    return { ok: false, error: 'Question must be 500 characters or fewer.' };
  }

  const added: ProductQuestion = {
    id: `qa-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    productId,
    authorName,
    authorEmail: input.authorEmail?.trim() || undefined,
    question,
    isPublished: true,
    createdAt: new Date().toISOString().slice(0, 10),
  };

  return { ok: true, questions: [added, ...existing], added };
}

export function answerProductQuestion(
  existing: ProductQuestion[],
  id: string,
  answer: string,
  answeredBy = 'SPORTIFY Team'
): ProductQuestion[] {
  const clean = answer.trim();
  const today = new Date().toISOString().slice(0, 10);
  return existing.map((q) =>
    q.id === id
      ? {
          ...q,
          answer: clean || undefined,
          answeredBy: clean ? answeredBy : undefined,
          answeredAt: clean ? today : undefined,
        }
      : q
  );
}

export function toggleProductQuestionVisibility(
  existing: ProductQuestion[],
  id: string
): ProductQuestion[] {
  return existing.map((q) => (q.id === id ? { ...q, isPublished: !q.isPublished } : q));
}

export function deleteProductQuestion(existing: ProductQuestion[], id: string): ProductQuestion[] {
  return existing.filter((q) => q.id !== id);
}

export function sanitizeImageUrl(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return trimmed;
  if (/^data:image\/(png|jpeg|jpg|webp|gif|svg\+xml);base64,/i.test(trimmed)) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') return parsed.toString();
    return null;
  } catch {
    return null;
  }
}

export function parseCsvList(raw: string): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const part of raw.split(/[,\n]+/)) {
    const clean = part.trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(clean);
  }
  return out;
}

const MANUAL_REF_PATTERN = /^[A-Z0-9_-]{6,40}$/;

export function validatePaymentReference(
  method: Order['paymentMethod'],
  reference: string
): { ok: true; clean: string } | { ok: false; error: string } {
  const clean = reference.trim().toUpperCase();
  if (method !== 'telebirr' && method !== 'cbe_birr') {
    return { ok: true, clean };
  }
  if (!clean) {
    return { ok: true, clean: '' };
  }
  if (!MANUAL_REF_PATTERN.test(clean)) {
    return {
      ok: false,
      error: 'Reference must be 6–40 letters, numbers, dashes, or underscores (no spaces).',
    };
  }
  return { ok: true, clean };
}

export function isEthiopianPaymentMethod(method: Order['paymentMethod']): boolean {
  return (
    method === 'chapa' ||
    method === 'telebirr' ||
    method === 'cbe_birr' ||
    method === 'chapa_telebirr' ||
    method === 'cod'
  );
}

export function isInternationalPaymentMethod(method: Order['paymentMethod']): boolean {
  return method === 'stripe_sandbox' || method === 'paypal';
}

export function getPaymentDisplayLabel(method: Order['paymentMethod']): string {
  switch (method) {
    case 'chapa':
      return 'Chapa (ETB)';
    case 'telebirr':
      return 'Telebirr (ETB)';
    case 'cbe_birr':
      return 'CBE Birr / Bank Transfer (ETB)';
    case 'chapa_telebirr':
      return 'Telebirr / Chapa (ETB)';
    case 'paypal':
      return 'PayPal (International)';
    case 'stripe_sandbox':
      return 'International Card (Stripe)';
    case 'cod':
      return 'Cash on Delivery';
  }
}
