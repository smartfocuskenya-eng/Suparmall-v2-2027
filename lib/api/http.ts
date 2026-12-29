import { NextResponse } from 'next/server';
import { randomUUID } from 'node:crypto';
import { HttpError, badRequest } from './errors';
import { one, run, nowIso } from '../db';

export interface ApiErrorBody {
  error: { code: string; message: string; details?: unknown; requestId: string };
}

export function ok<T>(data: T, init?: { status?: number; headers?: Record<string, string> }): NextResponse {
  return NextResponse.json(data, { status: init?.status ?? 200, headers: init?.headers });
}

/**
 * Wraps a route handler: catches HttpError + unexpected errors, attaches a
 * request id, and never leaks stack traces or secrets to the caller.
 */
export async function route(fn: (requestId: string) => Promise<NextResponse>): Promise<NextResponse> {
  const requestId = randomUUID();
  try {
    const res = await fn(requestId);
    res.headers.set('x-request-id', requestId);
    return res;
  } catch (err) {
    if (err instanceof HttpError) {
      const body: ApiErrorBody = {
        error: { code: err.code, message: err.message, details: err.details, requestId },
      };
      const res = NextResponse.json(body, { status: err.status });
      res.headers.set('x-request-id', requestId);
      return res;
    }
    // Log internal failures server-side with the request id; never expose details.
    console.error(`[api:${requestId}]`, err instanceof Error ? err.message : 'Unknown error');
    const body: ApiErrorBody = {
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Something went wrong on our side. Please try again. Quote the request id if the problem continues.',
        requestId,
      },
    };
    const res = NextResponse.json(body, { status: 500 });
    res.headers.set('x-request-id', requestId);
    return res;
  }
}

export async function readJson<T = Record<string, unknown>>(req: Request): Promise<T> {
  try {
    const body = (await req.json()) as T;
    if (!body || typeof body !== 'object') throw new Error('not object');
    return body;
  } catch {
    throw badRequest('Request body must be valid JSON.');
  }
}

export function paginationFrom(url: URL): { page: number; pageSize: number; offset: number } {
  const rawPage = Number(url.searchParams.get('page') ?? '1');
  const rawSize = Number(url.searchParams.get('pageSize') ?? '20');
  const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;
  const pageSize = Number.isFinite(rawSize) ? Math.min(Math.max(Math.floor(rawSize), 1), 100) : 20;
  return { page, pageSize, offset: (page - 1) * pageSize };
}

export function pageMeta(page: number, pageSize: number, total: number) {
  return { page, pageSize, total, totalPages: Math.max(1, Math.ceil(total / pageSize)) };
}

/**
 * Idempotency guard for booking and payment creation.
 * When the caller supplies `Idempotency-Key`, a repeated request with the same
 * key and scope returns the original response instead of creating a duplicate.
 */
export async function withIdempotency<T>(
  req: Request,
  scope: string,
  fn: () => Promise<{ status?: number; body: T }>,
): Promise<{ status: number; body: T; replayed: boolean }> {
  const key = req.headers.get('idempotency-key')?.trim();
  if (!key) {
    const result = await fn();
    return { status: result.status ?? 200, body: result.body, replayed: false };
  }
  const fullKey = `${scope}:${key}`;
  const existing = one<{ response: string; status_code: number }>(
    'SELECT response, status_code FROM idempotency_keys WHERE key = ?',
    fullKey,
  );
  if (existing) {
    return { status: existing.status_code, body: JSON.parse(existing.response) as T, replayed: true };
  }
  const result = await fn();
  run(
    'INSERT OR IGNORE INTO idempotency_keys (key, scope, status_code, response, created_at) VALUES (?, ?, ?, ?, ?)',
    fullKey,
    scope,
    result.status ?? 200,
    JSON.stringify(result.body),
    nowIso(),
  );
  return { status: result.status ?? 200, body: result.body, replayed: false };
}

export function toBool(value: unknown): boolean {
  return value === true || value === 'true' || value === '1' || value === 1;
}

export function str(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

export function num(value: unknown, fallback = 0): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

export function requireStr(value: unknown, field: string, max = 500): string {
  if (typeof value !== 'string' || !value.trim()) throw badRequest(`${field} is required.`);
  const s = value.trim();
  if (s.length > max) throw badRequest(`${field} is too long (max ${max} characters).`);
  return s;
}
