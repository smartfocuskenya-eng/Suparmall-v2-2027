'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { apiFetch } from '@/lib/api/client';
import type { SessionUser } from '@/lib/types';

export interface SessionState {
  user: SessionUser | null;
  permissions: string[];
  businessIds: string[];
  loading: boolean;
  refresh: () => Promise<void>;
  setUser: (user: SessionUser | null) => void;
  logout: () => Promise<void>;
}

const SessionContext = createContext<SessionState | null>(null);

interface MeResponse {
  user: SessionUser | null;
  permissions: string[];
  businessIds: string[];
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const [user, setUserState] = useState<SessionUser | null>(null);
  const [permissions, setPermissions] = useState<string[]>([]);
  const [businessIds, setBusinessIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const mounted = useRef(true);

  const refresh = useCallback(async () => {
    try {
      const me = await apiFetch<MeResponse>('/api/v1/auth/me');
      if (!mounted.current) return;
      setUserState(me.user);
      setPermissions(me.permissions);
      setBusinessIds(me.businessIds ?? []);
    } catch {
      if (!mounted.current) return;
      setUserState(null);
      setPermissions([]);
      setBusinessIds([]);
    } finally {
      if (mounted.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    mounted.current = true;
    void refresh();
    return () => {
      mounted.current = false;
    };
  }, [refresh]);

  const setUser = useCallback((next: SessionUser | null) => {
    setUserState(next);
  }, []);

  const logout = useCallback(async () => {
    try {
      await apiFetch('/api/v1/auth/logout', { method: 'POST' });
    } catch {
      // Signing out locally still clears the client view; the server session expires on its own.
    }
    setUserState(null);
    setPermissions([]);
    setBusinessIds([]);
  }, []);

  const value = useMemo(
    () => ({ user, permissions, businessIds, loading, refresh, setUser, logout }),
    [user, permissions, businessIds, loading, refresh, setUser, logout],
  );
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionState {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error('useSession must be used inside SessionProvider');
  return ctx;
}

export interface ToastItem {
  id: number;
  message: string;
  tone: 'info' | 'ok' | 'warn' | 'danger';
}

const ToastContext = createContext<{ toast: (message: string, tone?: ToastItem['tone']) => void } | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const nextId = useRef(1);
  const toast = useCallback((message: string, tone: ToastItem['tone'] = 'info') => {
    const id = nextId.current++;
    setItems((prev) => [...prev, { id, message, tone }]);
    setTimeout(() => {
      setItems((prev) => prev.filter((t) => t.id !== id));
    }, 5200);
  }, []);
  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      <div
        aria-live="polite"
        style={{ position: 'fixed', right: 16, bottom: 16, zIndex: 200, display: 'flex', flexDirection: 'column', gap: 8, maxWidth: 380 }}
      >
        {items.map((t) => (
          <div
            key={t.id}
            role="status"
            className={`alert alert-${t.tone === 'info' ? 'info' : t.tone}`}
            style={{ margin: 0, boxShadow: 'var(--shadow)', background: t.tone === 'info' ? '#fff' : undefined }}
          >
            {t.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) return { toast: (_message: string, _tone?: ToastItem['tone']) => undefined };
  return ctx;
}

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <SessionProvider>
      <ToastProvider>{children}</ToastProvider>
    </SessionProvider>
  );
}
