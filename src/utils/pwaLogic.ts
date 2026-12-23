export type InstallUiMode = 'hidden' | 'prompt' | 'ios';

export function isIosDevice(userAgent: string): boolean {
  return /iphone|ipad|ipod/i.test(userAgent);
}

export function getInstallUiMode(params: {
  isInstalled: boolean;
  hasDeferredPrompt: boolean;
  isIOS: boolean;
}): InstallUiMode {
  if (params.isInstalled) return 'hidden';
  if (params.hasDeferredPrompt) return 'prompt';
  if (params.isIOS) return 'ios';
  return 'hidden';
}

export function normalizeApiBaseUrl(raw: string): string {
  const trimmed = raw.trim().replace(/\/+$/, '');
  if (!trimmed) return '';
  if (/\/api$/i.test(trimmed)) return trimmed;
  try {
    const parsed = new URL(trimmed);
    const cleanPath = parsed.pathname.replace(/\/+$/, '');
    if (cleanPath === '' || cleanPath === '/') {
      return `${parsed.origin}/api`;
    }
    return trimmed;
  } catch {
    return trimmed;
  }
}

export function formatCorsOrigins(raw: string): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const part of raw.split(',')) {
    const cleaned = part.trim().replace(/\/+$/, '');
    if (cleaned && !seen.has(cleaned)) {
      seen.add(cleaned);
      out.push(cleaned);
    }
  }
  return out;
}
