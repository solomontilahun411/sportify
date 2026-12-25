export const RECENT_SEARCHES_STORAGE_KEY = 'sportify_recent_searches_v1';
export const MAX_RECENT_SEARCHES = 6;

export const POPULAR_SEARCH_TERMS = [
  'Carbon',
  'Basketball',
  'Hoodie',
  'Trail',
  'Black',
  'Running',
] as const;

export function addRecentSearch(
  existing: string[],
  rawTerm: string,
  maxItems: number = MAX_RECENT_SEARCHES
): string[] {
  const clean = rawTerm.trim().replace(/\s+/g, ' ');
  if (clean.length < 2) return existing;
  const lower = clean.toLowerCase();
  const deduped = existing.filter((item) => item.toLowerCase() !== lower);
  return [clean, ...deduped].slice(0, maxItems);
}

export function removeRecentSearch(existing: string[], term: string): string[] {
  const lower = term.trim().toLowerCase();
  return existing.filter((item) => item.toLowerCase() !== lower);
}

export function sanitizeRecentSearches(
  raw: unknown,
  maxItems: number = MAX_RECENT_SEARCHES
): string[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const entry of raw) {
    if (typeof entry !== 'string') continue;
    const clean = entry.trim().replace(/\s+/g, ' ');
    if (clean.length < 2) continue;
    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(clean);
    if (result.length >= maxItems) break;
  }
  return result;
}

export function loadRecentSearches(): string[] {
  try {
    const raw = localStorage.getItem(RECENT_SEARCHES_STORAGE_KEY);
    if (!raw) return [];
    return sanitizeRecentSearches(JSON.parse(raw));
  } catch {
    return [];
  }
}

export function saveRecentSearches(terms: string[]): void {
  try {
    localStorage.setItem(
      RECENT_SEARCHES_STORAGE_KEY,
      JSON.stringify(sanitizeRecentSearches(terms))
    );
  } catch {
    // ignore storage errors
  }
}
