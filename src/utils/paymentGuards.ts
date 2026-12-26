/**
 * Validates that a Chapa checkout redirect URL uses HTTPS and points to an
 * official Chapa domain, preventing open-redirect or javascript: navigation.
 */
export function isAllowedChapaCheckoutUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    return host === 'checkout.chapa.co' || host.endsWith('.chapa.co');
  } catch {
    return false;
  }
}
