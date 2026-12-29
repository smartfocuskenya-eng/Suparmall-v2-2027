import { NextResponse } from 'next/server';
import { ok, readJson, route } from '@/lib/api/http';
import { forbidden, unauthorized } from '@/lib/api/errors';
import { nowIso, one, run } from '@/lib/db';
import { verifyPassword } from '@/lib/auth/password';
import { createSession, setSessionCookie, sanitizeUser } from '@/lib/auth/session';
import { permissionsForRole } from '@/lib/auth/permissions';
import { recordAudit } from '@/lib/audit';
import type { User } from '@/lib/types';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function POST(req: Request) {
  return route(async (requestId) => {
    const body = await readJson<{ email?: string; password?: string }>(req);
    const email = String(body.email ?? '').trim().toLowerCase();
    const password = String(body.password ?? '');
    if (!email || !password) throw unauthorized('Enter your email and password.');
    const row = one<User & { password_hash: string }>('SELECT * FROM users WHERE lower(email) = ?', email);
    if (!row || !verifyPassword(password, row.password_hash)) {
      recordAudit({ actorRole: 'GUEST', action: 'LOGIN_FAILED', entityType: 'user', entityId: email || 'unknown', summary: 'Invalid login attempt', requestId });
      throw unauthorized('Invalid email or password.');
    }
    if (row.status !== 'ACTIVE') throw forbidden('This account is suspended. Contact Suparmall support.');
    const session = createSession(row.id);
    await setSessionCookie(session.id, session.expiresAt);
    recordAudit({ actorId: row.id, actorRole: row.role, action: 'LOGIN', entityType: 'user', entityId: row.id, summary: `${row.name} signed in`, requestId });
    const user = sanitizeUser(row);
    return ok({ user, permissions: permissionsForRole(user.role), expiresAt: session.expiresAt });
  });
}

export async function GET() {
  return route(async () => {
    const res = NextResponse.json({ error: { code: 'METHOD_NOT_ALLOWED', message: 'Use POST to sign in.', requestId: '' } }, { status: 405 });
    res.headers.set('allow', 'POST');
    return res;
  });
}
