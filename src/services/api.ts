/**
 * Lightweight JWT-aware HTTP client for the SPORTIFY Django REST Framework backend.
 * Reads base URL from VITE_API_URL. When unset, callers fall back to local persistence.
 */

import { normalizeApiBaseUrl } from '../utils/pwaLogic';

const TOKEN_ACCESS_KEY = 'sportify_jwt_access';
const TOKEN_REFRESH_KEY = 'sportify_jwt_refresh';

export const API_BASE_URL: string = normalizeApiBaseUrl(
  import.meta.env.VITE_API_URL ?? ''
);

export function isApiEnabled(): boolean {
  return API_BASE_URL.length > 0;
}

export class ApiError extends Error {
  status: number;
  data: unknown;

  constructor(message: string, status: number, data?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

export function getAccessToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_ACCESS_KEY);
  } catch {
    return null;
  }
}

export function getRefreshToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_REFRESH_KEY);
  } catch {
    return null;
  }
}

export function setTokens(access: string, refresh?: string): void {
  try {
    localStorage.setItem(TOKEN_ACCESS_KEY, access);
    if (refresh) {
      localStorage.setItem(TOKEN_REFRESH_KEY, refresh);
    }
  } catch {
    // ignore storage errors
  }
}

export function clearTokens(): void {
  try {
    localStorage.removeItem(TOKEN_ACCESS_KEY);
    localStorage.removeItem(TOKEN_REFRESH_KEY);
  } catch {
    // ignore
  }
}

let refreshInFlight: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
  const refresh = getRefreshToken();
  if (!refresh || !isApiEnabled()) return null;

  if (!refreshInFlight) {
    refreshInFlight = fetch(`${API_BASE_URL}/accounts/refresh/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh }),
    })
      .then(async (res) => {
        if (!res.ok) {
          clearTokens();
          return null;
        }
        const data = (await res.json()) as { access?: string; refresh?: string };
        if (data.access) {
          setTokens(data.access, data.refresh);
          return data.access;
        }
        return null;
      })
      .catch(() => null)
      .finally(() => {
        refreshInFlight = null;
      });
  }

  return refreshInFlight;
}

export interface RequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
  auth?: boolean;
  retryOn401?: boolean;
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  if (!isApiEnabled()) {
    throw new ApiError('API base URL is not configured (set VITE_API_URL).', 0);
  }

  const { body, auth = true, retryOn401 = true, headers: customHeaders, ...rest } = options;
  const headers = new Headers(customHeaders);

  if (body !== undefined && !(body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }

  if (auth) {
    const token = getAccessToken();
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }
  }

  const url = `${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`;
  const response = await fetch(url, {
    ...rest,
    headers,
    body: body === undefined ? undefined : body instanceof FormData ? body : JSON.stringify(body),
  });

  if (response.status === 401 && auth && retryOn401 && getRefreshToken()) {
    const nextToken = await refreshAccessToken();
    if (nextToken) {
      return apiRequest<T>(path, { ...options, retryOn401: false });
    }
  }

  if (response.status === 204) {
    return undefined as T;
  }

  let data: unknown = null;
  const contentType = response.headers.get('content-type') ?? '';
  if (contentType.includes('application/json')) {
    data = await response.json();
  } else {
    data = await response.text();
  }

  if (!response.ok) {
    const detail =
      typeof data === 'object' && data !== null && 'detail' in data
        ? String((data as { detail: unknown }).detail)
        : `Request failed with status ${response.status}`;
    throw new ApiError(detail, response.status, data);
  }

  return data as T;
}
