import type { User } from '@/types';

/**
 * Session storage strategy
 * - The bearer token lives in sessionStorage: it survives a page refresh but is
 *   discarded when the tab closes and is never sent anywhere except the API.
 * - A tiny non-sensitive `dt_session=1` cookie mirrors "a session probably exists"
 *   so Next.js middleware can redirect unauthenticated visitors before any
 *   protected page is rendered. The API still validates the token on every call.
 */
const TOKEN_KEY = 'dt.token';
const USER_KEY = 'dt.user';
export const SESSION_COOKIE = 'dt_session';

export function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.sessionStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function getStoredUser(): User | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(USER_KEY);
    return raw ? (JSON.parse(raw) as User) : null;
  } catch {
    return null;
  }
}

export function saveSession(token: string, user: User): void {
  try {
    window.sessionStorage.setItem(TOKEN_KEY, token);
    window.sessionStorage.setItem(USER_KEY, JSON.stringify(user));
  } catch {
    /* storage unavailable (private mode) – session lasts until reload */
  }
  const secure = window.location.protocol === 'https:' ? '; Secure' : '';
  document.cookie = `${SESSION_COOKIE}=1; Path=/; SameSite=Lax${secure}`;
}

export function clearSession(): void {
  try {
    window.sessionStorage.removeItem(TOKEN_KEY);
    window.sessionStorage.removeItem(USER_KEY);
  } catch {
    /* ignore */
  }
  document.cookie = `${SESSION_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax`;
}
