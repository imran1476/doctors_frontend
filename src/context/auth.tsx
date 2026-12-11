'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useRouter } from 'next/navigation';
import { clearSession, getStoredUser, getToken, saveSession } from '@/lib/session';
import { ApiError, authApi, setUnauthorizedHandler } from '@/services/api';
import type { User } from '@/types';

type AuthState = 'loading' | 'authenticated' | 'unauthenticated';

interface AuthContextValue {
  user: User | null;
  state: AuthState;
  login: (data: { email?: string; password: string }) => Promise<void>;
  setup: (data: { name: string; email: string; password: string }) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [state, setState] = useState<AuthState>('loading');

  const endSession = useCallback(() => {
    clearSession();
    setUser(null);
    setState('unauthenticated');
  }, []);

  // Any 401 from the API (expired / tampered token) ends the session globally.
  useEffect(() => {
    setUnauthorizedHandler(endSession);
    return () => setUnauthorizedHandler(null);
  }, [endSession]);

  // Restore + verify the session on first load.
  useEffect(() => {
    let cancelled = false;
    if (!getToken()) {
      endSession();
      return;
    }
    const cached = getStoredUser();
    authApi
      .me()
      .then(({ user: fresh }) => {
        if (cancelled) return;
        setUser(fresh);
        setState('authenticated');
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (err instanceof ApiError && err.status === 401) {
          endSession();
        } else if (cached) {
          // API unreachable: keep the cached session so pages can show their own error states.
          setUser(cached);
          setState('authenticated');
        } else {
          endSession();
        }
      });
    return () => {
      cancelled = true;
    };
  }, [endSession]);

  const login = useCallback(async (data: { email?: string; password: string }) => {
    const res = await authApi.login(data);
    saveSession(res.token, res.user);
    setUser(res.user);
    setState('authenticated');
  }, []);

  const setup = useCallback(async (data: { name: string; email: string; password: string }) => {
    const res = await authApi.setup(data);
    saveSession(res.token, res.user);
    setUser(res.user);
    setState('authenticated');
  }, []);

  const logout = useCallback(() => {
    endSession();
    router.replace('/login');
  }, [endSession, router]);

  const value = useMemo(
    () => ({ user, state, login, setup, logout }),
    [user, state, login, setup, logout]
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within <AuthProvider>');
  return ctx;
}
