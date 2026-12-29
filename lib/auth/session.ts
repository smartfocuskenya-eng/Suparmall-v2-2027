import { cookies } from 'next/headers';
import { randomBytes } from 'node:crypto';
import { all, nowIso, one, run } from '../db';
import type { Role, SessionUser, User } from '../types';
import { HttpError, forbidden, unauthorized } from '../api/errors';
import { type Permission, roleHasPermission } from './permissions';

export const SESSION_COOKIE = 'sm_session';
const SESSION_DAYS = 7;

interface UserRow extends User {
  password_hash?: string;
}

export function createSession(userId: string): { id: string; expiresAt: string } {
  const id = randomBytes(32).toString('base64url');
  const expires = new Date(Date.now() + SESSION_DAYS * 86_400_000);
  run('INSERT INTO sessions (id, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)', id, userId, expires.toISOString(), nowIso());
  return { id, expiresAt: expires.toISOString() };
}

export async function setSessionCookie(sessionId: string, expiresAt: string): Promise<void> {
  const jar = await cookies();
  jar.set(SESSION_COOKIE, sessionId, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    expires: new Date(expiresAt),
  });
}

export async function clearSessionCookie(): Promise<void> {
  const jar = await cookies();
  jar.set(SESSION_COOKIE, '', { httpOnly: true, sameSite: 'lax', path: '/', maxAge: 0 });
}

export async function destroySession(sessionId: string): Promise<void> {
  run('DELETE FROM sessions WHERE id = ?', sessionId);
}

function membershipFor(user: UserRow): { businessId: string | null; businessRole: string | null } {
  if (user.role === 'PROVIDER_OWNER') {
    const owned = one<{ id: string }>('SELECT id FROM businesses WHERE owner_id = ? ORDER BY created_at LIMIT 1', user.id);
    if (owned) return { businessId: owned.id, businessRole: 'OWNER' };
  }
  if (user.role === 'PROVIDER_OWNER' || user.role === 'PROVIDER_STAFF') {
    const member = one<{ business_id: string; role: string }>(
      'SELECT business_id, role FROM business_members WHERE user_id = ? ORDER BY created_at LIMIT 1',
      user.id,
    );
    if (member) return { businessId: member.business_id, businessRole: member.role };
  }
  return { businessId: null, businessRole: null };
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const jar = await cookies();
  const sessionId = jar.get(SESSION_COOKIE)?.value;
  if (!sessionId) return null;
  const session = one<{ id: string; user_id: string; expires_at: string }>(
    'SELECT id, user_id, expires_at FROM sessions WHERE id = ?',
    sessionId,
  );
  if (!session) return null;
  if (new Date(session.expires_at).getTime() < Date.now()) {
    run('DELETE FROM sessions WHERE id = ?', sessionId);
    return null;
  }
  const user = one<UserRow>('SELECT * FROM users WHERE id = ?', session.user_id);
  if (!user || user.status !== 'ACTIVE') return null;
  const membership = membershipFor(user);
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    businessId: membership.businessId,
    businessRole: membership.businessRole,
  };
}

export async function requireUser(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) throw unauthorized();
  return user;
}

export function assertPermission(user: SessionUser, permission: Permission): void {
  if (!roleHasPermission(user.role, permission)) {
    throw forbidden();
  }
}

export async function requirePermission(permission: Permission): Promise<SessionUser> {
  const user = await requireUser();
  assertPermission(user, permission);
  return user;
}

export function businessIdsForUser(userId: string): string[] {
  const owned = all<{ id: string }>('SELECT id FROM businesses WHERE owner_id = ?', userId).map((r) => r.id);
  const member = all<{ business_id: string }>('SELECT business_id FROM business_members WHERE user_id = ?', userId).map((r) => r.business_id);
  return Array.from(new Set([...owned, ...member]));
}

/** Asserts the session user can act on a given business. */
export function assertBusinessAccess(user: SessionUser, businessId: string): void {
  if (user.role === 'ADMIN' || user.role === 'SUPER_ADMIN' || user.role === 'REVIEWER' || user.role === 'FINANCE') return;
  if (user.role !== 'PROVIDER_OWNER' && user.role !== 'PROVIDER_STAFF') {
    throw forbidden('Provider access required.');
  }
  const ids = businessIdsForUser(user.id);
  if (!ids.includes(businessId)) throw forbidden('You do not have access to this business.');
}

export function canAccessBusiness(user: SessionUser | null, businessId: string): boolean {
  if (!user) return false;
  try {
    assertBusinessAccess(user, businessId);
    return true;
  } catch (err) {
    return !(err instanceof HttpError);
  }
}

export function sanitizeUser(user: UserRow): User {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    status: user.status,
    created_at: user.created_at,
  };
}
