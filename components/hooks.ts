'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { apiFetch, ApiClientError } from '@/lib/api/client';

export interface ApiState<T> {
  data: T | null;
  error: string | null;
  /** Raw error when the page needs the HTTP status or field details. */
  errorObject: ApiClientError | null;
  loading: boolean;
  reload: () => void;
  setData: (next: T | null) => void;
}

/** Small data-fetching hook for client pages calling the /api/v1 route handlers. */
export function useApi<T>(path: string | null, options: { keepPrevious?: boolean } = {}): ApiState<T> {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [errorObject, setErrorObject] = useState<ApiClientError | null>(null);
  const [loading, setLoading] = useState(Boolean(path));
  const [tick, setTick] = useState(0);
  const requestSeq = useRef(0);

  useEffect(() => {
    if (!path) {
      setData(null);
      setError(null);
      setErrorObject(null);
      setLoading(false);
      return;
    }
    const seq = ++requestSeq.current;
    setLoading(true);
    if (!options.keepPrevious) {
      setError(null);
      setErrorObject(null);
    }
    apiFetch<T>(path)
      .then((res) => {
        if (seq !== requestSeq.current) return;
        setData(res);
        setError(null);
        setErrorObject(null);
      })
      .catch((err: unknown) => {
        if (seq !== requestSeq.current) return;
        const message = err instanceof Error ? err.message : 'Something went wrong while loading data.';
        setError(message);
        setErrorObject(err instanceof ApiClientError ? err : null);
      })
      .finally(() => {
        if (seq === requestSeq.current) setLoading(false);
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path, tick]);

  const reload = useCallback(() => setTick((t) => t + 1), []);

  return { data, error, errorObject, loading, reload, setData };
}

/** Tracks a debounced copy of a fast-changing value (search boxes, selection driven quotes). */
export function useDebounced<T>(value: T, delayMs = 350): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const handle = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(handle);
  }, [value, delayMs]);
  return debounced;
}

/** Client-side idempotency key for one logical submit action. */
export function newIdempotencyKey(prefix = 'ui'): string {
  const cryptoObj = typeof globalThis !== 'undefined' ? globalThis.crypto : undefined;
  const random = cryptoObj && typeof cryptoObj.randomUUID === 'function'
    ? cryptoObj.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  return `${prefix}-${random}`;
}

/** Reads ?next= safely so sign-in only redirects to in-app paths. */
export function safeNextPath(next: string | null | undefined, fallback = '/account'): string {
  if (!next) return fallback;
  if (!next.startsWith('/') || next.startsWith('//')) return fallback;
  return next;
}
